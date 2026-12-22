import { DownloadSimple } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useAdminData } from "@/components/admin/data";
import { PageHead } from "@/components/admin/ui";

import { useFormat } from "../crud";
import { usePlatform } from "../context";
import type { Row } from "../entities";
import { useTable } from "../store";

const DAY = 86400000;
const at = (r: Row, k = "created_at") => new Date(String(r[k] ?? 0)).getTime();
const tip = { contentStyle: { background: "var(--nma-panel)", border: "1px solid var(--nma-line)", borderRadius: 10, color: "var(--nma-ink)", fontSize: 13 } };
const count = (rows: Row[], key: string) => {
  const m = new Map<string, number>();
  for (const r of rows) m.set(String(r[key] || "unknown"), (m.get(String(r[key] || "unknown")) ?? 0) + 1);
  return [...m].map(([name, value]) => ({ name: name.replace(/_/g, " "), value })).sort((a, b) => b.value - a.value);
};

type Block = { title: string; module: string; stats: [string, string | number][]; chart?: { name: string; value: number }[]; chartLabel?: string };

function BlockCard({ b }: { b: Block }) {
  return (
    <section className="nma-card nmp-chart">
      <header><h2>{b.title}</h2></header>
      <dl className="nmp-stats">
        {b.stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      {b.chart && b.chart.length ? (
        <div className="nmp-chart__body">
          <ResponsiveContainer height={170} width="100%">
            <BarChart data={b.chart}>
              <CartesianGrid stroke="var(--nma-line)" vertical={false} />
              <XAxis axisLine={false} dataKey="name" stroke="var(--nma-muted)" tickLine={false} />
              <YAxis allowDecimals={false} axisLine={false} stroke="var(--nma-muted)" tickLine={false} width={30} />
              <Tooltip {...tip} cursor={{ fill: "var(--nma-panel2)" }} />
              <Bar dataKey="value" fill="var(--nma-accent)" name={b.chartLabel ?? "Count"} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <p className="nmp-chartempty">No data yet.</p>}
    </section>
  );
}

function useReport() {
  const { has, can } = usePlatform();
  const [now] = useState(() => Date.now());
  const format = useFormat();
  const { tasks, projects } = useAdminData();
  const on = (m: string) => has(m) && can(`${m}.view`);
  const contacts = useTable("contacts", on("crm")).rows;
  const leads = useTable("leads", on("crm")).rows;
  const deals = useTable("deals", on("crm")).rows;
  const appts = useTable("appointments", on("appointments")).rows;
  const orders = useTable("orders", on("ecommerce")).rows;
  const campaigns = useTable("campaigns", on("email_marketing")).rows;
  const subscribers = useTable("subscribers", on("email_marketing")).rows;

  return useMemo(() => {
    const blocks: Block[] = [];
    if (on("crm")) {
      const won = deals.filter((d) => d.status === "won");
      const lost = deals.filter((d) => d.status === "lost");
      const rate = won.length + lost.length ? Math.round((won.length / (won.length + lost.length)) * 100) : 0;
      blocks.push({ title: "CRM performance", module: "crm", stats: [["Contacts", contacts.length], ["Open deals", deals.filter((d) => d.status === "open").length], ["Won deals", won.length], ["Win rate", `${rate}%`]], chart: count(contacts, "lifecycle_stage"), chartLabel: "Contacts" });
      blocks.push({ title: "Lead generation", module: "crm", stats: [["Leads", leads.length], ["Last 30 days", leads.filter((l) => at(l) > now - 30 * DAY).length], ["Qualified", leads.filter((l) => l.status === "qualified").length]], chart: count(leads, "source"), chartLabel: "Leads" });
      blocks.push({ title: "Sales", module: "crm", stats: [["Won value", format.money(won.reduce((s, d) => s + Number(d.value), 0))], ["Open pipeline", format.money(deals.filter((d) => d.status === "open").reduce((s, d) => s + Number(d.value), 0))], ["Lost value", format.money(lost.reduce((s, d) => s + Number(d.value), 0))]], chart: count(deals, "status"), chartLabel: "Deals" });
    }
    if (on("ecommerce")) {
      const paid = orders.filter((o) => !["cancelled", "refunded", "pending"].includes(String(o.status)));
      const rev = paid.reduce((s, o) => s + Number(o.total), 0);
      blocks.push({ title: "Revenue and orders", module: "ecommerce", stats: [["Revenue (paid)", format.money(rev)], ["Orders", orders.length], ["Average order", format.money(paid.length ? rev / paid.length : 0)], ["Refunded", orders.filter((o) => o.status === "refunded").length]], chart: count(orders, "status"), chartLabel: "Orders" });
    }
    if (on("appointments")) blocks.push({ title: "Appointments", module: "appointments", stats: [["Total", appts.length], ["Upcoming", appts.filter((a) => at(a, "starts_at") > now && a.status !== "cancelled").length], ["Cancelled", appts.filter((a) => a.status === "cancelled").length], ["No-shows", appts.filter((a) => a.status === "no_show").length]], chart: count(appts, "status"), chartLabel: "Appointments" });
    if (has("tasks")) {
      const done = tasks.filter((t) => t.status === "done").length;
      blocks.push({ title: "Tasks", module: "tasks", stats: [["Total", tasks.length], ["Done", done], ["Completion", `${tasks.length ? Math.round((done / tasks.length) * 100) : 0}%`], ["Overdue", tasks.filter((t) => t.status !== "done" && t.due_date && new Date(`${t.due_date}T23:59:59`).getTime() < now).length]], chart: count(tasks as unknown as Row[], "status"), chartLabel: "Tasks" });
    }
    if (has("projects")) blocks.push({ title: "Project progress", module: "projects", stats: [["Projects", projects.length], ...projects.slice(0, 3).map((p) => { const t = tasks.filter((x) => x.project_id === p.id); const d = t.filter((x) => x.status === "done").length; return [p.name, `${t.length ? Math.round((d / t.length) * 100) : 0}%`] as [string, string]; })] });
    if (on("email_marketing")) blocks.push({ title: "Marketing performance", module: "email_marketing", stats: [["Campaigns", campaigns.length], ["Sent", campaigns.filter((c) => c.status === "sent").length], ["Subscribers", subscribers.filter((s) => s.status === "subscribed").length], ["Unsubscribed", subscribers.filter((s) => s.status === "unsubscribed").length]], chart: count(campaigns, "status"), chartLabel: "Campaigns" });
    return blocks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contacts, leads, deals, appts, orders, campaigns, subscribers, tasks, projects, has, can, format, now]);
}

export function ReportsPage() {
  const blocks = useReport();
  const exportCsv = () => {
    const lines = ["Report,Measure,Value", ...blocks.flatMap((b) => b.stats.map(([k, v]) => `"${b.title}","${k}","${String(v).replace(/"/g, '""')}"`))];
    const url = URL.createObjectURL(new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "nextminds-report.csv" });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <PageHead actions={<button className="nma-btn" disabled={!blocks.length} onClick={exportCsv} type="button"><DownloadSimple size={16} /> Export CSV</button>} sub="Calculated live from your records, for the modules that are switched on." title="Reports" />
      {blocks.length === 0 ? <div className="nma-card nmp-empty"><b>No reports available.</b><p>Reports appear for each business module that is switched on and that you may view.</p></div> : <div className="nmp-grid">{blocks.map((b) => <BlockCard b={b} key={b.title} />)}</div>}
      <p className="nmp-muted" style={{ marginTop: "1rem" }}>Saved and scheduled reports are not built yet.</p>
    </>
  );
}

export function PerformancePage() {
  const { has, can } = usePlatform();
  const format = useFormat();
  const [days, setDays] = useState(30);
  const on = (m: string) => has(m) && can(`${m}.view`);
  const contacts = useTable("contacts", on("crm")).rows;
  const deals = useTable("deals", on("crm")).rows;
  const orders = useTable("orders", on("ecommerce")).rows;
  const appts = useTable("appointments", on("appointments")).rows;

  const [now] = useState(() => Date.now());
  const cur = (r: Row, k = "created_at") => at(r, k) > now - days * DAY;
  const prev = (r: Row, k = "created_at") => at(r, k) <= now - days * DAY && at(r, k) > now - 2 * days * DAY;
  const paid = orders.filter((o) => !["cancelled", "refunded", "pending"].includes(String(o.status)));
  const sum = (rows: Row[], k: string) => rows.reduce((s, r) => s + Number(r[k]), 0);

  const rows: { label: string; now: number; before: number; fmt: (n: number) => string }[] = [];
  const plain = (n: number) => String(n);
  if (on("crm")) {
    rows.push({ label: "New contacts", now: contacts.filter((c) => cur(c)).length, before: contacts.filter((c) => prev(c)).length, fmt: plain });
    rows.push({ label: "Deals won (value)", now: sum(deals.filter((d) => d.status === "won" && cur(d, "updated_at")), "value"), before: sum(deals.filter((d) => d.status === "won" && prev(d, "updated_at")), "value"), fmt: format.money });
  }
  if (on("ecommerce")) {
    rows.push({ label: "Revenue", now: sum(paid.filter((o) => cur(o)), "total"), before: sum(paid.filter((o) => prev(o)), "total"), fmt: format.money });
    rows.push({ label: "Orders", now: orders.filter((o) => cur(o)).length, before: orders.filter((o) => prev(o)).length, fmt: plain });
  }
  if (on("appointments")) rows.push({ label: "Appointments", now: appts.filter((a) => cur(a, "starts_at")).length, before: appts.filter((a) => prev(a, "starts_at")).length, fmt: plain });

  return (
    <>
      <PageHead
        actions={<div className="nmp-seg" role="radiogroup" aria-label="Period">{[7, 30, 90].map((d) => <button aria-checked={days === d} className={days === d ? "is-on" : ""} key={d} onClick={() => setDays(d)} role="radio" type="button">{d} days</button>)}</div>}
        sub={`The last ${days} days against the ${days} days before.`}
        title="Business performance"
      />
      {rows.length === 0 ? <div className="nma-card nmp-empty"><b>Nothing to compare yet.</b><p>Performance appears once CRM, Ecommerce or Appointments is switched on and has records.</p></div> : (
        <div className="nmp-kpis">
          {rows.map((r) => {
            const change = r.before ? Math.round(((r.now - r.before) / r.before) * 100) : null;
            return (
              <div className="nmp-kpi" key={r.label}>
                <small>{r.label}</small>
                <b>{r.fmt(r.now)}</b>
                <em style={{ color: change === null ? undefined : change >= 0 ? "var(--nma-green)" : "var(--nma-red)" }}>{change === null ? "No earlier period to compare" : `${change >= 0 ? "Up" : "Down"} ${Math.abs(change)}% from ${r.fmt(r.before)}`}</em>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
