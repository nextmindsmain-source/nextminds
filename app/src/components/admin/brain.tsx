import { ArrowSquareOut, FilePlus, FolderOpen, MagnifyingGlass, Plugs } from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useStored } from "./prefs";
import { useToast } from "./ui";

// The Brain is an Obsidian vault: a folder of Markdown notes on this computer.
// The browser reads and writes it directly (File System Access API), so nothing is uploaded.

type Dir = FileSystemDirectoryHandle & {
  values(): AsyncIterable<FileSystemHandle>;
  queryPermission?(o: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(o: { mode: "readwrite" }): Promise<PermissionState>;
};
type Note = { path: string; name: string; handle: FileSystemFileHandle };

const DEFAULT_VAULT = "NextMinds Brain";
const MAX_NOTES = 3000;

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("nma-brain", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
const kv = async <T,>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const req = run(db.transaction("kv", mode).objectStore("kv"));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

async function walk(dir: Dir, prefix: string, out: Note[], depth = 0): Promise<void> {
  for await (const entry of dir.values()) {
    if (out.length >= MAX_NOTES || entry.name.startsWith(".")) continue;
    if (entry.kind === "directory" && depth < 6) await walk(entry as Dir, `${prefix}${entry.name}/`, out, depth + 1);
    else if (entry.kind === "file" && entry.name.toLowerCase().endsWith(".md")) {
      out.push({ path: `${prefix}${entry.name}`, name: entry.name.replace(/\.md$/i, ""), handle: entry as FileSystemFileHandle });
    }
  }
}

const linksIn = (text: string) => [...new Set([...text.matchAll(/\[\[([^\]|#]+)/g)].map((m) => m[1]!.trim()))];

export function BrainPage() {
  const toast = useToast();
  const [vaultName, setVaultName] = useStored<string>("nma-brain-vault", DEFAULT_VAULT);
  const [supported, setSupported] = useState(true);
  useEffect(() => setSupported("showDirectoryPicker" in window), []);
  const [dir, setDir] = useState<Dir | null>(null);
  const [needsAccess, setNeedsAccess] = useState<Dir | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [active, setActive] = useState<Note | null>(null);
  const [draft, setDraft] = useState("");
  const [state, setState] = useState<"saved" | "saving" | "error">("saved");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState("");
  const timer = useRef<number>(0);

  const load = useCallback(async (handle: Dir) => {
    const found: Note[] = [];
    await walk(handle, "", found);
    found.sort((a, b) => a.path.localeCompare(b.path));
    setNotes(found);
    setDir(handle);
    setNeedsAccess(null);
    // Read every note once so search and backlinks work.
    const map: Record<string, string> = {};
    await Promise.all(found.map(async (n) => (map[n.path] = (await (await n.handle.getFile()).text()).slice(0, 300_000))));
    setTexts(map);
  }, []);

  // Reconnect to the folder chosen last time.
  useEffect(() => {
    if (!supported) return;
    void kv<Dir | undefined>("readonly", (s) => s.get("vault")).then(async (handle) => {
      if (!handle) return;
      if ((await handle.queryPermission?.({ mode: "readwrite" })) === "granted") await load(handle);
      else setNeedsAccess(handle);
    });
  }, [supported, load]);

  const choose = async () => {
    try {
      const handle = (await (window as unknown as { showDirectoryPicker: (o: object) => Promise<Dir> }).showDirectoryPicker({ mode: "readwrite", id: "nma-brain" })) as Dir;
      await kv("readwrite", (s) => s.put(handle, "vault"));
      setVaultName(handle.name);
      setActive(null);
      await load(handle);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) toast("Could not open that folder.", "err");
    }
  };

  const reconnect = async () => {
    if (!needsAccess) return;
    if ((await needsAccess.requestPermission?.({ mode: "readwrite" })) === "granted") await load(needsAccess);
  };

  const disconnect = async () => {
    await kv("readwrite", (s) => s.delete("vault"));
    setDir(null);
    setNotes([]);
    setTexts({});
    setActive(null);
  };

  const select = (note: Note) => {
    window.clearTimeout(timer.current);
    setActive(note);
    setDraft(texts[note.path] ?? "");
    setState("saved");
  };

  const write = useCallback(
    async (note: Note, text: string) => {
      setState("saving");
      try {
        const out = await note.handle.createWritable();
        await out.write(text);
        await out.close();
        setTexts((t) => ({ ...t, [note.path]: text }));
        setState("saved");
      } catch {
        setState("error");
        toast("Could not save the note.", "err");
      }
    },
    [toast],
  );

  const edit = (text: string) => {
    setDraft(text);
    if (!active) return;
    setState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void write(active, text), 800);
  };

  const create = async () => {
    const title = creating.trim().replace(/[\\/:*?"<>|#^[\]]+/g, "-");
    if (!dir || !title) return;
    if (notes.some((n) => n.path.toLowerCase() === `${title}.md`.toLowerCase())) return toast("A note with that name already exists.", "err");
    try {
      const handle = await dir.getFileHandle(`${title}.md`, { create: true });
      const note: Note = { path: `${title}.md`, name: title, handle };
      await write(note, `# ${title}\n\n`);
      setNotes((l) => [...l, note].sort((a, b) => a.path.localeCompare(b.path)));
      setCreating("");
      setActive(note);
      setDraft(`# ${title}\n\n`);
    } catch {
      toast("Could not create the note.", "err");
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? notes.filter((n) => n.path.toLowerCase().includes(q) || (texts[n.path] ?? "").toLowerCase().includes(q)) : notes;
  }, [notes, texts, query]);

  const byName = useMemo(() => new Map(notes.map((n) => [n.name.toLowerCase(), n])), [notes]);
  const outgoing = active ? linksIn(draft) : [];
  const incoming = active ? notes.filter((n) => n.path !== active.path && (texts[n.path] ?? "").toLowerCase().includes(`[[${active.name.toLowerCase()}`)) : [];

  return (
    <>
      <div className="nma-pagehead">
        <div>
          <h1>
            Brain <span className="nma-count">{notes.length}</span>
          </h1>
          <p>Your notes live in an Obsidian vault on this computer. Nothing is uploaded.</p>
        </div>
        <div className="nma-pagehead__actions">
          <a className="nma-btn" href={`obsidian://open?vault=${encodeURIComponent(vaultName)}`}>
            <ArrowSquareOut size={16} /> Open in Obsidian
          </a>
          {dir ? (
            <button className="nma-btn" onClick={() => void disconnect()} type="button">
              <Plugs size={16} /> Disconnect
            </button>
          ) : null}
        </div>
      </div>

      {!supported ? (
        <div className="nma-card nma-empty">
          <p>Reading a vault folder needs Chrome or Edge. You can still use Open in Obsidian.</p>
        </div>
      ) : !dir ? (
        <div className="nma-card nma-empty nma-empty--big">
          <FolderOpen size={44} weight="duotone" />
          <p>
            Connect your Obsidian vault folder to read and write notes here. The folder is usually <b>Documents / {DEFAULT_VAULT}</b>.
          </p>
          {needsAccess ? (
            <button className="nma-btn nma-btn--primary" onClick={() => void reconnect()} type="button">
              Reconnect to {needsAccess.name}
            </button>
          ) : null}
          <button className={`nma-btn ${needsAccess ? "" : "nma-btn--primary"}`} onClick={() => void choose()} type="button">
            Choose vault folder
          </button>
        </div>
      ) : (
        <div className="nma-docs nma-brain">
          <aside className="nma-docs__list">
            <label className="nma-docs__search">
              <MagnifyingGlass aria-hidden size={15} />
              <input aria-label="Search notes" onChange={(e) => setQuery(e.target.value)} placeholder="Search notes" value={query} />
            </label>
            <form
              className="nma-brain__new"
              onSubmit={(e) => {
                e.preventDefault();
                void create();
              }}
            >
              <input aria-label="New note name" onChange={(e) => setCreating(e.target.value)} placeholder="New note name" value={creating} />
              <button aria-label="Create note" className="nma-iconbtn" disabled={!creating.trim()} type="submit">
                <FilePlus size={18} />
              </button>
            </form>
            <ul>
              {shown.map((n) => (
                <li className={active?.path === n.path ? "is-active" : ""} key={n.path}>
                  <button onClick={() => select(n)} type="button">
                    <span>{n.name}</span>
                    {n.path.includes("/") ? <small>{n.path.slice(0, n.path.lastIndexOf("/"))}</small> : null}
                  </button>
                </li>
              ))}
            </ul>
            {shown.length === 0 ? <p className="nma-empty">{notes.length ? "No notes match." : "This vault has no notes yet."}</p> : null}
          </aside>

          <section className="nma-docs__main">
            {active ? (
              <div className="nma-doc">
                <header className="nma-doc__head">
                  <h2 className="nma-brain__name">{active.name}</h2>
                  <small className={`nma-doc__state is-${state}`}>{state === "saving" ? "Saving…" : state === "error" ? "Not saved" : "Saved"}</small>
                </header>
                <textarea aria-label="Note text" className="nma-brain__text" onBlur={() => timer.current && (window.clearTimeout(timer.current), void write(active, draft))} onChange={(e) => edit(e.target.value)} spellCheck value={draft} />
                <div className="nma-brain__links">
                  <div>
                    <b>Links in this note</b>
                    {outgoing.length ? (
                      <ul>
                        {outgoing.map((name) => {
                          const target = byName.get(name.toLowerCase());
                          return (
                            <li key={name}>
                              {target ? (
                                <button className="nma-link" onClick={() => select(target)} type="button">
                                  {name}
                                </button>
                              ) : (
                                <span title="No note with this name yet">{name} (missing)</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p>None yet. Write [[Note name]] to link notes.</p>
                    )}
                  </div>
                  <div>
                    <b>Linked from</b>
                    {incoming.length ? (
                      <ul>
                        {incoming.map((n) => (
                          <li key={n.path}>
                            <button className="nma-link" onClick={() => select(n)} type="button">
                              {n.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No other note links here.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="nma-card nma-empty nma-empty--big">
                <p>Pick a note on the left, or create one.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
