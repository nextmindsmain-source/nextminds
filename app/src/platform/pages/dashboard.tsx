import {
  ArrowRight,
  CalendarBlank,
  CalendarCheck,
  CheckSquare,
  CurrencyDollar,
  Handshake,
  Plus,
  Receipt,
  UserPlus,
  Users,
  UsersThree,
  VideoCamera,
  Package,
  EnvelopeSimple,
  ChartBar,
  type Icon,
} from "@phosphor-icons/react";
import { PLink } from "../plink";
import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useAdminData } from "@/components/admin/data";
import { initials, timeAgo } from "@/components/admin/ui";

import { useFormat } from "../crud";
import { usePlatform } from "../context";
import { type Row } from "../entities";
import { demoActivity, useDemoVersion, useTable } from "../store";

const MUTED = "var(--nma-muted)";
const GRID = "var(--nma-line)";
type Period = "month" | "quarter" | "year";
const PERIODS: Record<Period, { label: string; days: number; unit: "week" | "month"; buckets: number }> = {
  month: { label: "Month", days: 30, unit: "week", buckets: 5 },
  quarter: { label: "Quarter", days: 90, unit: "week", buckets: 13 },
  year: { label: "Year", days: 365, unit: "month", buckets: 12 },
};

const DAY = 86400000;
const created = (r: Row, key = "created_at") => new Date(String(r[key] ?? 0)).getTime();

/** Counts (or sums) rows per time bucket, oldest first. */
function series(rows: Row[], p: (typeof PERIODS)[Period], value: (r: Row) => number = () => 1, key = "created_at", cumulative = false) {
  const now = Date.now();
  const span = p.unit === "week" ? 7 * DAY : 30.4 * DAY;
  const out = Array.from({ length: p.buckets }, (_, i) => {
    const end = now - (p.buckets - 1 - i) * span;
    const d = new Date(end);
    return { name: p.unit === "week" ? d.toLocaleDateString("en-CA", { month: "short", day: "numeric" }) : d.toLocaleDateString("en-CA", { month: "short" }), start: end - span, end, value: 0 };
  });
  for (const r of rows) {
    const t = created(r, key);
    const b = out.find((x) => t > x.start && t <= x.end);
    if (b) b.value += value(r);
  }
  if (cumulative) {
    let base = rows.filter((r) => created(r, key) <= out[0]!.start).reduce((s, r) => s + value(r), 0);
    for (const b of out) {
      base += b.value;
      b.value = base;
    }
  }
  return out;
}

function Kpi({ icon: I, label, value, note, to, tone = "" }: { icon: Icon; label: string; value: string | number; note?: string; to: string; tone?: string }) {
  return (
    <PLink className={`nmp-kpi ${tone}`} to={to}>
      <span className="nmp-kpi__icon">
        <I size={18} weight="duotone" />
      </span>
      <small>{label}</small>
      <b>{value}</b>
      {note ? <em>{note}</em> : null}
    </PLink>
  );
}

function ChartCard({ title, sub, children, empty }: { title: string; sub: string; children: React.ReactNode; empty: boolean }) {
  return (
    <section className="nma-card nmp-chart">
      <header>
        <h2>{title}</h2>
        <p>{sub}</p>
      </header>
      {empty ? <p className="nmp-chartempty">No data in this period yet.</p> : <div className="nmp-chart__body">{children}</div>}
    </section>
  );
}

const tip = { contentStyle: { background: "var(--nma-panel)", border: "1px solid var(--nma-line)", borderRadius: 10, color: "var(--nma-ink)", fontSize: 13 } };

/** Picks a column count so the last row of tiles is full (for example 10 tiles in 5 columns). */
function evenGrid(el: Element) {
  if (!(el instanceof HTMLElement)) return;
  const n = el.children.length;
  const cols = [4, 5, 3, 2, 6].find((c) => n >= c && n % c === 0) ?? Math.min(4, Math.max(1, n));
  el.style.setProperty("--cols", String(cols));
}

