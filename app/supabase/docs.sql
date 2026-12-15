-- Docs (Word / Excel style pages) for the admin. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run. Requires schema.sql to have been run first.

create table if not exists public.docs (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Untitled' check (char_length(title) <= 200),
  content jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.docs enable row level security;

drop policy if exists "admin manages docs" on public.docs;
create policy "admin manages docs" on public.docs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
