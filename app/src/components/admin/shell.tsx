import {
  Article,
  ChartBar,
  ChartLineUp,
  Brain,
  ChartPieSlice,
  EnvelopeSimple,
  FileText,
  Globe,
  Kanban,
  PencilRuler,
  Robot,
  X,
} from "@phosphor-icons/react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { type AuthState, AdminDataProvider, signOut, useAdminAuth, useAdminData } from "./data";
import { Header } from "./header";
import { useTheme } from "./prefs";
import { ToastProvider } from "./ui";
import "./admin.css";
import "./workspace.css";

const navGroups = [
  {
    label: "Manage",
    items: [
      { to: "/admin", label: "Dashboard", icon: ChartPieSlice, exact: true },
      { to: "/admin/projects", label: "Projects", icon: Kanban },
      { to: "/admin/docs", label: "Docs", icon: FileText },
      { to: "/admin/jarvis", label: "JARVIS", icon: Robot },
      { to: "/admin/brain", label: "Brain", icon: Brain },
      { to: "/admin/insights", label: "Insights", icon: ChartBar },
    ],
  },
  {
    label: "Website",
    items: [
      { to: "/admin/content", label: "Homepage", icon: PencilRuler },
      { to: "/admin/posts", label: "Blog posts", icon: Article },
      { to: "/admin/enquiries", label: "Enquiries", icon: EnvelopeSimple },
      { to: "/admin/seo", label: "SEO", icon: Globe },
      { to: "/admin/analytics", label: "Analytics", icon: ChartLineUp },
    ],
  },
] as const;

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { enquiries } = useAdminData();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const fresh = enquiries.filter((q) => q.status === "new").length;

  return (
    <aside className={`nma-side ${open ? "is-open" : ""}`}>
      <div className="nma-side__top">
        <Link aria-label="Dashboard" className="nma-side__logo" onClick={onClose} to="/admin">
          <img alt="NextMinds" className="nma-side__text" height={40} src="/assets/brand/logo.png" width={154} />
        </Link>
        <button aria-label="Close menu" className="nma-iconbtn nma-side__close" onClick={onClose} type="button">
          <X size={20} />
        </button>
      </div>
      {navGroups.map((group) => (
        <div key={group.label}>
          <p className="nma-side__label">
            <span className="nma-side__text">{group.label}</span>
          </p>
          <nav className="nma-side__nav">
            {group.items.map(({ to, label, icon: Icon, ...rest }) => {
              const exact = "exact" in rest && rest.exact;
              // Task boards belong to Projects.
              const active = exact
                ? path === to || path === `${to}/`
                : path.startsWith(to) || (to === "/admin/projects" && path.startsWith("/admin/tasks"));
              return (
                <Link className={active ? "is-active" : ""} key={to} onClick={onClose} title={label} to={to}>
                  <Icon aria-hidden size={19} weight={active ? "fill" : "duotone"} />
                  <span className="nma-side__text">{label}</span>
                  {to === "/admin/enquiries" && fresh > 0 ? <b className="nma-badge">{fresh}</b> : null}
                </Link>
              );
            })}
          </nav>
        </div>
      ))}
    </aside>
  );
}

function Frame() {
  const [open, setOpen] = useState(false);
  const { error } = useAdminData();
  const [theme] = useTheme();
  return (
    <div className="nma-app" data-theme={theme}>
      <Sidebar onClose={() => setOpen(false)} open={open} />
      {open ? <div className="nma-scrim" onClick={() => setOpen(false)} /> : null}
      <div className="nma-main">
        <Header onMenu={() => setOpen(true)} />
        <main className="nma-content">
          {error ? (
            <div className="nma-alert" role="alert">
              <b>Database not ready.</b> {error}
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Gate({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="nma-gate">
      <div className="nma-gate__card">
        <img alt="NextMinds" height={44} src="/assets/brand/logo.png" width={169} />
        <h1>{title}</h1>
        <p>{text}</p>
        {children}
      </div>
    </div>
  );
}

/** Layout for every /admin page: signed-in admins get the dashboard shell, everyone else is sent to /login. */
export function AdminLayout() {
  const realAuth = useAdminAuth();
  const navigate = useNavigate();
  // Dev-only: /admin?demo previews the dashboard with sample data and no sign-in.
  const [demo] = useState(() => import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("demo"));
  const auth: AuthState = demo ? { status: "in", email: "demo@nextminds.com" } : realAuth;

  useEffect(() => {
    if (auth.status === "out") void navigate({ to: "/login", replace: true });
  }, [auth.status, navigate]);

  if (auth.status === "loading" || auth.status === "out") {
    return (
      <div className="nma-root">
        <Gate text="Checking your session…" title="One moment" />
      </div>
    );
  }
  if (auth.status === "denied") {
    return (
      <div className="nma-root">
        <Gate
          text={`${auth.email} is signed in, but isn't on the admin list. Add this email to the admins table in Supabase, or sign in with another account.`}
          title="No admin access"
        >
          <button className="nma-btn nma-btn--primary" onClick={() => void signOut()} type="button">
            Sign out
          </button>
        </Gate>
      </div>
    );
  }
  return (
    <div className="nma-root">
      <ToastProvider>
        <AdminDataProvider demo={demo} email={auth.email}>
          <Frame />
        </AdminDataProvider>
      </ToastProvider>
    </div>
  );
}
