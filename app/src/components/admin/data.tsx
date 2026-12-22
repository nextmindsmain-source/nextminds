import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { type HomeContent, type Post, POST_COLUMNS, mergeHome } from "@/lib/content";
import { supabase } from "@/lib/supabase";

// ── Auth ────────────────────────────────────────────────────────────────────
export type AuthState =
  | { status: "loading" }
  | { status: "out" }
  | { status: "denied"; email: string }
  | { status: "in"; email: string; /** True when this person is on the original admins list (can read the single-tenant NextMinds tables). */ legacy: boolean };

/** Tracks the Supabase session and whether that user is listed in public.admins. */
export function useAdminAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    const sb = supabase();
    let alive = true;

    const resolve = async () => {
      const { data } = await sb.auth.getSession();
      const email = data.session?.user.email;
      if (!alive) return;
      if (!email) return setState({ status: "out" });
      const { data: isAdmin, error } = await sb.rpc("is_admin");
      if (!alive) return;
      if (error) console.error("is_admin check failed:", error.message);
      if (isAdmin === true) return setState({ status: "in", email, legacy: true });
      // Not on the original admins list: they may still belong to a client organization (platform.sql).
      await sb.rpc("accept_invites");
      const { data: ctx } = await sb.rpc("my_platform_context");
      const orgs = (ctx as { organizations?: unknown[] } | null)?.organizations ?? [];
      if (!alive) return;
      setState(orgs.length > 0 ? { status: "in", email, legacy: false } : { status: "denied", email });
    };

    void resolve();
    // Supabase holds an internal lock while this callback runs, so calling getSession()/rpc()
    // inside it deadlocks (sign-in appears to hang). Defer the work to the next tick.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data: sub } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        clearTimeout(timer);
        timer = setTimeout(() => void resolve(), 0);
      }
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  return state;
}

export const signOut = () => supabase().auth.signOut();

// ── Data ────────────────────────────────────────────────────────────────────
export type EnquiryStatus = "new" | "read" | "replied" | "archived";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  service: string | null;
  message: string;
  status: EnquiryStatus;
  created_at: string;
};

export type TaskStatus = "open" | "in_progress" | "blocked" | "done";
export type TaskPriority = "low" | "medium" | "high";

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  tag: string;
  checklist: { text: string; done: boolean }[];
  time_seconds: number;
  estimate_minutes?: number;
  timer_started_at: string | null;
  created_at: string;
  updated_at: string;
  /** Set once app/supabase/projects.sql has been run. */
  project_id?: string | null;
  position?: number;
  archived?: boolean;
};

export type ProjectColor = "blue" | "violet" | "green" | "red" | "grey";
export type ProjectInput = { name: string; description: string; color: ProjectColor; category: string; due_date: string | null };
export type Project = ProjectInput & { id: string; created_at: string; created_by?: string };

const outdatedProjects = (message: string) =>
  /column|schema cache/i.test(message) ? "Run app/supabase/projects.sql again in Supabase, then reload this page." : message;

export type TaskInput = Partial<Omit<Task, "id" | "created_at" | "updated_at">> & { title: string };

export type TimeCategory = "work" | "side" | "social" | "rest";

export type TimeEntry = {
  id: string;
  day: string;
  category: TimeCategory;
  minutes: number;
  note: string;
  task_id: string | null;
  created_at: string;
};

export type TimeEntryInput = { day: string; category: TimeCategory; minutes: number; note?: string; task_id?: string | null };

export type PostInput = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  status: "draft" | "published";
  published_at?: string | null;
};

type AdminData = {
  email: string;
  enquiries: Enquiry[];
  posts: Post[];
  tasks: Task[];
  tasksReady: boolean;
  entries: TimeEntry[];
  entriesReady: boolean;
  demo: boolean;
  loading: boolean;
  error: string | null;
  reload: (silent?: boolean) => Promise<void>;
  setEnquiryStatus: (id: string, status: EnquiryStatus) => Promise<void>;
  deleteEnquiry: (id: string) => Promise<void>;
  savePost: (input: PostInput) => Promise<Post>;
  deletePost: (id: string) => Promise<void>;
  createTask: (input: TaskInput) => Promise<void>;
  updateTask: (id: string, patch: Partial<TaskInput>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  /** Saves several card moves at once (drag and drop). */
  arrangeTasks: (changes: { id: string; patch: Partial<TaskInput> }[]) => Promise<void>;
  projects: Project[];
  archivedTasks: Task[];
  projectsReady: boolean;
  saveProject: (input: ProjectInput, id?: string) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  logTime: (input: TimeEntryInput) => Promise<void>;
  deleteTimeEntry: (id: string) => Promise<void>;
  loadHome: () => Promise<HomeContent>;
  saveHome: (content: HomeContent) => Promise<void>;
};

const Ctx = createContext<AdminData | null>(null);

export function useAdminData() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useAdminData must be used inside <AdminDataProvider>");
  return value;
}

