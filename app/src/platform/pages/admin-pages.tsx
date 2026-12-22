import { Bell, Check, EnvelopeSimple, Plus, Trash, UserPlus } from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useTheme, useStored } from "@/components/admin/prefs";
import { Confirm, Field, PageHead, initials, timeAgo, useToast } from "@/components/admin/ui";
import { supabase } from "@/lib/supabase";

import { usePlatform, type Brand } from "../context";
import { ACTIONS, MODULES, SYSTEM_ROLES, moduleById, systemRoleAllows, type ModuleId } from "../modules";
import { SETUP_MESSAGE } from "../store";

const pill = (v: string) => <span className={`nma-pill nmp-pill nmp-pill--${v}`}>{v.replace(/_/g, " ")}</span>;
const friendly = (m: string) => (/relation .* does not exist|schema cache|Could not find/i.test(m) ? SETUP_MESSAGE : m);

// ── Team ────────────────────────────────────────────────────────────────────
type RoleRow = { id: string; org_id: string | null; key: string; name: string; description: string; is_system: boolean };
type Member = { id: string; email: string; full_name: string | null; role_id: string; department: string | null; status: string };

const demoRoles: RoleRow[] = SYSTEM_ROLES.map((r) => ({ id: `role-${r.key}`, org_id: null, key: r.key, name: r.name, description: r.description, is_system: true }));
let demoMembers: Member[] = [
  { id: "m-0", email: "you@example.com", full_name: "You", role_id: "role-owner", department: "Management", status: "active" },
  { id: "m-1", email: "sam@example.com", full_name: "Sam Rivera", role_id: "role-manager", department: "Sales", status: "active" },
  { id: "m-2", email: "kim@example.com", full_name: "Kim Osei", role_id: "role-staff", department: "Support", status: "invited" },
];

function useRoles() {
  const { org, mode } = usePlatform();
  const [roles, setRoles] = useState<RoleRow[]>(mode === "demo" ? demoRoles : []);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (mode === "demo") return;
    const { data, error: err } = await supabase().from("roles").select("*").or(`org_id.is.null,org_id.eq.${org.id}`).order("is_system", { ascending: false }).order("name");
    setError(err ? friendly(err.message) : null);
    setRoles((data as RoleRow[] | null) ?? []);
  }, [mode, org.id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
  useEffect(() => void reload(), [reload]);
  return { roles, error, reload };
}

