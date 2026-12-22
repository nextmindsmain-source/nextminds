-- NextMinds master platform: organizations, modules, roles, permissions and the tenant-scoped business tables.
-- Run in Supabase: SQL Editor -> New query -> paste -> Run. Safe to re-run. Run schema.sql first (it creates is_admin()).
--
-- Model
--   * One shared database. Every business row carries org_id; Row Level Security decides who sees it.
--   * Access = member of the organization AND organization active AND module enabled AND role holds the permission.
--     The check lives in the database (has_permission), so it also protects direct API calls, not just the UI.
--   * NextMinds staff are "platform admins" (is_platform_admin): they manage client organizations and modules.
--   * Data is never deleted when a module is switched off; its tables simply stop answering until it is switched on again.
--   * Secrets never live in these tables. integration_secrets only stores references and is unreachable from the browser.


create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Organizations and client instances ----------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  is_master boolean not null default false,
  status text not null default 'active' check (status in ('active', 'suspended', 'archived')),
  legal_name text,
  email text,
  phone text,
  website text,
  address jsonb not null default '{}'::jsonb,
  logo_url text,
  brand jsonb not null default '{"primary":"#00a1d6","secondary":"#132c3c","accent":"#00a1d6"}'::jsonb,
  timezone text not null default 'America/Toronto',
  currency text not null default 'CAD' check (currency ~ '^[A-Z]{3}$'),
  locale text not null default 'en-CA',
  plan text not null default 'starter',
  subscription_status text not null default 'trialing' check (subscription_status in ('trialing', 'active', 'past_due', 'cancelled')),
  trial_ends_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists organizations_one_master on public.organizations (is_master) where is_master;
drop trigger if exists organizations_touch on public.organizations;
create trigger organizations_touch before update on public.organizations for each row execute function public.touch_updated_at();

create table if not exists public.client_instances (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null unique references public.organizations (id) on delete cascade,
  subdomain text unique,
  custom_domain text unique,
  environment text not null default 'production' check (environment in ('production', 'staging')),
  status text not null default 'provisioning' check (status in ('provisioning', 'active', 'suspended')),
  region text,
  config jsonb not null default '{}'::jsonb,
  provisioned_at timestamptz,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists client_instances_touch on public.client_instances;
create trigger client_instances_touch before update on public.client_instances for each row execute function public.touch_updated_at();

create table if not exists public.subscription_plans (
  key text primary key,
  name text not null,
  price_cents integer not null default 0 check (price_cents >= 0),
  interval text not null default 'month' check (interval in ('month', 'year')),
  modules text[] not null default '{}',
  limits jsonb not null default '{}'::jsonb,
  active boolean not null default true
);

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 2. Module registry ------------------------------------------------------------------------------
create table if not exists public.module_registry (
  id text primary key check (id ~ '^[a-z_]+$'),
  name text not null,
  description text not null default '',
  version text not null default '1.0.0',
  is_core boolean not null default false,
  master_only boolean not null default false,
  dependencies text[] not null default '{}',
  sort integer not null default 100
);

create table if not exists public.organization_modules (
  org_id uuid not null references public.organizations (id) on delete cascade,
  module_id text not null references public.module_registry (id),
  enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  enabled_at timestamptz,
  updated_by text,
  updated_at timestamptz not null default now(),
  primary key (org_id, module_id)
);

-- 3. Users, roles and permissions -----------------------------------------------------------------
create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  phone text,
  department text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.permissions (
  key text primary key,
  module_id text not null references public.module_registry (id) on delete cascade,
  action text not null check (action in ('view', 'create', 'edit', 'delete')),
  description text not null default ''
);

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations (id) on delete cascade,
  key text not null check (key ~ '^[a-z_]+$'),
  name text not null,
  description text not null default '',
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists roles_key_scope on public.roles (coalesce(org_id, '00000000-0000-0000-0000-000000000000'::uuid), key);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role_id, permission_key)
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  email text not null check (email = lower(email)),
  full_name text,
  role_id uuid not null references public.roles (id),
  department text,
  status text not null default 'active' check (status in ('invited', 'active', 'suspended')),
  invited_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, email)
);
create index if not exists organization_members_email_idx on public.organization_members (email);
drop trigger if exists organization_members_touch on public.organization_members;
create trigger organization_members_touch before update on public.organization_members for each row execute function public.touch_updated_at();

-- 4. Access functions -----------------------------------------------------------------------------
create or replace function public.jwt_email()
returns text language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.platform_admins where user_id = auth.uid())
      or coalesce(public.is_admin(), false);
$$;

create or replace function public.org_is_active(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organizations where id = p_org and status = 'active');
$$;

create or replace function public.member_role_id(p_org uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select role_id from public.organization_members
  where org_id = p_org and status = 'active'
    and (user_id = auth.uid() or email = public.jwt_email())
  limit 1;
$$;

create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_platform_admin() or public.member_role_id(p_org) is not null;
$$;

create or replace function public.module_enabled(p_org uuid, p_module text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.module_registry m where m.id = p_module and m.is_core)
      or exists (select 1 from public.organization_modules om where om.org_id = p_org and om.module_id = p_module and om.enabled);
$$;

-- The one rule behind every policy: permission keys look like "crm.view", "orders.edit"...
create or replace function public.has_permission(p_org uuid, p_permission text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.module_enabled(p_org, split_part(p_permission, '.', 1))
     and (
       public.is_platform_admin()
       or (
         public.org_is_active(p_org)
         and exists (
           select 1 from public.role_permissions rp
           where rp.role_id = public.member_role_id(p_org) and rp.permission_key = p_permission
         )
       )
     );
$$;

-- Applies the standard four policies (view / create / edit / delete) to a tenant table.
create or replace function public.secure_tenant_table(p_table regclass, p_module text)
returns void language plpgsql as $$
declare
  t text := split_part(p_table::text, '.', 2);
  has_updated boolean;
begin
  if t = '' then t := p_table::text; end if;
  execute format('alter table %s enable row level security', p_table);
  execute format('create index if not exists %I on %s (org_id)', t || '_org_idx', p_table);
  execute format('drop policy if exists %I on %s', t || '_select', p_table);
  execute format('create policy %I on %s for select to authenticated using (public.has_permission(org_id, %L))', t || '_select', p_table, p_module || '.view');
  execute format('drop policy if exists %I on %s', t || '_insert', p_table);
  execute format('create policy %I on %s for insert to authenticated with check (public.has_permission(org_id, %L))', t || '_insert', p_table, p_module || '.create');
  execute format('drop policy if exists %I on %s', t || '_update', p_table);
  execute format('create policy %I on %s for update to authenticated using (public.has_permission(org_id, %L)) with check (public.has_permission(org_id, %L))', t || '_update', p_table, p_module || '.edit', p_module || '.edit');
  execute format('drop policy if exists %I on %s', t || '_delete', p_table);
  execute format('create policy %I on %s for delete to authenticated using (public.has_permission(org_id, %L))', t || '_delete', p_table, p_module || '.delete');
  select exists (select 1 from pg_attribute where attrelid = p_table and attname = 'updated_at' and not attisdropped) into has_updated;
  if has_updated then
    execute format('drop trigger if exists %I on %s', t || '_touch', p_table);
    execute format('create trigger %I before update on %s for each row execute function public.touch_updated_at()', t || '_touch', p_table);
  end if;
end;
$$;

-- 5. Core tenant tables -----------------------------------------------------------------------------
create table if not exists public.business_settings (
  org_id uuid not null references public.organizations (id) on delete cascade,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (org_id, key)
);

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  provider text not null check (char_length(provider) between 1 and 60),
  name text not null,
  status text not null default 'disconnected' check (status in ('disconnected', 'connected', 'error')),
  config jsonb not null default '{}'::jsonb,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, provider)
);

