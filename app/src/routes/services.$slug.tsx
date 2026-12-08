import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

// Old service URLs, kept working by sending them to their replacements.
const moved: Record<string, string> = {
  "ai-agents-development": "ai-automation",
  "digital-agency": "web-design",
  "real-estate-media": "real-estate",
  "media-production": "media-production",
  "online-education": "learning-solutions",
  "e-learning-platforms": "learning-solutions",
  "photo-video-portraiture": "media-production",
  "e-commerce-services": "web-design",
};

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const page = moved[params.slug];
    if (!page) throw notFound();
    throw redirect({ to: "/$page", params: { page }, statusCode: 301 });
  },
});
