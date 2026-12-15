import { createFileRoute } from "@tanstack/react-router";

import { JarvisPage } from "@/components/admin/jarvis";

export const Route = createFileRoute("/admin/jarvis")({ component: JarvisPage });
