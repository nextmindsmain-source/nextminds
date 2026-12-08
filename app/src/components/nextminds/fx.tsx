// Small animation toolkit for the homepage. No browser globals are touched during render (SSR safe),
// and every loop stops off screen and respects reduced motion.
import { useEffect, useRef, useState } from "react";
import type { ElementType, PointerEvent, ReactNode } from "react";

import { type Draw, drawDashboard, drawHouse, drawLearning } from "./deck-art";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True once the element has entered the viewport. */
export function useSeen<T extends Element>() {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

/** Headline whose words flip up one after another. `accent` words get the animated gradient. */
export function Kinetic({
  text,
  accent = "",
  as: Tag = "h2",
  className = "nm-display",
}: {
  text: string;
  accent?: string;
  as?: ElementType;
  className?: string;
}) {
  const [ref, seen] = useSeen<HTMLElement>();
  const plain = text.split(" ");
  const words = [...plain, ...(accent ? accent.split(" ") : [])];
  return (
    <Tag className={`${className} nm-kinetic ${seen ? "is-in" : ""}`} ref={ref}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span className="nm-kinetic__mask">
            <span className={i >= plain.length ? "nm-kinetic__w nm-grad" : "nm-kinetic__w"} style={{ transitionDelay: `${i * 70}ms` }}>
              {word}
            </span>
          </span>{" "}
        </span>
      ))}
    </Tag>
  );
}

/** Cursor spotlight. Writes CSS variables directly, no re-renders. */
export const tilt = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  },
};

