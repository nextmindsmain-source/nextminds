import { CaretDown, CaretLeft, CaretRight, MagnifyingGlass, SignOut, X } from "@phosphor-icons/react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { NAV, type NavItem } from "@/platform/modules";
import { PlatformProvider, brandStyle, usePlatform } from "@/platform/context";
import { ModuleGate } from "@/platform/gate";
import { PLink } from "@/platform/plink";

import { type AuthState, AdminDataProvider, signOut, useAdminAuth, useAdminData } from "./data";
import { Header } from "./header";
import { useStored, useTheme } from "./prefs";
import { ToastProvider, initials } from "./ui";
import "./admin.css";
import "./workspace.css";
import "@/platform/platform.css";

const ROLE_LABEL: Record<string, string> = { super_admin: "Super Admin", owner: "Business Owner", admin: "Administrator", manager: "Manager", staff: "Staff", read_only: "Read Only" };

/** The module that owns each original (single-tenant) admin page. */
const LEGACY_PAGES: [string, "tasks" | "projects" | "website" | "workspace"][] = [
  ["/admin/tasks", "tasks"],
  ["/admin/projects", "projects"],
  ["/admin/content", "website"],
  ["/admin/posts", "website"],
  ["/admin/enquiries", "website"],
  ["/admin/seo", "website"],
  ["/admin/analytics", "website"],
  ["/admin/docs", "workspace"],
  ["/admin/jarvis", "workspace"],
  ["/admin/brain", "workspace"],
  ["/admin/insights", "workspace"],
];

/** Items of a module that has a single menu entry stay highlighted on all of that module's pages. */
const singles = new Set(NAV.flatMap((g) => g.items).map((i) => i.module).filter((m, _, all) => all.filter((x) => x === m).length === 1));

function isActive(item: NavItem, path: string) {
  const p = path.replace(/\/$/, "") || "/";
  if (item.exact) return p === item.to;
  if (item.to.startsWith("/admin/m/") && singles.has(item.module)) return p === `/admin/m/${item.module}` || p.startsWith(`/admin/m/${item.module}/`);
  if (item.to === "/admin/projects") return p.startsWith("/admin/projects");
  return p === item.to || p.startsWith(`${item.to}/`);
}

export function Sidebar({ open, collapsed, onClose, onToggle }: { open: boolean; collapsed: boolean; onClose: () => void; onToggle: () => void }) {
  const { org, orgs, switchOrg, has, can, isPlatformAdmin, email, mode } = usePlatform();
  const { enquiries } = useAdminData();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [closed, setClosed] = useStored<string[]>("nma-nav-closed", []);
  const [filter, setFilter] = useState("");
  const fresh = enquiries.filter((q) => q.status === "new").length;

  const groups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return NAV.map((g) => ({
      ...g,
      items: g.items.filter((i) => (i.platformOnly ? isPlatformAdmin : has(i.module) && can(`${i.module}.view`)) && (!q || i.label.toLowerCase().includes(q) || g.label.toLowerCase().includes(q))),
    })).filter((g) => g.items.length > 0);
  }, [has, can, isPlatformAdmin, filter]);

  const name = (email.split("@")[0] ?? "you").replace(/^./, (c) => c.toUpperCase());
  const logo = org.logo_url || (org.is_master || mode !== "live" ? "/assets/brand/logo.png" : null);

  return (
    <aside aria-label="Main navigation" className={`nmp-side ${open ? "is-open" : ""}`}>
      <div className="nmp-side__top">
        <Link aria-label="Dashboard" className="nmp-side__logo" onClick={onClose} to="/admin">
          {logo ? <img alt={org.name} className="nmp-side__img" height={36} src={logo} /> : null}
          <span aria-hidden className={`nmp-side__mark ${logo ? "nmp-mark--rail" : ""}`}>
            {initials(org.name)}
          </span>
        </Link>
        <button aria-label="Close menu" className="nma-iconbtn nmp-side__close" onClick={onClose} type="button">
          <X size={20} />
        </button>
      </div>

      {orgs.length > 1 ? (
        <label className="nmp-org nmp-hide">
          <select aria-label="Organization" onChange={(e) => switchOrg(e.target.value)} value={org.id}>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
          <CaretDown aria-hidden size={12} />
        </label>
      ) : (
        <p className="nmp-org nmp-org--static nmp-hide" title={org.name}>
          {org.name}
        </p>
      )}

      <label className="nmp-navsearch nmp-hide">
        <MagnifyingGlass aria-hidden size={15} />
        <input aria-label="Filter menu" onChange={(e) => setFilter(e.target.value)} placeholder="Find a page" value={filter} />
      </label>

      <div className="nmp-side__scroll">
        {groups.map((g) => {
          const folded = closed.includes(g.label) && !filter;
          const only = g.items.length === 1 && g.label === "Overview";
          return (
            <section className="nmp-group" key={g.label}>
              {only ? null : (
                <button aria-expanded={!folded} className="nmp-group__head nmp-hide" onClick={() => setClosed(folded ? closed.filter((c) => c !== g.label) : [...closed, g.label])} type="button">
                  <span>{g.label}</span>
                  <CaretDown className={folded ? "is-folded" : ""} size={11} />
                </button>
              )}
              {folded ? null : (
                <nav className="nmp-group__items">
                  {g.items.map((item) => {
                    const active = isActive(item, path);
                    return (
                      <PLink aria-current={active ? "page" : undefined} className={active ? "is-active" : ""} key={item.to} onClick={onClose} title={item.label} to={item.to}>
                        <item.icon aria-hidden size={19} weight={active ? "fill" : "duotone"} />
                        <span className="nmp-hide">{item.label}</span>
                        {item.to === "/admin/enquiries" && fresh > 0 ? <b className="nma-badge nmp-hide">{fresh}</b> : null}
                      </PLink>
                    );
                  })}
                </nav>
              )}
            </section>
          );
        })}
        {groups.length === 0 ? <p className="nmp-muted nmp-hide nmp-pad">No pages match.</p> : null}
      </div>

      <div className="nmp-side__foot">
        <div className="nmp-user">
          <span className="nma-avatar">{initials(name)}</span>
          <span className="nmp-hide">
            <b>{name}</b>
            <small>{ROLE_LABEL[org.role ?? ""] ?? "Member"}</small>
          </span>
          <button aria-label="Sign out" className="nma-iconbtn nmp-hide" onClick={() => void signOut()} title="Sign out" type="button">
            <SignOut size={17} />
          </button>
        </div>
        <button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={collapsed} className="nmp-collapse" onClick={onToggle} type="button">
          {collapsed ? <CaretRight size={14} /> : <CaretLeft size={14} />}
          <span className="nmp-hide">Collapse</span>
        </button>
      </div>
    </aside>
  );
}