-- References to secrets (for example a Vault secret name). Never the secret itself, and never readable from the browser.
create table if not exists public.integration_secrets (
  integration_id uuid primary key references public.integrations (id) on delete cascade,
  secret_ref text not null,
  created_at timestamptz not null default now()
);
alter table public.integration_secrets enable row level security;
revoke all on public.integration_secrets from anon, authenticated;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_email text check (user_email is null or user_email = lower(user_email)),
  kind text not null default 'system' check (kind in ('system', 'lead', 'order', 'appointment', 'task', 'message')),
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_org_created_idx on public.notifications (org_id, created_at desc);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  actor_email text,
  action text not null,
  entity text,
  entity_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_org_created_idx on public.activity_logs (org_id, created_at desc);

-- 6. CRM --------------------------------------------------------------------------------------------
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  website text,
  industry text,
  size text,
  phone text,
  email text,
  address text,
  notes text not null default '',
  tags text[] not null default '{}',
  owner_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id)
);

-- One shared record for people: CRM contacts, appointment customers and shop customers are all rows here.
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  company_id uuid,
  full_name text not null check (char_length(full_name) between 1 and 200),
  email text check (email is null or email = lower(email)),
  phone text,
  job_title text,
  lifecycle_stage text not null default 'lead' check (lifecycle_stage in ('subscriber', 'lead', 'opportunity', 'customer', 'churned')),
  source text,
  segment text,
  tags text[] not null default '{}',
  owner_email text,
  notes text not null default '',
  external_refs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, company_id) references public.companies (org_id, id) on delete set null (company_id)
);
create index if not exists contacts_email_idx on public.contacts (org_id, email);

create table if not exists public.contact_notes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  contact_id uuid not null,
  body text not null check (char_length(body) between 1 and 10000),
  kind text not null default 'note' check (kind in ('note', 'call', 'email', 'meeting')),
  author_email text,
  created_at timestamptz not null default now(),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete cascade
);

create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  contact_id uuid,
  title text not null,
  due_at timestamptz not null,
  assignee_email text,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete cascade
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  contact_id uuid,
  title text not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'unqualified', 'converted')),
  source text,
  value numeric(14, 2) not null default 0 check (value >= 0),
  owner_email text,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id)
);

create table if not exists public.pipelines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (org_id, id)
);

create table if not exists public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  pipeline_id uuid not null,
  name text not null,
  position integer not null default 0,
  probability integer not null default 0 check (probability between 0 and 100),
  kind text not null default 'open' check (kind in ('open', 'won', 'lost')),
  unique (org_id, id),
  foreign key (org_id, pipeline_id) references public.pipelines (org_id, id) on delete cascade
);

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  pipeline_id uuid,
  stage_id uuid,
  contact_id uuid,
  company_id uuid,
  value numeric(14, 2) not null default 0 check (value >= 0),
  expected_close date,
  owner_email text,
  status text not null default 'open' check (status in ('open', 'won', 'lost')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (org_id, pipeline_id) references public.pipelines (org_id, id) on delete set null (pipeline_id),
  foreign key (org_id, stage_id) references public.pipeline_stages (org_id, id) on delete set null (stage_id),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id),
  foreign key (org_id, company_id) references public.companies (org_id, id) on delete set null (company_id)
);

-- 7. Calendar and appointments --------------------------------------------------------------------------
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'meeting' check (category in ('meeting', 'appointment', 'task', 'reminder', 'holiday', 'other')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  location text,
  recurrence text not null default 'none' check (recurrence in ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  recurrence_until date,
  assignee_emails text[] not null default '{}',
  contact_id uuid,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at >= starts_at),
  unique (org_id, id),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id)
);
create index if not exists calendar_events_range_idx on public.calendar_events (org_id, starts_at);

create table if not exists public.calendar_reminders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  event_id uuid not null,
  minutes_before integer not null default 30 check (minutes_before between 0 and 43200),
  channel text not null default 'in_app' check (channel in ('in_app', 'email')),
  sent_at timestamptz,
  foreign key (org_id, event_id) references public.calendar_events (org_id, id) on delete cascade
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  description text not null default '',
  duration_minutes integer not null default 30 check (duration_minutes between 5 and 1440),
  price numeric(12, 2) not null default 0 check (price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id)
);

create table if not exists public.staff_availability (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  staff_email text not null,
  weekday integer not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  service_id uuid,
  contact_id uuid,
  event_id uuid,
  staff_email text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  notes text not null default '',
  manage_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (org_id, service_id) references public.services (org_id, id) on delete set null (service_id),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id),
  foreign key (org_id, event_id) references public.calendar_events (org_id, id) on delete set null (event_id)
);
create index if not exists appointments_range_idx on public.appointments (org_id, starts_at);
create unique index if not exists appointments_token_idx on public.appointments (manage_token);

-- 8. Content ------------------------------------------------------------------------------------------------
create table if not exists public.content_categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  slug text not null,
  unique (org_id, id),
  unique (org_id, slug)
);