export function PlatformDashboard() {
  // Runs after every render, because the tile count changes with the modules that are on.
  useEffect(() => {
    document.querySelectorAll("[data-even]").forEach(evenGrid);
  });
  const { org, has, can, mode, email } = usePlatform();
  const { tasks, enquiries } = useAdminData();
  const format = useFormat();
  const [period, setPeriod] = useState<Period>("month");
  const p = PERIODS[period];
  useDemoVersion();

  const on = (m: string) => has(m) && can(`${m}.view`);
  const contacts = useTable("contacts", on("crm")).rows;
  const leads = useTable("leads", on("crm")).rows;
  const deals = useTable("deals", on("crm")).rows;
  const stagesRows = useTable("pipeline_stages", on("crm")).rows;
  const appts = useTable("appointments", on("appointments")).rows;
  const events = useTable("events", on("calendar")).rows;
  const orders = useTable("orders", on("ecommerce")).rows;
  const convos = useTable("conversations", on("ai_assistant")).rows;

  const [now] = useState(() => Date.now());
  const since = now - p.days * DAY;
  const todayKey = new Date().toDateString();
  const paid = orders.filter((o) => !["cancelled", "refunded", "pending"].includes(String(o.status)));
  const revenue = paid.filter((o) => created(o) > since).reduce((s, o) => s + Number(o.total), 0);
  const openDeals = deals.filter((d) => d.status === "open");
  const upcomingAppts = appts.filter((a) => created(a, "starts_at") > now && !["cancelled", "no_show"].includes(String(a.status)));
  const upcomingEvents = events.filter((e) => created(e, "starts_at") > now && created(e, "starts_at") < now + 14 * DAY);
  const dueToday = tasks.filter((t) => t.status !== "done" && t.due_date && new Date(`${t.due_date}T12:00:00`).toDateString() === todayKey).length;
  const customers = contacts.filter((c) => c.lifecycle_stage === "customer");

  const stageName = (id: unknown) => String(stagesRows.find((s) => s.id === id)?.name ?? "No stage");
  const pipeline = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of openDeals) m.set(stageName(d.stage_id), (m.get(stageName(d.stage_id)) ?? 0) + Number(d.value));
    return [...m].map(([name, value]) => ({ name, value }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openDeals.length, stagesRows.length]);

  const tasksDone = tasks.filter((t) => t.status === "done").length;

  const feed = useMemo(() => {
    const items: { at: string; text: string; kind: string; name: string }[] = [];
    contacts.slice(0, 20).forEach((c) => items.push({ at: String(c.created_at), kind: c.lifecycle_stage === "customer" ? "New customer" : "New contact", text: String(c.full_name), name: String(c.full_name) }));
    leads.slice(0, 20).forEach((l) => items.push({ at: String(l.created_at), kind: "New lead", text: String(l.title), name: String(l.title) }));
    appts.slice(0, 20).forEach((a) => items.push({ at: String(a.created_at ?? a.starts_at), kind: "Appointment booked", text: `${a.customer_name}`, name: String(a.customer_name) }));
    orders.slice(0, 20).forEach((o) => items.push({ at: String(o.created_at), kind: "New order", text: `${o.number} · ${format.money(o.total)}`, name: String(o.number) }));
    convos.slice(0, 20).forEach((c) => items.push({ at: String(c.updated_at), kind: "Message", text: String(c.visitor_name || "A visitor"), name: String(c.visitor_name || "V") }));
    tasks.filter((t) => t.status === "done").slice(0, 10).forEach((t) => items.push({ at: t.updated_at, kind: "Task completed", text: t.title, name: t.title }));
    enquiries.slice(0, 10).forEach((q) => items.push({ at: q.created_at, kind: "Website enquiry", text: q.name, name: q.name }));
    return items.filter((i) => i.at && i.at !== "undefined").sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 9);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contacts, leads, appts, orders, convos, tasks, enquiries]);

  const actions: { label: string; to: string; icon: Icon; module: string; perm?: string }[] = [
    { label: "Add contact", to: "/admin/m/crm/contacts?new=1", icon: UserPlus, module: "crm" },
    { label: "Create lead", to: "/admin/m/crm/leads?new=1", icon: Handshake, module: "crm" },
    { label: "Create task", to: "/admin/tasks", icon: CheckSquare, module: "tasks" },
    { label: "Schedule appointment", to: "/admin/m/appointments/appointments?new=1", icon: CalendarCheck, module: "appointments" },
    { label: "Add calendar event", to: "/admin/m/calendar/events?new=1", icon: CalendarBlank, module: "calendar" },
    { label: "Create blog post", to: "/admin/m/content/articles?new=1", icon: VideoCamera, module: "content" },
    { label: "Add product", to: "/admin/m/ecommerce/products?new=1", icon: Package, module: "ecommerce" },
    { label: "View reports", to: "/admin/m/reports/reports", icon: ChartBar, module: "reports" },
  ].filter((a) => has(a.module) && can(a.module === "reports" || a.module === "tasks" ? `${a.module}.view` : `${a.module}.create`));

  const name = (email.split("@")[0] ?? "there").replace(/^./, (c) => c.toUpperCase());
  const hour = new Date().getHours();
  const noModules = !["crm", "tasks", "calendar", "appointments", "ecommerce", "ai_assistant", "website"].some(on);

  return (
    <div className="nmp-dash">
      <header className="nmp-dash__head">
        <div>
          <small>{new Date().toLocaleDateString(org.locale, { weekday: "long", month: "long", day: "numeric", timeZone: org.timezone })}</small>
          <h1>
            {hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}, {name}
          </h1>
          <p>{org.name} business overview{mode === "demo" ? " (sample data for preview only)" : ""}</p>
        </div>
        <div className="nmp-seg" role="radiogroup" aria-label="Period">
          {(Object.keys(PERIODS) as Period[]).map((k) => (
            <button aria-checked={period === k} className={period === k ? "is-on" : ""} key={k} onClick={() => setPeriod(k)} role="radio" type="button">
              {PERIODS[k].label}
            </button>
          ))}
        </div>
      </header>

      {actions.length ? (
        <div className="nmp-quick" aria-label="Quick actions" data-even>
          {actions.map((a) => (
            <PLink className="nma-btn" key={a.label} to={a.to}>
              <a.icon size={16} /> {a.label}
            </PLink>
          ))}
        </div>
      ) : null}

      {noModules ? (
        <div className="nma-card nmp-denied">
          <Plus size={32} weight="duotone" />
          <h2>Nothing is switched on yet</h2>
          <p>Business modules such as CRM, Calendar and Ecommerce are turned on per organization. Ask NextMinds to activate the ones you need.</p>
        </div>
      ) : null}

      <div className="nmp-kpis" data-even>
        {on("crm") ? (
          <>
            <Kpi icon={Users} label="Total contacts" note={`${contacts.filter((c) => created(c) > since).length} new this ${period}`} to="/admin/m/crm/contacts" value={contacts.length} />
            <Kpi icon={UserPlus} label="New leads" note={`${leads.length} in total`} to="/admin/m/crm/leads" tone="is-hero" value={leads.filter((l) => l.status === "new").length} />
            <Kpi icon={UsersThree} label="Active customers" to="/admin/m/ecommerce/customers" value={customers.length} />
            <Kpi icon={Handshake} label="Open deals" note={format.money(openDeals.reduce((s, d) => s + Number(d.value), 0))} to="/admin/m/crm/pipeline" value={openDeals.length} />
          </>
        ) : null}
        {has("tasks") ? <Kpi icon={CheckSquare} label="Tasks due today" note={`${tasksDone} completed`} to="/admin/tasks" value={dueToday} /> : null}
        {has("website") ? <Kpi icon={EnvelopeSimple} label="New website enquiries" note={`${enquiries.length} in total`} to="/admin/enquiries" value={enquiries.filter((q) => q.status === "new").length} /> : null}
        {on("appointments") ? <Kpi icon={CalendarCheck} label="Upcoming appointments" to="/admin/m/appointments/appointments" value={upcomingAppts.length} /> : null}
        {on("calendar") ? <Kpi icon={CalendarBlank} label="Calendar, next 14 days" to="/admin/m/calendar/calendar" value={upcomingEvents.length} /> : null}
        {on("ecommerce") ? (
          <>
            <Kpi icon={Receipt} label="Total orders" note={`${orders.filter((o) => created(o) > since).length} this ${period}`} to="/admin/m/ecommerce/orders" value={orders.length} />
            <Kpi icon={CurrencyDollar} label={`Revenue, ${p.label.toLowerCase()}`} note="Paid orders" to="/admin/m/reports/reports" tone="is-hero" value={format.money(revenue)} />
          </>
        ) : null}
      </div>

      <div className="nmp-grid">
        {on("ecommerce") ? (
          <ChartCard empty={paid.length === 0} sub="Paid orders per period" title="Revenue overview">
            <ResponsiveContainer height={220} width="100%">
              <AreaChart data={series(paid, p, (o) => Number(o.total))}>
                <defs>
                  <linearGradient id="nmpRev" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--nma-accent)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--nma-accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis axisLine={false} dataKey="name" stroke={MUTED} tickLine={false} />
                <YAxis axisLine={false} stroke={MUTED} tickFormatter={(v: number) => `$${v}`} tickLine={false} width={48} />
                <Tooltip {...tip} formatter={(v) => format.money(v)} />
                <Area dataKey="value" fill="url(#nmpRev)" stroke="var(--nma-accent)" strokeWidth={2} type="monotone" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        ) : null}
        {on("crm") ? (
          <ChartCard empty={leads.length + contacts.length === 0} sub="New leads and contacts" title="Lead acquisition">
            <ResponsiveContainer height={220} width="100%">
              <BarChart data={series([...leads, ...contacts.filter((c) => c.lifecycle_stage === "lead")], p)}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis axisLine={false} dataKey="name" stroke={MUTED} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} stroke={MUTED} tickLine={false} width={32} />
                <Tooltip {...tip} cursor={{ fill: "var(--nma-panel2)" }} />
                <Bar dataKey="value" fill="var(--nma-accent)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        ) : null}
        {on("crm") ? (
          <ChartCard empty={pipeline.length === 0} sub="Open deal value by stage" title="Sales performance">
            <ResponsiveContainer height={220} width="100%">
              <BarChart data={pipeline} layout="vertical">
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis axisLine={false} stroke={MUTED} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} tickLine={false} type="number" />
                <YAxis axisLine={false} dataKey="name" stroke={MUTED} tickLine={false} type="category" width={90} />
                <Tooltip {...tip} cursor={{ fill: "var(--nma-panel2)" }} formatter={(v) => format.money(v)} />
                <Bar dataKey="value" fill="var(--nma-green)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        ) : null}
        {on("appointments") ? (
          <ChartCard empty={appts.length === 0} sub="Appointments per period" title="Appointment trends">
            <ResponsiveContainer height={220} width="100%">
              <LineChart data={series(appts, p, () => 1, "starts_at")}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis axisLine={false} dataKey="name" stroke={MUTED} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} stroke={MUTED} tickLine={false} width={32} />
                <Tooltip {...tip} />
                <Line dataKey="value" dot={{ r: 3 }} stroke="var(--nma-violet)" strokeWidth={2} type="monotone" />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        ) : null}
        {has("tasks") ? (
          <ChartCard empty={tasks.length === 0} sub="Done against still open" title="Task completion">
            <ResponsiveContainer height={220} width="100%">
              <PieChart>
                <Pie data={[{ name: "Done", value: tasksDone }, { name: "Open", value: tasks.length - tasksDone }]} dataKey="value" innerRadius={58} outerRadius={84} paddingAngle={3} stroke="none">
                  <Cell fill="var(--nma-green)" />
                  <Cell fill="var(--nma-line)" />
                </Pie>
                <Tooltip {...tip} />
              </PieChart>
            </ResponsiveContainer>
            <p className="nmp-donut">{tasks.length ? Math.round((tasksDone / tasks.length) * 100) : 0}% complete</p>
          </ChartCard>
        ) : null}
        {on("crm") ? (
          <ChartCard empty={customers.length === 0} sub="Customers over time" title="Customer growth">
            <ResponsiveContainer height={220} width="100%">
              <AreaChart data={series(customers, p, () => 1, "created_at", true)}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis axisLine={false} dataKey="name" stroke={MUTED} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} stroke={MUTED} tickLine={false} width={32} />
                <Tooltip {...tip} />
                <Area dataKey="value" fill="var(--nma-green)" fillOpacity={0.15} stroke="var(--nma-green)" strokeWidth={2} type="monotone" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        ) : null}

        <section className="nma-card nmp-activity">
          <header>
            <h2>Recent activity</h2>
            <p>Newest first, from your own records</p>
          </header>
          {feed.length === 0 ? (
            <p className="nmp-chartempty">Activity from your modules will show up here.</p>
          ) : (
            <ul>
              {feed.map((f, i) => (
                <li key={i}>
                  <span className="nma-avatar">{initials(f.name)}</span>
                  <div>
                    <b>{f.text}</b>
                    <small>{f.kind}</small>
                  </div>
                  <time>{timeAgo(f.at)}</time>
                </li>
              ))}
            </ul>
          )}
          {mode === "demo" && demoActivity().length ? <small className="nmp-muted">{demoActivity().length} changes made in this preview.</small> : null}
          <PLink className="nmp-more" to="/admin/m/notifications/inbox">
            Open notifications <ArrowRight size={14} />
          </PLink>
        </section>
      </div>
    </div>
  );
}
