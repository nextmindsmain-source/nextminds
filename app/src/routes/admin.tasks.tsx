import { createFileRoute } from "@tanstack/react-router";

import { isTaskFilter, type TaskFilter } from "@/components/admin/task-filters";
import { TasksPage } from "@/components/admin/tasks";

export const Route = createFileRoute("/admin/tasks")({
  validateSearch: (s: Record<string, unknown>): { id?: string; show?: TaskFilter } => ({
    id: typeof s.id === "string" ? s.id : undefined,
    show: isTaskFilter(s.show) ? s.show : undefined,
  }),
  component: TasksRoute,
});

function TasksRoute() {
  const { id, show } = Route.useSearch();
  return <TasksPage id={id} show={show} />;
}
