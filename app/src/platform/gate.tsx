import { Link } from "@tanstack/react-router";
import { LockKey } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { usePlatform } from "./context";
import { moduleById, type ModuleId } from "./modules";

/** Shows its children only when the module is on for this organization and the user may view it. The database enforces the same rule. */
export function ModuleGate({ module, permission, children }: { module: ModuleId; permission?: string; children: ReactNode }) {
  const { has, can, loading, org, mode } = usePlatform();
  if (loading) return <p className="nmp-muted nmp-pad">Loading…</p>;
  const name = moduleById(module)?.name ?? module;
  if (!has(module)) {
    return (
      <div className="nma-card nmp-denied" role="alert">
        <LockKey size={36} weight="duotone" />
        <h2>{name} isn&rsquo;t available</h2>
        <p>
          {mode === "legacy"
            ? "This part of the platform needs the platform database. Run app/supabase/platform.sql in Supabase, then reload."
            : `The ${name} module is switched off for ${org.name}. Its data is kept and returns when the module is switched on again.`}
        </p>
        <Link className="nma-btn" to="/admin">
          Back to dashboard
        </Link>
      </div>
    );
  }
  if (!can(permission ?? `${module}.view`)) {
    return (
      <div className="nma-card nmp-denied" role="alert">
        <LockKey size={36} weight="duotone" />
        <h2>You don&rsquo;t have access</h2>
        <p>Your role in {org.name} doesn&rsquo;t include {name}. Ask a business owner to change your role.</p>
        <Link className="nma-btn" to="/admin">
          Back to dashboard
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
