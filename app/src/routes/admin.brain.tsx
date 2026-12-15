import { createFileRoute } from "@tanstack/react-router";

import { BrainPage } from "@/components/admin/brain";

export const Route = createFileRoute("/admin/brain")({ component: BrainPage });
