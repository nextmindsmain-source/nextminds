// Top bar of the admin: search, quick actions, health monitor, theme and the bookmark strip.
import {
  ArrowSquareOut,
  Bell,
  BookmarkSimple,
  CaretDown,
  CaretRight,
  Plus,
  SidebarSimple,
  CheckCircle,
  Circle,
  Gear,
  List,
  MagnifyingGlass,
  Moon,
  NotePencil,
  Pulse,
  SignOut,
  Sun,
  X,
} from "@phosphor-icons/react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { jarvisStatus } from "@/lib/api/jarvis.functions";
import { supabase } from "@/lib/supabase";

import { usePlatform } from "@/platform/context";
import { PLink } from "@/platform/plink";
import { NAV, breadcrumbFor } from "@/platform/modules";
import { useNotifications } from "@/platform/pages/admin-pages";

import { signOut, useAdminData } from "./data";
import { googleToken } from "./google";
import { useBookmarks, useStored, useTheme } from "./prefs";
import { initials } from "./ui";

/** Every menu page by path, plus pages that have no menu entry of their own. */
export const pageNames: Record<string, string> = {
  ...Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.to, i.label] as const))),
  "/admin/tasks": "All tasks",
};

/** A button with a panel that closes on outside click or Escape. */
function Popover({ label, className = "", button, children }: { label: string; className?: string; button: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className={`nma-pop ${className}`} ref={ref}>
      <button aria-expanded={open} aria-label={label} className="nma-pop__btn" onClick={() => setOpen((v) => !v)} title={label} type="button">
        {button}
      </button>
      {open ? <div className="nma-pop__panel">{children(() => setOpen(false))}</div> : null}
    </div>
  );
}

// ── Search ──────────────────────────────────────────────────────────────────
type Kind = "All" | "Pages" | "Tasks" | "Enquiries" | "Posts";
type Hit = { key: string; kind: Exclude<Kind, "All">; label: string; sub: string; href: string };

