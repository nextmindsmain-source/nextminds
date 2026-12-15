// The working half of the dashboard: the five task cards, My Day, meetings and task lists.
import {
  ArrowRight,
  ArrowsClockwise,
  BookmarkSimple,
  CalendarBlank,
  CalendarCheck,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  Hourglass,
  Plus,
  Trash,
  Warning,
  type Icon,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";

import { type Task, type TimeCategory, useAdminData } from "./data";
import { localDay, taskBookmark, useBookmarks, useStored } from "./prefs";
import { type TaskFilter, taskFilters } from "./task-filters";
import { useToast } from "./ui";

const shift = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return localDay(d);
};
const dayLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-CA", { weekday: "short", day: "numeric", month: "short" });
const duration = (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`);

const categories: Record<TimeCategory, string> = { work: "Work", side: "Side projects", social: "Social", rest: "Rest" };

function Kpi({
  title,
  icon: Glyph,
  value,
  note,
  show,
  link,
  tone = "",
  children,
}: {
  title: string;
  icon: Icon;
  value: number;
  note: string;
  show: TaskFilter;
  link: string;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <section className={`nma-kpi ${tone}`}>
      <header>
        <small>{title}</small>
        <span>
          <Glyph aria-hidden size={18} />
        </span>
      </header>
      <b>{value}</b>
      <p>{note}</p>
      <div className="nma-kpi__viz">{children}</div>
      <Link className="nma-kpi__link" search={{ show }} to="/admin/tasks">
        {link} <ArrowRight size={14} />
      </Link>
    </section>
  );
}

/** Seven little columns; empty days show as a flat line. */
function Spark({ values, label }: { values: number[]; label: string }) {
  const top = Math.max(1, ...values);
  return (
    <div aria-label={label} className="nma-spark" role="img">
      {values.map((v, i) => (
        <i className={v ? "" : "is-empty"} key={i} style={v ? { height: `${Math.max(18, (v / top) * 100)}%` } : undefined} />
      ))}
    </div>
  );
}

function Cards() {
  const { tasks } = useAdminData();
  const today = localDay();
  const due = useMemo(() => {
    const pick = (f: TaskFilter) => tasks.filter(taskFilters[f].match);
    return { today: pick("today"), week: pick("week"), overdue: pick("overdue"), doing: pick("doing"), waiting: pick("waiting") };
  }, [tasks]);

  const weekTasks = tasks.filter((t) => t.due_date && t.due_date >= today && t.due_date <= shift(today, 6));
  const percent = weekTasks.length ? Math.round((weekTasks.filter((t) => t.status === "done").length / weekTasks.length) * 100) : 0;
  const perDay = Array.from({ length: 7 }, (_, i) => due.week.filter((t) => t.due_date === shift(today, i)).length);
  // Overdue tasks grouped by how late they are: oldest on the left.
  const lateness = [30, 14, 7, 3, 0].map((min, i, all) => {
    const max = i === 0 ? Infinity : all[i - 1]!;
    return due.overdue.filter((t) => {
      const days = Math.round((Date.parse(today) - Date.parse(t.due_date!)) / 86400000);
      return days > min && days <= max;
    }).length;
  });
  const started = due.doing.filter((t) => t.status === "in_progress").length;
  const blocked = due.doing.length - started;

  return (
    <div className="nma-kpis">
      <Kpi icon={CalendarCheck} link="View today" note="On your plate today" show="today" title="Due today" tone="is-hero" value={due.today.length}>
        <div className="nma-ring" style={{ ["--p" as string]: percent }}>
          <i />
          <span>
            <b>{percent}%</b>
            <small>of this week&rsquo;s {weekTasks.length} done</small>
          </span>
        </div>
      </Kpi>
      <Kpi icon={CalendarBlank} link="View this week" note="Due in the next 7 days" show="week" title="This week" value={due.week.length}>
        <Spark label={`Tasks due on each of the next 7 days: ${perDay.join(", ")}`} values={perDay} />
      </Kpi>
      <Kpi icon={Warning} link="Clear overdue" note="Past their due date" show="overdue" title="Overdue" tone="is-late" value={due.overdue.length}>
        <Spark label={`Overdue tasks from oldest to newest: ${lateness.join(", ")}`} values={lateness} />
      </Kpi>
      <Kpi icon={CheckCircle} link="Finish them" note="Started or blocked" show="doing" title="Close out" value={due.doing.length}>
        <div className="nma-split-bar">
          <i style={{ flexGrow: started }} />
          <i style={{ flexGrow: blocked }} />
          {due.doing.length === 0 ? <i className="is-empty" /> : null}
        </div>
        <p className="nma-legend">
          <span>Started {started}</span>
          <span>Blocked {blocked}</span>
        </p>
      </Kpi>
      <Kpi icon={Hourglass} link="Chase up" note="Blocked on someone else" show="waiting" title="Waiting" value={due.waiting.length}>
        <Spark label={`${due.waiting.length} blocked tasks`} values={[0, 0, 0, 0, 0, 0, due.waiting.length]} />
      </Kpi>
    </div>
  );
}

function LogTime({ day, done }: { day: string; done: () => void }) {
  const { tasks, logTime } = useAdminData();
  const toast = useToast();
  const [minutes, setMinutes] = useState("30");
  const [category, setCategory] = useState<TimeCategory>("work");
  const [task, setTask] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = Math.round(Number(minutes));
    if (!(n > 0 && n <= 1440)) return toast("Enter between 1 and 1440 minutes.", "err");
    try {
      await logTime({ day, category, minutes: n, task_id: task || null, note: tasks.find((t) => t.id === task)?.title ?? "" });
      toast("Time logged.");
      done();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not log time.", "err");
    }
  };
  return (
    <form className="nma-logtime" onSubmit={submit}>
      <input aria-label="Minutes" max="1440" min="1" onChange={(e) => setMinutes(e.target.value)} type="number" value={minutes} />
      <select aria-label="Category" onChange={(e) => setCategory(e.target.value as TimeCategory)} value={category}>
        {Object.entries(categories).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <select aria-label="Task" onChange={(e) => setTask(e.target.value)} value={task}>
        <option value="">No task</option>
        {tasks.map((t) => (
          <option key={t.id} value={t.id}>
            {t.title}
          </option>
        ))}
      </select>
      <button className="nma-btn nma-btn--primary" type="submit">
        Save
      </button>
    </form>
  );
}

function MyDay({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  const { entries, tasks, projects, entriesReady } = useAdminData();
  const [logging, setLogging] = useState(false);
  const today = localDay();
  const todays = entries.filter((e) => e.day === day);
  const total = todays.reduce((n, e) => n + e.minutes, 0);
  const week = entries.filter((e) => e.day > shift(today, -7) && e.day <= today).reduce((n, e) => n + e.minutes, 0);
  const byCategory = (Object.keys(categories) as TimeCategory[]).map((id) => ({
    id,
    minutes: todays.filter((e) => e.category === id).reduce((n, e) => n + e.minutes, 0),
  }));
  // Group by the task's tag (used as the client or project name).
  const groups = new Map<string, number>();
  for (const e of todays) {
    const task = tasks.find((t) => t.id === e.task_id);
    const name = projects.find((p) => p.id === task?.project_id)?.name || task?.tag || "Unassigned";
    groups.set(name, (groups.get(name) ?? 0) + e.minutes);
  }
  const ranked = [...groups].sort((a, b) => b[1] - a[1]);
  const top = ranked[0]?.[1] ?? 1;

  return (
    <section className="nma-card nma-day">
      <header className="nma-panelhead">
        <span className="nma-panelhead__icon">
          <Clock aria-hidden size={22} />
        </span>
        <div>
          <h2>My Day</h2>
          <p>Tracked time from task timers and manual entries</p>
        </div>
        <div className="nma-daynav">
          <button aria-label="Previous day" className="nma-iconbtn" onClick={() => setDay(shift(day, -1))} type="button">
            <CaretLeft size={16} />
          </button>
          <span>{day === today ? `Today · ${dayLabel(day)}` : dayLabel(day)}</span>
          <button aria-label="Next day" className="nma-iconbtn" disabled={day >= today} onClick={() => setDay(shift(day, 1))} type="button">
            <CaretRight size={16} />
          </button>
        </div>
      </header>

      {!entriesReady ? (
        <p className="nma-empty">Time tracking isn&rsquo;t set up yet. Run app/supabase/insights-analytics.sql in Supabase.</p>
      ) : (
        <div className="nma-day__cols">
          <div>
            <small className="nma-caps">Tracked</small>
            <b className="nma-day__total">{duration(total)}</b>
            <p className="nma-muted">
              across {ranked.length} {ranked.length === 1 ? "project" : "projects"}
            </p>
            <div className="nma-split-bar nma-split-bar--tall">
              {byCategory.map((c) => (c.minutes ? <i className={`is-${c.id}`} key={c.id} style={{ flexGrow: c.minutes }} /> : null))}
              {total === 0 ? <i className="is-empty" /> : null}
            </div>
            <ul className="nma-keys">
              {byCategory.map((c) => (
                <li key={c.id}>
                  <i className={`is-${c.id}`} />
                  <span>{categories[c.id]}</span>
                  <small>
                    {duration(c.minutes)} · {total ? Math.round((c.minutes / total) * 100) : 0}%
                  </small>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <small className="nma-caps">By project</small>
            {ranked.length === 0 ? <p className="nma-empty">No time on this day.</p> : null}
            <ul className="nma-bars">
              {ranked.slice(0, 6).map(([name, minutes]) => (
                <li key={name}>
                  <span>{name}</span>
                  <i>
                    <b style={{ width: `${(minutes / top) * 100}%` }} />
                  </i>
                  <small>{duration(minutes)}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {todays.length ? (
        <details className="nma-day__details">
          <summary>
            Details · {todays.length} {todays.length === 1 ? "entry" : "entries"}
          </summary>
          <ul>
            {todays.map((e) => (
              <li key={e.id}>
                <span>{e.note || categories[e.category]}</span>
                <small>{duration(e.minutes)}</small>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <footer className="nma-day__foot">
        <span>
          <Clock aria-hidden size={18} /> Logged in the last 7 days <b>{duration(week)}</b>
        </span>
        <div className="nma-row-actions">
          <button className="nma-btn nma-btn--primary" disabled={!entriesReady} onClick={() => setLogging((v) => !v)} type="button">
            <Plus size={16} weight="bold" /> Log time
          </button>
          <Link className="nma-btn" to="/admin/insights">
            Open timesheet
          </Link>
        </div>
      </footer>
      {logging ? <LogTime day={day} done={() => setLogging(false)} /> : null}
    </section>
  );
}

type Meeting = { id: string; day: string; time: string; title: string; with: string };
const NO_MEETINGS: Meeting[] = [];

function Meetings({ day }: { day: string }) {
  const [meetings, setMeetings] = useStored<Meeting[]>("nma-meetings", NO_MEETINGS);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ time: "09:00", title: "", with: "" });
  const list = meetings.filter((m) => m.day === day).sort((a, b) => a.time.localeCompare(b.time));
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setMeetings((all) => [...all, { id: crypto.randomUUID(), day, ...form, title: form.title.trim() }]);
    setForm({ ...form, title: "", with: "" });
    setAdding(false);
  };

  return (
    <section className="nma-card">
      <header className="nma-panelhead">
        <span className="nma-panelhead__icon">
          <CalendarBlank aria-hidden size={22} />
        </span>
        <div>
          <h2>
            Meetings <span className="nma-count">{list.length}</span>
          </h2>
          <p>{dayLabel(day)} · saved in this browser</p>
        </div>
        <button aria-label="Add a meeting" className="nma-iconbtn" onClick={() => setAdding((v) => !v)} type="button">
          <Plus size={18} />
        </button>
      </header>
      {adding ? (
        <form className="nma-logtime" onSubmit={add}>
          <input aria-label="Time" onChange={(e) => setForm({ ...form, time: e.target.value })} type="time" value={form.time} />
          <input aria-label="Meeting title" autoFocus onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Meeting title" value={form.title} />
          <input aria-label="With" onChange={(e) => setForm({ ...form, with: e.target.value })} placeholder="With (optional)" value={form.with} />
          <button className="nma-btn nma-btn--primary" type="submit">
            Add
          </button>
        </form>
      ) : null}
      {list.length === 0 ? (
        <p className="nma-empty">No meetings for this day.</p>
      ) : (
        <ul className="nma-meetings">
          {list.map((m) => (
            <li key={m.id}>
              <time>{new Date(`${m.day}T${m.time || "00:00"}`).toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" })}</time>
              <span>
                <b>{m.title}</b>
                {m.with ? <small>with {m.with}</small> : null}
              </span>
              <button aria-label={`Delete ${m.title}`} className="nma-iconbtn" onClick={() => setMeetings((all) => all.filter((x) => x.id !== m.id))} type="button">
                <Trash size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TaskList({ title, sub, tasks, show }: { title: string; sub: string; tasks: Task[]; show: TaskFilter }) {
  const { has, toggle } = useBookmarks();
  return (
    <section className="nma-card">
      <header className="nma-card__head">
        <div>
          <h2>
            {title} <span className="nma-count">{tasks.length}</span>
          </h2>
          <p>{sub}</p>
        </div>
        <Link className="nma-link" search={{ show }} to="/admin/tasks">
          See all <ArrowRight size={14} />
        </Link>
      </header>
      {tasks.length === 0 ? (
        <p className="nma-empty">Nothing here. Nice.</p>
      ) : (
        <ul className="nma-rows">
          {tasks.slice(0, 6).map((t) => (
            <li key={t.id}>
              <Link search={{ id: t.id }} to="/admin/tasks">
                <b>{t.title}</b>
                <small>
                  {[t.tag, t.due_date ? `due ${dayLabel(t.due_date)}` : "", t.status.replace("_", " ")].filter(Boolean).join(" · ")}
                </small>
              </Link>
              <button aria-label={`Bookmark ${t.title}`} aria-pressed={has(`task:${t.id}`)} className="nma-iconbtn" onClick={() => toggle(taskBookmark(t))} type="button">
                <BookmarkSimple size={18} weight={has(`task:${t.id}`) ? "fill" : "regular"} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Workday({ greeting }: { greeting: string }) {
  const { tasks, reload, tasksReady, loading } = useAdminData();
  const toast = useToast();
  const [day, setDay] = useState(() => localDay());
  const today = localDay();
  const priorities = tasks
    .filter((t) => t.status !== "done" && (t.priority === "high" || (t.due_date && t.due_date <= today)))
    .sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9"));
  const closeOut = tasks.filter(taskFilters.doing.match);

  return (
    <>
      <div className="nma-pagehead">
        <div>
          <h1>{greeting}</h1>
          <p>Stay on top of your priorities, close out started work and see what&rsquo;s due.</p>
        </div>
        <div className="nma-pagehead__actions">
          <label className="nma-btn">
            <CalendarBlank size={18} />
            <input aria-label="Day shown" max={today} onChange={(e) => e.target.value && setDay(e.target.value)} type="date" value={day} />
          </label>
          <button className="nma-btn nma-btn--ghost" onClick={() => void reload().then(() => toast("Dashboard refreshed."))} type="button">
            <ArrowsClockwise size={18} /> Refresh
          </button>
        </div>
      </div>

      {!loading && !tasksReady ? (
        <div className="nma-alert" role="alert">
          <b>Tasks aren&rsquo;t set up yet.</b> Run app/supabase/tasks.sql in the Supabase SQL Editor to fill these cards.
        </div>
      ) : null}

      <Cards />

      <div className="nma-home-grid">
        <MyDay day={day} setDay={setDay} />
        <Meetings day={day} />
        <TaskList show="today" sub="High priority or due now" tasks={priorities} title="Your priorities" />
        <TaskList show="doing" sub="Started or blocked. Finish and close them." tasks={closeOut} title="Close out" />
      </div>
    </>
  );
}
