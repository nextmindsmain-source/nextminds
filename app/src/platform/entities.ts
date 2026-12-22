// Declarative definitions of the business records. One generic interface (crud.tsx) renders every one of them,
// so adding a module means describing its tables here, not writing another page.
import type { ModuleId } from "./modules";

export type FieldType = "text" | "textarea" | "email" | "tel" | "url" | "number" | "money" | "date" | "datetime" | "select" | "checkbox" | "tags" | "ref";

export type Field = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  /** For type "ref": the entity whose rows are offered, and which column to show. */
  ref?: string;
  refLabel?: string;
  hint?: string;
  maxLength?: number;
  min?: number;
  /** Not shown in the form (set by the system). */
  hidden?: boolean;
};

export type Row = Record<string, unknown> & { id: string };

export type Entity = {
  key: string;
  /** URL section when it differs from the key (two modules can both have "categories"). */
  section?: string;
  module: ModuleId;
  table: string;
  label: string;
  plural: string;
  description: string;
  fields: Field[];
  /** Field keys shown as table columns; the first is the title. */
  columns: string[];
  searchKeys: string[];
  /** Select fields offered as filters. */
  filters?: string[];
  orderBy?: { column: string; ascending: boolean };
  /** Fixed column values, for tables that hold two kinds of thing (articles and videos). */
  fixed?: Record<string, unknown>;
  /** Records are created by the system, not by hand. */
  readOnly?: boolean;
  emptyHint: string;
  demo: () => Record<string, unknown>[];
};

const opts = (...v: string[]) => v.map((x) => ({ value: x, label: x.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) }));
const day = 86400000;
const ago = (d: number, h = 0) => new Date(Date.now() - d * day - h * 3600000).toISOString();
const ahead = (d: number, h = 10) => {
  const t = new Date(Date.now() + d * day);
  t.setHours(h, 0, 0, 0);
  return t.toISOString();
};
const isoDay = (d: number) => new Date(Date.now() + d * day).toISOString().slice(0, 10);
const id = (p: string, i: number) => `${p}-${i}`;

const names = ["Ava Thompson", "Marcus Lee", "Priya Patel", "Jordan Blake", "Sofia Rossi", "Noah Campbell", "Mia Fortin", "Liam O'Neil", "Zoe Martin", "Ethan Park"];
const stages = ["Lead", "lead", "opportunity", "customer", "customer", "lead", "subscriber", "customer", "opportunity", "churned"];

