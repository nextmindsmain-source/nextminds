import { createFileRoute } from "@tanstack/react-router";

import { DocsPage } from "@/components/admin/docs";

export const Route = createFileRoute("/admin/docs")({
  validateSearch: (s: Record<string, unknown>): { id?: string } => ({ id: typeof s.id === "string" ? s.id : undefined }),
  component: DocsRoute,
});

function DocsRoute() {
  const { id } = Route.useSearch();
  return <DocsPage id={id} />;
}
