// The module registry: what NextMinds can switch on or off for each client.
// supabase/platform.sql seeds the same ids; the database is the authority for who may do what,
// this file decides how modules appear in the interface.
import {
  Article,
  Brain,
  Buildings,
  CalendarBlank,
  CalendarCheck,
  ChartBar,
  ChartLineUp,
  ChartPieSlice,
  ChatsCircle,
  CheckSquare,
  CreditCard,
  Envelope,
  EnvelopeSimple,
  FileText,
  Files,
  Gauge,
  Globe,
  Gear,
  IdentificationBadge,
  Kanban,
  Lifebuoy,
  ListChecks,
  Plugs,
  Package,
  PencilRuler,
  Receipt,
  Robot,
  ShieldCheck,
  ClockCounterClockwise,
  SquaresFour,
  Storefront,
  Tag,
  Ticket,
  Users,
  UsersThree,
  VideoCamera,
  Bell,
  type Icon,
} from "@phosphor-icons/react";

export type ModuleId =
  | "dashboard"
  | "notifications"
  | "team"
  | "settings"
  | "integrations"
  | "modules"
  | "crm"
  | "tasks"
  | "projects"
  | "calendar"
  | "appointments"
  | "content"
  | "forms"
  | "ecommerce"
  | "ai_assistant"
  | "email_marketing"
  | "reports"
  | "website"
  | "workspace";

export type ModuleDef = {
  id: ModuleId;
  name: string;
  description: string;
  version: string;
  /** Core modules are always on. */
  core: boolean;
  /** Works on tables that are not yet split per client; available only in the NextMinds workspace. */
  masterOnly: boolean;
  dependencies: ModuleId[];
};

export const MODULES: ModuleDef[] = [
  { id: "dashboard", name: "Dashboard", description: "Business overview.", version: "1.0.0", core: true, masterOnly: false, dependencies: [] },
  { id: "notifications", name: "Notifications", description: "In-app and email notifications.", version: "1.0.0", core: true, masterOnly: false, dependencies: [] },
  { id: "team", name: "Team", description: "Members, roles and permissions.", version: "1.0.0", core: true, masterOnly: false, dependencies: [] },
  { id: "settings", name: "Business settings", description: "Business profile, branding and regional settings.", version: "1.0.0", core: true, masterOnly: false, dependencies: [] },
  { id: "integrations", name: "Integrations", description: "Connections to other services.", version: "1.0.0", core: true, masterOnly: false, dependencies: [] },
  { id: "modules", name: "Module management", description: "Which modules an organization uses.", version: "1.0.0", core: true, masterOnly: false, dependencies: [] },
  { id: "crm", name: "CRM", description: "Contacts, companies, leads, deals and pipelines.", version: "1.0.0", core: false, masterOnly: false, dependencies: [] },
  { id: "tasks", name: "Tasks", description: "Internal task management with list and board views.", version: "1.0.0", core: false, masterOnly: true, dependencies: [] },
  { id: "projects", name: "Projects", description: "Projects with their own task boards.", version: "1.0.0", core: false, masterOnly: true, dependencies: ["tasks"] },
  { id: "calendar", name: "Calendar", description: "Events, reminders and team schedules.", version: "1.0.0", core: false, masterOnly: false, dependencies: [] },
  { id: "appointments", name: "Appointments", description: "Public booking, services and availability.", version: "1.0.0", core: false, masterOnly: false, dependencies: ["crm", "calendar"] },
  { id: "content", name: "Blog and Vlog", description: "Articles, videos and the media library.", version: "1.0.0", core: false, masterOnly: false, dependencies: [] },
  { id: "forms", name: "Forms", description: "Forms, submissions and documents.", version: "1.0.0", core: false, masterOnly: false, dependencies: ["crm"] },
  { id: "ecommerce", name: "Ecommerce", description: "Products, orders, coupons and WooCommerce import and export.", version: "1.0.0", core: false, masterOnly: false, dependencies: ["crm"] },
  { id: "ai_assistant", name: "AI Assistant", description: "Chatbot, knowledge base and conversations.", version: "1.0.0", core: false, masterOnly: false, dependencies: [] },
  { id: "email_marketing", name: "Email marketing", description: "Lists, campaigns and templates.", version: "1.0.0", core: false, masterOnly: false, dependencies: ["crm"] },
  { id: "reports", name: "Reports", description: "Reporting and business performance.", version: "1.0.0", core: false, masterOnly: false, dependencies: [] },
  { id: "website", name: "Website", description: "Homepage content, enquiries, SEO and site analytics for the NextMinds website.", version: "1.0.0", core: false, masterOnly: true, dependencies: [] },
  { id: "workspace", name: "Internal workspace", description: "Docs, Brain, JARVIS and time insights for the NextMinds team.", version: "1.0.0", core: false, masterOnly: true, dependencies: [] },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);

