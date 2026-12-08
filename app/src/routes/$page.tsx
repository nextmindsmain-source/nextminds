import { createFileRoute, notFound } from "@tanstack/react-router";

import { BookletPage, bookletHead, findPage } from "@/components/nextminds/pages";

export const Route = createFileRoute("/$page")({
  loader: ({ params }) => {
    if (!findPage(params.page)) throw notFound();
  },
  head: ({ params }) => bookletHead(params.page),
  component: PageRoute,
});

function PageRoute() {
  const { page } = Route.useParams();
  return <BookletPage key={page} slug={page} />;
}
