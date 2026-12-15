import { useNavigate } from "@tanstack/react-router";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { EditorContent, type Editor, type JSONContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  CaretDown,
  Code,
  DownloadSimple,
  FileText,
  ListBullets,
  ListNumbers,
  MagnifyingGlass,
  Minus,
  Plus,
  Quotes,
  Table as TableIcon,
  TextB,
  TextItalic,
  TextStrikethrough,
  TextUnderline,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { supabase } from "@/lib/supabase";

import { useAdminData } from "./data";
import { Confirm, useToast } from "./ui";

type DocMeta = { id: string; title: string; updated_at: string };
type Doc = DocMeta & { content: JSONContent | string; fresh?: boolean };

const EMPTY: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

const demoDoc = (): Doc => ({
  id: "demo-doc",
  title: "Weekly planning",
  updated_at: new Date().toISOString(),
  content: {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "This week" }] },
      { type: "paragraph", content: [{ type: "text", text: "Press Import to bring in a Word or Excel file, or " }, { type: "text", marks: [{ type: "bold" }], text: "start typing" }, { type: "text", text: "." }] },
      {
        type: "table",
        content: [
          { type: "tableRow", content: ["Task", "Owner", "Status"].map((t) => ({ type: "tableHeader", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] })) },
          { type: "tableRow", content: ["Launch page", "Cyryl", "In progress"].map((t) => ({ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] })) },
        ],
      },
      { type: "paragraph" },
    ],
  },
});

const when = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { day: "numeric", month: "short" });

function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      code: e.isActive("codeBlock"),
      table: e.isActive("table"),
      block: e.isActive("heading", { level: 1 }) ? "1" : e.isActive("heading", { level: 2 }) ? "2" : e.isActive("heading", { level: 3 }) ? "3" : "0",
    }),
  });
  const run = () => editor.chain().focus();
  const btn = (label: string, active: boolean, onClick: () => void, icon: React.ReactNode) => (
    <button aria-label={label} aria-pressed={active} className={active ? "is-active" : ""} onClick={onClick} onMouseDown={(e) => e.preventDefault()} title={label} type="button">
      {icon}
    </button>
  );

  return (
    <div className="nma-doc__tools">
      <div className="nma-doc__bar" role="toolbar" aria-label="Formatting">
        <select
          aria-label="Text style"
          onChange={(e) => {
            const v = e.target.value;
            if (v === "0") run().setParagraph().run();
            else run().setHeading({ level: Number(v) as 1 | 2 | 3 }).run();
          }}
          value={s.block}
        >
          <option value="0">Text</option>
          <option value="1">Heading 1</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
        </select>
        {btn("Bold", s.bold, () => run().toggleBold().run(), <TextB size={16} weight="bold" />)}
        {btn("Italic", s.italic, () => run().toggleItalic().run(), <TextItalic size={16} />)}
        {btn("Underline", s.underline, () => run().toggleUnderline().run(), <TextUnderline size={16} />)}
        {btn("Strikethrough", s.strike, () => run().toggleStrike().run(), <TextStrikethrough size={16} />)}
        <i />
        {btn("Bulleted list", s.bullet, () => run().toggleBulletList().run(), <ListBullets size={16} />)}
        {btn("Numbered list", s.ordered, () => run().toggleOrderedList().run(), <ListNumbers size={16} />)}
        {btn("Quote", s.quote, () => run().toggleBlockquote().run(), <Quotes size={16} />)}
        {btn("Code block", s.code, () => run().toggleCodeBlock().run(), <Code size={16} />)}
        {btn("Divider", false, () => run().setHorizontalRule().run(), <Minus size={16} />)}
        <i />
        {btn("Insert table", s.table, () => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), <TableIcon size={16} />)}
      </div>
      {s.table ? (
        <div className="nma-doc__bar" role="toolbar" aria-label="Table">
          <button onClick={() => run().addRowAfter().run()} onMouseDown={(e) => e.preventDefault()} type="button">
            + Row
          </button>
          <button onClick={() => run().addColumnAfter().run()} onMouseDown={(e) => e.preventDefault()} type="button">
            + Column
          </button>
          <button onClick={() => run().deleteRow().run()} onMouseDown={(e) => e.preventDefault()} type="button">
            Delete row
          </button>
          <button onClick={() => run().deleteColumn().run()} onMouseDown={(e) => e.preventDefault()} type="button">
            Delete column
          </button>
          <button onClick={() => run().toggleHeaderRow().run()} onMouseDown={(e) => e.preventDefault()} type="button">
            Header row
          </button>
          <button onClick={() => run().deleteTable().run()} onMouseDown={(e) => e.preventDefault()} type="button">
            Delete table
          </button>
        </div>
      ) : null}
    </div>
  );
}