create table if not exists public.content_posts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null default 'article' check (kind in ('article', 'video')),
  title text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text not null default '',
  body text not null default '',
  video_url text,
  featured_image text,
  category_id uuid,
  tags text[] not null default '{}',
  author_email text,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  scheduled_at timestamptz,
  published_at timestamptz,
  seo_title text,
  meta_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, kind, slug),
  foreign key (org_id, category_id) references public.content_categories (org_id, id) on delete set null (category_id)
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  url text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  alt_text text not null default '',
  uploaded_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Forms ---------------------------------------------------------------------------------------------------
create table if not exists public.forms (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  success_message text not null default 'Thank you. We received your message.',
  create_contact boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id)
);

create table if not exists public.form_fields (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  form_id uuid not null,
  label text not null,
  name text not null check (name ~ '^[a-z][a-z0-9_]*$'),
  kind text not null default 'text' check (kind in ('text', 'email', 'phone', 'textarea', 'select', 'checkbox', 'file')),
  required boolean not null default false,
  options text[] not null default '{}',
  position integer not null default 0,
  foreign key (org_id, form_id) references public.forms (org_id, id) on delete cascade
);

create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  form_id uuid,
  contact_id uuid,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (org_id, form_id) references public.forms (org_id, id) on delete set null (form_id),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id)
);

-- 10. Ecommerce --------------------------------------------------------------------------------------------------
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  parent_id uuid,
  name text not null,
  slug text not null,
  external_refs jsonb not null default '{}'::jsonb,
  unique (org_id, id),
  unique (org_id, slug)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  category_id uuid,
  name text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sku text,
  description text not null default '',
  price numeric(12, 2) not null default 0 check (price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  tax_class text not null default 'standard',
  track_inventory boolean not null default true,
  stock integer not null default 0,
  images text[] not null default '{}',
  attributes jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  external_refs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, slug),
  foreign key (org_id, category_id) references public.product_categories (org_id, id) on delete set null (category_id)
);
create unique index if not exists products_sku_idx on public.products (org_id, sku) where sku is not null;

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  product_id uuid not null,
  name text not null,
  sku text,
  price numeric(12, 2) check (price is null or price >= 0),
  stock integer not null default 0,
  options jsonb not null default '{}'::jsonb,
  external_refs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, product_id) references public.products (org_id, id) on delete cascade
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  code text not null check (code = upper(code)),
  kind text not null default 'percent' check (kind in ('percent', 'fixed')),
  amount numeric(12, 2) not null check (amount > 0),
  min_order numeric(12, 2) not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, code)
);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  contact_id uuid,
  status text not null default 'open' check (status in ('open', 'converted', 'abandoned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id)
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  cart_id uuid not null,
  product_id uuid,
  variant_id uuid,
  quantity integer not null default 1 check (quantity > 0),
  foreign key (org_id, cart_id) references public.carts (org_id, id) on delete cascade,
  foreign key (org_id, product_id) references public.products (org_id, id) on delete cascade,
  foreign key (org_id, variant_id) references public.product_variants (org_id, id) on delete cascade
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  number text not null,
  contact_id uuid,
  status text not null default 'pending' check (status in ('pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled', 'refunded')),
  currency text not null default 'CAD',
  subtotal numeric(14, 2) not null default 0 check (subtotal >= 0),
  discount numeric(14, 2) not null default 0 check (discount >= 0),
  tax numeric(14, 2) not null default 0 check (tax >= 0),
  shipping numeric(14, 2) not null default 0 check (shipping >= 0),
  total numeric(14, 2) not null default 0 check (total >= 0),
  coupon_code text,
  shipping_address jsonb not null default '{}'::jsonb,
  billing_address jsonb not null default '{}'::jsonb,
  notes text not null default '',
  external_refs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, number),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id)
);
create index if not exists orders_created_idx on public.orders (org_id, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid not null,
  product_id uuid,
  variant_id uuid,
  name text not null,
  sku text,
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric(12, 2) not null default 0 check (unit_price >= 0),
  foreign key (org_id, order_id) references public.orders (org_id, id) on delete cascade,
  foreign key (org_id, product_id) references public.products (org_id, id) on delete set null (product_id),
  foreign key (org_id, variant_id) references public.product_variants (org_id, id) on delete set null (variant_id)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid,
  provider text not null default 'manual',
  provider_ref text,
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null default 'CAD',
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (org_id, order_id) references public.orders (org_id, id) on delete set null (order_id)
);

-- 11. AI assistant ---------------------------------------------------------------------------------------------------
create table if not exists public.chatbot_configs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null default 'Assistant',
  enabled boolean not null default false,
  provider text not null default 'openrouter',
  model text not null default 'openrouter/free',
  system_prompt text not null default '',
  greeting text not null default 'Hi! How can I help?',
  widget jsonb not null default '{"position":"right","color":"#00a1d6"}'::jsonb,
  capture_leads boolean not null default true,
  handoff_email text,
  monthly_message_limit integer not null default 1000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id)
);

create table if not exists public.chatbot_conversations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  contact_id uuid,
  visitor_name text,
  visitor_email text,
  status text not null default 'ai' check (status in ('ai', 'needs_human', 'human', 'closed')),
  assigned_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id)
);

create table if not exists public.chatbot_messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  conversation_id uuid not null,
  role text not null check (role in ('visitor', 'assistant', 'agent')),
  content text not null,
  tokens integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (org_id, conversation_id) references public.chatbot_conversations (org_id, id) on delete cascade
);

create table if not exists public.knowledge_base_documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  content text not null default '',
  source_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. Email marketing ----------------------------------------------------------------------------------------------------
create table if not exists public.email_lists (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id)
);

create table if not exists public.email_subscribers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  list_id uuid not null,
  contact_id uuid,
  email text not null check (email = lower(email)),
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed', 'bounced')),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (list_id, email),
  foreign key (org_id, list_id) references public.email_lists (org_id, id) on delete cascade,
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete set null (contact_id)
);

create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  subject text not null default '',
  html text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id)
);

create table if not exists public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  subject text not null,
  list_id uuid,
  template_id uuid,
  body_html text not null default '',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'sent', 'cancelled')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  stats jsonb not null default '{"sent":0,"delivered":0,"opened":0,"clicked":0,"unsubscribed":0}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, list_id) references public.email_lists (org_id, id) on delete set null (list_id),
  foreign key (org_id, template_id) references public.email_templates (org_id, id) on delete set null (template_id)
);

