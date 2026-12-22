import { createFileRoute } from "@tanstack/react-router";

import { ModuleSection } from "@/platform/section";

export const Route = createFileRoute("/admin/m/$module/")({
  component: function ModuleIndex() {
    const { module } = Route.useParams();
    return <ModuleSection module={module} />;
  },
});
