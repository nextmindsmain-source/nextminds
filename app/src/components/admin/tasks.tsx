import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookmarkSimple, CheckSquare, ListChecks, Pause, Play, Plus, SquaresFour, Trash, X } from "@phosphor-icons/react";
import { Fragment, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { type Task, type TaskPriority, type TaskStatus, useAdminData } from "./data";
import { taskBookmark, useBookmarks } from "./prefs";
import { type TaskFilter, taskFilters } from "./task-filters";
import { Confirm, Field, PageHead, useToast } from "./ui";

const columns: { id: TaskStatus; label: string; tone: string }[] = [
  { id: "open", label: "Open", tone: "grey" },
  { id: "in_progress", label: "In progress", tone: "violet" },
  { id: "blocked", label: "Blocked", tone: "red" },
  { id: "done", label: "Done", tone: "green" },
];

const statusText = Object.fromEntries(columns.map((c) => [c.id, c.label])) as Record<TaskStatus, string>;
const priorityText: Record<TaskPriority, string> = { low: "Low", medium: "Medium", high: "High" };

const today = () => new Date().toISOString().slice(0, 10);
const fmtDay = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-CA", { day: "numeric", month: "short" });

function elapsed(t: Task, now: number) {
  const running = t.timer_started_at ? Math.max(0, Math.floor((now - new Date(t.timer_started_at).getTime()) / 1000)) : 0;
  return t.time_seconds + running;
}

function fmtTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h) return `${h}H ${m}M`;
  if (m) return `${m}M`;
  return sec > 0 ? "<1M" : "0M";
}