create table if not exists public.email_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  campaign_id uuid,
  subscriber_id uuid,
  kind text not null check (kind in ('sent', 'delivered', 'opened', 'clicked', 'bounced', 'unsubscribed')),
  url text,
  created_at timestamptz not null default now(),
  foreign key (org_id, campaign_id) references public.email_campaigns (org_id, id) on delete cascade
);

-- 13. Reports and integration sync ---------------------------------------------------------------------------------------------
create table if not exists public.report_definitions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  source text not null,
  config jsonb not null default '{}'::jsonb,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integration_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  provider text not null,
  direction text not null check (direction in ('import', 'export')),
  entity text not null check (entity in ('products', 'orders', 'customers', 'categories', 'inventory')),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  processed integer not null default 0,
  failed integer not null default 0,
  error text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14. Registry, permissions and system roles -----------------------------------------------------------------------------------------
insert into public.module_registry (id, name, description, version, is_core, master_only, dependencies, sort) values
  ('dashboard', 'Dashboard', 'Business overview.', '1.0.0', true, false, '{}', 1),
  ('notifications', 'Notifications', 'In-app and email notifications.', '1.0.0', true, false, '{}', 2),
  ('team', 'Team', 'Members, roles and permissions.', '1.0.0', true, false, '{}', 3),
  ('settings', 'Business settings', 'Business profile, branding and regional settings.', '1.0.0', true, false, '{}', 4),
  ('integrations', 'Integrations', 'Connections to other services.', '1.0.0', true, false, '{}', 5),
  ('modules', 'Module management', 'Which modules an organization uses.', '1.0.0', true, false, '{}', 6),
  ('crm', 'CRM', 'Contacts, companies, leads, deals and pipelines.', '1.0.0', false, false, '{}', 10),
  ('tasks', 'Tasks', 'Internal task management with list and board views.', '1.0.0', false, true, '{}', 20),
  ('projects', 'Projects', 'Projects with their own task boards.', '1.0.0', false, true, '{tasks}', 21),
  ('calendar', 'Calendar', 'Events, reminders and team schedules.', '1.0.0', false, false, '{}', 30),
  ('appointments', 'Appointments', 'Public booking, services and availability.', '1.0.0', false, false, '{crm,calendar}', 31),
  ('content', 'Blog and Vlog', 'Articles, videos and the media library.', '1.0.0', false, false, '{}', 40),
  ('forms', 'Forms', 'Forms, submissions and documents.', '1.0.0', false, false, '{crm}', 41),
  ('ecommerce', 'Ecommerce', 'Products, orders, coupons and WooCommerce import/export.', '1.0.0', false, false, '{crm}', 50),
  ('ai_assistant', 'AI Assistant', 'Chatbot, knowledge base and conversations.', '1.0.0', false, false, '{}', 60),
  ('email_marketing', 'Email marketing', 'Lists, campaigns and templates.', '1.0.0', false, false, '{crm}', 61),
  ('reports', 'Reports', 'Reporting and business performance.', '1.0.0', false, false, '{}', 70),
  ('website', 'Website', 'Homepage content, enquiries, SEO and site analytics for the NextMinds website.', '1.0.0', false, true, '{}', 80),
  ('workspace', 'Internal workspace', 'Docs, Brain, JARVIS and time insights for the NextMinds team.', '1.0.0', false, true, '{}', 85)
on conflict (id) do update set name = excluded.name, description = excluded.description, version = excluded.version,
  is_core = excluded.is_core, master_only = excluded.master_only, dependencies = excluded.dependencies, sort = excluded.sort;

insert into public.permissions (key, module_id, action, description)
select m.id || '.' || a, m.id, a, initcap(a) || ' ' || m.name
from public.module_registry m cross join unnest(array['view', 'create', 'edit', 'delete']) a
on conflict (key) do nothing;

insert into public.roles (org_id, key, name, description, is_system) values
  (null, 'super_admin', 'Super Admin', 'NextMinds platform staff. Full access to every enabled module.', true),
  (null, 'owner', 'Business Owner', 'Full access, including team and settings.', true),
  (null, 'admin', 'Administrator', 'Full access to enabled modules. Cannot change which modules are enabled.', true),
  (null, 'manager', 'Manager', 'Works with business data and sees reports. Cannot delete team data or change settings.', true),
  (null, 'staff', 'Staff', 'Creates and edits day-to-day records.', true),
  (null, 'read_only', 'Read Only', 'Can view business data only.', true)
on conflict do nothing;

create or replace function public.reset_system_role_permissions()
returns void language sql security definer set search_path = public as $$
  delete from public.role_permissions rp using public.roles r where rp.role_id = r.id and r.is_system;
  insert into public.role_permissions (role_id, permission_key)
  select r.id, p.key
  from public.roles r
  join public.permissions p on true
  join public.module_registry m on m.id = p.module_id
  where r.is_system and r.org_id is null and (
    r.key in ('super_admin', 'owner')
    or (r.key = 'admin' and not (p.module_id = 'modules' and p.action <> 'view'))
    or (r.key = 'manager' and (
         (not m.is_core and p.action in ('view', 'create', 'edit'))
         or p.key in ('dashboard.view', 'notifications.view', 'notifications.edit', 'team.view', 'settings.view', 'integrations.view')))
    or (r.key = 'staff' and (
         (not m.is_core and p.module_id not in ('reports', 'email_marketing', 'ai_assistant') and p.action in ('view', 'create', 'edit'))
         or p.key in ('reports.view', 'email_marketing.view', 'ai_assistant.view', 'dashboard.view', 'notifications.view', 'notifications.edit')))
    or (r.key = 'read_only' and p.action = 'view' and p.module_id not in ('team', 'settings', 'integrations', 'modules'))
  )
  on conflict do nothing;
$$;
select public.reset_system_role_permissions();

insert into public.subscription_plans (key, name, price_cents, modules, limits) values
  ('starter', 'Starter', 0, '{crm}', '{"members":3}'),
  ('growth', 'Growth', 4900, '{crm,calendar,appointments,forms,content}', '{"members":10}'),
  ('commerce', 'Commerce', 9900, '{crm,calendar,appointments,forms,content,ecommerce,email_marketing}', '{"members":15}'),
  ('enterprise', 'Enterprise', 0, '{crm,calendar,appointments,forms,content,ecommerce,email_marketing,ai_assistant,reports}', '{"members":100}')
