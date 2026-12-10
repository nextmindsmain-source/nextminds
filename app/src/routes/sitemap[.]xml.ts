import { createFileRoute } from "@tanstack/react-router";

import { fetchPosts } from "../lib/content";
import { pageCopy } from "../components/nextminds/page-copy";
import { SITE_URL } from "../lib/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const origin = SITE_URL;
        const today = new Date().toISOString().split("T")[0];
        const posts = await fetchPosts();
        const paths = [
          "/",
          "/blog",
          "/pricing",
          // Resources stays unlisted until it has real articles or demos to show.
          ...pageCopy.filter((page) => page.slug !== "resources").map((page) => `/${page.slug}`),
          ...posts.map((p) => `/blog/${p.slug}`),
        ];
        const urls = paths.flatMap((path) => [
          "  <url>",
          `    <loc>${origin}${path}</loc>`,
          `    <lastmod>${today}</lastmod>`,
          "    <changefreq>weekly</changefreq>",
          `    <priority>${path === "/" ? "1.0" : "0.8"}</priority>`,
          "  </url>",
        ]);
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls,
          "</urlset>",
        ].join("\n");
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
