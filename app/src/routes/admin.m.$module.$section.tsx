import { createFileRoute } from "@tanstack/react-router";

import { ModuleSection } from "@/platform/section";

export const Route = createFileRoute("/admin/m/$module/$section")({
  component: function ModulePage() {
    const { module, section } = Route.useParams();
    return <ModuleSection module={module} section={section} />;
  },
});
