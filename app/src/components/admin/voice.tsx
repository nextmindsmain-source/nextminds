// Talking with JARVIS: a sound-wave orb, speech to text (the browser's own recogniser)
// and spoken replies (the browser's own voices).
import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceMode = "idle" | "listening" | "thinking" | "speaking";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string }; length: number }[] & { length: number } }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

const recognitionClass = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Plain text for the voice: no code blocks, links or Markdown marks. */
export const speakable = (text: string) =>
  text
    .replace(/```[\s\S]*?```/g, " code omitted. ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "link")
    .replace(/[*_#>~|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1500);

export function useVoice({ onFinal }: { onFinal: (text: string) => void }) {
  const [mode, setMode] = useState<VoiceMode>("idle");
  const [heard, setHeard] = useState("");
  const [problem, setProblem] = useState("");
  /** 0 to 1: how loud the sound is right now. Read by the orb every frame. */
  const level = useRef(0);
  const rec = useRef<Recognition | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const audio = useRef<{ ctx: AudioContext; raf: number } | null>(null);
  const final = useRef(onFinal);
  final.current = onFinal;

  // Browser features are checked after the first render so the server and browser markup match.
  const [supported, setSupported] = useState(true);
  const [canSpeak, setCanSpeak] = useState(true);
  useEffect(() => {
    setSupported(Boolean(recognitionClass()));
    setCanSpeak("speechSynthesis" in window);
  }, []);

  const stopMic = useCallback(() => {
    if (audio.current) {
      cancelAnimationFrame(audio.current.raf);
      void audio.current.ctx.close().catch(() => undefined);
      audio.current = null;
    }
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    level.current = 0;
  }, []);

  const stopListening = useCallback(() => {
    rec.current?.abort();
    rec.current = null;
    stopMic();
    setMode((m) => (m === "listening" ? "idle" : m));
  }, [stopMic]);

  const stopSpeaking = useCallback(() => {
    if (canSpeak) window.speechSynthesis.cancel();
    level.current = 0;
    setMode((m) => (m === "speaking" ? "idle" : m));
  }, [canSpeak]);

  const listen = useCallback(async () => {
    const Rec = recognitionClass();
    if (!Rec) return setProblem("This browser can't hear you. Use Chrome, Edge or Safari, or type instead.");
    setProblem("");
    setHeard("");
    stopSpeaking();
    try {
      // The microphone feeds the orb; the recogniser does the actual listening.
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = media;
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(media).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
        level.current += (Math.min(1, peak / 60) - level.current) * 0.35;
        if (audio.current) audio.current.raf = requestAnimationFrame(loop);
      };
      audio.current = { ctx, raf: 0 };
      audio.current.raf = requestAnimationFrame(loop);
    } catch {
      return setProblem("Allow the microphone for this site, then press Talk again.");
    }

    const r = new Rec();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    let said = "";
    r.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i]![0].transcript;
      said = text.trim();
      setHeard(said);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech") setProblem("I didn't hear anything. Press Talk and try again.");
      else if (e.error === "not-allowed" || e.error === "service-not-allowed") setProblem("Allow the microphone for this site, then press Talk again.");
      else if (e.error !== "aborted") setProblem("Voice input stopped. Press Talk to try again.");
    };
    r.onend = () => {
      rec.current = null;
      stopMic();
      if (said) {
        setMode("thinking");
        final.current(said);
      } else setMode("idle");
    };
    rec.current = r;
    setMode("listening");
    r.start();
  }, [stopMic, stopSpeaking]);

  /** Reads text aloud; the orb moves with the voice. */
  const speak = useCallback(
    (text: string) => {
      if (!canSpeak) return setMode("idle");
      const clean = speakable(text);
      if (!clean) return setMode("idle");
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices();
      u.voice = voices.find((v) => v.lang.startsWith((navigator.language || "en").slice(0, 2)) && /natural|premium|enhanced|samantha|daniel|google/i.test(v.name)) ?? null;
      u.rate = 1.02;
      // The browser doesn't share the audio, so word and pause events drive the movement.
      u.onboundary = () => (level.current = 0.85);
      u.onstart = () => setMode("speaking");
      u.onend = u.onerror = () => {
        level.current = 0;
        setMode("idle");
      };
      setMode("speaking");
      window.speechSynthesis.speak(u);
    },
    [canSpeak],
  );

  // Fade the speaking level between words so the wave breathes.
  useEffect(() => {
    if (mode !== "speaking") return;
    const id = window.setInterval(() => (level.current = Math.max(0.18, level.current * 0.78)), 60);
    return () => window.clearInterval(id);
  }, [mode]);

  useEffect(
    () => () => {
      rec.current?.abort();
      stopMic();
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [stopMic],
  );

  return { mode, setMode, heard, problem, level, supported, canSpeak, listen, stopListening, stopSpeaking, speak };
}

/** Rings of light that ripple with the sound. */
export function VoiceOrb({ mode, level }: { mode: VoiceMode; level: React.MutableRefObject<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let smooth = 0;
    const size = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const box = el.getBoundingClientRect();
      el.width = Math.round(box.width * ratio);
      el.height = Math.round(box.height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    size();
    window.addEventListener("resize", size);

    const draw = (ms: number) => {
      const t = ms / 1000;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cx = w / 2;
      const cy = h / 2;
      const base = Math.min(w, h) * 0.26;
      const m = modeRef.current;
      // Idle breathes, thinking pulses, listening and speaking follow the sound.
      const target = m === "listening" || m === "speaking" ? level.current : m === "thinking" ? 0.35 + 0.2 * Math.sin(t * 5) : 0.08 + 0.04 * Math.sin(t * 1.4);
      smooth += (target - smooth) * 0.2;
      const amp = calm ? 0.02 : smooth;

      ctx.clearRect(0, 0, w, h);
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * 2.3);
      glow.addColorStop(0, `rgba(18, 214, 240, ${0.35 + amp * 0.4})`);
      glow.addColorStop(0.45, "rgba(0, 161, 214, 0.16)");
      glow.addColorStop(1, "rgba(0, 161, 214, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // The core.
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * (0.95 + amp * 0.15));
      core.addColorStop(0, "rgba(190, 245, 255, 0.95)");
      core.addColorStop(0.35, "rgba(18, 214, 240, 0.75)");
      core.addColorStop(1, "rgba(0, 110, 180, 0.35)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, base * (0.92 + amp * 0.12), 0, Math.PI * 2);
      ctx.fill();

      // The rings.
      for (let ring = 0; ring < 5; ring++) {
        const radius = base * (1.02 + ring * 0.075);
        const wobble = base * (0.02 + amp * (0.1 + ring * 0.035));
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const a = (i / 180) * Math.PI * 2;
          const wave = Math.sin(a * (5 + ring) + t * (1.4 + ring * 0.35)) + 0.6 * Math.sin(a * (9 + ring * 2) - t * (2.1 + ring * 0.3));
          const r = radius + wobble * wave;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.lineWidth = 1.6 - ring * 0.12;
        ctx.strokeStyle = `rgba(${60 + ring * 15}, ${200 - ring * 12}, 255, ${0.9 - ring * 0.13})`;
        ctx.shadowColor = "rgba(18, 214, 240, 0.9)";
        ctx.shadowBlur = 10 - ring;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [level]);

  return <canvas aria-hidden className="nma-orb" ref={canvas} />;
}
