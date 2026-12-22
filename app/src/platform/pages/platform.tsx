import { Buildings, PauseCircle, PlayCircle, Plus } from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";

import { Confirm, Field, PageHead, timeAgo, useToast } from "@/components/admin/ui";
import { supabase } from "@/lib/supabase";

import { usePlatform } from "../context";
import { MODULES, moduleById } from "../modules";
import { demoActivity, SETUP_MESSAGE } from "../store";

type Org = { id: string; name: string; slug: string; is_master: boolean; status: string; plan: string; subscription_status: string; trial_ends_at: string | null; created_at: string; email: string | null; website: string | null };
type Instance = { org_id: string; subdomain: string | null; custom_domain: string | null; environment: string; status: string; region: string | null };
type Plan = { key: string; name: string; price_cents: number; interval: string; modules: string[]; limits: Record<string, unknown>; active: boolean };

const friendly = (m: string) => (/relation .* does not exist|schema cache|Could not find/i.test(m) ? SETUP_MESSAGE : m);
const pill = (v: string) => <span className={`nma-pill nmp-pill nmp-pill--${v}`}>{v.replace(/_/g, " ")}</span>;

const DEMO_ORGS: Org[] = [
  { id: "demo-master", name: "NextMinds", slug: "nextminds", is_master: true, status: "active", plan: "enterprise", subscription_status: "active", trial_ends_at: null, created_at: new Date(Date.now() - 400 * 86400000).toISOString(), email: null, website: "https://nextminds.pages.dev" },
  { id: "demo-client", name: "Maple Dental Studio", slug: "maple-dental", is_master: false, status: "active", plan: "growth", subscription_status: "trialing", trial_ends_at: new Date(Date.now() + 9 * 86400000).toISOString(), created_at: new Date(Date.now() - 5 * 86400000).toISOString(), email: null, website: null },
];
const DEMO_PLANS: Plan[] = [
  { key: "starter", name: "Starter", price_cents: 0, interval: "month", modules: ["crm"], limits: { members: 3 }, active: true },
  { key: "growth", name: "Growth", price_cents: 4900, interval: "month", modules: ["crm", "calendar", "appointments", "forms", "content"], limits: { members: 10 }, active: true },
  { key: "commerce", name: "Commerce", price_cents: 9900, interval: "month", modules: ["crm", "calendar", "appointments", "forms", "content", "ecommerce", "email_marketing"], limits: { members: 15 }, active: true },
  { key: "enterprise", name: "Enterprise", price_cents: 0, interval: "month", modules: ["crm", "calendar", "appointments", "forms", "content", "ecommerce", "email_marketing", "ai_assistant", "reports"], limits: { members: 100 }, active: true },
];

