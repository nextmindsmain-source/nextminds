-- Projects for the admin task boards. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run. Requires schema.sql and tasks.sql to have been run first.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  color text not null default 'blue',
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;

drop policy if exists "admin manages projects" on public.projects;
create policy "admin manages projects" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Each task can belong to a project. Deleting a project keeps its tasks.
alter table public.tasks add column if not exists project_id uuid references public.projects (id) on delete set null;
-- Order of the cards inside a column (set by dragging).
alter table public.tasks add column if not exists position double precision not null default 0;