on conflict (key) do nothing;

-- 15. Module switching and client provisioning (platform admins only) ---------------------------------------------------------------
create or replace function public.set_org_module(p_org uuid, p_module text, p_enabled boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  reg public.module_registry;
  org public.organizations;
  missing text;
  dependent text;
begin
  if not public.is_platform_admin() then raise exception 'Only NextMinds platform admins can change modules'; end if;
  select * into reg from public.module_registry where id = p_module;
  if not found then raise exception 'Unknown module %', p_module; end if;
  if reg.is_core then raise exception 'Core modules are always on'; end if;
  select * into org from public.organizations where id = p_org;
  if not found then raise exception 'Unknown organization'; end if;
  if p_enabled then
    if reg.master_only and not org.is_master then
      raise exception '% is only available for the NextMinds workspace until it is migrated to multi-tenant storage', reg.name;
    end if;
    select d into missing from unnest(reg.dependencies) d
      where not exists (select 1 from public.organization_modules om where om.org_id = p_org and om.module_id = d and om.enabled) limit 1;
    if missing is not null then raise exception '% needs the % module first', reg.name, missing; end if;
  else
    select m.name into dependent from public.module_registry m
      join public.organization_modules om on om.module_id = m.id and om.org_id = p_org and om.enabled
      where p_module = any (m.dependencies) limit 1;
    if dependent is not null then raise exception 'Turn off % first, it depends on %', dependent, reg.name; end if;
  end if;
  insert into public.organization_modules (org_id, module_id, enabled, enabled_at, updated_by, updated_at)
  values (p_org, p_module, p_enabled, case when p_enabled then now() end, public.jwt_email(), now())
  on conflict (org_id, module_id) do update
    set enabled = excluded.enabled, enabled_at = coalesce(excluded.enabled_at, public.organization_modules.enabled_at),
        updated_by = excluded.updated_by, updated_at = now();
  insert into public.activity_logs (org_id, actor_email, action, entity, entity_id, detail)
  values (p_org, public.jwt_email(), case when p_enabled then 'module.enabled' else 'module.disabled' end, 'module', p_module, '{}');
end;
$$;

create or replace function public.seed_default_pipeline(p_org uuid)
returns void language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if exists (select 1 from public.pipelines where org_id = p_org) then return; end if;
  insert into public.pipelines (org_id, name, is_default) values (p_org, 'Sales pipeline', true) returning id into pid;
  insert into public.pipeline_stages (org_id, pipeline_id, name, position, probability, kind) values
    (p_org, pid, 'Qualified', 1, 20, 'open'), (p_org, pid, 'Proposal', 2, 50, 'open'),
    (p_org, pid, 'Negotiation', 3, 75, 'open'), (p_org, pid, 'Won', 4, 100, 'won'), (p_org, pid, 'Lost', 5, 0, 'lost');
end;
$$;

create or replace function public.create_client_org(p_name text, p_slug text, p_owner_email text, p_modules text[] default '{}', p_plan text default 'starter')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  oid uuid;
  m text;
  owner_role uuid;
begin
  if not public.is_platform_admin() then raise exception 'Only NextMinds platform admins can create clients'; end if;
  if p_owner_email is null or p_owner_email !~ '^[^@\s]+@[^@\s]+$' then raise exception 'A valid owner email is required'; end if;
  insert into public.organizations (name, slug, plan, created_by, trial_ends_at)
  values (p_name, lower(p_slug), p_plan, public.jwt_email(), now() + interval '14 days') returning id into oid;
  insert into public.client_instances (org_id, subdomain, status) values (oid, lower(p_slug), 'provisioning');
  select id into owner_role from public.roles where org_id is null and key = 'owner';
  insert into public.organization_members (org_id, email, role_id, status, invited_by)
  values (oid, lower(p_owner_email), owner_role, 'active', public.jwt_email());
  foreach m in array (select coalesce(array_agg(x order by r.sort), '{}') from unnest(p_modules) x join public.module_registry r on r.id = x) loop
    perform public.set_org_module(oid, m, true);
  end loop;
  if public.module_enabled(oid, 'crm') then perform public.seed_default_pipeline(oid); end if;
  insert into public.activity_logs (org_id, actor_email, action, entity, entity_id) values (oid, public.jwt_email(), 'client.created', 'organization', oid::text);
  return oid;
end;
$$;

-- Browser users may edit their business profile, but not plan, status, slug or master flag.
create or replace function public.guard_organization_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() and (
       new.slug is distinct from old.slug or new.status is distinct from old.status or new.plan is distinct from old.plan
       or new.subscription_status is distinct from old.subscription_status or new.is_master is distinct from old.is_master
       or new.trial_ends_at is distinct from old.trial_ends_at) then
    raise exception 'Only NextMinds platform admins can change plan, status or slug';
  end if;
  return new;
end;
$$;
drop trigger if exists organizations_guard on public.organizations;
create trigger organizations_guard before update on public.organizations for each row execute function public.guard_organization_columns();

-- Members cannot hand out the platform-level Super Admin role.
create or replace function public.guard_member_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() and exists (select 1 from public.roles where id = new.role_id and key = 'super_admin' and org_id is null) then
    raise exception 'Only NextMinds platform admins can assign the Super Admin role';
  end if;
  return new;
end;
$$;
drop trigger if exists organization_members_guard on public.organization_members;
create trigger organization_members_guard before insert or update on public.organization_members for each row execute function public.guard_member_role();

-- The NextMinds workspace itself.
insert into public.organizations (name, slug, is_master, plan, subscription_status, website)
values ('NextMinds', 'nextminds', true, 'enterprise', 'active', 'https://nextminds.pages.dev')
on conflict (slug) do nothing;
insert into public.client_instances (org_id, subdomain, status, provisioned_at)
select id, 'nextminds', 'active', now() from public.organizations where is_master on conflict (org_id) do nothing;
insert into public.organization_modules (org_id, module_id, enabled, enabled_at)
select o.id, m.id, true, now() from public.organizations o cross join public.module_registry m
where o.is_master and not m.is_core on conflict (org_id, module_id) do nothing;
select public.seed_default_pipeline(id) from public.organizations where is_master;

-- Invitations: a member added with status 'invited' becomes active the first time that email signs in.
create or replace function public.accept_invites()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.organization_members set status = 'active', user_id = auth.uid()
  where status = 'invited' and email = public.jwt_email() and auth.uid() is not null;
  get diagnostics n = row_count;
  update public.organization_members set user_id = auth.uid() where user_id is null and status = 'active' and email = public.jwt_email() and auth.uid() is not null;
  return n;
end;
$$;

-- 16. What the browser needs after sign-in -----------------------------------------------------------------------------------------------
create or replace function public.my_platform_context()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  admin boolean := public.is_platform_admin();
  result jsonb;
begin
  select jsonb_build_object(
    'email', public.jwt_email(),
    'is_platform_admin', admin,
    'organizations', coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'name', o.name, 'slug', o.slug, 'is_master', o.is_master, 'status', o.status,
      'logo_url', o.logo_url, 'brand', o.brand, 'timezone', o.timezone, 'currency', o.currency, 'locale', o.locale,
      'plan', o.plan,
      'role', case when admin then 'super_admin' else (select r.key from public.roles r where r.id = public.member_role_id(o.id)) end,
      'modules', (select coalesce(jsonb_agg(m.id order by m.sort), '[]') from public.module_registry m where public.module_enabled(o.id, m.id)),
      'permissions', (select coalesce(jsonb_agg(p.key), '[]') from public.permissions p where public.has_permission(o.id, p.key))
    ) order by o.is_master desc, o.name), '[]')
  ) into result
  from public.organizations o
  where admin or public.member_role_id(o.id) is not null;
  return result;