export type NavItem = { label: string; to: string; icon: Icon; module: ModuleId; exact?: boolean; platformOnly?: boolean };
export type NavGroup = { label: string; items: NavItem[] };

const m = (module: string, section: string) => `/admin/m/${module}/${section}`;

export const NAV: NavGroup[] = [
  { label: "Overview", items: [{ label: "Dashboard", to: "/admin", icon: ChartPieSlice, module: "dashboard", exact: true }] },
  {
    label: "Business management",
    items: [
      { label: "CRM", to: m("crm", "contacts"), icon: Users, module: "crm" },
      { label: "Tasks", to: "/admin/tasks", icon: CheckSquare, module: "tasks" },
      { label: "Projects", to: "/admin/projects", icon: Kanban, module: "projects" },
      { label: "Calendar", to: m("calendar", "calendar"), icon: CalendarBlank, module: "calendar" },
      { label: "Appointments", to: m("appointments", "appointments"), icon: CalendarCheck, module: "appointments" },
    ],
  },
  {
    label: "Content",
    items: [
      { label: "Blog", to: m("content", "articles"), icon: Article, module: "content" },
      { label: "Vlog", to: m("content", "videos"), icon: VideoCamera, module: "content" },
      { label: "Media Library", to: m("content", "media"), icon: Files, module: "content" },
      { label: "Forms", to: m("forms", "forms"), icon: ListChecks, module: "forms" },
    ],
  },
  {
    label: "Commerce",
    items: [
      { label: "Products", to: m("ecommerce", "products"), icon: Package, module: "ecommerce" },
      { label: "Categories", to: m("ecommerce", "categories"), icon: Tag, module: "ecommerce" },
      { label: "Orders", to: m("ecommerce", "orders"), icon: Receipt, module: "ecommerce" },
      { label: "Customers", to: m("ecommerce", "customers"), icon: IdentificationBadge, module: "ecommerce" },
      { label: "Coupons", to: m("ecommerce", "coupons"), icon: Ticket, module: "ecommerce" },
      { label: "WooCommerce Integration", to: m("ecommerce", "woocommerce"), icon: Storefront, module: "ecommerce" },
    ],
  },
  {
    label: "Communication",
    items: [
      { label: "Conversations", to: m("ai_assistant", "conversations"), icon: ChatsCircle, module: "ai_assistant" },
      { label: "AI Assistant", to: m("ai_assistant", "assistant"), icon: Robot, module: "ai_assistant" },
      { label: "Email Marketing", to: m("email_marketing", "campaigns"), icon: Envelope, module: "email_marketing" },
      { label: "Notifications", to: m("notifications", "inbox"), icon: Bell, module: "notifications" },
    ],
  },
  {
    label: "Analytics",
    items: [
      { label: "Reports", to: m("reports", "reports"), icon: ChartBar, module: "reports" },
      { label: "Business Performance", to: m("reports", "performance"), icon: Gauge, module: "reports" },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Team Members", to: m("team", "members"), icon: UsersThree, module: "team" },
      { label: "Roles & Permissions", to: m("team", "roles"), icon: ShieldCheck, module: "team" },
      { label: "Integrations", to: m("integrations", "integrations"), icon: Plugs, module: "integrations" },
      { label: "Module Management", to: m("modules", "manage"), icon: SquaresFour, module: "modules" },
      { label: "Business Settings", to: m("settings", "business"), icon: Gear, module: "settings" },
    ],
  },
  {
    label: "Website",
    items: [
      { label: "Homepage", to: "/admin/content", icon: PencilRuler, module: "website" },
      { label: "Website blog", to: "/admin/posts", icon: Article, module: "website" },
      { label: "Enquiries", to: "/admin/enquiries", icon: EnvelopeSimple, module: "website" },
      { label: "SEO", to: "/admin/seo", icon: Globe, module: "website" },
      { label: "Site analytics", to: "/admin/analytics", icon: ChartLineUp, module: "website" },
    ],
  },
  {
    label: "Workspace",
    items: [
      { label: "Docs", to: "/admin/docs", icon: FileText, module: "workspace" },
      { label: "JARVIS", to: "/admin/jarvis", icon: Robot, module: "workspace" },
      { label: "Brain", to: "/admin/brain", icon: Brain, module: "workspace" },
      { label: "Insights", to: "/admin/insights", icon: ChartBar, module: "workspace" },
    ],
  },
  {
    label: "NextMinds administration",
    items: [
      { label: "Client Instances", to: m("platform", "instances"), icon: Buildings, module: "dashboard", platformOnly: true },
      { label: "Client Management", to: m("platform", "clients"), icon: Users, module: "dashboard", platformOnly: true },
      { label: "Platform Configuration", to: m("platform", "configuration"), icon: Lifebuoy, module: "dashboard", platformOnly: true },
      { label: "Subscription Management", to: m("platform", "subscriptions"), icon: CreditCard, module: "dashboard", platformOnly: true },
      { label: "System Logs", to: m("platform", "logs"), icon: ClockCounterClockwise, module: "dashboard", platformOnly: true },
    ],
  },
];

