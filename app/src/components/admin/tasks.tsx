import { Link, useNavigate } from "@tanstack/react-router";
import { Archive, ArrowLeft, BookmarkSimple, CaretLeft, CaretRight, CheckSquare, CalendarBlank, ListChecks, Pause, PencilSimple, Play, Plus, SquaresFour, Trash, X } from "@phosphor-icons/react";
import { Fragment, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { type Project, type Task, type TaskPriority, type TaskStatus, useAdminData } from "./data";
import { localDay, taskBookmark, useBookmarks } from "./prefs";
import { ProjectModal } from "./projects";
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

const today = () => localDay();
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

type View = "board" | "list" | "calendar";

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
            <div className="nma-row-actions">
              <button className="nma-btn nma-btn--ghost nma-btn--red" onClick={() => setConfirm(true)} type="button">
                <Trash size={16} /> Delete
              </button>
              {projectsReady ? (
                <button
                  className="nma-btn nma-btn--ghost"
                  onClick={() =>
                    void updateTask(task.id, { archived: !task.archived, timer_started_at: null, time_seconds: elapsed(task, Date.now()) })
                      .then(() => {
                        toast(task.archived ? "Task restored." : "Task archived.");
                        onClose();
                      })
                      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Could not archive the task.", "err"))
                  }
                  type="button"
                >
                  <Archive size={16} /> {task.archived ? "Restore" : "Archive"}
                </button>
              ) : null}
            </div>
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

function Ring({ percent }: { percent: number }) {
  return (
    <div aria-label={`${percent}% done`} className="nma-ring" role="img">
      <svg viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="15.9155" />
        {percent ? <circle className="is-value" cx="18" cy="18" r="15.9155" strokeDasharray={`${percent} 100`} /> : null}
      </svg>
      <b>{percent}%</b>
    </div>
  );
}

function ProjectHero({ project, tasks, onEdit }: { project: Project; tasks: Task[]; onEdit: () => void }) {
  const { has, toggle } = useBookmarks();
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const count = (s: TaskStatus) => tasks.filter((t) => t.status === s).length;
  // The project's own due date, or else the earliest unfinished task.
  const due = project.due_date || tasks.filter((t) => t.status !== "done" && t.due_date).map((t) => t.due_date!).sort()[0];
  const finished = total > 0 && done === total;
  const days = due ? Math.round((new Date(`${due}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000) : null;
  const late = days !== null && days < 0 && !finished;
  const dueText =
    days === null ? "No due date" : finished ? "Completed" : days < 0 ? `${-days} day${days === -1 ? "" : "s"} late` : days === 0 ? "Due today" : `in ${days} day${days === 1 ? "" : "s"}`;
  const marked = has(`project:${project.id}`);

  return (
    <section className="nma-hero">
      <header>
        <Ring percent={percent} />
        <div className="nma-hero__text">
          <p className="nma-hero__tag">
            <span className={`nma-dot nma-dot--${project.color}`} /> {project.category || "Project"}
          </p>
          <h1>{project.name}</h1>
          <p>
            {project.due_date ? (
              <>
                <span className={late ? "is-late" : ""}>
                  {late ? "Overdue" : "Due"} {fmtDay(project.due_date)}
                </span>
                {" · "}
              </>
            ) : null}
            {done} / {total} tasks done
          </p>
          {project.description ? <p>{project.description}</p> : null}
          <small>
            Created {project.created_by ? `by ${project.created_by} ` : ""}on {fmtDay(localDay(new Date(project.created_at)))}
          </small>
        </div>
        <div className="nma-hero__actions">
          <button
            aria-label={marked ? "Remove bookmark" : "Bookmark project"}
            aria-pressed={marked}
            className="nma-btn"
            onClick={() => toggle({ id: `project:${project.id}`, label: project.name, href: `/admin/projects/${project.id}` })}
            type="button"
          >
            <BookmarkSimple size={16} weight={marked ? "fill" : "regular"} />
          </button>
          <button className="nma-btn" onClick={onEdit} type="button">
            <PencilSimple size={16} /> Edit
          </button>
        </div>
      </header>
      <div className="nma-hero__stats">
        <div>
          <small>Tasks done</small>
          <b>
            {done} / {total}
          </b>
          <span className="nma-tbar">
            <i style={{ width: `${percent}%` }} />
          </span>
        </div>
        <div>
          <small>In progress</small>
          <b>{count("in_progress")}</b>
          <em>
            {count("blocked")} blocked · {count("open")} open
          </em>
        </div>
        <div>
          <small>Due</small>
          <b className={late ? "is-late" : ""}>{dueText}</b>
          {due ? <em>{new Date(`${due}T00:00:00`).toLocaleDateString("en-CA", { weekday: "long", day: "numeric", month: "long" })}</em> : null}
        </div>
      </div>
    </section>
  );
}

function CalendarView({ tasks, onOpen }: { tasks: Task[]; onOpen: (task: Task) => void }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const lead = (month.getDay() + 6) % 7; // weeks start on Monday
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - lead + 1));
  const undated = tasks.filter((t) => !t.due_date).length;

  return (
    <div className="nma-card nma-cal">
      <header>
        <button aria-label="Previous month" className="nma-iconbtn" onClick={() => shift(-1)} type="button">
          <CaretLeft size={16} />
        </button>
        <b>{month.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}</b>
        <button aria-label="Next month" className="nma-iconbtn" onClick={() => shift(1)} type="button">
          <CaretRight size={16} />
        </button>
        {undated ? <small>{undated} without a due date</small> : null}
      </header>
      <div className="nma-cal__scroll">
        <div className="nma-cal__grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span className="nma-cal__dow" key={d}>
              {d}
            </span>
          ))}
          {cells.map((date) => {
            const day = localDay(date);
            return (
              <div className={`nma-cal__day ${date.getMonth() === month.getMonth() ? "" : "is-out"} ${day === today() ? "is-today" : ""}`} key={day}>
                <time dateTime={day}>{date.getDate()}</time>
                {tasks
                  .filter((t) => t.due_date === day)
                  .map((t) => (
                    <button className={`is-${t.status}`} key={t.id} onClick={() => onOpen(t)} title={t.title} type="button">
                      {t.title}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** `projectId` limits the board to one project; "none" shows tasks without one. */
export function TasksPage({ id, show, projectId }: { id?: string; show?: TaskFilter; projectId?: string }) {
  const { tasks: liveTasks, archivedTasks, tasksReady, loading, updateTask, arrangeTasks, logTime, projects, projectsReady } = useAdminData();
  const project = projects.find((p) => p.id === projectId);
  const [quick, setQuick] = useState<"all" | "overdue" | "week">("all");
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState(false);
  const inScope = (t: Task) => !projectId || (t.project_id ?? "none") === projectId;
  const scoped = useMemo(() => liveTasks.filter(inScope), [liveTasks, projectId]);
  const shelved = archivedTasks.filter(inScope);
  const tasks = useMemo(() => {
    const linked = show ? scoped.filter(taskFilters[show].match) : scoped;
    return quick === "all" ? linked : linked.filter(taskFilters[quick].match);
  }, [scoped, show, quick]);
  // A filtered view hides cards, so reordering there would scramble the hidden ones.
  const canReorder = projectsReady && !show && quick === "all";
  const navigate = useNavigate();
  const toast = useToast();
  const [view, setView] = useState<View>("board");
  const [modal, setModal] = useState<{ task: Task | null; status: TaskStatus } | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; index: number } | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; dx: number; dy: number; w: number } | null>(null);
  const justDragged = useRef(false);
  const [now, setNow] = useState(() => Date.now());

  // Remember the chosen view.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("nma-task-view");
      if (saved === "list" || saved === "board" || saved === "calendar") setView(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const chooseView = (v: View) => {
    setArchived(false);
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
    const task = [...liveTasks, ...archivedTasks].find((t) => t.id === id);
    if (task) setModal({ task, status: task.status });
  }, [id, liveTasks.length]);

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
      {projectsReady ? (
        <Link className="nma-link nma-back" to="/admin/projects">
          <ArrowLeft size={14} /> Projects
        </Link>
      ) : null}

      {project ? (
        <ProjectHero onEdit={() => setEditing(true)} project={project} tasks={scoped} />
      ) : (
        <Summary now={now} tasks={tasks} />
      )}

      <div className="nma-taskhead">
        <h2>
          {project ? "Tasks" : projectId === "none" ? "No project" : "All tasks"}{" "}
          <span className="nma-count">{tasks.length === scoped.length ? tasks.length : `${tasks.length} of ${scoped.length}`}</span>
        </h2>
        <p>
          {archived
            ? "Archived tasks. Open one to restore it."
            : view !== "board"
              ? "Click a task for details and checklist."
              : canReorder
                ? "Drag a card to reorder it or change its status. Click a card for details and checklist."
                : "Drag a card to change its status. Show all tasks to reorder."}
        </p>
      </div>

      {show ? (
        <p className="nma-filter">
          Showing: <b>{taskFilters[show].label}</b>
          <button className="nma-link" onClick={() => void navigate({ to: "/admin/tasks", search: {} })} type="button">
            Show all tasks
          </button>
        </p>
      ) : null}

      <div className="nma-toolbar">
        <div aria-label="Filter tasks" className="nma-seg" role="group">
          {(["all", "overdue", "week"] as const).map((f) => (
            <button className={quick === f ? "is-active" : ""} key={f} onClick={() => setQuick(f)} type="button">
              {f === "all" ? "Everything" : taskFilters[f].label}
              <small>{f === "all" ? scoped.length : scoped.filter(taskFilters[f].match).length}</small>
            </button>
          ))}
        </div>
        <div aria-label="View" className="nma-seg" role="group">
          <button className={!archived && view === "list" ? "is-active" : ""} onClick={() => chooseView("list")} type="button">
            <ListChecks size={16} /> List
          </button>
          <button className={!archived && view === "board" ? "is-active" : ""} onClick={() => chooseView("board")} type="button">
            <SquaresFour size={16} /> Board
          </button>
          <button className={!archived && view === "calendar" ? "is-active" : ""} onClick={() => chooseView("calendar")} type="button">
            <CalendarBlank size={16} /> Calendar
          </button>
        </div>
        {projectsReady ? (
          <button aria-pressed={archived} className={`nma-btn ${archived ? "is-active" : ""}`} onClick={() => setArchived(!archived)} type="button">
            <Archive size={16} /> Archived {shelved.length ? <span className="nma-count">{shelved.length}</span> : null}
          </button>
        ) : null}
        <button className="nma-btn nma-btn--solid" onClick={() => setModal({ task: null, status: "open" })} type="button">
          <Plus size={16} weight="bold" /> New task
        </button>
      </div>

      {archived ? (
        <div className="nma-card">
          {shelved.length === 0 ? (
            <p className="nma-empty">Nothing archived. Open a task and click Archive to tidy it away.</p>
          ) : (
            <ul className="nma-tasklist">
              {shelved.map((t) => (
                <li key={t.id}>
                  <button onClick={() => setModal({ task: t, status: t.status })} type="button">
                    <span className={`nma-dot nma-dot--${columns.find((c) => c.id === t.status)?.tone}`} />
                    <span className="nma-list__main">
                      <b>{t.title}</b>
                      {t.description ? <small>{t.description}</small> : null}
                    </span>
                    <span className="nma-task__time">{fmtTime(elapsed(t, now))}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : view === "calendar" ? (
        <CalendarView onOpen={(t) => setModal({ task: t, status: t.status })} tasks={tasks} />
      ) : view === "board" ? (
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

      {editing && project ? <ProjectModal onClose={() => setEditing(false)} project={project} /> : null}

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