/** Runs `update` on every frame while `ref` is near the viewport. */
export function useFrame(ref: { current: HTMLElement | null }, update: (el: HTMLElement, time: number) => void) {
  const fn = useRef(update);
  fn.current = update;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const loop = (time: number) => {
      fn.current(el, time);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        if (entry?.isIntersecting) raf = requestAnimationFrame(loop);
      },
      { rootMargin: "25% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

function Canvas({ draw, className }: { draw: Draw; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useRef<boolean | null>(null);
  useFrame(ref, (el, time) => {
    const canvas = el as HTMLCanvasElement;
    still.current ??= reducedMotion();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h, still.current ? 4 : time / 1000);
  });
  return <canvas aria-hidden="true" className={className} ref={ref} />;
}

const noise = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/** A living neural network: drifting nodes, links that form and break, signals travelling along them. */
const drawNeural: Draw = (ctx, w, h, t) => {
  const nodes = Array.from({ length: 54 }, (_, i) => ({
    x: w * (0.06 + 0.88 * noise(i + 1)) + Math.sin(t * (0.3 + noise(i + 9)) + i) * 18,
    y: h * (0.08 + 0.84 * noise(i + 77)) + Math.cos(t * (0.25 + noise(i + 31)) + i) * 18,
  }));
  const reach = Math.min(w, h) * 0.3;
  nodes.forEach((a, i) => {
    nodes.slice(i + 1).forEach((b, j) => {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > reach) return;
      ctx.strokeStyle = `rgba(0, 190, 240, ${0.5 * (1 - d / reach)})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      if ((i * 7 + j) % 13 === 0) {
        const p = (t * 0.6 + noise(i + j)) % 1;
        ctx.fillStyle = "#c9f4ff";
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  });
  nodes.forEach((n, i) => {
    const r = i % 9 === 0 ? 6 + Math.sin(t * 2 + i) * 2 : 2.4;
    ctx.fillStyle = i % 9 === 0 ? "#00d4ff" : "rgba(201, 244, 255, 0.85)";
    ctx.shadowColor = "#00a1d6";
    ctx.shadowBlur = i % 9 === 0 ? 22 : 0;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
};

const NIAGARA = { lat: 43.1, lon: -79.2 };
const places = [
  { lat: 51.5, lon: -0.1 },
  { lat: 14.6, lon: 121 },
  { lat: -23.5, lon: -46.6 },
  { lat: 25.2, lon: 55.3 },
];

/** A rotating dotted globe that keeps swinging back to Niagara, with arcs reaching out from it. */
const drawGlobe: Draw = (ctx, w, h, t) => {
  const r = Math.min(w, h) * 0.38;
  const spin = (-NIAGARA.lon * Math.PI) / 180 + Math.sin(t * 0.25) * 0.9;
  const lean = 0.45;
  const project = (x: number, y: number, z: number) => {
    const x1 = x * Math.cos(spin) + z * Math.sin(spin);
    const z1 = -x * Math.sin(spin) + z * Math.cos(spin);
    const y2 = y * Math.cos(lean) - z1 * Math.sin(lean);
    const z2 = y * Math.sin(lean) + z1 * Math.cos(lean);
    return { x: w / 2 + x1 * r, y: h / 2 - y2 * r, z: z2 };
  };
  const vec = ({ lat, lon }: { lat: number; lon: number }) => {
    const a = (lat * Math.PI) / 180;
    const o = (lon * Math.PI) / 180;
    return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)] as const;
  };

  for (let i = 0; i < 900; i++) {
    const y = 1 - (2 * (i + 0.5)) / 900;
    const ring = Math.sqrt(1 - y * y);
    const angle = i * 2.399963;
    const p = project(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    ctx.fillStyle = `rgba(110, 205, 240, ${p.z > 0 ? 0.25 + p.z * 0.65 : 0.09})`;
    ctx.fillRect(p.x, p.y, 1.8, 1.8);
  }

  const home = vec(NIAGARA);
  places.forEach((place, k) => {
    const end = vec(place);
    ctx.beginPath();
    let travelling: { x: number; y: number; z: number } | null = null;
    const head = (t * 0.35 + k * 0.25) % 1;
    for (let s = 0; s <= 48; s++) {
      const u = s / 48;
      const v = home.map((c, i) => c * (1 - u) + end[i]! * u);
      const len = Math.hypot(v[0]!, v[1]!, v[2]!);
      const lift = (1 + Math.sin(u * Math.PI) * 0.32) / len;
      const p = project(v[0]! * lift, v[1]! * lift, v[2]! * lift);
      if (s === 0 || p.z < -0.15) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
      if (Math.abs(u - head) < 1 / 96) travelling = p;
    }
    ctx.strokeStyle = "rgba(0, 190, 240, 0.65)";
    ctx.stroke();
    const dot = travelling as { x: number; y: number; z: number } | null;
    if (dot && dot.z > -0.15) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const pin = project(...home);
  if (pin.z > 0) {
    const pulse = (t * 0.8) % 1;
    ctx.strokeStyle = `rgba(0, 212, 255, ${1 - pulse})`;
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, 6 + pulse * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#00d4ff";
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#eaf4f8";
    ctx.font = "600 15px Outfit, sans-serif";
    ctx.fillText("Niagara, Ontario", pin.x + 14, pin.y - 12);
  }
};

export const NeuralField = () => <Canvas className="nm-canvas" draw={drawNeural} />;
export const Dashboard = () => <Canvas className="nm-canvas" draw={drawDashboard} />;
export const LearningPath = () => <Canvas className="nm-canvas" draw={drawLearning} />;
export const PropertyShoot = () => <Canvas className="nm-canvas" draw={drawHouse} />;
export const Globe = () => <Canvas className="nm-canvas" draw={drawGlobe} />;

/** Counts up to a year once it scrolls into view. */
export function CountUp({ to }: { to: number }) {
  const [ref, seen] = useSeen<HTMLSpanElement>();
  useEffect(() => {
    const el = ref.current;
    if (!el || !seen || reducedMotion()) return;
    let raf = 0;
    let start = 0;
    const step = (time: number) => {
      start ||= time;
      const p = Math.min(1, (time - start) / 1600);
      el.textContent = String(Math.round(to - 60 * Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, ref]);
  return <span ref={ref}>{to}</span>;
}

export function Band({ words }: { words: string[] }) {
  const row: ReactNode = words.map((word) => (
    <span key={word}>
      {word}
      <i />
    </span>
  ));
  return (
    <div className="nm-band">
      <div>{row}</div>
      <div>{row}</div>
    </div>
  );
}