/** Page titles for the breadcrumb, keyed by path. */
export function breadcrumbFor(path: string): { label: string; to?: string }[] {
  const clean = path.replace(/\/$/, "") || "/admin";
  for (const group of NAV) {
    const hit = group.items.find((i) => i.to === clean || (!i.exact && clean.startsWith(`${i.to}/`)));
    if (hit) {
      const sub = clean.startsWith("/admin/m/") ? clean.split("/").slice(3) : [];
      // Module pages: Group / Module / Page, where Module links to the module overview.
      if (sub.length === 2 && moduleById(sub[0]!) && group.items.filter((i) => i.module === hit.module).length === 1)
        return [{ label: group.label }, { label: hit.label, to: `/admin/m/${sub[0]}` }, { label: sub[1]!.replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase()) }];
      return [{ label: group.label }, { label: hit.label }];
    }
  }
  if (clean.startsWith("/admin/projects/")) return [{ label: "Business management" }, { label: "Projects", to: "/admin/projects" }, { label: "Project" }];
  if (clean.startsWith("/admin/m/")) {
    const [, , , module, section] = clean.split("/");
    const mod = moduleById(module ?? "");
    const page = (section ?? "overview").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());
    return [{ label: mod?.name ?? "Platform", to: section ? `/admin/m/${module}` : undefined }, { label: page }];
  }
  return [{ label: "Admin" }];
}


/** Mirrors reset_system_role_permissions() in platform.sql (a test keeps the two in step). Used for demo mode and the permission matrix labels. */
export const SYSTEM_ROLES = [
  { key: "super_admin", name: "Super Admin", description: "NextMinds platform staff. Full access to every enabled module." },
  { key: "owner", name: "Business Owner", description: "Full access, including team and settings." },
  { key: "admin", name: "Administrator", description: "Full access to enabled modules. Cannot change which modules are enabled." },
  { key: "manager", name: "Manager", description: "Works with business data and sees reports. Cannot delete team data or change settings." },
  { key: "staff", name: "Staff", description: "Creates and edits day-to-day records." },
  { key: "read_only", name: "Read Only", description: "Can view business data only." },
] as const;

export const ACTIONS = ["view", "create", "edit", "delete"] as const;

export function systemRoleAllows(role: string, module: ModuleId, action: (typeof ACTIONS)[number]): boolean {
  const mod = moduleById(module);
  if (!mod) return false;
  const key = `${module}.${action}`;
  if (role === "super_admin" || role === "owner") return true;
  if (role === "admin") return !(module === "modules" && action !== "view");
  if (role === "manager")
    return (!mod.core && action !== "delete") || ["dashboard.view", "notifications.view", "notifications.edit", "team.view", "settings.view", "integrations.view"].includes(key);
  if (role === "staff")
    return (
      (!mod.core && !["reports", "email_marketing", "ai_assistant"].includes(module) && action !== "delete") ||
      ["reports.view", "email_marketing.view", "ai_assistant.view", "dashboard.view", "notifications.view", "notifications.edit"].includes(key)
    );
  if (role === "read_only") return action === "view" && !["team", "settings", "integrations", "modules"].includes(module);
  return false;
}
