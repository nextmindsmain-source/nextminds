import type { ComponentType } from "react";

import { EntityPage } from "./crud";
import { ModuleGate } from "./gate";
import { entityFor } from "./entities";
import { moduleById, type ModuleId } from "./modules";
import { usePlatform } from "./context";
import { AssistantPage, IntegrationsPage, WooCommercePage } from "./pages/commerce";
import { CalendarPage } from "./pages/calendar";
import { FormsLinks, AppointmentsLink } from "./pages/links";
import { ModuleHome } from "./pages/module-home";
import { NotificationsPage, RolesPage, SettingsPage, TeamPage, ModulesPage } from "./pages/admin-pages";
import { PipelinePage } from "./pages/pipeline";
import { ClientsPage, ConfigurationPage, InstancesPage, LogsPage, SubscriptionsPage } from "./pages/platform";
import { PerformancePage, ReportsPage } from "./pages/reports";

const BESPOKE: Record<string, ComponentType> = {
  "crm/pipeline": PipelinePage,
  "calendar/calendar": CalendarPage,
  "team/members": TeamPage,
  "team/roles": RolesPage,
  "modules/manage": ModulesPage,
  "settings/business": SettingsPage,
  "notifications/inbox": NotificationsPage,
  "reports/reports": ReportsPage,
  "reports/performance": PerformancePage,
  "ecommerce/woocommerce": WooCommercePage,
  "integrations/integrations": IntegrationsPage,
  "ai_assistant/assistant": AssistantPage,
  "platform/instances": InstancesPage,
  "platform/clients": ClientsPage,
  "platform/subscriptions": SubscriptionsPage,
  "platform/configuration": ConfigurationPage,
  "platform/logs": LogsPage,
};

function NotFound({ module, section }: { module: string; section: string }) {
  return (
    <div className="nma-card nmp-denied" role="alert">
      <h2>Page not found</h2>
      <p>There is no “{section}” page in {moduleById(module)?.name ?? module}.</p>
    </div>
  );
}

/** Resolves /admin/m/<module>/<section> to a page and wraps it in the module gate. */
export function ModuleSection({ module, section }: { module: string; section?: string }) {
  const { isPlatformAdmin } = usePlatform();
  if (module === "platform") {
    const Page = section ? BESPOKE[`platform/${section}`] : undefined;
    return isPlatformAdmin && Page ? <Page /> : <NotFound module={module} section={section ?? ""} />;
  }
  const def = moduleById(module);
  if (!def) return <NotFound module={module} section={section ?? ""} />;
  const id = def.id as ModuleId;
  if (!section) return <ModuleGate module={id}><ModuleHome module={id} /></ModuleGate>;
  const Page = BESPOKE[`${module}/${section}`];
  if (Page) return <ModuleGate module={id}><Page /></ModuleGate>;
  const entity = entityFor(module, section);
  if (!entity) return <NotFound module={module} section={section} />;
  return (
    <ModuleGate module={id}>
      <EntityPage entity={entity} extra={entity.key === "appointments" ? <AppointmentsLink /> : undefined} key={entity.key} />
      {entity.key === "forms" ? <FormsLinks /> : null}
    </ModuleGate>
  );
}