end;
$$;

-- 17. Policies for the core tables ------------------------------------------------------------------------------------------------------------
alter table public.organizations enable row level security;
drop policy if exists organizations_select on public.organizations;
create policy organizations_select on public.organizations for select to authenticated using (public.is_org_member(id));
drop policy if exists organizations_update on public.organizations;
create policy organizations_update on public.organizations for update to authenticated
  using (public.has_permission(id, 'settings.edit')) with check (public.has_permission(id, 'settings.edit'));
drop policy if exists organizations_insert on public.organizations;
create policy organizations_insert on public.organizations for insert to authenticated with check (public.is_platform_admin());
drop policy if exists organizations_delete on public.organizations;
create policy organizations_delete on public.organizations for delete to authenticated using (public.is_platform_admin() and not is_master);

alter table public.client_instances enable row level security;
drop policy if exists client_instances_all on public.client_instances;
create policy client_instances_all on public.client_instances for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

alter table public.subscription_plans enable row level security;
drop policy if exists plans_select on public.subscription_plans;
create policy plans_select on public.subscription_plans for select to authenticated using (true);
drop policy if exists plans_write on public.subscription_plans;
create policy plans_write on public.subscription_plans for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

alter table public.platform_admins enable row level security;
drop policy if exists platform_admins_self on public.platform_admins;
create policy platform_admins_self on public.platform_admins for select to authenticated using (user_id = auth.uid());

alter table public.module_registry enable row level security;
drop policy if exists registry_select on public.module_registry;
create policy registry_select on public.module_registry for select to authenticated using (true);

alter table public.organization_modules enable row level security;
drop policy if exists org_modules_select on public.organization_modules;
create policy org_modules_select on public.organization_modules for select to authenticated using (public.is_org_member(org_id));
-- Writes go through set_org_module(), which checks dependencies.

alter table public.user_profiles enable row level security;
drop policy if exists profiles_select on public.user_profiles;
create policy profiles_select on public.user_profiles for select to authenticated using (id = auth.uid() or public.is_platform_admin());
drop policy if exists profiles_write on public.user_profiles;
create policy profiles_write on public.user_profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

alter table public.permissions enable row level security;
drop policy if exists permissions_select on public.permissions;
create policy permissions_select on public.permissions for select to authenticated using (true);

alter table public.roles enable row level security;
drop policy if exists roles_select on public.roles;
create policy roles_select on public.roles for select to authenticated using (org_id is null or public.is_org_member(org_id));
drop policy if exists roles_write on public.roles;
create policy roles_write on public.roles for all to authenticated
  using (org_id is not null and not is_system and public.has_permission(org_id, 'team.edit'))
  with check (org_id is not null and not is_system and public.has_permission(org_id, 'team.edit'));

alter table public.role_permissions enable row level security;
drop policy if exists role_permissions_select on public.role_permissions;
create policy role_permissions_select on public.role_permissions for select to authenticated using (true);
drop policy if exists role_permissions_write on public.role_permissions;
create policy role_permissions_write on public.role_permissions for all to authenticated
  using (exists (select 1 from public.roles r where r.id = role_id and r.org_id is not null and not r.is_system and public.has_permission(r.org_id, 'team.edit')))
  with check (exists (select 1 from public.roles r where r.id = role_id and r.org_id is not null and not r.is_system and public.has_permission(r.org_id, 'team.edit')));

alter table public.organization_members enable row level security;
drop policy if exists members_select on public.organization_members;
create policy members_select on public.organization_members for select to authenticated
  using (public.has_permission(org_id, 'team.view') or email = public.jwt_email());
drop policy if exists members_insert on public.organization_members;
create policy members_insert on public.organization_members for insert to authenticated with check (public.has_permission(org_id, 'team.create'));
drop policy if exists members_update on public.organization_members;
create policy members_update on public.organization_members for update to authenticated
  using (public.has_permission(org_id, 'team.edit')) with check (public.has_permission(org_id, 'team.edit'));
drop policy if exists members_delete on public.organization_members;
create policy members_delete on public.organization_members for delete to authenticated using (public.has_permission(org_id, 'team.delete'));

select public.secure_tenant_table('public.integrations', 'integrations');

alter table public.business_settings enable row level security;
drop policy if exists business_settings_select on public.business_settings;
create policy business_settings_select on public.business_settings for select to authenticated using (public.has_permission(org_id, 'settings.view'));
drop policy if exists business_settings_write on public.business_settings;
create policy business_settings_write on public.business_settings for all to authenticated
  using (public.has_permission(org_id, 'settings.edit')) with check (public.has_permission(org_id, 'settings.edit'));

alter table public.notifications enable row level security;
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated
  using (public.has_permission(org_id, 'notifications.view') and (user_email is null or user_email = public.jwt_email()));
drop policy if exists notifications_insert on public.notifications;
create policy notifications_insert on public.notifications for insert to authenticated with check (public.has_permission(org_id, 'notifications.create'));
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (public.has_permission(org_id, 'notifications.edit') and (user_email is null or user_email = public.jwt_email()))
  with check (public.has_permission(org_id, 'notifications.edit'));

