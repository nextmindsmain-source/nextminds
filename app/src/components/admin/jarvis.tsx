// JARVIS: your own assistant, running on OpenRouter's free models.
import { ArrowUp, BookmarkSimple, Microphone, Plus, Robot, SpeakerHigh, SpeakerSlash, Stop } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { type FreeModel, jarvisChat, jarvisModels, jarvisStatus } from "@/lib/api/jarvis.functions";
import { supabase } from "@/lib/supabase";

import { useAdminData } from "./data";
import { localDay, useBookmarks, useStored } from "./prefs";
import { VoiceOrb, useVoice } from "./voice";

type Message = { role: "user" | "assistant"; content: string; model?: string };
const EMPTY: Message[] = [];
const AUTO = "openrouter/free";

const ideas = ["What should I work on first today?", "Draft a reply to my newest enquiry", "Give me five blog ideas for NEXTMINDS", "Plan my week from my open tasks"];

export function JarvisPage() {
  const { tasks, enquiries, demo } = useAdminData();
  const [messages, setMessages] = useStored<Message[]>("nma-jarvis-chat", EMPTY);
  const [model, setModel] = useStored("nma-jarvis-model", AUTO);
  const [share, setShare] = useStored("nma-jarvis-context", false);
  const [models, setModels] = useState<FreeModel[]>([]);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const [voiceOn, setVoiceOn] = useStored("nma-jarvis-voice", true);
  const sendRef = useRef<(t: string) => Promise<string | undefined>>(async () => undefined);
  const voice = useVoice({
    onFinal: (said) => {
      void sendRef.current(said).then((reply) => (reply && voiceOn ? voice.speak(reply) : voice.setMode("idle")));
    },
  });
  const { has, toggle } = useBookmarks();

  useEffect(() => {
    void jarvisStatus().then((s) => setConfigured(s.configured));
    void jarvisModels()
      .then(setModels)
      .catch(() => setError("Couldn't load the list of free models. “Auto” still works."));
  }, []);

  useEffect(() => {
    // Braces matter: newer browsers return a promise from scrollIntoView.
    void end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, busy]);

  const context = () => {
    const open = tasks
      .filter((t) => t.status !== "done")
      .slice(0, 30)
      .map((t) => `- ${t.title} [${t.status}, ${t.priority}${t.due_date ? `, due ${t.due_date}` : ""}]`)
      .join("\n");
    const latest = enquiries
      .slice(0, 5)
      .map((q) => `- ${q.name} (${q.service ?? "general"}, ${q.status}): ${q.message.slice(0, 200)}`)
      .join("\n");
    return `\n\nOpen tasks:\n${open || "none"}\n\nLatest website enquiries:\n${latest || "none"}`.slice(0, 3400);
  };

  const send = async (content: string): Promise<string | undefined> => {
    if (!content.trim() || busy) return undefined;
    const history = [...messages, { role: "user" as const, content: content.trim() }];
    setMessages(history);
    setText("");
    setError("");
    setBusy(true);
    try {
      const token = demo ? "demo" : ((await supabase().auth.getSession()).data.session?.access_token ?? "");
      const system = `You are JARVIS, the personal assistant for the NEXTMINDS team. Today is ${localDay()}. Be concise, practical and honest; say when you don't know.${share ? context() : ""}`;
      const res = await jarvisChat({
        data: { token, model, system, messages: history.slice(-20).map(({ role, content: c }) => ({ role, content: c })) },
      });
      setMessages([...history, { role: "assistant", content: res.reply, model: res.model }]);
      return res.reply;
    } catch (e) {
      setError(e instanceof Error ? e.message : "JARVIS could not answer.");
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  sendRef.current = send;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(text);
  };

  return (
    <div className="nma-jarvis">
      <div className="nma-pagehead">
        <div>
          <h1>JARVIS</h1>
          <p>Your assistant, running on OpenRouter&rsquo;s free models{models.length ? ` (${models.length} available)` : ""}.</p>
        </div>
        <div className="nma-pagehead__actions">
          <select aria-label="Model" className="nma-btn" onChange={(e) => setModel(e.target.value)} value={model}>
            <option value={AUTO}>Auto (any free model)</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <button
            aria-pressed={has("page:/admin/jarvis")}
            className="nma-btn"
            onClick={() => toggle({ id: "page:/admin/jarvis", label: "JARVIS", href: "/admin/jarvis" })}
            type="button"
          >
            <BookmarkSimple size={18} weight={has("page:/admin/jarvis") ? "fill" : "regular"} />
          </button>
          <button className="nma-btn" disabled={!messages.length || busy} onClick={() => setMessages([])} type="button">
            <Plus size={18} /> New chat
          </button>
        </div>
      </div>

      {configured === false ? (
        <div className="nma-card nma-setup">
          <h2>One step before JARVIS can answer</h2>
          <ol>
            <li>
              Create a free key at{" "}
              <a href="https://openrouter.ai/keys" rel="noreferrer" target="_blank">
                openrouter.ai/keys
              </a>
              .
            </li>
            <li>
              In the <code>app</code> folder, create a file named <code>.env</code> containing <code>OPENROUTER_API_KEY=your-key</code>. Git ignores this file.
            </li>
            <li>Restart the site. On a published site, add the same name as a secret on your host.</li>
          </ol>
        </div>
      ) : null}

      <div className="nma-card nma-voice">
        <VoiceOrb level={voice.level} mode={busy && voice.mode === "idle" ? "thinking" : voice.mode} />
        <p aria-live="polite" className="nma-voice__status">
          {voice.mode === "listening"
            ? voice.heard || "Listening…"
            : voice.mode === "thinking" || busy
              ? "Thinking…"
              : voice.mode === "speaking"
                ? "Speaking…"
                : voice.problem || (voice.supported ? "Press Talk and speak to JARVIS." : "Voice input needs Chrome, Edge or Safari. You can still type below.")}
        </p>
        <div className="nma-voice__buttons">
          {voice.mode === "listening" ? (
            <button className="nma-btn nma-btn--primary" onClick={voice.stopListening} type="button">
              <Stop size={18} weight="fill" /> Stop
            </button>
          ) : voice.mode === "speaking" ? (
            <button className="nma-btn nma-btn--primary" onClick={voice.stopSpeaking} type="button">
              <Stop size={18} weight="fill" /> Stop speaking
            </button>
          ) : (
            <button className="nma-btn nma-btn--primary" disabled={busy || !voice.supported} onClick={() => void voice.listen()} type="button">
              <Microphone size={18} weight="fill" /> Talk
            </button>
          )}
          <button
            aria-pressed={voiceOn}
            className="nma-btn"
            disabled={!voice.canSpeak}
            onClick={() => {
              if (voiceOn) voice.stopSpeaking();
              setVoiceOn(!voiceOn);
            }}
            type="button"
          >
            {voiceOn ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />} Voice {voiceOn ? "on" : "off"}
          </button>
        </div>
      </div>

      <div className="nma-card nma-chat">
        <div aria-live="polite" className="nma-chat__log">
          {messages.length === 0 ? (
            <div className="nma-chat__empty">
              <Robot size={48} weight="duotone" />
              <h2>How can I help?</h2>
              <div>
                {ideas.map((idea) => (
                  <button className="nma-btn" disabled={busy} key={idea} onClick={() => void send(idea)} type="button">
                    {idea}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              <div className={`nma-msg nma-msg--${m.role}`} key={i}>
                <p>{m.content}</p>
                {m.model ? <small>{m.model}</small> : null}
              </div>
            ))
          )}
          {busy ? <div className="nma-msg nma-msg--assistant nma-msg--busy">Thinking…</div> : null}
          <div ref={end} />
        </div>
        {error ? (
          <p className="nma-formerror" role="alert">
            {error}
          </p>
        ) : null}
        <form className="nma-chat__form" onSubmit={submit}>
          <textarea
            aria-label="Message JARVIS"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(text);
              }
            }}
            placeholder="Ask JARVIS anything…"
            rows={2}
            value={text}
          />
          <button aria-label="Send" className="nma-btn nma-btn--primary" disabled={busy || !text.trim()} type="submit">
            <ArrowUp size={18} weight="bold" />
          </button>
        </form>
        <label className="nma-chat__share">
          <input checked={share} onChange={(e) => setShare(e.target.checked)} type="checkbox" />
          Let JARVIS see my open tasks and latest enquiries (sent to the model provider; free models may keep or train on messages)
        </label>
      </div>
    </div>
  );
}
