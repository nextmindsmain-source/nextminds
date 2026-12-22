// Date maths for the calendar, kept free of React so it can be tested on its own.
export type CalEvent = {
  id: string;
  title: string;
  category: string;
  starts_at: string;
  ends_at: string;
  all_day?: boolean;
  recurrence?: string;
  recurrence_until?: string | null;
  assignee_emails?: string[];
};
export type Occurrence = CalEvent & { start: Date; end: Date; key: string };

const addStep = (d: Date, kind: string, n: number) => {
  const x = new Date(d);
  if (kind === "daily") x.setDate(x.getDate() + n);
  else if (kind === "weekly") x.setDate(x.getDate() + 7 * n);
  else if (kind === "monthly") x.setMonth(x.getMonth() + n);
  else if (kind === "yearly") x.setFullYear(x.getFullYear() + n);
  return x;
};

/** Every occurrence of an event that touches [from, to). Recurring events repeat until their end date, or the end of the range. */
export function expand(event: CalEvent, from: Date, to: Date, limit = 400): Occurrence[] {
  const start = new Date(event.starts_at);
  const end = new Date(event.ends_at);
  if (Number.isNaN(+start) || Number.isNaN(+end)) return [];
  const length = Math.max(0, +end - +start);
  const kind = event.recurrence ?? "none";
  const until = event.recurrence_until ? new Date(`${event.recurrence_until}T23:59:59`) : null;
  const out: Occurrence[] = [];
  for (let i = 0; i < limit; i++) {
    const s = kind === "none" ? start : addStep(start, kind, i);
    if (+s >= +to || (until && +s > +until)) break;
    const e = new Date(+s + length);
    if (+e >= +from) out.push({ ...event, start: s, end: e, key: `${event.id}:${i}` });
    if (kind === "none") break;
  }
  return out;
}

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -d.getDay());

/** The 42 days shown in a month grid (weeks start on Sunday). */
export function monthGrid(anchor: Date) {
  const first = startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}
