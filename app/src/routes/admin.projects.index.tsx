import { createFileRoute } from "@tanstack/react-router";

import { ProjectsPage } from "@/components/admin/projects";

export const Route = createFileRoute("/admin/projects/")({ component: ProjectsPage });