function useOrgs() {
  const { mode, isPlatformAdmin } = usePlatform();
  const [orgs, setOrgs] = useState<Org[]>(mode === "demo" ? DEMO_ORGS : []);
  const [instances, setInstances] = useState<Instance[]>([]);
  const [plans, setPlans] = useState<Plan[]>(mode === "demo" ? DEMO_PLANS : []);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(mode !== "demo");
  const reload = useCallback(async () => {
    if (mode === "demo") return setOrgs((o) => [...o]);
    if (mode !== "live" || !isPlatformAdmin) return setLoading(false);
    const sb = supabase();
    const [o, i, p] = await Promise.all([
      sb.from("organizations").select("id,name,slug,is_master,status,plan,subscription_status,trial_ends_at,created_at,email,website").order("is_master", { ascending: false }).order("name"),
      sb.from("client_instances").select("org_id,subdomain,custom_domain,environment,status,region"),
      sb.from("subscription_plans").select("*").order("price_cents"),
    ]);
    const failure = o.error ?? i.error ?? p.error;
    setError(failure ? friendly(failure.message) : null);
    setOrgs((o.data as Org[] | null) ?? []);
    setInstances((i.data as Instance[] | null) ?? []);
    setPlans((p.data as Plan[] | null) ?? []);
    setLoading(false);
  }, [mode, isPlatformAdmin]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
  useEffect(() => void reload(), [reload]);
  return { orgs, setOrgs, instances, plans, error, loading, reload };
}

function Guard({ children }: { children: React.ReactNode }) {
  const { isPlatformAdmin } = usePlatform();
  if (!isPlatformAdmin) return <div className="nma-card nmp-denied" role="alert"><h2>NextMinds staff only</h2><p>These pages manage client organizations and are only available to NextMinds platform administrators.</p></div>;
  return <>{children}</>;
}

const price = (p: Plan) => (p.price_cents ? `$${(p.price_cents / 100).toFixed(0)} per ${p.interval}` : "Custom");

// ── Client instances ────────────────────────────────────────────────────────
export function InstancesPage() {
  const { mode, refresh } = usePlatform();
  const toast = useToast();
  const { orgs, setOrgs, instances, plans, error, loading, reload } = useOrgs();
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState({ name: "", slug: "", owner: "", plan: "starter", modules: ["crm"] as string[] });
  const [target, setTarget] = useState<{ org: Org; to: "active" | "suspended" } | null>(null);
  const [busy, setBusy] = useState(false);
  const demo = mode === "demo";

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = f.slug.trim().toLowerCase();
    if (!f.name.trim()) return toast("Enter the client's business name.", "err");
    if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) return toast("The web address needs 3 to 40 letters, numbers or dashes.", "err");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.owner)) return toast("Enter the owner's email address.", "err");
    setBusy(true);
    try {
      if (demo) {
        setOrgs((o) => [...o, { id: `demo-${slug}`, name: f.name.trim(), slug, is_master: false, status: "active", plan: f.plan, subscription_status: "trialing", trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(), created_at: new Date().toISOString(), email: null, website: null }]);
      } else {
        const { error: err } = await supabase().rpc("create_client_org", { p_name: f.name.trim(), p_slug: slug, p_owner_email: f.owner.trim().toLowerCase(), p_modules: f.modules, p_plan: f.plan });
        if (err) throw new Error(err.message);
        await Promise.all([reload(), refresh()]);
      }
      toast("Client created. The owner gets access the first time they sign in with that email.");
      setCreating(false);
      setF({ name: "", slug: "", owner: "", plan: "starter", modules: ["crm"] });
    } catch (e2) {
      toast(e2 instanceof Error ? friendly(e2.message) : "Could not create the client.", "err");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (org: Org, status: "active" | "suspended") => {
    if (demo) setOrgs((o) => o.map((x) => (x.id === org.id ? { ...x, status } : x)));
    else {
      const a = await supabase().from("organizations").update({ status }).eq("id", org.id);
      const b = await supabase().from("client_instances").update({ status, suspended_at: status === "suspended" ? new Date().toISOString() : null }).eq("org_id", org.id);
      const err = a.error ?? b.error;
      if (err) return toast(friendly(err.message), "err");
      await Promise.all([reload(), refresh()]);
    }
    toast(status === "suspended" ? "Instance suspended. Its users are locked out; data is kept." : "Instance reactivated.");
  };

  const planModules = (key: string) => plans.find((p) => p.key === key)?.modules ?? [];

  return (
    <Guard>
      <PageHead
        actions={<button className="nma-btn nma-btn--primary" onClick={() => setCreating(true)} type="button"><Plus size={18} weight="bold" /> New client instance</button>}
        sub="Each client runs as its own organization: separate users, data, branding and modules, on one shared codebase."
        title="Client instances"
      />
      {error ? <div className="nma-alert" role="alert">{error}</div> : null}
      <section className="nma-card nmp-tablecard">
        {loading ? <div aria-busy="true" className="nmp-skeleton"><i /><i /><i /></div> : (
          <div className="nmp-tablewrap">
            <table className="nmp-table">
              <thead><tr><th>Client</th><th>Address</th><th>Plan</th><th>Subscription</th><th>Status</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {orgs.map((o) => {
                  const inst = instances.find((i) => i.org_id === o.id);
                  return (
                    <tr key={o.id}>
                      <td className="is-title"><span className="nmp-person"><Buildings size={20} /><span><b>{o.name}</b><small>{o.is_master ? "Master platform" : `Created ${timeAgo(o.created_at)}`}</small></span></span></td>
                      <td>{inst?.custom_domain || (inst?.subdomain ? `${inst.subdomain}.nextminds.app` : <span className="nmp-muted">{o.slug}</span>)}<small className="nmp-muted"> {inst?.environment ?? ""}</small></td>
                      <td>{plans.find((p) => p.key === o.plan)?.name ?? o.plan}</td>
                      <td>{pill(o.subscription_status)}</td>
                      <td>{pill(o.status)}</td>
                      <td className="nmp-actions">
                        {o.is_master ? null : o.status === "active" ? (
                          <button className="nma-btn" onClick={() => setTarget({ org: o, to: "suspended" })} type="button"><PauseCircle size={16} /> Suspend</button>
                        ) : (
                          <button className="nma-btn" onClick={() => void setStatus(o, "active")} type="button"><PlayCircle size={16} /> Reactivate</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {orgs.length === 0 ? <div className="nmp-empty"><b>No clients yet.</b><p>Create the first client instance.</p></div> : null}
          </div>
        )}
      </section>

      {creating ? (
        <div className="nma-modal" onMouseDown={() => setCreating(false)} role="presentation">
          <form className="nma-modal__card nmp-form" noValidate onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => void create(e)}>
            <header className="nmp-form__head"><h3>New client instance</h3></header>
            <div className="nmp-form__grid">
              <Field label="Business name *"><input autoFocus onChange={(e) => setF({ ...f, name: e.target.value })} value={f.name} /></Field>
              <Field hint="Letters, numbers and dashes. Used in the client's address." label="Web address *"><input onChange={(e) => setF({ ...f, slug: e.target.value })} value={f.slug} /></Field>
              <Field label="Owner email *"><input onChange={(e) => setF({ ...f, owner: e.target.value })} type="email" value={f.owner} /></Field>
              <Field label="Plan">
                <select onChange={(e) => setF({ ...f, plan: e.target.value, modules: planModules(e.target.value).length ? planModules(e.target.value) : ["crm"] })} value={f.plan}>
                  {plans.map((p) => <option key={p.key} value={p.key}>{p.name} ({price(p)})</option>)}
                </select>
              </Field>
              <div className="is-wide">
                <Field label="Modules to switch on">
                  <span className="nmp-tags" style={{ gap: "0.5rem 1rem" }}>
                    {MODULES.filter((m) => !m.core && !m.masterOnly).map((m) => (
                      <label className="nmp-check" key={m.id}>
                        <input checked={f.modules.includes(m.id)} onChange={(e) => setF({ ...f, modules: e.target.checked ? [...new Set([...f.modules, m.id, ...m.dependencies])] : f.modules.filter((x) => x !== m.id && !moduleById(x)?.dependencies.includes(m.id as never)) })} type="checkbox" />
                        <em>{m.name}</em>
                      </label>
                    ))}
                  </span>
                </Field>
              </div>
            </div>
            <p className="nmp-muted">The client gets a 14-day trial, a default sales pipeline, and its own empty data. Their domain, logo and colours are set under Client management afterwards.</p>
            <div className="nma-modal__actions"><button className="nma-btn" onClick={() => setCreating(false)} type="button">Cancel</button><button className="nma-btn nma-btn--primary" disabled={busy} type="submit">{busy ? "Creating…" : "Create client"}</button></div>
          </form>
        </div>
      ) : null}
      <Confirm action="Suspend" onCancel={() => setTarget(null)} onConfirm={() => { const t = target; setTarget(null); if (t) void setStatus(t.org, t.to); }} open={Boolean(target)} text="Everyone in this organization is locked out straight away. Nothing is deleted, and you can reactivate it at any time." title={`Suspend ${target?.org.name ?? "this client"}?`} />
    </Guard>
  );
}

// ── Client management ───────────────────────────────────────────────────────
export function ClientsPage() {
  const { mode, refresh } = usePlatform();
  const toast = useToast();
  const { orgs, setOrgs, plans, error, loading, reload } = useOrgs();
  const [editing, setEditing] = useState<Org | null>(null);
  const [vals, setVals] = useState({ plan: "", subscription_status: "", email: "", website: "" });
  const demo = mode === "demo";

  const open = (o: Org) => { setEditing(o); setVals({ plan: o.plan, subscription_status: o.subscription_status, email: o.email ?? "", website: o.website ?? "" }); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (vals.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(vals.email)) return toast("Enter a valid email address.", "err");
    if (demo) setOrgs((o) => o.map((x) => (x.id === editing.id ? { ...x, ...vals, email: vals.email || null, website: vals.website || null } : x)));
    else {
      const { error: err } = await supabase().from("organizations").update({ plan: vals.plan, subscription_status: vals.subscription_status, email: vals.email || null, website: vals.website || null }).eq("id", editing.id);
      if (err) return toast(friendly(err.message), "err");
      await Promise.all([reload(), refresh()]);
    }
    toast("Client updated.");
    setEditing(null);
  };

  return (
    <Guard>
      <PageHead sub="Contact details, plan and subscription state for each client. Switch their modules on Module management." title="Client management" />
      {error ? <div className="nma-alert" role="alert">{error}</div> : null}
      {loading ? <div aria-busy="true" className="nmp-skeleton"><i /><i /></div> : (
        <div className="nmp-modules">
          {orgs.map((o) => (
            <article className="nma-card nmp-module is-on" key={o.id}>
              <header><h3>{o.name}</h3>{pill(o.status)}</header>
              <p>{o.email || "No contact email yet"}{o.website ? ` · ${o.website}` : ""}</p>
              <footer><small>Plan: {plans.find((p) => p.key === o.plan)?.name ?? o.plan}</small><small>{o.subscription_status.replace("_", " ")}{o.trial_ends_at && o.subscription_status === "trialing" ? `, trial ends ${new Date(o.trial_ends_at).toLocaleDateString()}` : ""}</small></footer>
              <button className="nma-btn" onClick={() => open(o)} type="button">Edit details</button>
            </article>
          ))}
        </div>
      )}
      {editing ? (
        <div className="nma-modal" onMouseDown={() => setEditing(null)} role="presentation">
          <form className="nma-modal__card nmp-form" noValidate onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => void save(e)}>
            <header className="nmp-form__head"><h3>{editing.name}</h3></header>
            <div className="nmp-form__grid">
              <Field label="Plan"><select onChange={(e) => setVals({ ...vals, plan: e.target.value })} value={vals.plan}>{plans.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</select></Field>
              <Field label="Subscription"><select onChange={(e) => setVals({ ...vals, subscription_status: e.target.value })} value={vals.subscription_status}>{["trialing", "active", "past_due", "cancelled"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></Field>
              <Field label="Contact email"><input onChange={(e) => setVals({ ...vals, email: e.target.value })} type="email" value={vals.email} /></Field>
              <Field label="Website"><input onChange={(e) => setVals({ ...vals, website: e.target.value })} type="url" value={vals.website} /></Field>
            </div>
            <p className="nmp-muted">The client edits their own logo, colours and business details under Business settings.</p>
            <div className="nma-modal__actions"><button className="nma-btn" onClick={() => setEditing(null)} type="button">Cancel</button><button className="nma-btn nma-btn--primary" type="submit">Save</button></div>
          </form>
        </div>
      ) : null}
    </Guard>
  );
}

// ── Subscriptions ───────────────────────────────────────────────────────────
export function SubscriptionsPage() {
  const { plans, orgs, error, loading } = useOrgs();
  return (
    <Guard>
      <PageHead sub="The packages you offer, and who is on each." title="Subscription management" />
      {error ? <div className="nma-alert" role="alert">{error}</div> : null}
      {loading ? <div aria-busy="true" className="nmp-skeleton"><i /><i /></div> : (
        <div className="nmp-panels">
          {plans.map((p) => (
            <article className="nma-card nmp-panel" key={p.key}>
              <h2>{p.name}</h2>
              <p><b style={{ color: "var(--nma-ink)", fontSize: "1.4rem" }}>{price(p)}</b></p>
              <p>{orgs.filter((o) => o.plan === p.key).length} client(s) on this plan</p>
              <ul>{p.modules.map((m) => <li key={m}>{moduleById(m)?.name ?? m}</li>)}</ul>
              <p>Up to {String((p.limits as { members?: number }).members ?? "unlimited")} team members</p>
            </article>
          ))}
        </div>
      )}
      <section className="nma-card nmp-panel" style={{ marginTop: "1rem" }}>
        <h2>Billing</h2>
        <p>Plans and subscription states are tracked here. Charging cards needs a payment provider (Stripe) connected under Integrations, which is not built yet, so billing is manual for now.</p>
      </section>
    </Guard>
  );
}

// ── Platform configuration ──────────────────────────────────────────────────
export function ConfigurationPage() {
  const { mode } = usePlatform();
  return (
    <Guard>
      <PageHead sub="How this platform is wired together." title="Platform configuration" />
      <div className="nmp-panels">
        <section className="nma-card nmp-panel">
          <h2>Isolation model</h2>
          <p>One database, one codebase. Every business record carries an organization id, and database rules (row level security) allow a signed-in user to read or change only rows in organizations they belong to, for modules that are switched on and actions their role allows.</p>
          <p>Mode right now: <b style={{ color: "var(--nma-ink)" }}>{mode === "live" ? "platform database installed" : mode === "demo" ? "preview with sample data" : "platform database not installed"}</b></p>
        </section>
        <section className="nma-card nmp-panel">
          <h2>Provisioning a new client</h2>
          <ul>
            <li>Create the client under Client instances. This makes the organization, its default pipeline and its owner invitation.</li>
            <li>Switch on the modules they bought under Module management.</li>
            <li>The owner signs in with the invited email and sets their logo and colours under Business settings.</li>
            <li>Their public frontend (website, booking page, forms) is built from this codebase using their branding and content.</li>
          </ul>
        </section>
        <section className="nma-card nmp-panel">
          <h2>Pending automation</h2>
          <ul>
            <li>Automatic creation of a separate hosting project and domain per client (today, instances share one deployment).</li>
            <li>Per-client storage buckets for uploads and logos.</li>
            <li>Usage metering and billing through a payment provider.</li>
          </ul>
        </section>
        <section className="nma-card nmp-panel">
          <h2>Secrets</h2>
          <p>Service keys and provider credentials live only in server environment variables (Cloudflare secrets) or the protected integration_secrets table. They are never sent to the browser.</p>
        </section>
      </div>
    </Guard>
  );
}

// ── System logs ─────────────────────────────────────────────────────────────
type Log = { id: string; org_id: string; actor_email: string | null; action: string; entity: string | null; created_at: string };

export function LogsPage() {
  const { mode, isPlatformAdmin } = usePlatform();
  const { orgs } = useOrgs();
  const [logs, setLogs] = useState<Log[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (mode === "demo") {
      setLogs(demoActivity().map((l) => ({ id: l.id, org_id: "demo-master", actor_email: l.actor_email, action: l.action, entity: l.entity, created_at: l.created_at })));
      return setLoading(false);
    }
    if (mode !== "live" || !isPlatformAdmin) return setLoading(false);
    let q = supabase().from("activity_logs").select("id,org_id,actor_email,action,entity,created_at").order("created_at", { ascending: false }).limit(200);
    if (orgId) q = q.eq("org_id", orgId);
    const { data, error: err } = await q;
    setError(err ? friendly(err.message) : null);
    setLogs((data as Log[] | null) ?? []);
    setLoading(false);
  }, [mode, isPlatformAdmin, orgId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
  useEffect(() => void load(), [load]);

  return (
    <Guard>
      <PageHead
        actions={<select aria-label="Organization" className="nma-btn" onChange={(e) => setOrgId(e.target.value)} value={orgId}><option value="">All organizations</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>}
        sub="Who changed what, newest first (latest 200)."
        title="System logs"
      />
      {error ? <div className="nma-alert" role="alert">{error}</div> : null}
      <section className="nma-card nmp-tablecard">
        {loading ? <div aria-busy="true" className="nmp-skeleton"><i /><i /><i /></div> : logs.length === 0 ? <div className="nmp-empty"><b>No activity yet.</b><p>Creating, editing and deleting records in any module is logged here.</p></div> : (
          <div className="nmp-tablewrap">
            <table className="nmp-table">
              <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Organization</th></tr></thead>
              <tbody>{logs.map((l) => <tr key={l.id}><td>{timeAgo(l.created_at)}</td><td>{l.actor_email ?? "System"}</td><td>{l.action}{l.entity ? <small className="nmp-muted"> {l.entity}</small> : null}</td><td>{orgs.find((o) => o.id === l.org_id)?.name ?? ""}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
    </Guard>
  );
}