alter table public.activity_logs enable row level security;
drop policy if exists activity_select on public.activity_logs;
create policy activity_select on public.activity_logs for select to authenticated using (public.has_permission(org_id, 'dashboard.view'));
drop policy if exists activity_insert on public.activity_logs;
create policy activity_insert on public.activity_logs for insert to authenticated
  with check (public.is_org_member(org_id) and actor_email = public.jwt_email());

-- 18. Policies for the module tables ---------------------------------------------------------------------------------------------------------------
select public.secure_tenant_table(t, 'crm') from unnest(array['public.companies', 'public.contacts', 'public.contact_notes', 'public.follow_ups', 'public.leads', 'public.pipelines', 'public.pipeline_stages', 'public.deals']::regclass[]) t;
select public.secure_tenant_table(t, 'calendar') from unnest(array['public.calendar_events', 'public.calendar_reminders']::regclass[]) t;
select public.secure_tenant_table(t, 'appointments') from unnest(array['public.services', 'public.staff_availability', 'public.appointments']::regclass[]) t;
select public.secure_tenant_table(t, 'content') from unnest(array['public.content_categories', 'public.content_posts', 'public.media_assets']::regclass[]) t;
select public.secure_tenant_table(t, 'forms') from unnest(array['public.forms', 'public.form_fields', 'public.form_submissions']::regclass[]) t;
select public.secure_tenant_table(t, 'ecommerce') from unnest(array['public.product_categories', 'public.products', 'public.product_variants', 'public.coupons', 'public.carts', 'public.cart_items', 'public.orders', 'public.order_items', 'public.payments', 'public.integration_sync_jobs']::regclass[]) t;
select public.secure_tenant_table(t, 'ai_assistant') from unnest(array['public.chatbot_configs', 'public.chatbot_conversations', 'public.chatbot_messages', 'public.knowledge_base_documents']::regclass[]) t;
select public.secure_tenant_table(t, 'email_marketing') from unnest(array['public.email_lists', 'public.email_subscribers', 'public.email_templates', 'public.email_campaigns', 'public.email_events']::regclass[]) t;
select public.secure_tenant_table('public.report_definitions', 'reports');

-- 19. Public endpoints (no sign-in): booking and forms ------------------------------------------------------------------------------------------------
create or replace function public.public_booking_info(p_org_slug text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o public.organizations;
begin
  select * into o from public.organizations where slug = p_org_slug and status = 'active';
  if not found or not public.module_enabled(o.id, 'appointments') then return null; end if;
  return jsonb_build_object(
    'name', o.name, 'logo_url', o.logo_url, 'brand', o.brand, 'timezone', o.timezone, 'currency', o.currency,
    'services', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'description', s.description, 'duration_minutes', s.duration_minutes, 'price', s.price) order by s.name), '[]')
                 from public.services s where s.org_id = o.id and s.active),
    'staff', (select coalesce(jsonb_agg(distinct a.staff_email), '[]') from public.staff_availability a where a.org_id = o.id)
  );
end;
$$;

-- Free slots on one day, from the weekly availability minus appointments that already exist.
create or replace function public.available_slots(p_org_slug text, p_service uuid, p_day date)
returns table (starts_at timestamptz, staff_email text) language plpgsql stable security definer set search_path = public as $$
declare o public.organizations; s public.services;
begin
  select * into o from public.organizations where slug = p_org_slug and status = 'active';
  if not found or not public.module_enabled(o.id, 'appointments') then return; end if;
  select * into s from public.services where id = p_service and org_id = o.id and active;
  if not found then return; end if;
  return query
  select slot.t, av.staff_email
  from public.staff_availability av
  cross join lateral generate_series(
    ((p_day + av.start_time) at time zone o.timezone),
    ((p_day + av.end_time) at time zone o.timezone) - make_interval(mins => s.duration_minutes),
    make_interval(mins => greatest(s.duration_minutes, 15))
  ) as slot(t)
  where av.org_id = o.id and av.weekday = extract(dow from p_day)::int
    and slot.t > now()
    and not exists (
      select 1 from public.appointments a
      where a.org_id = o.id and a.status in ('pending', 'confirmed') and a.staff_email is not distinct from av.staff_email
        and tstzrange(a.starts_at, a.ends_at) && tstzrange(slot.t, slot.t + make_interval(mins => s.duration_minutes)))
  order by slot.t, av.staff_email;
end;
$$;

