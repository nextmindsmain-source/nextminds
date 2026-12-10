import { createFileRoute } from "@tanstack/react-router";

import { PricingV2Page } from "@/components/nextminds/pricing-v2";
import { pageHead } from "@/lib/seo";

// A design alternative to /pricing for comparison: kept out of the menu, sitemap and search.
export const Route = createFileRoute("/pricing-v2")({
  head: () => {
    const head = pageHead({
      title: "Business Essential Pricing (design 2) | NEXTMINDS",
      description: "Alternative layout of the NEXTMINDS Business Essential pricing page.",
      path: "/pricing-v2",
    });
    return {
      ...head,
      meta: head.meta.map((tag) => ("name" in tag && tag.name === "robots" ? { ...tag, content: "noindex" } : tag)),
    };
  },
  component: PricingV2Page,
});