function Card({
  task,
  now,
  dragging,
  ghost,
  onOpen,
  onToggleTimer,
  onPointerDown,
}: {
  task: Task;
  now: number;
  dragging?: boolean;
  ghost?: boolean;
  onOpen?: () => void;
  onToggleTimer?: () => void;
  onPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const overdue = task.due_date && task.status !== "done" && task.due_date < today();
  const done = task.checklist.filter((c) => c.done).length;
  const running = Boolean(task.timer_started_at);

  return (
    <article
      className={`nma-task ${running ? "is-running" : ""} ${dragging ? "is-dragging" : ""} ${ghost ? "is-ghost" : ""}`}
      data-task={task.id}
      onClick={onOpen}
      onPointerDown={onPointerDown}
    >
      <p className={`nma-task__status nma-task__status--${task.status}`}>
        <i /> {statusText[task.status]}
      </p>
      <h3>{task.title}</h3>
      {task.description ? <p className="nma-task__desc">{task.description}</p> : null}
      <div className="nma-task__chips">
        <span className={`nma-chip nma-chip--${task.priority}`}>{priorityText[task.priority]}</span>
        {task.due_date ? (
          <span className={`nma-chip ${overdue ? "nma-chip--overdue" : "nma-chip--due"}`}>
            {overdue ? "Overdue" : "Due"} {fmtDay(task.due_date)}
          </span>
        ) : null}
        {task.tag ? <span className="nma-chip nma-chip--tag">{task.tag}</span> : null}
      </div>
      <div className="nma-task__foot">
        <span className="nma-task__time">{fmtTime(elapsed(task, now))}</span>
        {task.checklist.length ? (
          <span className="nma-task__check">
            <CheckSquare size={14} /> {done}/{task.checklist.length}
          </span>
        ) : null}
        <button
          aria-label={running ? "Pause timer" : "Start timer"}
          className="nma-task__play"
          onClick={(e) => {
            e.stopPropagation();
            onToggleTimer?.();
          }}
          type="button"
        >
          {running ? <Pause size={16} weight="fill" /> : <Play size={16} weight="fill" />}
        </button>
      </div>
    </article>
  );
}

function TaskModal({ task, startStatus, projectId, onClose }: { task: Task | null; startStatus: TaskStatus; projectId: string; onClose: () => void }) {
  const { createTask, updateTask, deleteTask, tasks, projects, projectsReady } = useAdminData();
  const { has, toggle } = useBookmarks();
  const toast = useToast();
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? startStatus,
    priority: task?.priority ?? ("medium" as TaskPriority),
    due_date: task?.due_date ?? "",
    tag: task?.tag ?? "",
    estimate: task?.estimate_minutes ? String(task.estimate_minutes / 60) : "",
    checklist: task?.checklist ?? [],
    project: task ? (task.project_id ?? "") : projectId,
  });
  const [item, setItem] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const patch = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }));

  const save = async () => {
    if (!form.title.trim()) return toast("Give the task a title.", "err");
    setBusy(true);
    const estimate = Math.max(0, Math.round(Number(form.estimate || 0) * 60));
    const body = {
      ...(estimate || task?.estimate_minutes ? { estimate_minutes: estimate } : {}),
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      due_date: form.due_date || null,
      tag: form.tag.trim(),
      checklist: form.checklist,
      // New cards go to the bottom of their column.
      ...(projectsReady
        ? { project_id: form.project || null, ...(task ? {} : { position: Math.max(0, ...tasks.map((t) => t.position ?? 0)) + 1 }) }
        : {}),
    };
    try {
      if (task) await updateTask(task.id, body);
      else await createTask(body);
      toast(task ? "Task saved." : "Task added.");
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save the task.", "err");
    } finally {
      setBusy(false);
    }
  };

  const addItem = () => {
    if (!item.trim()) return;
    patch({ checklist: [...form.checklist, { text: item.trim(), done: false }] });
    setItem("");
  };

  return (
    <div className="nma-modal" onClick={onClose} role="presentation">
      <div aria-modal="true" className="nma-modal__card nma-modal__card--wide" onClick={(e) => e.stopPropagation()} role="dialog">
        <header className="nma-card__head">
          <div>
            <h2>{task ? "Edit task" : "New task"}</h2>
            <p>Notes, deadline and progress for this website.</p>
          </div>
          <div className="nma-row-actions">
            {task ? (
              <button
                aria-label={has(`task:${task.id}`) ? "Remove bookmark" : "Bookmark task"}
                aria-pressed={has(`task:${task.id}`)}
                className="nma-iconbtn"
                onClick={() => toggle(taskBookmark(task))}
                title={has(`task:${task.id}`) ? "Remove bookmark" : "Bookmark to the header"}
                type="button"
              >
                <BookmarkSimple size={18} weight={has(`task:${task.id}`) ? "fill" : "regular"} />
              </button>
            ) : null}
            <button aria-label="Close" className="nma-iconbtn" onClick={onClose} type="button">
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="nma-stack">
          <Field label="Title">
            <input autoFocus onChange={(e) => patch({ title: e.target.value })} placeholder="What needs doing?" value={form.title} />
          </Field>
          <Field label="Notes">
            <textarea onChange={(e) => patch({ description: e.target.value })} placeholder="Details, links, things to remember" rows={4} value={form.description} />
          </Field>
          <div className="nma-cols nma-cols--2">
            <Field label="Status">
              <select onChange={(e) => patch({ status: e.target.value as TaskStatus })} value={form.status}>
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            {projectsReady ? (
              <Field label="Project">
                <select onChange={(e) => patch({ project: e.target.value })} value={form.project}>
                  <option value="">No project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}
            <Field label="Priority">
              <select onChange={(e) => patch({ priority: e.target.value as TaskPriority })} value={form.priority}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
            <Field label="Due date">
              <input onChange={(e) => patch({ due_date: e.target.value })} type="date" value={form.due_date} />
            </Field>
            <Field label="Tag">
              <input onChange={(e) => patch({ tag: e.target.value })} placeholder="website, content, design…" value={form.tag} />
            </Field>
            <Field hint="Used in the time summary" label="Estimate (hours)">
              <input min="0" onChange={(e) => patch({ estimate: e.target.value })} placeholder="e.g. 1.5" step="0.25" type="number" value={form.estimate} />
            </Field>
          </div>

          <div className="nma-field">
            <span>Checklist</span>
            <ul className="nma-check">
              {form.checklist.map((c, i) => (
                <li key={i}>
                  <label>
                    <input
                      checked={c.done}
                      onChange={() => patch({ checklist: form.checklist.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}
                      type="checkbox"
                    />
                    <span className={c.done ? "is-done" : ""}>{c.text}</span>
                  </label>
                  <button aria-label="Remove item" className="nma-iconbtn" onClick={() => patch({ checklist: form.checklist.filter((_, j) => j !== i) })} type="button">
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="nma-check__add">
              <input
                onChange={(e) => setItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addItem();
                  }
                }}
                placeholder="Add a checklist item and press Enter"
                value={item}
              />
              <button className="nma-btn" onClick={addItem} type="button">
                <Plus size={16} weight="bold" /> Add
              </button>
            </div>
          </div>
        </div>

        <div className="nma-editor__foot">
          {task ? (
            <button className="nma-btn nma-btn--ghost nma-btn--red" onClick={() => setConfirm(true)} type="button">
              <Trash size={16} /> Delete
            </button>
          ) : (
            <span />
          )}
          <div className="nma-row-actions">
            <button className="nma-btn" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="nma-btn nma-btn--primary" disabled={busy} onClick={() => void save()} type="button">
              {busy ? "Saving…" : task ? "Save task" : "Add task"}
            </button>
          </div>
        </div>

        <Confirm
          action="Delete task"
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            if (!task) return;
            void deleteTask(task.id)
              .then(() => {
                toast("Task deleted.");
                onClose();
              })
              .catch((e: unknown) => toast(e instanceof Error ? e.message : "Could not delete.", "err"));
          }}
          open={confirm}
          text="This permanently removes the task and its notes."
          title="Delete this task?"
        />
      </div>
    </div>
  );
}

function Summary({ tasks, now }: { tasks: Task[]; now: number }) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  const logged = tasks.reduce((n, t) => n + elapsed(t, now), 0);
  const estimated = tasks.reduce((n, t) => n + (t.estimate_minutes ?? 0) * 60, 0);
  const inProgress = tasks.filter((t) => t.status === "in_progress").length;
  const blocked = tasks.filter((t) => t.status === "blocked").length;
  const open = tasks.filter((t) => t.status === "open").length;

  const dated = tasks.filter((t) => t.status !== "done" && t.due_date).sort((a, b) => a.due_date!.localeCompare(b.due_date!));
  const next = dated[0];
  let dueText = "No due dates";
  let dueLate = false;
  if (next?.due_date) {
    const days = Math.round((new Date(`${next.due_date}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000);
    dueLate = days < 0;
    dueText = days < 0 ? `${-days} day${days === -1 ? "" : "s"} late` : days === 0 ? "Due today" : `in ${days} day${days === 1 ? "" : "s"}`;
  }

  const bar = (ratio: number) => (
    <span className="nma-tbar">
      <i style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }} />
    </span>
  );

  return (
    <div className="nma-tstats">
      <div>
        <small>Tasks done</small>
        <b>
          {done} / {total}
        </b>
        {bar(total ? done / total : 0)}
      </div>
      <div>
        <small>Time logged</small>
        <b>{fmtTime(logged)}</b>
        {estimated ? (
          <>
            <em>of {fmtTime(estimated)} estimated</em>
            {bar(logged / estimated)}
          </>
        ) : (
          <em>Add estimates to track against</em>
        )}
      </div>
      <div>
        <small>In progress</small>
        <b>{inProgress}</b>
        <em>
          {blocked} blocked · {open} open
        </em>
      </div>
      <div>
        <small>Due</small>
        <b className={dueLate ? "is-late" : ""}>{dueText}</b>
        <em>
          {next?.due_date
            ? new Date(`${next.due_date}T00:00:00`).toLocaleDateString("en-CA", { weekday: "long", day: "numeric", month: "long" })
            : "Nothing scheduled"}
        </em>
      </div>
    </div>
  );
}

/** `projectId` limits the board to one project; "none" shows tasks without one. */
export function TasksPage({ id, show, projectId }: { id?: string; show?: TaskFilter; projectId?: string }) {
  const { tasks: allTasks, tasksReady, loading, updateTask, arrangeTasks, logTime, projects, projectsReady } = useAdminData();
  const project = projects.find((p) => p.id === projectId);
  const tasks = useMemo(() => {
    const scoped = projectId ? allTasks.filter((t) => (t.project_id ?? "none") === projectId) : allTasks;
    return show ? scoped.filter(taskFilters[show].match) : scoped;
  }, [allTasks, show, projectId]);
  // A filtered view hides cards, so reordering there would scramble the hidden ones.
  const canReorder = projectsReady && !show;
  const { has, toggle } = useBookmarks();
  const navigate = useNavigate();
  const toast = useToast();
  const [view, setView] = useState<"board" | "list">("board");
  const [modal, setModal] = useState<{ task: Task | null; status: TaskStatus } | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; index: number } | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; dx: number; dy: number; w: number } | null>(null);
  const justDragged = useRef(false);
  const [now, setNow] = useState(() => Date.now());

  // Remember the chosen view.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("nma-task-view");
      if (saved === "list" || saved === "board") setView(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const chooseView = (v: "board" | "list") => {
    setView(v);
    try {
      localStorage.setItem("nma-task-view", v);
    } catch {
      /* storage unavailable */
    }
  };

  // A link to one task (search, bookmark, dashboard) opens it once the list has loaded.
  useEffect(() => {
    if (!id) return;
    const task = allTasks.find((t) => t.id === id);
    if (task) setModal({ task, status: task.status });
  }, [id, allTasks.length]);

  const closeModal = () => {
    setModal(null);
    if (id) void navigate({ to: "/admin/tasks", search: { show }, replace: true });
  };

  const anyRunning = tasks.some((t) => t.timer_started_at);
  useEffect(() => {
    if (!anyRunning) return;
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [anyRunning]);

  const grouped = useMemo(() => {
    const priorityRank = { high: 0, medium: 1, low: 2 };
    return Object.fromEntries(
      columns.map((c) => [
        c.id,
        tasks
          .filter((t) => t.status === c.id)
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || priorityRank[a.priority] - priorityRank[b.priority] || (a.due_date ?? "9").localeCompare(b.due_date ?? "9")),
      ]),
    ) as Record<TaskStatus, Task[]>;
  }, [tasks]);

  const fail = (e: unknown) => toast(e instanceof Error ? e.message : "Could not update the task.", "err");

  // A finished timer run becomes a Work entry in Insights (ignored quietly if Insights isn't set up).
  const autoLog = (t: Task, at: number) => {
    if (!t.timer_started_at) return;
    const minutes = Math.round((at - new Date(t.timer_started_at).getTime()) / 60000);
    if (minutes < 1) return;
    const d = new Date(at);
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    void logTime({ day, category: "work", minutes: Math.min(minutes, 1440), note: t.title, task_id: t.id }).catch(() => undefined);
  };

  const toggleTimer = (t: Task) => {
    const at = Date.now();
    setNow(at);
    if (t.timer_started_at) {
      autoLog(t, at);
      void updateTask(t.id, { time_seconds: elapsed(t, at), timer_started_at: null }).catch(fail);
    } else {
      void updateTask(t.id, { timer_started_at: new Date(at).toISOString() }).catch(fail);
    }
  };

  // Drop a card into a column, before the card currently at `index`.
  const move = (id: string, status: TaskStatus, index: number) => {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    const patch: Parameters<typeof updateTask>[1] = {};
    if (t.status !== status) patch.status = status;
    // Finishing a task stops its timer and keeps the time.
    if (status === "done" && t.status !== "done" && t.timer_started_at) {
      autoLog(t, Date.now());
      patch.time_seconds = elapsed(t, Date.now());
      patch.timer_started_at = null;
    }
    if (!canReorder) {
      if (patch.status) void updateTask(id, { ...patch, status }).catch(fail);
      return;
    }
    const column = grouped[status].filter((x) => x.id !== id);
    column.splice(index, 0, t);
    const changes = column.flatMap((card, i) => {
      const change = { ...(card.id === id ? patch : {}), ...(card.position === i + 1 ? {} : { position: i + 1 }) };
      return Object.keys(change).length ? [{ id: card.id, patch: change }] : [];
    });
    if (changes.length) void arrangeTasks(changes).catch(fail);
  };

  // Pointer-based drag (mouse, pen and touch): the card lifts, tilts and follows the cursor.
  const startPress = (task: Task, e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY };
    const offset = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, w: rect.width };
    let active = false;
    let target: { status: TaskStatus; index: number } | null = null;

    const colAt = (x: number, y: number) => {
      const col = document.elementsFromPoint(x, y).find((n) => (n as HTMLElement).dataset?.status) as HTMLElement | undefined;
      const status = col?.dataset.status as TaskStatus | undefined;
      if (!col || !status) return null;
      // The position is the number of other cards whose middle is above the pointer.
      const index = [...col.querySelectorAll<HTMLElement>("[data-task]")]
        .filter((card) => card.dataset.task !== task.id)
        .filter((card) => {
          const r = card.getBoundingClientRect();
          return r.top + r.height / 2 < y;
        }).length;
      return { status, index };
    };

    const onMove = (ev: PointerEvent) => {
      if (!active) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 6) return;
        active = true;
        document.body.classList.add("nma-dragging");
      }
      ev.preventDefault();
      target = colAt(ev.clientX, ev.clientY);
      setOver(target);
      setDrag({ id: task.id, x: ev.clientX, y: ev.clientY, ...offset });
    };

    const finish = (ev: PointerEvent, cancelled: boolean) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      document.body.classList.remove("nma-dragging");
      if (active) {
        // Swallow the click that follows a drag so the edit window doesn't open.
        justDragged.current = true;
        window.setTimeout(() => {
          justDragged.current = false;
        }, 0);
        if (!cancelled && target) move(task.id, target.status, target.index);
      }
      setDrag(null);
      setOver(null);
      void ev;
    };
    const onUp = (ev: PointerEvent) => finish(ev, false);
    const onCancel = (ev: PointerEvent) => finish(ev, true);

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  const dragged = drag ? tasks.find((t) => t.id === drag.id) : undefined;

  if (!loading && !tasksReady) {
    return (
      <>
        <PageHead sub="Keep notes and track work on this website." title="Tasks" />
        <div className="nma-card nma-empty nma-empty--big">
          <ListChecks size={44} weight="duotone" />
          <p>
            The tasks table isn&rsquo;t set up yet. In Supabase, open the SQL Editor, run <b>app/supabase/tasks.sql</b>, then reload this page.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="nma-pagehead">
        <div>
          {projectsReady ? (
            <Link className="nma-link nma-back" to="/admin/projects">
              <ArrowLeft size={14} /> Projects
            </Link>
          ) : null}
          <h1>
            {project?.name ?? (projectId === "none" ? "No project" : "All tasks")} <span className="nma-count">{tasks.length}</span>
          </h1>
          <p>
            {view === "list" ? "Click a task to edit it" : canReorder ? "Drag cards to reorder them or change their status" : "Drag a card to another column to change its status"}
          </p>
        </div>
        <div className="nma-pagehead__actions">
          {project ? (
            <button
              aria-label={has(`project:${project.id}`) ? "Remove bookmark" : "Bookmark project"}
              aria-pressed={has(`project:${project.id}`)}
              className="nma-btn"
              onClick={() => toggle({ id: `project:${project.id}`, label: project.name, href: `/admin/projects/${project.id}` })}
              type="button"
            >
              <BookmarkSimple size={16} weight={has(`project:${project.id}`) ? "fill" : "regular"} />
            </button>
          ) : null}
          <div className="nma-seg" role="group">
            <button className={view === "list" ? "is-active" : ""} onClick={() => chooseView("list")} type="button">
              <ListChecks size={16} /> List
            </button>
            <button className={view === "board" ? "is-active" : ""} onClick={() => chooseView("board")} type="button">
              <SquaresFour size={16} /> Board
            </button>
          </div>
          <button className="nma-btn nma-btn--primary" onClick={() => setModal({ task: null, status: "open" })} type="button">
            <Plus size={18} weight="bold" /> New task
          </button>
        </div>
      </div>

      {show ? (
        <p className="nma-filter">
          Showing: <b>{taskFilters[show].label}</b>
          <button className="nma-link" onClick={() => void navigate({ to: "/admin/tasks", search: {} })} type="button">
            Show all tasks
          </button>
        </p>
      ) : null}

      <Summary now={now} tasks={tasks} />

      {view === "board" ? (
        <div className="nma-board">
          {columns.map((c) => (
            <section className={`nma-col ${over?.status === c.id && dragged ? "is-over" : ""}`} data-status={c.id} key={c.id}>
              <header className="nma-col__head">
                <span className={`nma-dot nma-dot--${c.tone}`} />
                <b>{c.label}</b>
                <small>{grouped[c.id].length}</small>
              </header>
              <div className="nma-col__body">
                {grouped[c.id].map((t) => {
                  // Marks where the card will land, counted without the card being dragged.
                  const others = drag ? grouped[c.id].filter((x) => x.id !== drag.id) : [];
                  const before = canReorder && over?.status === c.id && others[over.index]?.id === t.id;
                  return (
                    <Fragment key={t.id}>
                      {before ? <div className="nma-drop" /> : null}
                      <Card
                        dragging={drag?.id === t.id}
                        now={now}
                        onOpen={() => {
                          if (!justDragged.current) setModal({ task: t, status: t.status });
                        }}
                        onPointerDown={(e) => startPress(t, e)}
                        onToggleTimer={() => toggleTimer(t)}
                        task={t}
                      />
                    </Fragment>
                  );
                })}
                {canReorder && drag && over?.status === c.id && over.index >= grouped[c.id].filter((x) => x.id !== drag.id).length ? (
                  <div className="nma-drop" />
                ) : null}
                <button className="nma-col__add" onClick={() => setModal({ task: null, status: c.id })} type="button">
                  <Plus size={16} /> Add
                </button>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="nma-card">
          {tasks.length === 0 ? (
            <p className="nma-empty">No tasks yet. Click New task to add your first one.</p>
          ) : (
            <ul className="nma-tasklist">
              {columns.flatMap((c) => grouped[c.id]).map((t) => {
                const overdue = t.due_date && t.status !== "done" && t.due_date < today();
                return (
                  <li key={t.id}>
                    <button onClick={() => setModal({ task: t, status: t.status })} type="button">
                      <span className={`nma-dot nma-dot--${columns.find((c) => c.id === t.status)?.tone}`} />
                      <span className="nma-list__main">
                        <b className={t.status === "done" ? "is-done" : ""}>{t.title}</b>
                        {t.description ? <small>{t.description}</small> : null}
                      </span>
                      <span className={`nma-chip nma-chip--${t.priority}`}>{priorityText[t.priority]}</span>
                      {t.due_date ? <span className={`nma-chip ${overdue ? "nma-chip--overdue" : "nma-chip--due"}`}>{fmtDay(t.due_date)}</span> : null}
                      {t.tag ? <span className="nma-chip nma-chip--tag">{t.tag}</span> : null}
                      <span className="nma-task__time">{fmtTime(elapsed(t, now))}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {drag && dragged ? (
        <div className="nma-ghost" style={{ width: drag.w, transform: `translate(${drag.x - drag.dx}px, ${drag.y - drag.dy}px) rotate(-2.5deg)` }}>
          <Card ghost now={now} task={dragged} />
        </div>
      ) : null}

      {modal ? (
        <TaskModal
          key={modal.task?.id ?? `new-${modal.status}`}
          onClose={closeModal}
          projectId={project?.id ?? ""}
          startStatus={modal.status}
          task={modal.task}
        />
      ) : null}
    </>
  );
}