create or replace function public.book_appointment(p_org_slug text, p_service uuid, p_staff text, p_starts timestamptz, p_name text, p_email text, p_phone text default null, p_notes text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o public.organizations; s public.services; v_end timestamptz;
  c_id uuid; ev_id uuid; ap public.appointments; v_email text := lower(trim(p_email));
begin
  select * into o from public.organizations where slug = p_org_slug and status = 'active';
  if not found or not public.module_enabled(o.id, 'appointments') then raise exception 'Booking is not available'; end if;
  select * into s from public.services where id = p_service and org_id = o.id and active;
  if not found then raise exception 'Unknown service'; end if;
  if p_starts <= now() then raise exception 'Choose a time in the future'; end if;
  if coalesce(trim(p_name), '') = '' or v_email !~ '^[^@\s]+@[^@\s]+$' then raise exception 'A name and a valid email are required'; end if;
  v_end := p_starts + make_interval(mins => s.duration_minutes);
  if exists (select 1 from public.staff_availability where org_id = o.id) and not exists (
       select 1 from public.staff_availability av
       where av.org_id = o.id and av.staff_email is not distinct from coalesce(p_staff, av.staff_email)
         and av.weekday = extract(dow from (p_starts at time zone o.timezone))::int
         and (p_starts at time zone o.timezone)::time >= av.start_time and (v_end at time zone o.timezone)::time <= av.end_time) then
    raise exception 'That time is outside our hours';
  end if;
  if exists (select 1 from public.appointments a where a.org_id = o.id and a.status in ('pending', 'confirmed')
             and a.staff_email is not distinct from p_staff and tstzrange(a.starts_at, a.ends_at) && tstzrange(p_starts, v_end)) then
    raise exception 'That time is no longer available';
  end if;
  if public.module_enabled(o.id, 'crm') then
    select id into c_id from public.contacts where org_id = o.id and email = v_email limit 1;
    if c_id is null then
      insert into public.contacts (org_id, full_name, email, phone, source, lifecycle_stage)
      values (o.id, trim(p_name), v_email, p_phone, 'booking', 'lead') returning id into c_id;
    end if;
  end if;
  if public.module_enabled(o.id, 'calendar') then
    insert into public.calendar_events (org_id, title, category, starts_at, ends_at, assignee_emails, contact_id, description, created_by)
    values (o.id, s.name || ' with ' || trim(p_name), 'appointment', p_starts, v_end, case when p_staff is null then '{}' else array[p_staff] end, c_id, coalesce(p_notes, ''), 'booking')
    returning id into ev_id;
  end if;
  insert into public.appointments (org_id, service_id, contact_id, event_id, staff_email, starts_at, ends_at, status, customer_name, customer_email, customer_phone, notes)
  values (o.id, s.id, c_id, ev_id, p_staff, p_starts, v_end, 'pending', trim(p_name), v_email, p_phone, coalesce(p_notes, ''))
  returning * into ap;
  insert into public.notifications (org_id, kind, title, body, link)
  values (o.id, 'appointment', 'New booking: ' || s.name, trim(p_name) || ' booked ' || to_char(p_starts at time zone o.timezone, 'Mon DD HH24:MI'), '/admin/m/appointments/appointments');
  return jsonb_build_object('id', ap.id, 'token', ap.manage_token, 'starts_at', ap.starts_at, 'ends_at', ap.ends_at, 'service', s.name);
end;
$$;

create or replace function public.cancel_appointment(p_token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare ap public.appointments;
begin
  update public.appointments set status = 'cancelled', updated_at = now()
  where manage_token = p_token and status in ('pending', 'confirmed') and starts_at > now() returning * into ap;
  if not found then return false; end if;
  if ap.event_id is not null then delete from public.calendar_events where id = ap.event_id and org_id = ap.org_id; end if;
  insert into public.notifications (org_id, kind, title, body, link)
  values (ap.org_id, 'appointment', 'Booking cancelled', ap.customer_name || ' cancelled their booking.', '/admin/m/appointments/appointments');
  return true;
end;
$$;

create or replace function public.reschedule_appointment(p_token uuid, p_starts timestamptz)
returns boolean language plpgsql security definer set search_path = public as $$
declare ap public.appointments; v_end timestamptz;
begin
  select * into ap from public.appointments where manage_token = p_token and status in ('pending', 'confirmed') and starts_at > now();
  if not found or p_starts <= now() then return false; end if;
  v_end := p_starts + (ap.ends_at - ap.starts_at);
  if exists (select 1 from public.appointments a where a.org_id = ap.org_id and a.id <> ap.id and a.status in ('pending', 'confirmed')
             and a.staff_email is not distinct from ap.staff_email and tstzrange(a.starts_at, a.ends_at) && tstzrange(p_starts, v_end)) then
    raise exception 'That time is no longer available';
  end if;
  update public.appointments set starts_at = p_starts, ends_at = v_end, updated_at = now() where id = ap.id;
  if ap.event_id is not null then update public.calendar_events set starts_at = p_starts, ends_at = v_end where id = ap.event_id and org_id = ap.org_id; end if;
  return true;
end;
$$;

create or replace function public.public_form(p_form uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f public.forms;
begin
  select * into f from public.forms where id = p_form and status = 'published';
  if not found or not public.module_enabled(f.org_id, 'forms') or not public.org_is_active(f.org_id) then return null; end if;
  return jsonb_build_object('name', f.name, 'description', f.description, 'success_message', f.success_message,
    'fields', (select coalesce(jsonb_agg(jsonb_build_object('label', x.label, 'name', x.name, 'kind', x.kind, 'required', x.required, 'options', x.options) order by x.position), '[]')
               from public.form_fields x where x.form_id = f.id and x.org_id = f.org_id));
end;
$$;

create or replace function public.submit_form(p_form uuid, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare f public.forms; fld record; c_id uuid; v_email text; v_name text;
begin
  select * into f from public.forms where id = p_form and status = 'published';
  if not found or not public.module_enabled(f.org_id, 'forms') or not public.org_is_active(f.org_id) then raise exception 'This form is not available'; end if;
  if jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 20000 then raise exception 'Invalid submission'; end if;
  for fld in select * from public.form_fields where form_id = f.id and org_id = f.org_id loop
    if fld.required and coalesce(trim(p_data ->> fld.name), '') = '' then raise exception '% is required', fld.label; end if;
    if fld.kind = 'email' and coalesce(p_data ->> fld.name, '') <> '' and (p_data ->> fld.name) !~ '^[^@\s]+@[^@\s]+$' then raise exception '% must be an email address', fld.label; end if;
  end loop;
  select lower(trim(p_data ->> name)) into v_email from public.form_fields where form_id = f.id and kind = 'email' order by position limit 1;
  select trim(p_data ->> name) into v_name from public.form_fields where form_id = f.id and name in ('name', 'full_name') limit 1;
  if f.create_contact and v_email is not null and v_email <> '' and public.module_enabled(f.org_id, 'crm') then
    select id into c_id from public.contacts where org_id = f.org_id and email = v_email limit 1;
    if c_id is null then
      insert into public.contacts (org_id, full_name, email, source, lifecycle_stage)
      values (f.org_id, coalesce(nullif(v_name, ''), v_email), v_email, 'form: ' || f.name, 'lead') returning id into c_id;
    end if;
  end if;
  insert into public.form_submissions (org_id, form_id, contact_id, data) values (f.org_id, f.id, c_id, p_data);
  insert into public.notifications (org_id, kind, title, body, link)
  values (f.org_id, 'lead', 'New form submission', f.name, '/admin/m/forms/submissions');
  return true;
end;
$$;

grant execute on function public.public_booking_info(text), public.available_slots(text, uuid, date),
  public.book_appointment(text, uuid, text, timestamptz, text, text, text, text), public.cancel_appointment(uuid),
  public.reschedule_appointment(uuid, timestamptz), public.public_form(uuid), public.submit_form(uuid, jsonb) to anon, authenticated;
grant execute on function public.accept_invites(), public.my_platform_context(), public.set_org_module(uuid, text, boolean),
  public.create_client_org(text, text, text, text[], text), public.has_permission(uuid, text), public.is_platform_admin() to authenticated;
revoke execute on function public.reset_system_role_permissions() from public, anon, authenticated;
revoke execute on function public.seed_default_pipeline(uuid) from public, anon, authenticated;