export function TeamPage() {
  const { org, mode, can, email } = usePlatform();
  const toast = useToast();
  const { roles, error: rolesError } = useRoles();
  const [members, setMembers] = useState<Member[]>(mode === "demo" ? demoMembers : []);
  const [loading, setLoading] = useState(mode !== "demo");
  const [error, setError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [form, setForm] = useState({ email: "", full_name: "", role_id: "", department: "" });
  const [doomed, setDoomed] = useState<Member | null>(null);
  const demo = mode === "demo";

  const reload = useCallback(async () => {
    if (demo) return setMembers([...demoMembers]);
    const { data, error: err } = await supabase().from("organization_members").select("id,email,full_name,role_id,department,status").eq("org_id", org.id).order("created_at");
    setError(err ? friendly(err.message) : null);
    setMembers((data as Member[] | null) ?? []);
    setLoading(false);
  }, [demo, org.id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
  useEffect(() => void reload(), [reload]);

  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? "…";
  const assignable = roles.filter((r) => r.key !== "super_admin");

  const act = async (fn: () => PromiseLike<{ error: { message: string } | null }> | void, ok: string) => {
    try {
      const res = await fn();
      if (res && res.error) throw new Error(res.error.message);
      toast(ok);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? friendly(e.message) : "Something went wrong.", "err");
    }
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    const addr = form.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) return toast("Enter a valid email address.", "err");
    if (!form.role_id) return toast("Choose a role.", "err");
    await act(() => {
      if (demo) {
        demoMembers = [...demoMembers, { id: `m-${Date.now()}`, email: addr, full_name: form.full_name || null, role_id: form.role_id, department: form.department || null, status: "invited" }];
        return;
      }
      return supabase().from("organization_members").insert({ org_id: org.id, email: addr, full_name: form.full_name || null, role_id: form.role_id, department: form.department || null, status: "invited", invited_by: email });
    }, "Invitation saved. The person gets access the first time they sign in with that email.");
    setInviting(false);
    setForm({ email: "", full_name: "", role_id: "", department: "" });
  };

  const patch = (m: Member, values: Partial<Member>, ok: string) =>
    act(() => {
      if (demo) {
        demoMembers = demoMembers.map((x) => (x.id === m.id ? { ...x, ...values } : x));
        return;
      }
      return supabase().from("organization_members").update(values).eq("id", m.id);
    }, ok);

  return (
    <>
      <PageHead
        actions={can("team.create") ? <button className="nma-btn nma-btn--primary" onClick={() => setInviting(true)} type="button"><UserPlus size={18} /> Invite member</button> : null}
        sub="People who can sign in to this organization, and what each may do."
        title="Team members"
      />
      {error || rolesError ? <div className="nma-alert" role="alert">{error ?? rolesError}</div> : null}
      <section className="nma-card nmp-tablecard">
        {loading ? <div aria-busy="true" className="nmp-skeleton"><i /><i /><i /></div> : (
          <div className="nmp-tablewrap">
            <table className="nmp-table">
              <thead><tr><th>Member</th><th>Role</th><th>Department</th><th>Status</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="is-title"><span className="nmp-person"><span className="nma-avatar">{initials(m.full_name || m.email)}</span><span><b>{m.full_name || m.email.split("@")[0]}</b><small>{m.email}</small></span></span></td>
                    <td>
                      {can("team.edit") && m.email !== email ? (
                        <select aria-label={`Role for ${m.email}`} onChange={(e) => void patch(m, { role_id: e.target.value }, "Role updated.")} value={m.role_id}>
                          {assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                      ) : roleName(m.role_id)}
                    </td>
                    <td>{m.department || <span className="nmp-muted">None</span>}</td>
                    <td>{pill(m.status)}</td>
                    <td className="nmp-actions">
                      {can("team.edit") && m.email !== email ? <button className="nma-btn" onClick={() => void patch(m, { status: m.status === "suspended" ? "active" : "suspended" }, m.status === "suspended" ? "Member reactivated." : "Member suspended.")} type="button">{m.status === "suspended" ? "Reactivate" : "Suspend"}</button> : null}
                      {can("team.delete") && m.email !== email ? <button aria-label={`Remove ${m.email}`} className="nma-iconbtn" onClick={() => setDoomed(m)} type="button"><Trash size={16} /></button> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {members.length === 0 ? <div className="nmp-empty"><b>No team members yet.</b><p>Invite the people who will use this platform.</p></div> : null}
          </div>
        )}
      </section>
      {inviting ? (
        <div className="nma-modal" onMouseDown={() => setInviting(false)} role="presentation">
          <form className="nma-modal__card nmp-form" noValidate onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => void invite(e)}>
            <header className="nmp-form__head"><h3>Invite a member</h3></header>
            <div className="nmp-form__grid">
              <Field label="Email *"><input autoFocus onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" value={form.email} /></Field>
              <Field label="Name"><input onChange={(e) => setForm({ ...form, full_name: e.target.value })} value={form.full_name} /></Field>
              <Field label="Role *"><select onChange={(e) => setForm({ ...form, role_id: e.target.value })} value={form.role_id}><option value="">Choose…</option>{assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
              <Field label="Department"><input onChange={(e) => setForm({ ...form, department: e.target.value })} value={form.department} /></Field>
            </div>
            <p className="nmp-muted">An invitation email is not sent yet (needs an email provider). Tell the person to sign in with this address.</p>
            <div className="nma-modal__actions"><button className="nma-btn" onClick={() => setInviting(false)} type="button">Cancel</button><button className="nma-btn nma-btn--primary" type="submit">Save invitation</button></div>
          </form>
        </div>
      ) : null}
      <Confirm action="Remove" onCancel={() => setDoomed(null)} onConfirm={() => { const t = doomed; setDoomed(null); if (t) void act(() => { if (demo) { demoMembers = demoMembers.filter((x) => x.id !== t.id); return; } return supabase().from("organization_members").delete().eq("id", t.id); }, "Member removed."); }} open={Boolean(doomed)} text="They lose access to this organization straight away. Records they created stay." title={`Remove ${doomed?.email ?? "this member"}?`} />
    </>
  );
}

// ── Roles and permissions ───────────────────────────────────────────────────
export function RolesPage() {
  const { org, mode, can } = usePlatform();
  const toast = useToast();
  const { roles, error, reload } = useRoles();
  const [selected, setSelected] = useState("");
  const [granted, setGranted] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const demo = mode === "demo";
  const role = roles.find((r) => r.id === selected) ?? roles[0];

  useEffect(() => {
    if (!role) return;
    if (demo || role.is_system) {
      const s = new Set<string>();
      if (role.is_system) MODULES.forEach((m) => ACTIONS.forEach((a) => systemRoleAllows(role.key, m.id, a) && s.add(`${m.id}.${a}`)));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
      setGranted((g) => (demo && !role.is_system ? g : s));
      return;
    }
    void supabase().from("role_permissions").select("permission_key").eq("role_id", role.id).then(({ data }) => setGranted(new Set(((data as { permission_key: string }[] | null) ?? []).map((r) => r.permission_key))));
  }, [role, demo]);

  const editable = Boolean(role && !role.is_system && can("team.edit"));

  const toggle = async (perm: string) => {
    if (!role || !editable) return;
    const on = granted.has(perm);
    setGranted((g) => { const n = new Set(g); if (on) n.delete(perm); else n.add(perm); return n; });
    if (demo) return;
    const q = on ? supabase().from("role_permissions").delete().eq("role_id", role.id).eq("permission_key", perm) : supabase().from("role_permissions").insert({ role_id: role.id, permission_key: perm });
    const { error: err } = await q;
    if (err) toast(friendly(err.message), "err");
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = name.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z]+/g, "_").replace(/^_|_$/g, "") || "custom";
    if (demo) { toast("Custom roles are saved in a real organization, not in the preview.", "err"); return; }
    const { data, error: err } = await supabase().from("roles").insert({ org_id: org.id, key, name: label, description: "Custom role", is_system: false }).select("id").single();
    if (err) return toast(friendly(err.message), "err");
    // Start from read-only access so a new role never has more than it needs.
    const base = roles.find((r) => r.key === "read_only");
    if (base) {
      const { data: perms } = await supabase().from("role_permissions").select("permission_key").eq("role_id", base.id);
      if (perms?.length) await supabase().from("role_permissions").insert((perms as { permission_key: string }[]).map((p) => ({ role_id: (data as { id: string }).id, permission_key: p.permission_key })));
    }
    setName("");
    setSelected((data as { id: string }).id);
    await reload();
    toast("Role created with view-only access. Tick what it may do.");
  };

  return (
    <>
      <PageHead sub="Choose what each role can see and do. System roles are fixed; create custom roles for special cases." title="Roles & permissions" />
      {error ? <div className="nma-alert" role="alert">{error}</div> : null}
      <div className="nmp-roles">
        <aside className="nma-card">
          <ul>
            {roles.map((r) => (
              <li className={r.id === role?.id ? "is-active" : ""} key={r.id}>
                <button onClick={() => setSelected(r.id)} type="button"><b>{r.name}</b><small>{r.is_system ? "System role" : "Custom role"}</small></button>
              </li>
            ))}
          </ul>
          {can("team.edit") ? <form className="nmp-newrole" onSubmit={(e) => void create(e)}><input aria-label="New role name" onChange={(e) => setName(e.target.value)} placeholder="New custom role" value={name} /><button aria-label="Create role" className="nma-iconbtn" type="submit"><Plus size={16} /></button></form> : null}
        </aside>
        <section className="nma-card nmp-matrix">
          {role ? <header><h2>{role.name}</h2><p>{role.description}{editable ? "" : role.is_system ? " This is a system role and can't be edited." : ""}</p></header> : null}
          <table className="nmp-table">
            <thead><tr><th>Module</th>{ACTIONS.map((a) => <th className="is-center" key={a}>{a[0]!.toUpperCase() + a.slice(1)}</th>)}</tr></thead>
            <tbody>
              {MODULES.map((m) => (
                <tr className={org.modules.includes(m.id) ? "" : "is-off"} key={m.id}>
                  <td className="is-title">{m.name}{!org.modules.includes(m.id) ? <small> (switched off)</small> : null}</td>
                  {ACTIONS.map((a) => (
                    <td className="is-center" key={a}>
                      <input aria-label={`${m.name} ${a}`} checked={granted.has(`${m.id}.${a}`)} disabled={!editable} onChange={() => void toggle(`${m.id}.${a}`)} type="checkbox" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}

// ── Module management ───────────────────────────────────────────────────────
export function ModulesPage() {
  const { org, orgs, isPlatformAdmin, mode, refresh, setDemoModule } = usePlatform();
  const toast = useToast();
  const [targetId, setTargetId] = useState(org.id);
  const [confirmOff, setConfirmOff] = useState<ModuleId | null>(null);
  const [busy, setBusy] = useState("");
  const target = orgs.find((o) => o.id === targetId) ?? org;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
  useEffect(() => setTargetId(org.id), [org.id]);

  const set = async (id: ModuleId, enabled: boolean) => {
    setBusy(id);
    try {
      if (mode === "demo") {
        const def = moduleById(id)!;
        const missing = def.dependencies.find((d) => !target.modules.includes(d));
        const dependent = MODULES.find((m) => !enabled && target.modules.includes(m.id) && m.dependencies.includes(id));
        if (enabled && def.masterOnly && !target.is_master) throw new Error(`${def.name} is only available for the NextMinds workspace for now.`);
        if (enabled && missing) throw new Error(`${def.name} needs the ${moduleById(missing)?.name} module first.`);
        if (dependent) throw new Error(`Turn off ${dependent.name} first, it depends on ${def.name}.`);
        setDemoModule(target.id, id, enabled);
      } else {
        const { error } = await supabase().rpc("set_org_module", { p_org: target.id, p_module: id, p_enabled: enabled });
        if (error) throw new Error(error.message);
        await refresh();
      }
      toast(enabled ? "Module switched on." : "Module switched off. Its data is kept.");
    } catch (e) {
      toast(e instanceof Error ? friendly(e.message) : "Could not change the module.", "err");
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <PageHead
        actions={isPlatformAdmin && orgs.length > 1 ? <select aria-label="Organization" className="nma-btn" onChange={(e) => setTargetId(e.target.value)} value={target.id}>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select> : null}
        sub={isPlatformAdmin ? `Switch modules on or off for ${target.name}. Switching a module off hides it and blocks its data; nothing is deleted.` : "The modules included in your plan. NextMinds can switch more on for you."}
        title="Module management"
      />
      <div className="nmp-modules">
        {MODULES.map((m) => {
          const on = target.modules.includes(m.id);
          const blocked = m.masterOnly && !target.is_master && !m.core;
          return (
            <article className={`nma-card nmp-module ${on ? "is-on" : ""}`} key={m.id}>
              <header>
                <h3>{m.name}</h3>
                <span className={`nmp-switch ${on ? "is-on" : ""}`}>
                  <input aria-label={`${m.name} module`} checked={on} disabled={m.core || !isPlatformAdmin || busy === m.id || (blocked && !on)} onChange={(e) => (e.target.checked ? void set(m.id, true) : setConfirmOff(m.id))} type="checkbox" />
                  <i />
                </span>
              </header>
              <p>{m.description}</p>
              <footer>
                <small>v{m.version}</small>
                {m.core ? <small>Always on</small> : null}
                {m.dependencies.length ? <small>Needs {m.dependencies.map((d) => moduleById(d)?.name).join(", ")}</small> : null}
                {blocked ? <small>NextMinds workspace only for now</small> : null}
              </footer>
            </article>
          );
        })}
      </div>
      <Confirm action="Switch off" onCancel={() => setConfirmOff(null)} onConfirm={() => { const id = confirmOff; setConfirmOff(null); if (id) void set(id, false); }} open={Boolean(confirmOff)} text={`${moduleById(confirmOff ?? "crm")?.name} disappears from the menu and its data stops answering requests. Nothing is deleted; switch it back on to restore it.`} title={`Switch off ${moduleById(confirmOff ?? "crm")?.name}?`} />
    </>
  );
}

// ── Business settings ───────────────────────────────────────────────────────
const hex = /^#[0-9a-fA-F]{6}$/;
const ZONES = ["America/Toronto", "America/Vancouver", "America/New_York", "America/Chicago", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Manila", "Asia/Singapore", "Australia/Sydney", "UTC"];
const CURRENCIES = ["CAD", "USD", "EUR", "GBP", "AUD", "PHP", "SGD"];

export function SettingsPage() {
  const { org, mode, can, refresh } = usePlatform();
  const toast = useToast();
  const [theme, setTheme] = useTheme();
  const [tab, setTab] = useState<"profile" | "branding" | "regional" | "security" | "preferences">("profile");
  const [f, setF] = useState({ name: org.name, legal_name: "", email: "", phone: "", website: "", street: "", city: "", region: "", postal: "", country: "", logo_url: org.logo_url ?? "", timezone: org.timezone, currency: org.currency, locale: org.locale });
  const [brand, setBrand] = useState<Brand>(org.brand);
  const [busy, setBusy] = useState(false);
  const canEdit = can("settings.edit");

  useEffect(() => {
    setBrand(org.brand);
    setF((x) => ({ ...x, name: org.name, logo_url: org.logo_url ?? "", timezone: org.timezone, currency: org.currency, locale: org.locale }));
    if (mode === "live") {
      void supabase().from("organizations").select("legal_name,email,phone,website,address").eq("id", org.id).maybeSingle().then(({ data }) => {
        if (!data) return;
        const a = (data.address ?? {}) as Record<string, string>;
        setF((x) => ({ ...x, legal_name: data.legal_name ?? "", email: data.email ?? "", phone: data.phone ?? "", website: data.website ?? "", street: a.street ?? "", city: a.city ?? "", region: a.region ?? "", postal: a.postal ?? "", country: a.country ?? "" }));
      });
    }
  }, [org.id, org.name, org.brand, org.logo_url, org.timezone, org.currency, org.locale, mode]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return toast("The business name is required.", "err");
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return toast("Enter a valid business email.", "err");
    if (f.logo_url && !/^https?:\/\//.test(f.logo_url)) return toast("The logo link must start with https://", "err");
    for (const [k, v] of Object.entries(brand)) if (!hex.test(v)) return toast(`The ${k} colour must look like #00a1d6.`, "err");
    if (mode !== "live") return toast("Settings save in a real organization. The preview doesn't store changes.", "err");
    setBusy(true);
    const { error } = await supabase().from("organizations").update({
      name: f.name.trim(), legal_name: f.legal_name || null, email: f.email || null, phone: f.phone || null, website: f.website || null,
      address: { street: f.street, city: f.city, region: f.region, postal: f.postal, country: f.country }, logo_url: f.logo_url || null,
      brand, timezone: f.timezone, currency: f.currency, locale: f.locale,
    }).eq("id", org.id);
    setBusy(false);
    if (error) return toast(friendly(error.message), "err");
    await refresh();
    toast("Settings saved.");
  };

  const input = (key: keyof typeof f, label: string, type = "text") => <Field label={label}><input disabled={!canEdit} onChange={(e) => setF({ ...f, [key]: e.target.value })} type={type} value={f[key]} /></Field>;
  const tabs = [["profile", "Business profile"], ["branding", "Branding"], ["regional", "Regional"], ["security", "Security"], ["preferences", "My preferences"]] as const;

  return (
    <>
      <PageHead sub="Your business details, brand, region and security." title="Business settings" />
      <div className="nmp-tabs" role="tablist">
        {tabs.map(([k, l]) => <button aria-selected={tab === k} className={tab === k ? "is-on" : ""} key={k} onClick={() => setTab(k)} role="tab" type="button">{l}</button>)}
      </div>
      <form className="nma-card nmp-settings" noValidate onSubmit={(e) => void save(e)}>
        {tab === "profile" ? (
          <div className="nmp-form__grid">
            {input("name", "Business name *")}{input("legal_name", "Legal name")}{input("email", "Business email", "email")}{input("phone", "Phone", "tel")}{input("website", "Website", "url")}
            {input("street", "Street address")}{input("city", "City")}{input("region", "Province or state")}{input("postal", "Postal code")}{input("country", "Country")}
          </div>
        ) : null}
        {tab === "branding" ? (
          <>
            {input("logo_url", "Logo link", "url")}
            <p className="nmp-muted">Logo upload needs per-client storage and is next. For now paste the link to your logo.</p>
            <div className="nmp-colors">
              {(["primary", "secondary", "accent"] as const).map((k) => (
                <Field key={k} label={`${k[0]!.toUpperCase()}${k.slice(1)} colour`}>
                  <span className="nmp-color"><input aria-label={`${k} colour picker`} disabled={!canEdit} onChange={(e) => setBrand({ ...brand, [k]: e.target.value })} type="color" value={hex.test(brand[k]) ? brand[k] : "#000000"} /><input disabled={!canEdit} onChange={(e) => setBrand({ ...brand, [k]: e.target.value })} value={brand[k]} /></span>
                </Field>
              ))}
            </div>
            <div className="nmp-preview" style={{ "--p": brand.primary, "--s": brand.secondary } as React.CSSProperties}>
              <span>{f.logo_url ? <img alt="" src={f.logo_url} /> : <b>{initials(f.name)}</b>}</span><strong>{f.name}</strong><button className="nmp-preview__btn" type="button">Primary button</button>
            </div>
          </>
        ) : null}
        {tab === "regional" ? (
          <div className="nmp-form__grid">
            <Field label="Time zone"><select disabled={!canEdit} onChange={(e) => setF({ ...f, timezone: e.target.value })} value={f.timezone}>{[...new Set([f.timezone, ...ZONES])].map((z) => <option key={z}>{z}</option>)}</select></Field>
            <Field label="Currency"><select disabled={!canEdit} onChange={(e) => setF({ ...f, currency: e.target.value })} value={f.currency}>{[...new Set([f.currency, ...CURRENCIES])].map((z) => <option key={z}>{z}</option>)}</select></Field>
            <Field hint="For example en-CA, en-US, fr-CA" label="Locale">{<input disabled={!canEdit} onChange={(e) => setF({ ...f, locale: e.target.value })} value={f.locale} />}</Field>
          </div>
        ) : null}
        {tab === "security" ? (
          <ul className="nmp-security">
            <li><b>Sign-in</b><span>Email and password through Supabase Auth. Sessions are stored in this browser only.</span></li>
            <li><b>Access control</b><span>Every request is checked in the database against your role, your organization and the enabled modules.</span></li>
            <li><b>Your role</b><span>{org.role ?? "None"}</span></li>
            <li><b>Two-factor sign-in</b><span>Not enabled. It can be switched on in the Supabase project's Auth settings.</span></li>
          </ul>
        ) : null}
        {tab === "preferences" ? (
          <div className="nmp-form__grid">
            <Field label="Theme"><select onChange={(e) => setTheme(e.target.value as "dark" | "light")} value={theme}><option value="dark">Dark</option><option value="light">Light</option></select></Field>
          </div>
        ) : null}
        {tab !== "security" && tab !== "preferences" ? (
          <div className="nmp-savebar">{canEdit ? <button className="nma-btn nma-btn--primary" disabled={busy} type="submit">{busy ? "Saving…" : "Save changes"}</button> : <span className="nmp-muted">You can view these settings but not change them.</span>}</div>
        ) : null}
      </form>
    </>
  );
}

// ── Notifications ───────────────────────────────────────────────────────────
type Note = { id: string; kind: string; title: string; body: string; link: string | null; read_at: string | null; created_at: string };
let demoNotes: Note[] = [
  { id: "n1", kind: "lead", title: "New lead: Website redesign", body: "Ava Thompson came in through the contact form.", link: "/admin/m/crm/leads", read_at: null, created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: "n2", kind: "appointment", title: "New booking: Consultation", body: "Marcus Lee booked Tue 10:00.", link: "/admin/m/appointments/appointments", read_at: null, created_at: new Date(Date.now() - 86400000).toISOString() },
  { id: "n3", kind: "system", title: "Welcome to NextMinds", body: "Your platform is ready.", link: null, read_at: new Date().toISOString(), created_at: new Date(Date.now() - 4 * 86400000).toISOString() },
];
const KINDS = [["lead", "New leads"], ["order", "New orders"], ["appointment", "Appointment reminders"], ["task", "Task reminders"], ["message", "Messages"], ["system", "System"]] as const;
const NO_PREFS: Record<string, { app: boolean; email: boolean }> = {};

export function useNotifications() {
  const { org, mode, can } = usePlatform();
  const [notes, setNotes] = useState<Note[]>(mode === "demo" ? demoNotes : []);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (mode === "demo") return setNotes([...demoNotes]);
    if (mode !== "live" || !can("notifications.view")) return;
    const { data, error: err } = await supabase().from("notifications").select("id,kind,title,body,link,read_at,created_at").eq("org_id", org.id).order("created_at", { ascending: false }).limit(100);
    setError(err ? friendly(err.message) : null);
    setNotes((data as Note[] | null) ?? []);
  }, [mode, org.id, can]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
    void reload();
    const t = window.setInterval(() => void reload(), 60000);
    return () => window.clearInterval(t);
  }, [reload]);
  const markRead = async (ids: string[]) => {
    const now = new Date().toISOString();
    if (mode === "demo") demoNotes = demoNotes.map((n) => (ids.includes(n.id) ? { ...n, read_at: now } : n));
    else await supabase().from("notifications").update({ read_at: now }).in("id", ids);
    await reload();
  };
  return { notes, error, markRead, unread: notes.filter((n) => !n.read_at).length };
}

export function NotificationsPage() {
  const { notes, error, markRead } = useNotifications();
  const [prefs, setPrefs] = useStored("nma-notification-prefs", NO_PREFS);
  const get = (k: string) => prefs[k] ?? { app: true, email: false };
  const unread = notes.filter((n) => !n.read_at);
  return (
    <>
      <PageHead actions={<button className="nma-btn" disabled={!unread.length} onClick={() => void markRead(unread.map((n) => n.id))} type="button"><Check size={16} /> Mark all read</button>} sub="New leads, orders, bookings and system messages." title="Notifications" />
      {error ? <div className="nma-alert" role="alert">{error}</div> : null}
      <div className="nmp-notes">
        <section className="nma-card">
          {notes.length === 0 ? <div className="nmp-empty"><Bell size={32} weight="duotone" /><b>You're all caught up.</b><p>New leads, bookings and orders will appear here.</p></div> : (
            <ul>
              {notes.map((n) => (
                <li className={n.read_at ? "" : "is-unread"} key={n.id}>
                  <span className={`nmp-dot nmp-dot--${n.kind}`} />
                  <div><b>{n.title}</b><p>{n.body}</p><small>{timeAgo(n.created_at)}</small></div>
                  <div className="nmp-actions">
                    {n.link ? <a className="nma-btn" href={n.link} onClick={() => void markRead([n.id])}>Open</a> : null}
                    {!n.read_at ? <button aria-label="Mark as read" className="nma-iconbtn" onClick={() => void markRead([n.id])} type="button"><Check size={16} /></button> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside className="nma-card nmp-prefs">
          <h2>Delivery</h2>
          <p className="nmp-muted">Choose how you hear about each kind of event. Email delivery turns on once an email provider is connected.</p>
          <table>
            <thead><tr><th /><th><Bell size={14} /> In app</th><th><EnvelopeSimple size={14} /> Email</th></tr></thead>
            <tbody>
              {KINDS.map(([k, l]) => (
                <tr key={k}><td>{l}</td>
                  <td><input aria-label={`${l} in app`} checked={get(k).app} onChange={(e) => setPrefs({ ...prefs, [k]: { ...get(k), app: e.target.checked } })} type="checkbox" /></td>
                  <td><input aria-label={`${l} by email`} checked={get(k).email} onChange={(e) => setPrefs({ ...prefs, [k]: { ...get(k), email: e.target.checked } })} type="checkbox" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </aside>
      </div>
    </>
  );
}

export const useRolesForPages = useRoles;
export { useMemo };