function Search() {
  const { tasks, projects, enquiries, posts } = useAdminData();
  const { has, can, isPlatformAdmin } = usePlatform();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("All");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", away);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", away);
    };
  }, []);

  const hits = useMemo(() => {
    const all: Hit[] = [
      ...NAV.flatMap((g) => g.items.filter((i) => (i.platformOnly ? isPlatformAdmin : has(i.module) && can(`${i.module}.view`))).map((i) => ({ key: i.to, kind: "Pages" as const, label: i.label, sub: g.label, href: i.to }))),
      ...projects.map((p) => ({ key: p.id, kind: "Pages" as const, label: p.name, sub: "Project", href: `/admin/projects/${p.id}` })),
      ...tasks.map((t) => ({ key: t.id, kind: "Tasks" as const, label: t.title, sub: `Task · ${t.status.replace("_", " ")}`, href: `/admin/tasks?id=${t.id}` })),
      ...enquiries.map((q) => ({ key: q.id, kind: "Enquiries" as const, label: q.name, sub: `Enquiry · ${q.service ?? q.email}`, href: `/admin/enquiries?id=${q.id}` })),
      ...posts.map((p) => ({ key: p.id, kind: "Posts" as const, label: p.title, sub: `Post · ${p.status}`, href: `/admin/posts?id=${p.id}` })),
    ];
    const q = query.trim().toLowerCase();
    return all.filter((h) => (kind === "All" || h.kind === kind) && (!q || `${h.label} ${h.sub}`.toLowerCase().includes(q))).slice(0, 8);
  }, [tasks, projects, enquiries, posts, query, kind, has, can, isPlatformAdmin]);

  const go = (hit: Hit) => {
    setOpen(false);
    setQuery("");
    input.current?.blur();
    void navigate({ href: hit.href });
  };

  return (
    <div className="nma-search" ref={box}>
      <label className="nma-search__kind">
        <select aria-label="Search in" onChange={(e) => setKind(e.target.value as Kind)} value={kind}>
          {(["All", "Pages", "Tasks", "Enquiries", "Posts"] as Kind[]).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <CaretDown aria-hidden size={12} />
      </label>
      <MagnifyingGlass aria-hidden size={16} />
      <input
        aria-label="Search"
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, hits.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && hits[active]) go(hits[active]);
          else if (e.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
        placeholder="Search pages, tasks and enquiries"
        ref={input}
        value={query}
      />
      <kbd>⌘K</kbd>
      {open ? (
        <ul className="nma-search__results">
          {hits.map((h, i) => (
            <li key={h.key}>
              <button className={i === active ? "is-active" : ""} onClick={() => go(h)} onMouseEnter={() => setActive(i)} type="button">
                <b>{h.label}</b>
                <small>{h.sub}</small>
              </button>
            </li>
          ))}
          {hits.length === 0 ? <li className="nma-empty">Nothing matches.</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

// ── Health monitor ──────────────────────────────────────────────────────────
type Check = { name: string; state: "ok" | "warn" | "down"; detail: string };

async function timed(name: string, run: () => Promise<Omit<Check, "name">>): Promise<Check> {
  const start = performance.now();
  try {
    const result = await run();
    return { name, ...result, detail: result.state === "ok" ? `${result.detail} · ${Math.round(performance.now() - start)} ms` : result.detail };
  } catch (e) {
    return { name, state: "down", detail: e instanceof Error ? e.message : "Not reachable" };
  }
}

function runChecks(demo: boolean) {
  const table = (name: string, label: string) =>
    timed(label, async () => {
      if (demo) return { state: "warn", detail: "Sample data, not checked" };
      const { error } = await supabase().from(name).select("id", { head: true, count: "exact" });
      return error ? { state: "down", detail: error.message || "Query failed" } : { state: "ok", detail: "Responding" };
    });
  return Promise.all([
    timed("Website", async () => {
      const res = await fetch("/", { cache: "no-store" });
      return res.ok ? { state: "ok", detail: "Online" } : { state: "down", detail: `Error ${res.status}` };
    }),
    table("enquiries", "Enquiries database"),
    table("tasks", "Tasks table"),
    table("time_entries", "Time tracking table"),
    timed("JARVIS (OpenRouter key)", async () => {
      const { configured } = await jarvisStatus();
      return configured ? { state: "ok", detail: "Key set" } : { state: "warn", detail: "No API key yet" };
    }),
    timed("Google (SEO page)", async () => (googleToken() ? { state: "ok", detail: "Connected" } : { state: "warn", detail: "Not connected" })),
  ]);
}

function HealthPanel({ checks, onRun }: { checks: Check[] | null; onRun: () => void }) {
  useEffect(onRun, [onRun]);
  return (
    <>
      <header className="nma-pop__head">
        <b>Health monitor</b>
        <button className="nma-link" onClick={onRun} type="button">
          Run again
        </button>
      </header>
      {checks ? (
        <ul className="nma-health">
          {checks.map((c) => (
            <li key={c.name}>
              <i className={`is-${c.state}`} />
              <span>
                <b>{c.name}</b>
                <small>{c.detail}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="nma-empty">Checking…</p>
      )}
    </>
  );
}

function Health() {
  const { demo, error } = useAdminData();
  const [checks, setChecks] = useState<Check[] | null>(null);
  const run = useMemo(
    () => () => {
      setChecks(null);
      void runChecks(demo).then(setChecks);
    },
    [demo],
  );
  const state = checks?.some((c) => c.state === "down") || error ? "down" : "ok";
  return (
    <Popover
      button={
        <>
          <i className={`nma-health__dot is-${state}`} />
          <Pulse size={17} />
        </>
      }
      className="nma-pop--health"
      label="Health monitor"
    >
      {() => <HealthPanel checks={checks} onRun={run} />}
    </Popover>
  );
}

// ── Notes ──────────────────────────────────────────────────────
function Notes() {
  const [notes, setNotes] = useStored("nma-notes", "");
  return (
    <Popover button={<NotePencil size={17} />} label="Quick notes">
      {() => (
        <>
          <header className="nma-pop__head">
            <b>Quick notes</b>
            <small>Saved in this browser</small>
          </header>
          <textarea autoFocus onChange={(e) => setNotes(e.target.value)} placeholder="Jot something down…" rows={8} value={notes} />
        </>
      )}
    </Popover>
  );
}

// ── Bookmarks ───────────────────────────────────────────────────────────────
function BookmarkStrip() {
  const { tasks } = useAdminData();
  const { bookmarks, has, toggle, remove } = useBookmarks();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname.replace(/\/$/, "") || "/" });
  const page = pageNames[path];
  const done = (taskId?: string) => tasks.find((t) => t.id === taskId)?.status === "done";
  const activeCount = bookmarks.filter((b) => !done(b.taskId)).length;

  return (
    <div className="nma-marks">
      <span className="nma-marks__count">
        Active {activeCount}/{bookmarks.length}
      </span>
      {page ? (
        <button
          aria-pressed={has(`page:${path}`)}
          className="nma-marks__add"
          onClick={() => toggle({ id: `page:${path}`, label: page, href: path })}
          title={has(`page:${path}`) ? "Remove this page from bookmarks" : "Bookmark this page"}
          type="button"
        >
          <BookmarkSimple size={16} weight={has(`page:${path}`) ? "fill" : "regular"} />
        </button>
      ) : null}
      <ul>
        {bookmarks.map((b) => (
          <li className={done(b.taskId) ? "is-done" : ""} key={b.id}>
            <button onClick={() => void navigate({ href: b.href })} title={b.label} type="button">
              {done(b.taskId) ? <CheckCircle size={16} weight="fill" /> : <Circle size={16} />}
              <span>{b.label}</span>
            </button>
            <button aria-label={`Remove bookmark ${b.label}`} className="nma-marks__x" onClick={() => remove(b.id)} type="button">
              <X size={13} />
            </button>
          </li>
        ))}
        {bookmarks.length === 0 ? <li className="nma-marks__hint">Bookmark a page or a task and it stays here.</li> : null}
      </ul>
    </div>
  );
}

// ── Create menu ─────────────────────────────────────────────────────────────
const CREATE: { label: string; to: string; module: string }[] = [
  { label: "Contact", to: "/admin/m/crm/contacts?new=1", module: "crm" },
  { label: "Lead", to: "/admin/m/crm/leads?new=1", module: "crm" },
  { label: "Task", to: "/admin/tasks", module: "tasks" },
  { label: "Appointment", to: "/admin/m/appointments/appointments?new=1", module: "appointments" },
  { label: "Calendar event", to: "/admin/m/calendar/events?new=1", module: "calendar" },
  { label: "Blog post", to: "/admin/m/content/articles?new=1", module: "content" },
  { label: "Product", to: "/admin/m/ecommerce/products?new=1", module: "ecommerce" },
];

function CreateMenu() {
  const { has, can } = usePlatform();
  const items = CREATE.filter((c) => has(c.module) && can(c.module === "tasks" ? "tasks.view" : `${c.module}.create`));
  if (!items.length) return null;
  return (
    <Popover
      button={
        <>
          <Plus size={16} weight="bold" />
          <span className="nmp-hide-sm">Create</span>
        </>
      }
      className="nmp-create"
      label="Create"
    >
      {(close) => (
        <div className="nma-menu">
          {items.map((c) => (
            <PLink key={c.label} onClick={close} to={c.to}>
              <Plus size={14} /> {c.label}
            </PLink>
          ))}
        </div>
      )}
    </Popover>
  );
}

function Bells() {
  const { notes, unread, markRead } = useNotifications();
  const { can } = usePlatform();
  if (!can("notifications.view")) return null;
  return (
    <Popover
      button={
        <>
          <Bell size={17} />
          {unread > 0 ? <b className="nmp-bell">{unread > 9 ? "9+" : unread}</b> : null}
        </>
      }
      className="nmp-bells"
      label={unread ? `Notifications, ${unread} unread` : "Notifications"}
    >
      {(close) => (
        <>
          <header className="nma-pop__head">
            <b>Notifications</b>
            {unread ? (
              <button className="nma-link" onClick={() => void markRead(notes.filter((n) => !n.read_at).map((n) => n.id))} type="button">
                Mark all read
              </button>
            ) : null}
          </header>
          <ul className="nmp-bells__list">
            {notes.slice(0, 6).map((n) => (
              <li className={n.read_at ? "" : "is-unread"} key={n.id}>
                <b>{n.title}</b>
                <small>{n.body}</small>
              </li>
            ))}
            {notes.length === 0 ? <li className="nma-empty">You're all caught up.</li> : null}
          </ul>
          <PLink className="nmp-more" onClick={close} to="/admin/m/notifications/inbox">
            See all notifications
          </PLink>
        </>
      )}
    </Popover>
  );
}

function Crumbs() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const crumbs = breadcrumbFor(path);
  return (
    <nav aria-label="Breadcrumb" className="nmp-crumbs">
      <ol>
        {crumbs.map((c, i) => (
          <li key={`${c.label}-${i}`}>
            {i > 0 ? <CaretRight aria-hidden size={11} /> : null}
            {c.to && i < crumbs.length - 1 ? <PLink to={c.to}>{c.label}</PLink> : <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// ── Header ──────────────────────────────────────────────────────────────────
export function Header({ onMenu, onToggleSide }: { onMenu: () => void; onToggleSide: () => void }) {
  const { email } = useAdminData();
  const { org } = usePlatform();
  const [theme, setTheme] = useTheme();
  const name = email.split("@")[0] ?? "Admin";
  const role = org.role ? org.role.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "Member";

  return (
    <header className="nma-head nmp-head">
      <div className="nma-head__row">
        <button aria-label="Open menu" className="nma-iconbtn nma-head__menu" onClick={onMenu} type="button">
          <List size={22} />
        </button>
        <button aria-label="Collapse or expand the sidebar" className="nma-iconbtn nmp-head__toggle" onClick={onToggleSide} type="button">
          <SidebarSimple size={20} />
        </button>
        <Crumbs />
        <Search />
        <div className="nma-head__actions">
          <CreateMenu />
          <Notes />
          <Health />
          <Bells />
          <div className="nma-pop">
            <button
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="nma-pop__btn"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
              type="button"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
          <Popover
            button={
              <>
                <span className="nma-avatar">{initials(name)}</span>
                <span className="nma-head__who">
                  <b>{name.charAt(0).toUpperCase() + name.slice(1)}</b>
                  <small>{role}</small>
                </span>
                <CaretDown size={14} />
              </>
            }
            className="nma-pop--profile"
            label="Account menu"
          >
            {(close) => (
              <div className="nma-menu">
                <small>
                  {email}
                  <br />
                  {org.name}
                </small>
                <PLink onClick={close} to="/admin/m/settings/business">
                  <Gear size={16} /> Business settings
                </PLink>
                <a href="/" rel="noreferrer" target="_blank">
                  <ArrowSquareOut size={16} /> View live site
                </a>
                <button onClick={() => void signOut()} type="button">
                  <SignOut size={16} /> Sign out
                </button>
              </div>
            )}
          </Popover>
        </div>
      </div>
      <BookmarkStrip />
    </header>
  );
}
