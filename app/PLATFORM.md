# NextMinds platform

NextMinds is the master application and the template for client platforms. One codebase, one database, many isolated organizations.

## How isolation works

- Every business row has an `org_id`. Row Level Security (in `supabase/platform.sql`) lets a signed-in user touch only rows of organizations they belong to, only for modules that are switched on, and only for actions their role holds (`<module>.view|create|edit|delete`).
- Composite foreign keys `(org_id, id)` stop a row in one organization from pointing at a row in another.
- Switching a module off hides it and makes its data unreadable, for everyone including platform admins. Nothing is deleted.
- The browser only ever holds the publishable Supabase key. Provider credentials belong in Cloudflare secrets or the protected `integration_secrets` table (no browser access).

## Setting up a database

1. Run `supabase/schema.sql` (existing admin tables, creates `is_admin()`), then `supabase/platform.sql`, in the Supabase SQL Editor. Both are safe to run again.
2. The `NextMinds` master organization is created automatically with every module on. Everyone on the old `admins` list is treated as a platform admin.
3. Until `platform.sql` is run the admin keeps working as before (the "legacy" mode: tasks, projects, website, docs, JARVIS, brain, insights).

## Creating a client

Sign in as a platform admin, open **NextMinds administration → Client instances → New client instance**, choose a plan and modules. The owner is invited by email and gets access the first time they sign in with that address. Then switch modules under **Module management**.

## Adding or changing a module

- Register it in `src/platform/modules.ts` (id, name, version, dependencies, nav entries) and in `module_registry` in `platform.sql`.
- For ordinary list-and-form modules, describe the table in `src/platform/entities.ts`; one generic page gives search, filters, sorting, create, edit, delete, CSV export and validation.
- Custom pages go in `src/platform/pages/` and are mapped in `src/platform/section.tsx`.
- Create the table with `secure_tenant_table('<table>', '<module>')` so it gets the four RLS policies, an `org_id` index and an `updated_at` trigger.
- `tests/db/platform.test.mjs` checks that the role rules in `modules.ts` and `platform.sql` match.

## Tests

```bash
npm run test:platform   # database rules (real Postgres via PGlite), calendar maths, WooCommerce mapping
npm run build           # UI rules, route generation, types, production build
```

## Not built yet

See each module's "Still to come" panel in the app. Main items: payment gateway and checkout, email sending and tracking, the chat widget and model calls, file uploads and logo upload (needs per-client storage), WooCommerce live API sync, automatic hosting per client, and moving the original single-tenant tables (tasks, projects, docs, posts, enquiries) under organizations.