export const ENTITIES: Entity[] = [
  {
    key: "contacts", module: "crm", table: "contacts", label: "Contact", plural: "Contacts",
    description: "Everyone you do business with. Appointments, forms and orders create and reuse these records.",
    fields: [
      { key: "full_name", label: "Full name", type: "text", required: true, maxLength: 200 },
      { key: "email", label: "Email", type: "email" },
      { key: "phone", label: "Phone", type: "tel" },
      { key: "company_id", label: "Company", type: "ref", ref: "companies", refLabel: "name" },
      { key: "job_title", label: "Job title", type: "text" },
      { key: "lifecycle_stage", label: "Stage", type: "select", options: opts("subscriber", "lead", "opportunity", "customer", "churned"), required: true },
      { key: "source", label: "Source", type: "text", hint: "Website, referral, booking…" },
      { key: "segment", label: "Segment", type: "text" },
      { key: "tags", label: "Tags", type: "tags", hint: "Separate with commas" },
      { key: "owner_email", label: "Owner", type: "email" },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    columns: ["full_name", "email", "company_id", "lifecycle_stage", "source", "tags"], searchKeys: ["full_name", "email", "phone", "segment"], filters: ["lifecycle_stage"],
    orderBy: { column: "created_at", ascending: false }, emptyHint: "Add your first contact, or let appointments and forms create them for you.",
    demo: () => names.map((n, i) => ({ id: id("c", i), full_name: n, email: `${n.split(" ")[0]!.toLowerCase()}@example.com`, phone: "(289) 555-01" + (40 + i), company_id: i % 3 === 0 ? "co-0" : i % 3 === 1 ? "co-1" : null, job_title: ["Owner", "Manager", "Director"][i % 3], lifecycle_stage: stages[i]!.toLowerCase(), source: ["Website", "Referral", "Booking", "Form"][i % 4], segment: i % 2 ? "SMB" : "Enterprise", tags: i % 2 ? ["newsletter"] : ["vip", "priority"], owner_email: "you@example.com", notes: "", created_at: ago(i * 3) })),
  },
  {
    key: "companies", module: "crm", table: "companies", label: "Company", plural: "Companies",
    description: "Organizations your contacts belong to.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, maxLength: 200 },
      { key: "website", label: "Website", type: "url" },
      { key: "industry", label: "Industry", type: "text" },
      { key: "size", label: "Size", type: "select", options: opts("1-10", "11-50", "51-200", "201-1000", "1000+") },
      { key: "phone", label: "Phone", type: "tel" },
      { key: "email", label: "Email", type: "email" },
      { key: "address", label: "Address", type: "text" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    columns: ["name", "industry", "size", "website", "phone"], searchKeys: ["name", "industry", "email"], filters: ["size"],
    orderBy: { column: "name", ascending: true }, emptyHint: "Add a company to group the people you work with.",
    demo: () => [
      { id: "co-0", name: "Brightmont Health", website: "https://brightmont.example", industry: "Healthcare", size: "51-200", phone: "(905) 555-0111", email: "hello@brightmont.example", address: "Niagara Falls, ON", tags: [], notes: "", created_at: ago(30) },
      { id: "co-1", name: "Fieldstone Retail", website: "https://fieldstone.example", industry: "Retail", size: "11-50", phone: "(905) 555-0122", email: "team@fieldstone.example", address: "St. Catharines, ON", tags: [], notes: "", created_at: ago(20) },
    ],
  },
  {
    key: "leads", module: "crm", table: "leads", label: "Lead", plural: "Leads",
    description: "Possible customers you are still qualifying.",
    fields: [
      { key: "title", label: "Lead", type: "text", required: true },
      { key: "contact_id", label: "Contact", type: "ref", ref: "contacts", refLabel: "full_name" },
      { key: "status", label: "Status", type: "select", options: opts("new", "contacted", "qualified", "unqualified", "converted"), required: true },
      { key: "source", label: "Source", type: "text" },
      { key: "value", label: "Estimated value", type: "money", min: 0 },
      { key: "owner_email", label: "Owner", type: "email" },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    columns: ["title", "contact_id", "status", "value", "source"], searchKeys: ["title", "source"], filters: ["status"],
    orderBy: { column: "created_at", ascending: false }, emptyHint: "New leads from forms, bookings and the chatbot will appear here.",
    demo: () => ["Website redesign", "Monthly SEO retainer", "Booking system", "Email automation", "Chatbot setup", "Brand video"].map((t, i) => ({ id: id("l", i), title: t, contact_id: id("c", i), status: ["new", "contacted", "qualified", "new", "converted", "unqualified"][i], source: ["Website", "Referral", "Form"][i % 3], value: 1500 + i * 900, owner_email: "you@example.com", notes: "", created_at: ago(i * 2) })),
  },
  {
    key: "deals", module: "crm", table: "deals", label: "Deal", plural: "Deals",
    description: "Opportunities moving through your pipeline.",
    fields: [
      { key: "title", label: "Deal", type: "text", required: true },
      { key: "stage_id", label: "Stage", type: "ref", ref: "pipeline_stages", refLabel: "name", required: true },
      { key: "contact_id", label: "Contact", type: "ref", ref: "contacts", refLabel: "full_name" },
      { key: "company_id", label: "Company", type: "ref", ref: "companies", refLabel: "name" },
      { key: "value", label: "Value", type: "money", min: 0 },
      { key: "expected_close", label: "Expected close", type: "date" },
      { key: "status", label: "Status", type: "select", options: opts("open", "won", "lost"), required: true },
      { key: "owner_email", label: "Owner", type: "email" },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    columns: ["title", "stage_id", "company_id", "value", "expected_close", "status"], searchKeys: ["title"], filters: ["status"],
    orderBy: { column: "created_at", ascending: false }, emptyHint: "Create a deal and move it along the pipeline.",
    demo: () => ["Clinic scheduling suite", "Store tasking platform", "Fleet routing rollout", "Regional phase 2", "Content retainer"].map((t, i) => ({ id: id("d", i), title: t, stage_id: id("st", i % 4), contact_id: id("c", i), company_id: i % 2 ? "co-1" : "co-0", value: 8000 + i * 6500, expected_close: isoDay(10 + i * 6), status: i === 3 ? "won" : "open", owner_email: "you@example.com", notes: "", created_at: ago(i * 4) })),
  },
  {
    key: "pipeline_stages", module: "crm", table: "pipeline_stages", label: "Pipeline stage", plural: "Pipeline stages",
    description: "The steps a deal moves through.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "position", label: "Order", type: "number", min: 0 },
      { key: "probability", label: "Win probability (%)", type: "number", min: 0 },
      { key: "kind", label: "Kind", type: "select", options: opts("open", "won", "lost"), required: true },
      { key: "pipeline_id", label: "Pipeline", type: "ref", ref: "pipelines", refLabel: "name", required: true },
    ],
    columns: ["name", "position", "probability", "kind"], searchKeys: ["name"], orderBy: { column: "position", ascending: true }, emptyHint: "Stages are created with your first pipeline.",
    demo: () => ["Qualified", "Proposal", "Negotiation", "Won"].map((n, i) => ({ id: id("st", i), name: n, position: i + 1, probability: [20, 50, 75, 100][i], kind: i === 3 ? "won" : "open", pipeline_id: "pl-0" })),
  },
  {
    key: "pipelines", module: "crm", table: "pipelines", label: "Pipeline", plural: "Pipelines", description: "Sales pipelines.",
    fields: [{ key: "name", label: "Name", type: "text", required: true }, { key: "is_default", label: "Default pipeline", type: "checkbox" }],
    columns: ["name", "is_default"], searchKeys: ["name"], emptyHint: "A default pipeline is created for you.",
    demo: () => [{ id: "pl-0", name: "Sales pipeline", is_default: true }],
  },
  {
    key: "follow-ups", module: "crm", table: "follow_ups", label: "Follow-up", plural: "Follow-ups", description: "Reminders to get back to contacts.",
    fields: [
      { key: "title", label: "What to do", type: "text", required: true },
      { key: "contact_id", label: "Contact", type: "ref", ref: "contacts", refLabel: "full_name" },
      { key: "due_at", label: "Due", type: "datetime", required: true },
      { key: "assignee_email", label: "Assigned to", type: "email" },
      { key: "done", label: "Done", type: "checkbox" },
    ],
    columns: ["title", "contact_id", "due_at", "assignee_email", "done"], searchKeys: ["title"], orderBy: { column: "due_at", ascending: true }, emptyHint: "Schedule a follow-up so no lead goes quiet.",
    demo: () => [{ id: "f-0", title: "Send proposal", contact_id: "c-0", due_at: ahead(0, 15), assignee_email: "you@example.com", done: false }, { id: "f-1", title: "Call about renewal", contact_id: "c-3", due_at: ahead(2, 11), assignee_email: "you@example.com", done: false }],
  },
  {
    key: "notes", module: "crm", table: "contact_notes", label: "Contact note", plural: "Contact history", description: "Calls, emails, meetings and notes for each contact.",
    fields: [
      { key: "contact_id", label: "Contact", type: "ref", ref: "contacts", refLabel: "full_name", required: true },
      { key: "kind", label: "Type", type: "select", options: opts("note", "call", "email", "meeting"), required: true },
      { key: "body", label: "Note", type: "textarea", required: true, maxLength: 10000 },
    ],
    columns: ["contact_id", "kind", "body", "created_at"], searchKeys: ["body"], filters: ["kind"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Log a call or note to build the contact's history.",
    demo: () => [{ id: "n-0", contact_id: "c-0", kind: "call", body: "Discussed timeline and budget.", created_at: ago(1) }, { id: "n-1", contact_id: "c-1", kind: "email", body: "Sent the proposal.", created_at: ago(3) }],
  },
  {
    key: "events", module: "calendar", table: "calendar_events", label: "Event", plural: "Events", description: "Meetings, reminders and team schedules.",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "category", label: "Category", type: "select", options: opts("meeting", "appointment", "task", "reminder", "holiday", "other"), required: true },
      { key: "starts_at", label: "Starts", type: "datetime", required: true },
      { key: "ends_at", label: "Ends", type: "datetime", required: true },
      { key: "all_day", label: "All day", type: "checkbox" },
      { key: "location", label: "Location", type: "text" },
      { key: "recurrence", label: "Repeats", type: "select", options: opts("none", "daily", "weekly", "monthly", "yearly"), required: true },
      { key: "recurrence_until", label: "Repeats until", type: "date", hint: "Leave empty to repeat forever" },
      { key: "assignee_emails", label: "Assigned to", type: "tags", hint: "Email addresses, separated by commas" },
      { key: "contact_id", label: "Contact", type: "ref", ref: "contacts", refLabel: "full_name" },
      { key: "description", label: "Notes", type: "textarea" },
    ],
    columns: ["title", "category", "starts_at", "ends_at", "recurrence"], searchKeys: ["title", "location"], filters: ["category"], orderBy: { column: "starts_at", ascending: true }, emptyHint: "Add an event to start your team calendar.",
    demo: () => [
      { id: "e-0", title: "Team stand-up", category: "meeting", starts_at: ahead(0, 9), ends_at: ahead(0, 10), all_day: false, location: "Online", recurrence: "weekly", assignee_emails: [], description: "" },
      { id: "e-1", title: "Client review: Brightmont", category: "meeting", starts_at: ahead(1, 14), ends_at: ahead(1, 15), all_day: false, location: "Office", recurrence: "none", assignee_emails: [], description: "" },
      { id: "e-2", title: "Consultation with Ava Thompson", category: "appointment", starts_at: ahead(2, 11), ends_at: ahead(2, 12), all_day: false, location: "", recurrence: "none", assignee_emails: [], description: "", contact_id: "c-0" },
      { id: "e-3", title: "Invoice reminder", category: "reminder", starts_at: ahead(4, 9), ends_at: ahead(4, 9), all_day: true, location: "", recurrence: "monthly", assignee_emails: [], description: "" },
    ],
  },
  {
    key: "appointments", module: "appointments", table: "appointments", label: "Appointment", plural: "Appointments", description: "Bookings from your public booking page and the team.",
    fields: [
      { key: "customer_name", label: "Customer", type: "text", required: true },
      { key: "customer_email", label: "Email", type: "email", required: true },
      { key: "customer_phone", label: "Phone", type: "tel" },
      { key: "service_id", label: "Service", type: "ref", ref: "services", refLabel: "name" },
      { key: "staff_email", label: "Staff", type: "email" },
      { key: "starts_at", label: "Starts", type: "datetime", required: true },
      { key: "ends_at", label: "Ends", type: "datetime", required: true },
      { key: "status", label: "Status", type: "select", options: opts("pending", "confirmed", "completed", "cancelled", "no_show"), required: true },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    columns: ["customer_name", "service_id", "starts_at", "staff_email", "status"], searchKeys: ["customer_name", "customer_email"], filters: ["status"], orderBy: { column: "starts_at", ascending: false }, emptyHint: "Share your booking page and appointments will appear here.",
    demo: () => Array.from({ length: 9 }, (_, i) => ({ id: id("a", i), customer_name: names[i], customer_email: `${names[i]!.split(" ")[0]!.toLowerCase()}@example.com`, customer_phone: "", service_id: id("s", i % 3), staff_email: i % 2 ? "sam@example.com" : "you@example.com", starts_at: ahead(i - 3, 9 + (i % 6)), ends_at: ahead(i - 3, 10 + (i % 6)), status: ["completed", "completed", "completed", "confirmed", "confirmed", "pending", "confirmed", "cancelled", "no_show"][i], notes: "" })),
  },
  {
    key: "services", module: "appointments", table: "services", label: "Service", plural: "Services", description: "What customers can book.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "duration_minutes", label: "Duration (minutes)", type: "number", required: true, min: 5 },
      { key: "price", label: "Price", type: "money", min: 0 },
      { key: "active", label: "Available to book", type: "checkbox" },
    ],
    columns: ["name", "duration_minutes", "price", "active"], searchKeys: ["name"], orderBy: { column: "name", ascending: true }, emptyHint: "Add a service so customers can pick what to book.",
    demo: () => [{ id: "s-0", name: "Consultation", description: "30 minute intro call", duration_minutes: 30, price: 0, active: true }, { id: "s-1", name: "Strategy session", description: "Plan the next quarter", duration_minutes: 60, price: 120, active: true }, { id: "s-2", name: "Website review", description: "Walkthrough with recommendations", duration_minutes: 45, price: 75, active: true }],
  },
  {
    key: "availability", module: "appointments", table: "staff_availability", label: "Availability window", plural: "Availability", description: "When each staff member can take bookings.",
    fields: [
      { key: "staff_email", label: "Staff email", type: "email", required: true },
      { key: "weekday", label: "Day", type: "select", options: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d, i) => ({ value: String(i), label: d })), required: true },
      { key: "start_time", label: "From", type: "text", required: true, hint: "24-hour time, for example 09:00" },
      { key: "end_time", label: "Until", type: "text", required: true, hint: "For example 17:00" },
    ],
    columns: ["staff_email", "weekday", "start_time", "end_time"], searchKeys: ["staff_email"], filters: ["weekday"], orderBy: { column: "weekday", ascending: true }, emptyHint: "Add working hours to open booking slots.",
    demo: () => [1, 2, 3, 4, 5].map((d) => ({ id: id("av", d), staff_email: "you@example.com", weekday: String(d), start_time: "09:00", end_time: "17:00" })),
  },
  {
    key: "articles", module: "content", table: "content_posts", label: "Article", plural: "Blog articles", description: "Articles with SEO details and scheduled publishing.",
    fixed: { kind: "article" },
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", required: true, hint: "Lowercase letters, numbers and dashes" },
      { key: "excerpt", label: "Summary", type: "textarea" },
      { key: "body", label: "Article", type: "textarea" },
      { key: "featured_image", label: "Featured image URL", type: "url" },
      { key: "category_id", label: "Category", type: "ref", ref: "categories", refLabel: "name" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "author_email", label: "Author", type: "email" },
      { key: "status", label: "Status", type: "select", options: opts("draft", "scheduled", "published"), required: true },
      { key: "scheduled_at", label: "Publish at", type: "datetime", hint: "Used when status is Scheduled" },
      { key: "seo_title", label: "SEO title", type: "text", maxLength: 70 },
      { key: "meta_description", label: "Meta description", type: "textarea", maxLength: 160 },
    ],
    columns: ["title", "status", "category_id", "author_email", "published_at"], searchKeys: ["title", "slug"], filters: ["status"], orderBy: { column: "updated_at", ascending: false }, emptyHint: "Write your first article.",
    demo: () => [
      ["How AI agents save small teams 10 hours a week", "published", 1, "guides", "ai, automation"],
      ["Five website mistakes that cost you leads", "published", 6, "guides", "website, conversion"],
      ["Why video sells faster than text", "published", 12, "news", "video, marketing"],
      ["A simple local SEO checklist for 2027", "published", 20, "guides", "seo, local"],
      ["What a booking system should do for you", "published", 27, "guides", "appointments"],
      ["Email marketing: the first five campaigns to send", "scheduled", -4, "guides", "email"],
      ["Our client onboarding, step by step", "draft", 0, "news", "process"],
      ["Choosing between hosting plans", "draft", 0, "news", "hosting"],
    ].map(([t, st, d, c, tg], i) => ({ id: id("p", i), kind: "article", title: t, slug: String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48), excerpt: "A short summary readers see in the blog list.", body: "Full article text goes here.", category_id: c === "news" ? "cat-0" : "cat-1", tags: String(tg).split(", "), status: st, published_at: st === "published" ? ago(Number(d)) : null, scheduled_at: st === "scheduled" ? ahead(4) : null, updated_at: ago(Number(d) > 0 ? Number(d) : 1), author_email: i % 2 ? "sam@example.com" : "you@example.com", seo_title: t, meta_description: "Practical advice from the team." })),
  },
  {
    key: "videos", module: "content", table: "content_posts", label: "Video post", plural: "Vlog posts", description: "Video posts with a link or an uploaded file.",
    fixed: { kind: "video" },
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", required: true },
      { key: "video_url", label: "Video URL", type: "url", required: true, hint: "YouTube, Vimeo or a file in your media library" },
      { key: "excerpt", label: "Description", type: "textarea" },
      { key: "featured_image", label: "Thumbnail URL", type: "url" },
      { key: "category_id", label: "Category", type: "ref", ref: "categories", refLabel: "name" },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "author_email", label: "Author", type: "email" },
      { key: "status", label: "Status", type: "select", options: opts("draft", "scheduled", "published"), required: true },
      { key: "scheduled_at", label: "Publish at", type: "datetime" },
      { key: "seo_title", label: "SEO title", type: "text", maxLength: 70 },
      { key: "meta_description", label: "Meta description", type: "textarea", maxLength: 160 },
    ],
    columns: ["title", "status", "video_url", "author_email", "published_at"], searchKeys: ["title", "slug"], filters: ["status"], orderBy: { column: "updated_at", ascending: false }, emptyHint: "Add your first video post.",
    demo: () => [
      ["Behind the scenes at the studio", "published", 4, "https://youtu.be/dQw4w9WgXcQ"],
      ["Website walkthrough: before and after", "published", 9, "https://vimeo.com/76979871"],
      ["How we set up a booking page in 5 minutes", "published", 15, "https://youtu.be/ScMzIvxBSi4"],
      ["Client story: the dental studio", "scheduled", -3, "https://youtu.be/aqz-KE-bpKQ"],
      ["Quick tip: write better headlines", "draft", 0, "https://youtu.be/jNQXAC9IVRw"],
      ["Product demo: the new dashboard", "draft", 0, "https://youtu.be/9bZkp7q19f0"],
    ].map(([t, st, d, u], i) => ({ id: id("v", i), kind: "video", title: t, slug: String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48), video_url: u, excerpt: "Watch the short video.", category_id: i % 2 ? "cat-1" : "cat-0", tags: ["video"], status: st, published_at: st === "published" ? ago(Number(d)) : null, scheduled_at: st === "scheduled" ? ahead(5) : null, updated_at: ago(Math.max(1, Number(d))), author_email: "you@example.com" })),
  },
  {
    key: "media", module: "content", table: "media_assets", label: "Media file", plural: "Media library", description: "Images, video and documents used across your content.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "url", label: "File URL", type: "url", required: true },
      { key: "mime_type", label: "Type", type: "text", hint: "For example image/png" },
      { key: "alt_text", label: "Alt text", type: "text" },
    ],
    columns: ["name", "mime_type", "url", "created_at"], searchKeys: ["name", "alt_text"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Add the first file by pasting its link. File uploads need storage set up for this client.",
    demo: () => ["hero-banner.jpg|image/jpeg|Team around a desk", "logo-dark.png|image/png|NextMinds logo", "product-mug.jpg|image/jpeg|Logo mug on a table", "intro-video.mp4|video/mp4|Company intro", "brochure.pdf|application/pdf|Services brochure", "team-photo.jpg|image/jpeg|The team outside"].map((r, i) => { const [n, m, a] = r.split("|"); return { id: id("m", i), name: n, url: `https://example.com/files/${n}`, mime_type: m, alt_text: a, created_at: ago(i * 3 + 1) }; }),
  },
  {
    key: "categories", module: "content", table: "content_categories", label: "Category", plural: "Content categories", description: "Group articles and videos.",
    fields: [{ key: "name", label: "Name", type: "text", required: true }, { key: "slug", label: "Slug", type: "text", required: true }],
    columns: ["name", "slug"], searchKeys: ["name"], orderBy: { column: "name", ascending: true }, emptyHint: "Add a category.",
    demo: () => [{ id: "cat-0", name: "News", slug: "news" }, { id: "cat-1", name: "Guides", slug: "guides" }, { id: "cat-2", name: "Case studies", slug: "case-studies" }],
  },
  {
    key: "forms", module: "forms", table: "forms", label: "Form", plural: "Forms", description: "Forms for your website, with submissions saved as contacts.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "status", label: "Status", type: "select", options: opts("draft", "published"), required: true },
      { key: "success_message", label: "Thank-you message", type: "text" },
      { key: "create_contact", label: "Create a contact from each submission", type: "checkbox" },
    ],
    columns: ["name", "status", "create_contact", "created_at"], searchKeys: ["name"], filters: ["status"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Create a form, add fields, then publish it.",
    demo: () => [
      { id: "fm-0", name: "Contact us", description: "General enquiries from the website", status: "published", success_message: "Thanks, we will reply within one business day.", create_contact: true, created_at: ago(40) },
      { id: "fm-1", name: "Request a quote", description: "Project details and budget", status: "published", success_message: "Thanks! We will send a quote shortly.", create_contact: true, created_at: ago(30) },
      { id: "fm-2", name: "Newsletter sign-up", description: "Email only", status: "published", success_message: "You are on the list.", create_contact: true, created_at: ago(22) },
      { id: "fm-3", name: "Customer feedback", description: "After a project is delivered", status: "draft", success_message: "Thank you for the feedback.", create_contact: false, created_at: ago(6) },
    ],
  },
  {
    key: "fields", module: "forms", table: "form_fields", label: "Form field", plural: "Form fields", description: "The questions on each form.",
    fields: [
      { key: "form_id", label: "Form", type: "ref", ref: "forms", refLabel: "name", required: true },
      { key: "label", label: "Label", type: "text", required: true },
      { key: "name", label: "Field name", type: "text", required: true, hint: "Lowercase letters, numbers and underscores. Use name and email to create contacts." },
      { key: "kind", label: "Type", type: "select", options: opts("text", "email", "phone", "textarea", "select", "checkbox", "file"), required: true },
      { key: "required", label: "Required", type: "checkbox" },
      { key: "options", label: "Choices", type: "tags", hint: "For dropdowns" },
      { key: "position", label: "Order", type: "number", min: 0 },
    ],
    columns: ["form_id", "label", "kind", "required", "position"], searchKeys: ["label", "name"], orderBy: { column: "position", ascending: true }, emptyHint: "Add fields to your form.",
    demo: () => [
      ["fm-0", "Name", "name", "text", true], ["fm-0", "Email", "email", "email", true], ["fm-0", "Phone", "phone", "phone", false], ["fm-0", "How can we help?", "message", "textarea", true],
      ["fm-1", "Name", "name", "text", true], ["fm-1", "Email", "email", "email", true], ["fm-1", "Service", "service", "select", true], ["fm-1", "Budget", "budget", "select", false], ["fm-1", "Project details", "details", "textarea", true], ["fm-1", "Brief or file", "brief", "file", false],
      ["fm-2", "Email", "email", "email", true],
      ["fm-3", "Name", "name", "text", false], ["fm-3", "Rating", "rating", "select", true], ["fm-3", "Comments", "comments", "textarea", false],
    ].map(([f, l, n, k, r], i) => ({ id: id("ff", i), form_id: f, label: l, name: n, kind: k, required: r, options: n === "service" ? ["Website", "SEO", "Booking system", "Automation"] : n === "budget" ? ["Under $2k", "$2k-$5k", "$5k-$10k", "$10k+"] : n === "rating" ? ["5", "4", "3", "2", "1"] : [], position: i + 1 })),
  },
  {
    key: "submissions", module: "forms", table: "form_submissions", label: "Submission", plural: "Form submissions", description: "Answers sent through your published forms.", readOnly: true,
    fields: [{ key: "form_id", label: "Form", type: "ref", ref: "forms", refLabel: "name" }, { key: "contact_id", label: "Contact", type: "ref", ref: "contacts", refLabel: "full_name" }, { key: "data", label: "Answers", type: "textarea" }],
    columns: ["form_id", "contact_id", "data", "created_at"], searchKeys: [], orderBy: { column: "created_at", ascending: false }, emptyHint: "Submissions will appear once a published form is used.",
    demo: () => names.slice(0, 9).map((n, i) => ({ id: id("sub", i), form_id: ["fm-0", "fm-1", "fm-2"][i % 3], contact_id: id("c", i), data: { name: n, email: `${n.split(" ")[0]!.toLowerCase()}@example.com`, message: i % 3 === 0 ? "Do you build booking sites?" : i % 3 === 1 ? "Looking for a quote on a website." : undefined }, created_at: ago(i * 2, i) })),
  },
  {
    key: "products", module: "ecommerce", table: "products", label: "Product", plural: "Products", description: "What you sell.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", required: true },
      { key: "sku", label: "SKU", type: "text" },
      { key: "category_id", label: "Category", type: "ref", ref: "categories_shop", refLabel: "name" },
      { key: "price", label: "Price", type: "money", required: true, min: 0 },
      { key: "compare_at_price", label: "Compare-at price", type: "money", min: 0 },
      { key: "stock", label: "In stock", type: "number" },
      { key: "track_inventory", label: "Track inventory", type: "checkbox" },
      { key: "tax_class", label: "Tax class", type: "select", options: opts("standard", "reduced", "zero") },
      { key: "images", label: "Image URLs", type: "tags", hint: "Separate with commas" },
      { key: "status", label: "Status", type: "select", options: opts("draft", "active", "archived"), required: true },
      { key: "description", label: "Description", type: "textarea" },
    ],
    columns: ["name", "sku", "category_id", "price", "stock", "status"], searchKeys: ["name", "sku"], filters: ["status"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Add your first product.",
    demo: () => [
      ["Logo mug", 1, 16, 120, "active"], ["Insulated bottle", 1, 28, 64, "active"], ["Brand hoodie", 0, 62, 18, "active"], ["Classic tee", 0, 28, 0, "active"], ["Cap", 0, 24, 40, "active"],
      ["Notebook set", 2, 22, 33, "active"], ["Sticker pack", 2, 9, 250, "active"], ["Desk planner", 2, 19, 12, "active"], ["Website audit", 3, 149, 999, "active"], ["SEO starter guide (PDF)", 3, 19, 999, "active"],
      ["Gift card", 3, 50, 999, "active"], ["Limited tote bag", 0, 32, 5, "draft"],
    ].map(([n, c, pr, st, status], i) => ({ id: id("pr", i), name: n, slug: String(n).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), sku: `NM-${100 + i}`, category_id: id("pc", Number(c)), price: pr, compare_at_price: i % 4 === 0 ? Number(pr) + 6 : null, stock: st, track_inventory: Number(c) !== 3, tax_class: "standard", images: [], status, description: "Sample product for the preview.", created_at: ago(i * 3) })),
  },
  {
    key: "variants", module: "ecommerce", table: "product_variants", label: "Variant", plural: "Product variants", description: "Sizes, colours and other options of a product.",
    fields: [
      { key: "product_id", label: "Product", type: "ref", ref: "products", refLabel: "name", required: true },
      { key: "name", label: "Variant", type: "text", required: true },
      { key: "sku", label: "SKU", type: "text" },
      { key: "price", label: "Price", type: "money", min: 0 },
      { key: "stock", label: "In stock", type: "number" },
    ],
    columns: ["product_id", "name", "sku", "price", "stock"], searchKeys: ["name", "sku"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Add a variant such as a size or colour.",
    demo: () => [{ id: "va-0", product_id: "pr-2", name: "Small / Navy", sku: "NM-102-S", price: 62, stock: 5 }, { id: "va-1", product_id: "pr-2", name: "Medium / Navy", sku: "NM-102-M", price: 62, stock: 7 }, { id: "va-2", product_id: "pr-2", name: "Large / Navy", sku: "NM-102-L", price: 62, stock: 6 }, { id: "va-3", product_id: "pr-3", name: "Medium / White", sku: "NM-103-M", price: 28, stock: 0 }, { id: "va-4", product_id: "pr-3", name: "Large / White", sku: "NM-103-L", price: 28, stock: 0 }],
  },
  {
    key: "categories_shop", section: "categories", module: "ecommerce", table: "product_categories", label: "Product category", plural: "Categories", description: "Organize your products.",
    fields: [{ key: "name", label: "Name", type: "text", required: true }, { key: "slug", label: "Slug", type: "text", required: true }, { key: "parent_id", label: "Parent", type: "ref", ref: "categories_shop", refLabel: "name" }],
    columns: ["name", "slug", "parent_id"], searchKeys: ["name"], orderBy: { column: "name", ascending: true }, emptyHint: "Add a category.",
    demo: () => [{ id: "pc-0", name: "Apparel", slug: "apparel", parent_id: null }, { id: "pc-1", name: "Drinkware", slug: "drinkware", parent_id: null }, { id: "pc-2", name: "Stationery", slug: "stationery", parent_id: null }, { id: "pc-3", name: "Digital", slug: "digital", parent_id: null }],
  },
  {
    key: "orders", module: "ecommerce", table: "orders", label: "Order", plural: "Orders", description: "Customer orders and their status.",
    fields: [
      { key: "number", label: "Order number", type: "text", required: true },
      { key: "contact_id", label: "Customer", type: "ref", ref: "contacts", refLabel: "full_name" },
      { key: "status", label: "Status", type: "select", options: opts("pending", "paid", "processing", "shipped", "completed", "cancelled", "refunded"), required: true },
      { key: "subtotal", label: "Subtotal", type: "money", min: 0 },
      { key: "discount", label: "Discount", type: "money", min: 0 },
      { key: "tax", label: "Tax", type: "money", min: 0 },
      { key: "shipping", label: "Shipping", type: "money", min: 0 },
      { key: "total", label: "Total", type: "money", required: true, min: 0 },
      { key: "coupon_code", label: "Coupon", type: "text" },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    columns: ["number", "contact_id", "status", "total", "created_at"], searchKeys: ["number", "coupon_code"], filters: ["status"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Orders from your shop will appear here.",
    demo: () => Array.from({ length: 16 }, (_, i) => { const sub = 28 + ((i * 37) % 160); const status = ["completed", "completed", "shipped", "paid", "pending", "processing", "completed", "refunded", "paid", "completed", "shipped", "cancelled", "completed", "paid", "processing", "completed"][i]!; return { id: id("o", i), number: `NM-${1001 + i}`, contact_id: id("c", i % 10), status, subtotal: sub, discount: i % 5 === 0 ? 5 : 0, tax: Math.round(sub * 13) / 100, shipping: sub > 100 ? 0 : 8, total: Math.round((sub * 1.13 + (sub > 100 ? 0 : 8) - (i % 5 === 0 ? 5 : 0)) * 100) / 100, coupon_code: i % 5 === 0 ? "WELCOME10" : "", notes: "", created_at: ago(Math.round(i * 2.6), i) }; }),
  },
  {
    key: "customers", module: "ecommerce", table: "contacts", label: "Customer", plural: "Customers", description: "Contacts who have bought from you. The same records as the CRM.",
    fixed: { lifecycle_stage: "customer" },
    fields: [
      { key: "full_name", label: "Full name", type: "text", required: true },
      { key: "email", label: "Email", type: "email" },
      { key: "phone", label: "Phone", type: "tel" },
      { key: "segment", label: "Segment", type: "text" },
      { key: "tags", label: "Tags", type: "tags" },
    ],
    columns: ["full_name", "email", "phone", "segment", "tags"], searchKeys: ["full_name", "email"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Customers appear here when a contact is marked as a customer.",
    demo: () => names.map((n, i) => ({ id: id("c", i), full_name: n, email: `${n.split(" ")[0]!.toLowerCase()}@example.com`, phone: "", lifecycle_stage: stages[i]!.toLowerCase(), segment: i % 2 ? "SMB" : "Enterprise", tags: [], created_at: ago(i * 3) })).filter((c) => c.lifecycle_stage === "customer"),
  },
  {
    key: "coupons", module: "ecommerce", table: "coupons", label: "Coupon", plural: "Coupons", description: "Discount codes.",
    fields: [
      { key: "code", label: "Code", type: "text", required: true, hint: "Uppercase letters and numbers" },
      { key: "kind", label: "Type", type: "select", options: opts("percent", "fixed"), required: true },
      { key: "amount", label: "Amount", type: "money", required: true, min: 0.01 },
      { key: "min_order", label: "Minimum order", type: "money", min: 0 },
      { key: "max_uses", label: "Maximum uses", type: "number", min: 1 },
      { key: "expires_at", label: "Expires", type: "datetime" },
      { key: "active", label: "Active", type: "checkbox" },
    ],
    columns: ["code", "kind", "amount", "used_count", "expires_at", "active"], searchKeys: ["code"], filters: ["kind"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Create a coupon for your next promotion.",
    demo: () => [{ id: "cp-0", code: "WELCOME10", kind: "percent", amount: 10, min_order: 0, max_uses: 100, used_count: 12, expires_at: ahead(30), active: true, created_at: ago(5) }, { id: "cp-1", code: "FREESHIP", kind: "fixed", amount: 8, min_order: 50, max_uses: 200, used_count: 31, expires_at: ahead(60), active: true, created_at: ago(18) }, { id: "cp-2", code: "BLACKFRIDAY", kind: "percent", amount: 25, min_order: 0, max_uses: 50, used_count: 50, expires_at: ago(20), active: false, created_at: ago(40) }],
  },
  {
    key: "assistant", module: "ai_assistant", table: "chatbot_configs", label: "Chatbot", plural: "Chatbot configuration", description: "How your assistant behaves. API keys are never stored here; add them as server secrets.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "enabled", label: "Enabled", type: "checkbox" },
      { key: "provider", label: "Provider", type: "select", options: opts("openrouter", "anthropic", "openai", "ollama"), required: true },
      { key: "model", label: "Model", type: "text", required: true },
      { key: "system_prompt", label: "Instructions", type: "textarea", hint: "Who the assistant is and what it may talk about" },
      { key: "greeting", label: "Greeting", type: "text" },
      { key: "capture_leads", label: "Capture leads", type: "checkbox" },
      { key: "handoff_email", label: "Human handoff email", type: "email" },
      { key: "monthly_message_limit", label: "Monthly message limit", type: "number", min: 0 },
    ],
    columns: ["name", "enabled", "provider", "model", "monthly_message_limit"], searchKeys: ["name"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Create your first chatbot configuration.",
    demo: () => [{ id: "bot-0", name: "Website assistant", enabled: false, provider: "openrouter", model: "openrouter/free", system_prompt: "You are the assistant for this business.", greeting: "Hi! How can I help?", capture_leads: true, handoff_email: "", monthly_message_limit: 1000 }],
  },
  {
    key: "knowledge", module: "ai_assistant", table: "knowledge_base_documents", label: "Knowledge document", plural: "Knowledge base", description: "Business information the assistant can use to answer.",
    fields: [{ key: "title", label: "Title", type: "text", required: true }, { key: "content", label: "Content", type: "textarea", required: true }, { key: "source_url", label: "Source URL", type: "url" }, { key: "active", label: "Use in answers", type: "checkbox" }],
    columns: ["title", "source_url", "active", "updated_at"], searchKeys: ["title", "content"], orderBy: { column: "updated_at", ascending: false }, emptyHint: "Add opening hours, pricing and answers to common questions.",
    demo: () => [{ id: "kb-0", title: "Opening hours", content: "Monday to Friday, 9am to 5pm.", source_url: "", active: true, updated_at: ago(3) }],
  },
  {
    key: "conversations", module: "ai_assistant", table: "chatbot_conversations", label: "Conversation", plural: "Conversations", description: "Chats with visitors, with assignment for human handoff.",
    fields: [
      { key: "visitor_name", label: "Visitor", type: "text" },
      { key: "visitor_email", label: "Email", type: "email" },
      { key: "status", label: "Status", type: "select", options: opts("ai", "needs_human", "human", "closed"), required: true },
      { key: "assigned_to", label: "Assigned to", type: "email" },
    ],
    columns: ["visitor_name", "visitor_email", "status", "assigned_to", "updated_at"], searchKeys: ["visitor_name", "visitor_email"], filters: ["status"], orderBy: { column: "updated_at", ascending: false }, emptyHint: "Conversations will appear once the chat widget is live.",
    demo: () => [{ id: "cv-0", visitor_name: "Visitor 128", visitor_email: "", status: "needs_human", assigned_to: "", updated_at: ago(0, 2) }],
  },
  {
    key: "campaigns", module: "email_marketing", table: "email_campaigns", label: "Campaign", plural: "Campaigns", description: "Emails you send to a list.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "subject", label: "Subject", type: "text", required: true },
      { key: "list_id", label: "List", type: "ref", ref: "lists", refLabel: "name" },
      { key: "template_id", label: "Template", type: "ref", ref: "templates", refLabel: "name" },
      { key: "body_html", label: "Message", type: "textarea" },
      { key: "status", label: "Status", type: "select", options: opts("draft", "scheduled", "sending", "sent", "cancelled"), required: true },
      { key: "scheduled_at", label: "Send at", type: "datetime" },
    ],
    columns: ["name", "subject", "list_id", "status", "scheduled_at"], searchKeys: ["name", "subject"], filters: ["status"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Draft a campaign. Sending needs an email provider (see Integrations).",
    demo: () => [
      { id: "em-0", name: "December newsletter", subject: "What's new this month", list_id: "li-0", status: "draft", scheduled_at: null, created_at: ago(1) },
      { id: "em-1", name: "Holiday offer", subject: "Save 10% this week", list_id: "li-0", status: "scheduled", scheduled_at: ahead(2), created_at: ago(3) },
      { id: "em-2", name: "November newsletter", subject: "Three ways to get more leads", list_id: "li-0", status: "sent", scheduled_at: ago(22), created_at: ago(24) },
      { id: "em-3", name: "Welcome series, part 1", subject: "Welcome to NextMinds", list_id: "li-1", status: "sent", scheduled_at: ago(45), created_at: ago(47) },
    ],
  },
  {
    key: "lists", module: "email_marketing", table: "email_lists", label: "List", plural: "Contact lists", description: "Groups of subscribers.",
    fields: [{ key: "name", label: "Name", type: "text", required: true }, { key: "description", label: "Description", type: "textarea" }],
    columns: ["name", "description", "created_at"], searchKeys: ["name"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Create a list for your newsletter.",
    demo: () => [{ id: "li-0", name: "Newsletter", description: "Everyone who opted in", created_at: ago(60) }, { id: "li-1", name: "New customers", description: "People who bought in the last 90 days", created_at: ago(50) }, { id: "li-2", name: "Quote requests", description: "Came through the quote form", created_at: ago(30) }],
  },
  {
    key: "subscribers", module: "email_marketing", table: "email_subscribers", label: "Subscriber", plural: "Subscribers", description: "People on your lists, with unsubscribe status.",
    fields: [
      { key: "list_id", label: "List", type: "ref", ref: "lists", refLabel: "name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "status", label: "Status", type: "select", options: opts("subscribed", "unsubscribed", "bounced"), required: true },
    ],
    columns: ["email", "list_id", "status", "created_at"], searchKeys: ["email"], filters: ["status"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Add subscribers or import contacts.",
    demo: () => names.map((n, i) => ({ id: id("sb", i), list_id: id("li", i % 3), email: `${n.split(" ")[0]!.toLowerCase()}@example.com`, status: i === 4 ? "unsubscribed" : i === 7 ? "bounced" : "subscribed", created_at: ago(i * 2) })),
  },
  {
    key: "templates", module: "email_marketing", table: "email_templates", label: "Template", plural: "Email templates", description: "Reusable email designs.",
    fields: [{ key: "name", label: "Name", type: "text", required: true }, { key: "subject", label: "Subject", type: "text" }, { key: "html", label: "HTML", type: "textarea" }],
    columns: ["name", "subject", "updated_at"], searchKeys: ["name"], orderBy: { column: "updated_at", ascending: false }, emptyHint: "Save a template to reuse in campaigns.",
    demo: () => [{ id: "tp-0", name: "Plain announcement", subject: "News from us", html: "<p>Hello</p>", updated_at: ago(8) }, { id: "tp-1", name: "Monthly newsletter", subject: "This month at NextMinds", html: "<h1>This month</h1>", updated_at: ago(15) }, { id: "tp-2", name: "Offer with button", subject: "A little thank-you", html: "<p>Use the code below.</p>", updated_at: ago(30) }],
  },
  {
    key: "integrations", module: "integrations", table: "integrations", label: "Integration", plural: "Integrations", description: "Connections to other services. Secrets are stored outside this table.",
    fields: [
      { key: "provider", label: "Provider", type: "select", options: opts("woocommerce", "stripe", "resend", "google_analytics", "google_search_console", "openrouter", "other"), required: true },
      { key: "name", label: "Name", type: "text", required: true },
      { key: "status", label: "Status", type: "select", options: opts("disconnected", "connected", "error"), required: true },
    ],
    columns: ["name", "provider", "status", "last_sync_at"], searchKeys: ["name", "provider"], filters: ["status"], orderBy: { column: "created_at", ascending: false }, emptyHint: "Register an integration. Credentials are added as server secrets, never here.",
    demo: () => [{ id: "in-0", provider: "openrouter", name: "OpenRouter", status: "connected", last_sync_at: null }],
  },
];

export const entityByKey = (key: string) => ENTITIES.find((e) => e.key === key);
export const entitiesOf = (module: string) => ENTITIES.filter((e) => e.module === module);

export const entityFor = (module: string, section: string) => ENTITIES.find((e) => e.module === module && (e.section ?? e.key) === section);
