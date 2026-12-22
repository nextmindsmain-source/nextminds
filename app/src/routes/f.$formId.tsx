import { createFileRoute } from "@tanstack/react-router";

import { PublicFormPage } from "@/platform/public/form";

export const Route = createFileRoute("/f/$formId")({
  head: () => ({ meta: [{ title: "Form" }, { name: "robots", content: "noindex" }] }),
  component: function PublicForm() {
    const { formId } = Route.useParams();
    return <PublicFormPage formId={formId} />;
  },
});