function DocEditor({ doc, onSave, onExport }: { doc: Doc; onSave: (title: string, content: JSONContent) => Promise<void>; onExport: (kind: "docx" | "xlsx" | "csv", title: string, content: JSONContent) => void }) {
  const [title, setTitle] = useState(doc.title);
  const [state, setState] = useState<"saved" | "saving" | "error">("saved");
  const [menu, setMenu] = useState(false);
  const timer = useRef<number>(0);
  const latest = useRef({ title: doc.title, content: undefined as JSONContent | undefined });

  const flush = useCallback(async () => {
    if (!latest.current.content) return;
    setState("saving");
    try {
      await onSave(latest.current.title, latest.current.content);
      setState("saved");
    } catch {
      setState("error");
    }
  }, [onSave]);

  const queue = useCallback(() => {
    setState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 800);
  }, [flush]);

  const editor = useEditor({
    extensions: [StarterKit, Table.configure({ resizable: true }), TableRow, TableHeader, TableCell],
    content: doc.content,
    immediatelyRender: false,
    editorProps: { attributes: { class: "nma-doc__page", "aria-label": "Document" } },
    onCreate: ({ editor: e }) => {
      latest.current.content = e.getJSON();
      // An imported file is saved straight away.
      if (doc.fresh) void flush();
    },
    onUpdate: ({ editor: e }) => {
      latest.current.content = e.getJSON();
      queue();
    },
  });

  // Save what is pending if the page is left.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (latest.current.content) void onSave(latest.current.title, latest.current.content).catch(() => undefined);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  if (!editor) return <p className="nma-empty">Loading editor…</p>;
  const current = () => editor.getJSON();

  return (
    <div className="nma-doc">
      <header className="nma-doc__head">
        <input
          aria-label="Title"
          className="nma-doc__title"
          maxLength={200}
          onChange={(e) => {
            setTitle(e.target.value);
            latest.current.title = e.target.value;
            queue();
          }}
          placeholder="Untitled"
          value={title}
        />
        <div className="nma-doc__actions">
          <small className={`nma-doc__state is-${state}`}>{state === "saving" ? "Saving…" : state === "error" ? "Not saved" : "Saved"}</small>
          <div className="nma-doc__menu">
            <button className="nma-btn" onClick={() => setMenu(!menu)} type="button">
              <DownloadSimple size={16} /> Export <CaretDown size={12} />
            </button>
            {menu ? (
              <div className="nma-doc__drop" onMouseLeave={() => setMenu(false)}>
                {(
                  [
                    ["docx", "Word document (.docx)"],
                    ["xlsx", "Excel workbook (.xlsx)"],
                    ["csv", "CSV, first table (.csv)"],
                  ] as const
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    onClick={() => {
                      setMenu(false);
                      onExport(kind, latest.current.title, current());
                    }}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </header>
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

export function DocsPage({ id }: { id?: string }) {
  const { demo, email } = useAdminData();
  const navigate = useNavigate();
  const toast = useToast();
  const [list, setList] = useState<DocMeta[]>([]);
  const [ready, setReady] = useState(demo);
  const [loading, setLoading] = useState(!demo);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [query, setQuery] = useState("");
  const [doomed, setDoomed] = useState<DocMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const demoStore = useRef<Doc[]>(demo ? [demoDoc()] : []);
  const picker = useRef<HTMLInputElement>(null);

  const open = (docId?: string) => void navigate({ to: "/admin/docs", search: { id: docId }, replace: true });

  // The list of docs.
  useEffect(() => {
    if (demo) {
      setList(demoStore.current.map(({ id: i, title, updated_at }) => ({ id: i, title, updated_at })));
      return;
    }
    void supabase()
      .from("docs")
      .select("id,title,updated_at")
      .order("updated_at", { ascending: false })
      .then(({ data, error }) => {
        setReady(!error);
        setList((data as DocMeta[] | null) ?? []);
        setLoading(false);
      });
  }, [demo]);

  // The open doc.
  useEffect(() => {
    if (!id) return setDoc(null);
    if (demo) return setDoc(demoStore.current.find((d) => d.id === id) ?? null);
    let alive = true;
    void supabase()
      .from("docs")
      .select("id,title,content,updated_at")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => alive && setDoc((data as Doc | null) ?? null));
    return () => {
      alive = false;
    };
  }, [id, demo]);

  const touch = (docId: string, title: string) => setList((l) => [{ id: docId, title, updated_at: new Date().toISOString() }, ...l.filter((d) => d.id !== docId)]);

  const save = useCallback(
    async (title: string, content: JSONContent) => {
      if (!id) return;
      const now = new Date().toISOString();
      if (demo) {
        demoStore.current = demoStore.current.map((d) => (d.id === id ? { ...d, title, content, updated_at: now } : d));
      } else {
        const { error } = await supabase().from("docs").update({ title: title.trim() || "Untitled", content, updated_at: now }).eq("id", id);
        if (error) {
          toast(error.message, "err");
          throw new Error(error.message);
        }
      }
      touch(id, title.trim() || "Untitled");
    },
    [id, demo, toast],
  );

  const create = async (title = "Untitled", content: JSONContent | string = EMPTY, fresh = false) => {
    const now = new Date().toISOString();
    let row: DocMeta;
    if (demo) {
      row = { id: `doc-${Date.now()}`, title, updated_at: now };
      demoStore.current = [{ ...row, content }, ...demoStore.current];
    } else {
      const { data, error } = await supabase().from("docs").insert({ title: title.slice(0, 200), created_by: email }).select("id,title,updated_at").single();
      if (error) throw new Error(error.message);
      row = data as DocMeta;
    }
    setList((l) => [row, ...l]);
    // Open the new doc straight away, with its content in hand.
    setDoc({ ...row, content, fresh });
    void navigate({ to: "/admin/docs", search: { id: row.id }, replace: true });
  };

  const importOne = async (file: File) => {
    setBusy(true);
    try {
      const { importFile } = await import("./doc-files");
      const out = await importFile(file);
      await create(out.title, out.html, true);
      toast(out.note ?? "File imported.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not import that file.", "err");
    } finally {
      setBusy(false);
    }
  };

  const exportOne = (kind: "docx" | "xlsx" | "csv", title: string, content: JSONContent) => {
    void import("./doc-files")
      .then((m) => (kind === "docx" ? m.exportDocx(title, content) : kind === "xlsx" ? m.exportXlsx(title, content) : m.exportCsv(title, content)))
      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Could not export.", "err"));
  };

  const remove = async (target: DocMeta) => {
    if (!demo) {
      const { error } = await supabase().from("docs").delete().eq("id", target.id);
      if (error) return toast(error.message, "err");
    }
    demoStore.current = demoStore.current.filter((d) => d.id !== target.id);
    setList((l) => l.filter((d) => d.id !== target.id));
    if (id === target.id) open(undefined);
    toast("Doc deleted.");
  };

  const shown = useMemo(() => list.filter((d) => d.title.toLowerCase().includes(query.trim().toLowerCase())), [list, query]);

  if (!loading && !ready) {
    return (
      <>
        <div className="nma-pagehead">
          <div>
            <h1>Docs</h1>
            <p>Write, import and export Word and Excel files.</p>
          </div>
        </div>
        <div className="nma-card nma-empty">
          <p>
            Docs aren&rsquo;t set up yet. In Supabase, open the SQL Editor, run <b>app/supabase/docs.sql</b>, then reload this page.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="nma-pagehead">
        <div>
          <h1>
            Docs <span className="nma-count">{list.length}</span>
          </h1>
          <p>Write pages and tables, or import and export Word, Excel and CSV files.</p>
        </div>
        <div className="nma-pagehead__actions">
          <input
            accept=".docx,.xlsx,.csv,.tsv,.txt"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void importOne(file);
            }}
            ref={picker}
            type="file"
          />
          <button className="nma-btn" disabled={busy} onClick={() => picker.current?.click()} type="button">
            <UploadSimple size={16} /> {busy ? "Importing…" : "Import"}
          </button>
          <button
            className="nma-btn nma-btn--primary"
            onClick={() => void create().catch((e: unknown) => toast(e instanceof Error ? e.message : "Could not create the doc.", "err"))}
            type="button"
          >
            <Plus size={18} weight="bold" /> New doc
          </button>
        </div>
      </div>

      <div className="nma-docs">
        <aside className="nma-docs__list">
          <label className="nma-docs__search">
            <MagnifyingGlass aria-hidden size={15} />
            <input aria-label="Search docs" onChange={(e) => setQuery(e.target.value)} placeholder="Search docs" value={query} />
          </label>
          <ul>
            {shown.map((d) => (
              <li className={d.id === id ? "is-active" : ""} key={d.id}>
                <button onClick={() => open(d.id)} type="button">
                  <FileText aria-hidden size={16} />
                  <span>{d.title || "Untitled"}</span>
                  <small>{when(d.updated_at)}</small>
                </button>
                <button aria-label={`Delete ${d.title}`} className="nma-docs__del" onClick={() => setDoomed(d)} type="button">
                  <Trash size={14} />
                </button>
              </li>
            ))}
          </ul>
          {shown.length === 0 && !loading ? <p className="nma-empty">{list.length ? "No docs match." : "No docs yet."}</p> : null}
        </aside>

        <section className="nma-docs__main">
          {doc ? (
            <DocEditor doc={doc} key={doc.id} onExport={exportOne} onSave={save} />
          ) : (
            <div className="nma-card nma-empty nma-empty--big">
              <FileText size={44} weight="duotone" />
              <p>Pick a doc, create a new one, or import a Word, Excel or CSV file.</p>
            </div>
          )}
        </section>
      </div>

      <Confirm
        action="Delete doc"
        onCancel={() => setDoomed(null)}
        onConfirm={() => {
          const target = doomed;
          setDoomed(null);
          if (target) void remove(target);
        }}
        open={Boolean(doomed)}
        text="This permanently removes the doc."
        title={`Delete ${doomed?.title || "this doc"}?`}
      />
    </>
  );
}
