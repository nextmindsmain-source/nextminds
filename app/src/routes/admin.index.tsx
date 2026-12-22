import { createFileRoute } from "@tanstack/react-router";

import { Dashboard } from "@/components/admin/dashboard";
import { usePlatform } from "@/platform/context";
import { PlatformDashboard } from "@/platform/pages/dashboard";

function Home() {
  const { mode, loading } = usePlatform();
  if (loading) return <p className="nmp-muted nmp-pad">Loading…</p>;
  // Before platform.sql is installed the original NextMinds dashboard stays in place.
  return mode === "legacy" ? <Dashboard /> : <PlatformDashboard />;
}

export const Route = createFileRoute("/admin/")({ component: Home });