function Frame() {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useStored("nma-side-collapsed", false);
  const { error } = useAdminData();
  const { org, mode, error: platformError } = usePlatform();
  const [theme] = useTheme();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const required = LEGACY_PAGES.find(([p]) => path === p || path.startsWith(`${p}/`))?.[1];
  return (
    <div className="nma-app nmp-app" data-side={collapsed ? "collapsed" : "open"} data-theme={theme} style={brandStyle(org)}>
      <Sidebar collapsed={collapsed} onClose={() => setOpen(false)} onToggle={() => setCollapsed(!collapsed)} open={open} />
      {open ? <div className="nma-scrim" onClick={() => setOpen(false)} /> : null}
      <div className="nma-main nmp-main">
        <Header onMenu={() => setOpen(true)} onToggleSide={() => setCollapsed(!collapsed)} />
        <main className="nma-content nmp-content" id="main">
          {mode === "demo" ? (
            <div className="nmp-banner" role="status">
              Sample data for preview only. Nothing here is real or saved to a database.
            </div>
          ) : null}
          {platformError ? (
            <div className="nma-alert" role="alert">
              {platformError}
            </div>
          ) : null}
          {error ? (
            <div className="nma-alert" role="alert">
              <b>Database not ready.</b> {error}
            </div>
          ) : null}
          {required ? (
            <ModuleGate module={required}>
              <Outlet />
            </ModuleGate>
          ) : (
            <Outlet />
          )}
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

/** Layout for every /admin page: signed-in admins and organization members get the dashboard shell, everyone else is sent to /login. */
export function AdminLayout() {
  const realAuth = useAdminAuth();
  const navigate = useNavigate();
  // Dev-only: /admin?demo previews the dashboard with sample data and no sign-in.
  const [demo] = useState(() => import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("demo"));
  const auth: AuthState = demo ? { status: "in", email: "demo@nextminds.com", legacy: true } : realAuth;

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
          text={`${auth.email} is signed in, but isn't on the admin list or in any organization. Ask a business owner to invite this email, or sign in with another account.`}
          title="No access"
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
        <PlatformProvider demo={demo} email={auth.email}>
          <AdminDataProvider demo={demo} email={auth.email} legacy={auth.legacy}>
            <Frame />
          </AdminDataProvider>
        </PlatformProvider>
      </ToastProvider>
    </div>
  );
}
