import { createFileRoute } from "@tanstack/react-router";

import { BookletPage, bookletHead } from "@/components/nextminds/pages";

export const Route = createFileRoute("/contact")({
  head: () => bookletHead("contact"),
  component: () => <BookletPage slug="contact" />,
});
