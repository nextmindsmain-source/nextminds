import { CaretLeft, CaretRight, Plus } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

import { PageHead, useToast } from "@/components/admin/ui";

import { addDays, expand, type CalEvent, monthGrid, type Occurrence, sameDay, startOfDay, startOfWeek } from "../calendar-utils";
import { RecordForm } from "../crud";
import { usePlatform } from "../context";
import { entityByKey, type Row } from "../entities";
import { useTable } from "../store";

type View = "month" | "week" | "day";
const HOUR = 44;
const FIRST = 6;
const LAST = 22;

const toInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function CalendarPage() {
  const { can, org } = usePlatform();
  const toast = useToast();
  const events = useTable("events");
  const entity = entityByKey("events")!;
  const [view, setView] = useState<View>("month");
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [category, setCategory] = useState("");
  const [person, setPerson] = useState("");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [preset, setPreset] = useState<Record<string, unknown>>({});

  const days = useMemo(() => (view === "month" ? monthGrid(anchor) : view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor), i)) : [anchor]), [view, anchor]);
  const from = days[0]!;
  const to = addDays(days[days.length - 1]!, 1);

  const people = useMemo(() => [...new Set(events.rows.flatMap((e) => (e.assignee_emails as string[] | undefined) ?? []))].sort(), [events.rows]);

  const occurrences = useMemo(() => {
    const list: Occurrence[] = [];
    for (const r of events.rows) {
      if (category && r.category !== category) continue;
      if (person && !((r.assignee_emails as string[] | undefined) ?? []).includes(person)) continue;
      list.push(...expand(r as unknown as CalEvent, from, to));
    }
    return list.sort((a, b) => +a.start - +b.start);
  }, [events.rows, category, person, from, to]);

  const step = (dir: number) => setAnchor((a) => (view === "month" ? new Date(a.getFullYear(), a.getMonth() + dir, 1) : addDays(a, dir * (view === "week" ? 7 : 1))));
  const title = view === "month" ? anchor.toLocaleDateString(org.locale, { month: "long", year: "numeric" }) : view === "week" ? `${from.toLocaleDateString(org.locale, { month: "short", day: "numeric" })} to ${addDays(to, -1).toLocaleDateString(org.locale, { month: "short", day: "numeric", year: "numeric" })}` : anchor.toLocaleDateString(org.locale, { dateStyle: "full" });

  const openNew = (day: Date, hour = 9) => {
    if (!can("calendar.create")) return;
    const s = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
    setPreset({ starts_at: toInput(s), ends_at: toInput(new Date(+s + 3600000)) });
    setEditing("new");
  };
  const openEvent = (o: Occurrence) => can("calendar.edit") && setEditing(events.rows.find((r) => r.id === o.id) ?? null);
  // The grid and the edit form both use this computer's clock, so labels do too.
  const time = (d: Date) => d.toLocaleTimeString(org.locale, { hour: "numeric", minute: "2-digit" });

  const chip = (o: Occurrence) => (
    <button className={`nmp-ev nmp-ev--${o.category}`} key={o.key} onClick={(e) => { e.stopPropagation(); openEvent(o); }} title={`${o.title}, ${time(o.start)}`} type="button">
      {o.all_day ? "" : <i>{time(o.start)}</i>} {o.title}
    </button>
  );

  const grid = (cols: Date[]) => (
    <div className="nmp-timegrid" style={{ gridTemplateColumns: `3.2rem repeat(${cols.length}, 1fr)` }}>
      <div />
      {cols.map((d) => (
        <b className={`nmp-timegrid__day ${sameDay(d, new Date()) ? "is-today" : ""}`} key={d.toISOString()}>
          {d.toLocaleDateString(org.locale, { weekday: "short", day: "numeric" })}
        </b>
      ))}
      <div className="nmp-timegrid__hours">
        {Array.from({ length: LAST - FIRST }, (_, i) => (
          <span key={i} style={{ height: HOUR }}>{new Date(2000, 0, 1, FIRST + i).toLocaleTimeString(org.locale, { hour: "numeric" })}</span>
        ))}
      </div>
      {cols.map((d) => {
        const todays = occurrences.filter((o) => sameDay(o.start, d));
        return (
          <div className="nmp-timegrid__col" key={d.toISOString()} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); openNew(d, FIRST + Math.floor((e.clientY - r.top) / HOUR)); }} style={{ height: (LAST - FIRST) * HOUR }}>
            {todays.filter((o) => o.all_day).map(chip)}
            {todays.filter((o) => !o.all_day).map((o) => {
              const top = Math.max(0, (o.start.getHours() + o.start.getMinutes() / 60 - FIRST) * HOUR);
              const height = Math.max(22, ((+o.end - +o.start) / 3600000) * HOUR);
              return (
                <button className={`nmp-ev nmp-ev--${o.category} is-block`} key={o.key} onClick={(e) => { e.stopPropagation(); openEvent(o); }} style={{ top, height }} type="button">
                  <i>{time(o.start)}</i> {o.title}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <PageHead
        actions={can("calendar.create") ? <button className="nma-btn nma-btn--primary" onClick={() => openNew(new Date(), new Date().getHours() + 1)} type="button"><Plus size={18} weight="bold" /> New event</button> : null}
        sub="Meetings, appointments, reminders and team schedules in one place."
        title="Calendar"
      />
      {events.error ? <div className="nma-alert" role="alert">{events.error}</div> : null}
      <section className="nma-card nmp-cal">
        <div className="nmp-toolbar">
          <div className="nmp-seg">
            <button aria-label="Previous" onClick={() => step(-1)} type="button"><CaretLeft size={14} /></button>
            <button onClick={() => setAnchor(startOfDay(new Date()))} type="button">Today</button>
            <button aria-label="Next" onClick={() => step(1)} type="button"><CaretRight size={14} /></button>
          </div>
          <h2 className="nmp-cal__title">{title}</h2>
          <div className="nmp-seg" role="radiogroup" aria-label="View">
            {(["month", "week", "day"] as View[]).map((v) => (
              <button aria-checked={view === v} className={view === v ? "is-on" : ""} key={v} onClick={() => setView(v)} role="radio" type="button">{v[0]!.toUpperCase() + v.slice(1)}</button>
            ))}
          </div>
          <select aria-label="Filter by category" onChange={(e) => setCategory(e.target.value)} value={category}>
            <option value="">All categories</option>
            {entity.fields.find((f) => f.key === "category")!.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {people.length ? (
            <select aria-label="Filter by team member" onChange={(e) => setPerson(e.target.value)} value={person}>
              <option value="">Whole team</option>
              {people.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          ) : null}
        </div>
        {events.loading ? <div aria-busy="true" className="nmp-skeleton"><i /><i /><i /></div> : view === "month" ? (
          <div className="nmp-month">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <b key={d}>{d}</b>)}
            {days.map((d) => {
              const list = occurrences.filter((o) => sameDay(o.start, d));
              return (
                <div className={`nmp-day ${d.getMonth() !== anchor.getMonth() ? "is-other" : ""} ${sameDay(d, new Date()) ? "is-today" : ""}`} key={d.toISOString()} onClick={() => openNew(d)}>
                  <span>{d.getDate()}</span>
                  {list.slice(0, 3).map(chip)}
                  {list.length > 3 ? <small>+{list.length - 3} more</small> : null}
                </div>
              );
            })}
          </div>
        ) : grid(days)}
      </section>
      {editing ? (
        <RecordForm
          entity={entity}
          onClose={() => setEditing(null)}
          onSave={async (v) => { if (editing === "new") await events.create(v); else await events.update(editing.id, v); toast("Saved."); }}
          preset={editing === "new" ? preset : undefined}
          row={editing === "new" ? undefined : editing}
        />
      ) : null}
    </>
  );
}
