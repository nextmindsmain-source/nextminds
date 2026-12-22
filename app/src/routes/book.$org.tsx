import { createFileRoute } from "@tanstack/react-router";

import { BookingPage } from "@/platform/public/booking";

export const Route = createFileRoute("/book/$org")({
  head: () => ({ meta: [{ title: "Book an appointment" }] }),
  component: function Booking() {
    const { org } = Route.useParams();
    return <BookingPage slug={org} />;
  },
});
