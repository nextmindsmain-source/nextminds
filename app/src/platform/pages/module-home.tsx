import { ArrowRight, CheckCircle, Hourglass } from "@phosphor-icons/react";
import { PLink } from "../plink";

import { PageHead } from "@/components/admin/ui";

import { usePlatform } from "../context";
import { entitiesOf, type Entity } from "../entities";
import { type ModuleId, moduleById } from "../modules";
import { useEntityRows } from "../store";

/** What each module still needs before it is complete, stated plainly. */
export const PENDING: Partial<Record<ModuleId, string[]>> = {
  crm: ["Customer segmentation is a free-text segment and tags for now; saved dynamic segments are next."],
  calendar: ["Reminders are stored but not yet delivered by email; in-app reminders are next."],
  appointments: ["Confirmation and reminder emails need an email provider (Integrations).", "Staff are identified by email until staff profiles are added."],
  content: ["File upload needs per-client storage; for now media is added by link.", "Scheduled posts are stored with their publish time; the publishing job is next.", "Public rendering of client blogs and vlogs is part of each client's frontend build."],
  forms: ["File upload fields need per-client storage.", "Submissions are listed as raw answers; a field-by-field viewer is next."],
  ecommerce: ["Cart and checkout screens and payment gateway (Stripe) are architecture-ready but not built.", "WooCommerce live sync over its REST API needs store credentials; file import and export works now."],
  ai_assistant: ["The chat widget and the model calls are not connected yet; configuration, knowledge base and conversation records are ready.", "Add provider keys as server secrets, never in the browser."],
  email_marketing: ["Sending, open and click tracking need an email provider; campaign records, lists and unsubscribe status are ready."],
  reports: ["Reports are computed live from your records; saved and scheduled reports are next."],
  tasks: ["Available in the NextMinds workspace. Per-client task storage is the next migration."],
  projects: ["Available in the NextMinds workspace. Per-client project storage is the next migration."],
  website: ["Available in the NextMinds workspace."],
  workspace: ["Available in the NextMinds workspace."],
};

function Tile({ entity, module }: { entity: Entity; module: string }) {
  const { rows, loading } = useEntityRows(entity);
  return (
    <PLink className="nmp-tile" to={`/admin/m/${module}/${entity.section ?? entity.key}`}>
      <b>{entity.plural}</b>
      <span>{loading ? "…" : rows.length}</span>
      <small>{entity.description}</small>
      <ArrowRight size={16} />
    </PLink>
  );
}

const EXTRA: Partial<Record<ModuleId, { label: string; section: string; text: string }[]>> = {
  crm: [{ label: "Pipeline", section: "pipeline", text: "Deals as a board, by stage." }],
  calendar: [{ label: "Calendar view", section: "calendar", text: "Month, week and day views." }],
  ecommerce: [{ label: "WooCommerce", section: "woocommerce", text: "Import and export store data." }],
  reports: [{ label: "Reports", section: "reports", text: "CRM, sales, tasks and marketing." }, { label: "Business performance", section: "performance", text: "This period against the last." }],
  team: [{ label: "Roles & permissions", section: "roles", text: "What each role may do." }],
  appointments: [],
};

export function ModuleHome({ module }: { module: ModuleId }) {
  const { org, can } = usePlatform();
  const def = moduleById(module);
  const entities = entitiesOf(module).filter((e) => !["pipeline_stages", "pipelines", "notes", "fields", "submissions"].includes(e.key) || module !== "crm");
  const pending = PENDING[module] ?? [];
  if (!def) return null;
  return (
    <>
      <PageHead sub={def.description} title={def.name} />
      <div className="nmp-modhead nma-card">
        <span>
          <CheckCircle size={18} weight="fill" /> Enabled for {org.name}
        </span>
        <span>Version {def.version}</span>
        <span>{def.dependencies.length ? `Needs ${def.dependencies.map((d) => moduleById(d)?.name ?? d).join(", ")}` : "No dependencies"}</span>
        <span>{can(`${module}.edit`) ? "You can edit" : can(`${module}.view`) ? "View only" : "No access"}</span>
      </div>
      <div className="nmp-tiles">
        {(EXTRA[module] ?? []).map((x) => (
          <PLink className="nmp-tile" key={x.section} to={`/admin/m/${module}/${x.section}`}>
            <b>{x.label}</b>
            <small>{x.text}</small>
            <ArrowRight size={16} />
          </PLink>
        ))}
        {entities.map((e) => (
          <Tile entity={e} key={e.key} module={module} />
        ))}
      </div>
      {pending.length ? (
        <section className="nma-card nmp-pending">
          <h2>
            <Hourglass size={18} /> Still to come
          </h2>
          <ul>
            {pending.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
