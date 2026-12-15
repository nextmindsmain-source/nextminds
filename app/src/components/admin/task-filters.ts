// The task groups shown on the dashboard cards, reused by the Tasks page when a card is opened.
import type { Task } from "./data";
import { localDay } from "./prefs";

const inDays = (n: number) => localDay(new Date(Date.now() + n * 86400000));
const open = (t: Task) => t.status !== "done" && Boolean(t.due_date);

export const taskFilters = {
  today: { label: "Due today", match: (t: Task) => open(t) && t.due_date === inDays(0) },
  week: { label: "Due in the next 7 days", match: (t: Task) => open(t) && t.due_date! >= inDays(0) && t.due_date! <= inDays(6) },
  overdue: { label: "Overdue", match: (t: Task) => open(t) && t.due_date! < inDays(0) },
  doing: { label: "Started or blocked", match: (t: Task) => t.status === "in_progress" || t.status === "blocked" },
  waiting: { label: "Waiting (blocked)", match: (t: Task) => t.status === "blocked" },
} as const;

export type TaskFilter = keyof typeof taskFilters;
export const isTaskFilter = (v: unknown): v is TaskFilter => typeof v === "string" && Object.hasOwn(taskFilters, v);
