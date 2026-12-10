import { createFileRoute } from "@tanstack/react-router";

import { PricingPage } from "@/components/nextminds/pricing";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/pricing")({
  head: () =>
    pageHead({
      title: "Business Essential Pricing | NEXTMINDS",
      description:
        "Business Essential is $145 CAD per month with a $145 one-time setup fee. See add-ons and usage rates, and estimate your subscription.",
      path: "/pricing",
    }),
  component: PricingPage,
});
