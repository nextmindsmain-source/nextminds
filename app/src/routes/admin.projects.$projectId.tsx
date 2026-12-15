import { createFileRoute } from "@tanstack/react-router";

import { TasksPage } from "@/components/admin/tasks";

export const Route = createFileRoute("/admin/projects/$projectId")({ component: ProjectBoard });

function ProjectBoard() {
  const { projectId } = Route.useParams();
  return <TasksPage key={projectId} projectId={projectId} />;
}
