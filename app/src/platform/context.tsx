import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { useStored } from "@/components/admin/prefs";
import { supabase } from "@/lib/supabase";

import { MODULES, type ModuleId } from "./modules";

export type Brand = { primary: string; secondary: string; accent: string };

export type OrgInfo = {
  id: string;
  name: string;
  slug: string;
  is_master: boolean;
  status: "active" | "suspended" | "archived";
  logo_url: string | null;
  brand: Brand;
  timezone: string;
  currency: string;
  locale: string;
  plan: string;
  role: string | null;
  modules: string[];
  permissions: string[];
};

/** live: platform.sql is installed. legacy: it is not installed yet, so the original admin keeps working. demo: sample data. */
export type PlatformMode = "live" | "legacy" | "demo";

type PlatformValue = {
  mode: PlatformMode;
  loading: boolean;
  error: string | null;
  email: string;
  isPlatformAdmin: boolean;
  orgs: OrgInfo[];
  org: OrgInfo;
  switchOrg: (id: string) => void;
  /** Interface hint only. The database enforces the same rule on every request. */
  can: (permission: string) => boolean;
  has: (module: string) => boolean;
  refresh: () => Promise<void>;
  /** Demo mode only: switch a module on or off locally. */
  setDemoModule: (orgId: string, module: string, enabled: boolean) => void;
};

const DEFAULT_BRAND: Brand = { primary: "#00a1d6", secondary: "#132c3c", accent: "#00a1d6" };
const ACTIONS = ["view", "create", "edit", "delete"];
const permsFor = (modules: string[]) => modules.flatMap((m) => ACTIONS.map((a) => `${m}.${a}`));
const CORE = MODULES.filter((m) => m.core).map((m) => m.id as string);
const ALL = MODULES.map((m) => m.id as string);
/** What works before platform.sql is installed: the original admin. */
const LEGACY = ["tasks", "projects", "website", "workspace"];

const make = (o: Partial<OrgInfo> & { id: string; name: string; slug: string }, modules: string[], withCore = true): OrgInfo => ({
  is_master: false,
  status: "active",
  logo_url: null,
  brand: DEFAULT_BRAND,
  timezone: "America/Toronto",
  currency: "CAD",
  locale: "en-CA",
  plan: "enterprise",
  role: "owner",
  ...o,
  modules: [...new Set([...(withCore ? CORE : ["dashboard"]), ...modules])],
  permissions: permsFor([...new Set([...(withCore ? CORE : ["dashboard"]), ...modules])]),
});

const Ctx = createContext<PlatformValue | null>(null);
export const usePlatform = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePlatform must be used inside <PlatformProvider>");
  return v;
};

const NO_MODULES: Record<string, string[]> = {};

export function PlatformProvider({ email, demo, children }: { email: string; demo: boolean; children: ReactNode }) {
  const [activeId, setActiveId] = useStored<string>("nma-org", "");
  const [demoModules, setDemoModules] = useStored<Record<string, string[]>>("nma-demo-modules", NO_MODULES);
  const [state, setState] = useState<{ mode: PlatformMode; orgs: OrgInfo[]; admin: boolean; loading: boolean; error: string | null }>({
    mode: demo ? "demo" : "legacy",
    orgs: [],
    admin: false,
    loading: !demo,
    error: null,
  });

  const load = useCallback(async () => {
    if (demo) return;
    // Turns a pending invitation into access the first time its email signs in. Harmless if platform.sql is missing.
    await supabase().rpc("accept_invites");
    const { data, error } = await supabase().rpc("my_platform_context");
    if (error) {
      // platform.sql has not been run yet: behave like the original single-organization admin.
      const missing = /my_platform_context|schema cache|does not exist|PGRST202/i.test(error.message);
      setState({
        mode: "legacy",
        orgs: [make({ id: "legacy", name: "NextMinds", slug: "nextminds", is_master: true, role: "super_admin" }, LEGACY, false)],
        admin: true,
        loading: false,
        error: missing ? null : error.message,
      });
      return;
    }
    const ctx = data as { is_platform_admin: boolean; organizations: OrgInfo[] };
    setState({ mode: "live", orgs: ctx.organizations ?? [], admin: ctx.is_platform_admin, loading: false, error: null });
  }, [demo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
    void load();
  }, [load]);

  const orgs = useMemo(() => {
    if (!demo) return state.orgs;
    const base = [
      make({ id: "demo-master", name: "NextMinds", slug: "nextminds", is_master: true, role: "super_admin" }, ALL),
      make(
        { id: "demo-client", name: "Maple Dental Studio", slug: "maple-dental", plan: "growth", brand: { primary: "#2f9e6e", secondary: "#14352a", accent: "#2f9e6e" } },
        ["crm", "calendar", "appointments", "forms"],
      ),
    ];
    return base.map((o) => {
      const chosen = demoModules[o.id];
      return chosen ? make(o, chosen) : o;
    });
  }, [demo, state.orgs, demoModules]);

  const org = orgs.find((o) => o.id === activeId) ?? orgs[0] ?? make({ id: "none", name: "No organization", slug: "none", role: null }, []);

  const value = useMemo<PlatformValue>(
    () => ({
      mode: demo ? "demo" : state.mode,
      loading: state.loading,
      error: state.error,
      email,
      isPlatformAdmin: demo ? true : state.admin,
      orgs,
      org,
      switchOrg: setActiveId,
      can: (p) => org.permissions.includes(p),
      has: (m) => org.modules.includes(m),
      refresh: load,
      setDemoModule: (orgId, module, enabled) => {
        const current = (orgs.find((o) => o.id === orgId)?.modules ?? []).filter((m) => !CORE.includes(m));
        const next = enabled ? [...new Set([...current, module])] : current.filter((m) => m !== module);
        setDemoModules((prev) => ({ ...prev, [orgId]: next }));
      },
    }),
    [demo, state, email, orgs, org, setActiveId, load, setDemoModules],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The organization's brand colours as CSS variables on the admin root. */
export function brandStyle(org: OrgInfo): CSSProperties {
  return { "--nma-accent": org.brand.primary, "--nmp-brand-2": org.brand.secondary } as CSSProperties;
}

export type { ModuleId };