// Dev-only sample data so the dashboard can be previewed without a database (/admin?demo).
function demoData(): { enquiries: Enquiry[]; posts: Post[]; tasks: Task[]; entries: TimeEntry[]; projects: Project[] } {
  const names = ["Ava Thompson", "Marcus Lee", "Priya Patel", "Jordan Blake", "Sofia Rossi", "Noah Campbell", "Mia Fortin", "Liam O’Neil", "Zoe Martin", "Ethan Park"];
  const services = ["AI Agents Development", "Digital Agency", "Real Estate Media", "E-Commerce Services", "Media Production", "Online Education"];
  const statuses: Enquiry["status"][] = ["new", "new", "read", "replied", "read", "new", "replied", "archived", "read", "new"];
  const enquiries = Array.from({ length: 28 }, (_, i) => ({
    id: `demo-${i}`,
    name: names[i % names.length]!,
    email: `${names[i % names.length]!.split(" ")[0]!.toLowerCase()}@example.com`,
    phone: i % 3 === 0 ? "(289) 555-0142" : null,
    service: services[(i * 7) % services.length]!,
    message: "Hi team, we would like to talk about a new project and get a quote. Could someone call us this week?",
    status: statuses[i % statuses.length]!,
    created_at: new Date(Date.now() - i * 86400000 * 0.9 - i * 3600000).toISOString(),
  }));
  const posts = ["How AI agents save small teams 10 hours a week", "Five website mistakes that cost you leads", "Why real estate video sells homes faster"].map((title, i) => ({
    id: `post-${i}`,
    slug: `demo-${i}`,
    title,
    excerpt: "A short summary of the article goes here.",
    content: "Body",
    cover_url: null,
    status: (i === 2 ? "draft" : "published") as Post["status"],
    published_at: i === 2 ? null : new Date(Date.now() - i * 5 * 86400000).toISOString(),
    created_at: new Date(Date.now() - i * 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  }));
  const day = 86400000;
  const iso = (offset: number) => new Date(Date.now() + offset * day).toISOString().slice(0, 10);
  const mk = (i: number, t: Partial<Task> & { title: string }): Task => ({
    id: `task-${i}`, description: "", status: "open", priority: "medium", due_date: null, tag: "website", checklist: [], time_seconds: 0,
    timer_started_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...t,
  });
  const tasks = [
    mk(0, { title: "Change the testimonial content", priority: "high", due_date: iso(-14) }),
    mk(1, { title: "Create separate page for portfolio", description: "Showcase our work with a filter by service.", due_date: iso(-6) }),
    mk(2, { title: "Write launch announcement post", status: "in_progress", priority: "high", due_date: iso(3), tag: "content", time_seconds: 2400, estimate_minutes: 90, checklist: [{ text: "Outline", done: true }, { text: "Draft", done: false }, { text: "Add cover image", done: false }] }),
    mk(3, { title: "Deploy the site", status: "done", priority: "high", estimate_minutes: 60, time_seconds: 3000, description: "Pick a host, run the production build and point the domain at it.", checklist: [{ text: "Build", done: true }, { text: "DNS", done: true }] }),
    mk(4, { title: "Build the contact form", status: "done", priority: "high", time_seconds: 5700 }),
  ];
  const cats: TimeCategory[] = ["work", "work", "side", "social", "rest"];
  const entries: TimeEntry[] = [];
  for (let i = 0; i < 120; i++) {
    if ((i * 7 + 3) % 5 === 0) continue;
    const d = new Date(Date.now() - i * 86400000);
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    for (let k = 0; k < 1 + (i % 3); k++) {
      entries.push({ id: `e-${i}-${k}`, day, category: cats[(i + k * 2) % cats.length]!, minutes: 30 + ((i * 37 + k * 53) % 240), note: k === 0 ? "Website work" : "", task_id: null, created_at: d.toISOString() });
    }
  }
  const projects: Project[] = [
    { id: "demo-site", name: "Website launch", description: "Pages, content and deployment.", color: "blue", category: "Website", due_date: iso(-15), created_by: "demo@nextminds.example", created_at: new Date().toISOString() },
    { id: "demo-marketing", name: "Marketing", description: "Posts and campaigns.", color: "violet", category: "Content", due_date: iso(20), created_by: "demo@nextminds.example", created_at: new Date().toISOString() },
  ];
  const placed = tasks.map((t) => ({ ...t, project_id: t.tag === "content" ? "demo-marketing" : "demo-site", position: 0 }));
  return { enquiries, posts, tasks: placed, entries, projects };
}

export function AdminDataProvider({ email, demo, legacy = true, children }: { email: string; demo?: boolean; legacy?: boolean; children: ReactNode }) {
  const seed = demo ? demoData() : null;
  const [enquiries, setEnquiries] = useState<Enquiry[]>(seed?.enquiries ?? []);
  const [posts, setPosts] = useState<Post[]>(seed?.posts ?? []);
  const [tasks, setTasks] = useState<Task[]>(seed?.tasks ?? []);
  const [tasksReady, setTasksReady] = useState(Boolean(demo));
  const [entries, setEntries] = useState<TimeEntry[]>(seed?.entries ?? []);
  const [projects, setProjects] = useState<Project[]>(seed?.projects ?? []);
  const [projectsReady, setProjectsReady] = useState(Boolean(demo));
  const [entriesReady, setEntriesReady] = useState(Boolean(demo));
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (silent = false) => {
    if (demo) return;
    if (!legacy) {
      // Client-organization members have no access to the single-tenant NextMinds tables.
      setLoading(false);
      return;
    }
    const sb = supabase();
    if (!silent) setLoading(true);
    const since = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
    const [enq, pst, tsk, tim, prj] = await Promise.all([
      sb.from("enquiries").select("*").order("created_at", { ascending: false }).limit(2000),
      sb.from("posts").select(POST_COLUMNS).order("created_at", { ascending: false }),
      sb.from("tasks").select("*").order("created_at", { ascending: true }),
      sb.from("time_entries").select("*").gte("day", since).order("day", { ascending: false }).limit(5000),
      sb.from("projects").select("*").order("created_at", { ascending: true }),
    ]);
    setProjectsReady(!prj.error);
    setProjects((prj.data as Project[] | null) ?? []);
    setEntriesReady(!tim.error);
    setEntries((tim.data as TimeEntry[] | null) ?? []);
    // Tasks live in their own table (supabase/tasks.sql); a missing table only affects the Tasks page.
    setTasksReady(!tsk.error);
    setTasks((tsk.data as Task[] | null) ?? []);
    const failure = enq.error ?? pst.error;
    setError(
      failure
        ? failure.code === "42P01" || /schema cache|does not exist/i.test(failure.message)
          ? "The database tables are missing. Run app/supabase/schema.sql in the Supabase SQL Editor, then reload."
          : failure.message
        : null,
    );
    setEnquiries((enq.data as Enquiry[] | null) ?? []);
    setPosts((pst.data as Post[] | null) ?? []);
    setLoading(false);
  }, [demo, legacy]);

  useEffect(() => {
    void reload();
    if (demo || !legacy) return;
    // Pick up new enquiries without a manual refresh: every 20s and whenever the tab regains focus.
    const quiet = () => void reload(true);
    const timer = window.setInterval(quiet, 20000);
    const onVisible = () => document.visibilityState === "visible" && quiet();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", quiet);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", quiet);
    };
  }, [reload, demo, legacy]);

  const value = useMemo<AdminData>(
    () => ({
      email,
      enquiries,
      posts,
      tasks: tasks.filter((t) => !t.archived),
      archivedTasks: tasks.filter((t) => t.archived),
      tasksReady,
      entries,
      entriesReady,
      demo: Boolean(demo),
      loading,
      error,
      reload,
      async setEnquiryStatus(id, status) {
        const { error: e } = await supabase().from("enquiries").update({ status }).eq("id", id);
        if (e) throw new Error(e.message);
        setEnquiries((list) => list.map((q) => (q.id === id ? { ...q, status } : q)));
      },
      async deleteEnquiry(id) {
        const { error: e } = await supabase().from("enquiries").delete().eq("id", id);
        if (e) throw new Error(e.message);
        setEnquiries((list) => list.filter((q) => q.id !== id));
      },
      async savePost(input) {
        const now = new Date().toISOString();
        const row = {
          slug: input.slug,
          title: input.title,
          excerpt: input.excerpt,
          content: input.content,
          cover_url: input.cover_url,
          status: input.status,
          published_at: input.status === "published" ? (input.published_at ?? now) : null,
          updated_at: now,
        };
        const q = input.id
          ? supabase().from("posts").update(row).eq("id", input.id)
          : supabase().from("posts").insert(row);
        const { data, error: e } = await q.select(POST_COLUMNS).single();
        if (e) throw new Error(e.code === "23505" ? "That URL slug is already used by another post." : e.message);
        const saved = data as Post;
        setPosts((list) => (input.id ? list.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...list]));
        return saved;
      },
      async deletePost(id) {
        const { error: e } = await supabase().from("posts").delete().eq("id", id);
        if (e) throw new Error(e.message);
        setPosts((list) => list.filter((p) => p.id !== id));
      },
      async createTask(input) {
        if (demo) {
          const now = new Date().toISOString();
          setTasks((l) => [...l, { id: `t-${Date.now()}`, description: "", status: "open", priority: "medium", due_date: null, tag: "", checklist: [], time_seconds: 0, timer_started_at: null, created_at: now, updated_at: now, ...input }]);
          return;
        }
        const { data, error: e } = await supabase().from("tasks").insert(input).select("*").single();
        if (e) throw new Error(e.message);
        setTasks((l) => [...l, data as Task]);
      },
      async updateTask(id, patch) {
        // Optimistic: the board moves instantly, then rolls back if the save fails.
        const before = tasks;
        setTasks((l) => l.map((t) => (t.id === id ? { ...t, ...patch } : t)));
        if (demo) return;
        const { error: e } = await supabase().from("tasks").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
        if (e) {
          setTasks(before);
          throw new Error("archived" in patch ? outdatedProjects(e.message) : e.message);
        }
      },
      async deleteTask(id) {
        if (!demo) {
          const { error: e } = await supabase().from("tasks").delete().eq("id", id);
          if (e) throw new Error(e.message);
        }
        setTasks((l) => l.filter((t) => t.id !== id));
      },
      projects,
      projectsReady,
      async arrangeTasks(changes) {
        const patches = new Map(changes.map((c) => [c.id, c.patch]));
        setTasks((l) => l.map((t) => ({ ...t, ...patches.get(t.id) })));
        if (demo) return;
        const now = new Date().toISOString();
        const results = await Promise.all(changes.map((c) => supabase().from("tasks").update({ ...c.patch, updated_at: now }).eq("id", c.id)));
        const failed = results.find((r) => r.error);
        if (failed?.error) {
          await reload(true);
          throw new Error(failed.error.message);
        }
      },
      async saveProject(input, id) {
        if (demo) {
          const project: Project = { id: id ?? `p-${Date.now()}`, created_at: new Date().toISOString(), created_by: email, ...input };
          setProjects((l) => (id ? l.map((p) => (p.id === id ? { ...p, ...input } : p)) : [...l, project]));
          return project;
        }
        const table = supabase().from("projects");
        const { data, error: e } = await (id ? table.update(input).eq("id", id) : table.insert({ ...input, created_by: email })).select("*").single();
        if (e) throw new Error(outdatedProjects(e.message));
        const saved = data as Project;
        setProjects((l) => (id ? l.map((p) => (p.id === id ? saved : p)) : [...l, saved]));
        return saved;
      },
      async deleteProject(id) {
        if (!demo) {
          const { error: e } = await supabase().from("projects").delete().eq("id", id);
          if (e) throw new Error(e.message);
        }
        setProjects((l) => l.filter((p) => p.id !== id));
        setTasks((l) => l.map((t) => (t.project_id === id ? { ...t, project_id: null } : t)));
      },
      async logTime(input) {
        if (demo) {
          setEntries((l) => [{ id: `e-${Date.now()}`, note: "", task_id: null, created_at: new Date().toISOString(), ...input } as TimeEntry, ...l]);
          return;
        }
        const { data, error: e } = await supabase().from("time_entries").insert(input).select("*").single();
        if (e) throw new Error(e.message);
        setEntries((l) => [data as TimeEntry, ...l]);
      },
      async deleteTimeEntry(id) {
        if (!demo) {
          const { error: e } = await supabase().from("time_entries").delete().eq("id", id);
          if (e) throw new Error(e.message);
        }
        setEntries((l) => l.filter((x) => x.id !== id));
      },
      async loadHome() {
        const { data } = await supabase().from("site_content").select("value").eq("key", "home").maybeSingle();
        return mergeHome(data?.value);
      },
      async saveHome(content) {
        const { error: e } = await supabase()
          .from("site_content")
          .upsert({ key: "home", value: content, updated_at: new Date().toISOString() });
        if (e) throw new Error(e.message);
      },
    }),
    [email, enquiries, posts, tasks, tasksReady, projects, projectsReady, entries, entriesReady, demo, loading, error, reload],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
