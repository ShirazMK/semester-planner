-- Semester Planner: database schema for Supabase
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  ects numeric(4, 1) not null check (ects > 0 and ects <= 60),
  semester smallint not null check (semester between 1 and 12),
  status text not null check (status in ('planned', 'in-progress', 'passed')),
  grade numeric(2, 1) check (grade between 1.0 and 5.0),
  exam_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Added later (exam registration status): safe to run on an existing table
alter table public.modules
  add column if not exists registered boolean not null default false;

create index if not exists modules_user_id_idx on public.modules (user_id);

-- Row-level security: every user can only see and change their own modules.
-- Without these policies the anon key in the browser could read every row.
alter table public.modules enable row level security;

drop policy if exists "Users read their own modules" on public.modules;
create policy "Users read their own modules"
  on public.modules for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add their own modules" on public.modules;
create policy "Users add their own modules"
  on public.modules for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users change their own modules" on public.modules;
create policy "Users change their own modules"
  on public.modules for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own modules" on public.modules;
create policy "Users delete their own modules"
  on public.modules for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Keep updated_at current
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists modules_touch_updated_at on public.modules;
create trigger modules_touch_updated_at
  before update on public.modules
  for each row execute function public.touch_updated_at();

-- Checklist: the items a user ticked (semester fee paid, registered for an exam).
-- Only the id of a ticked item is stored; the items themselves come from the app.
create table if not exists public.checklist (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 200),
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.checklist enable row level security;

drop policy if exists "Users read their own checklist" on public.checklist;
create policy "Users read their own checklist"
  on public.checklist for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users tick their own checklist" on public.checklist;
create policy "Users tick their own checklist"
  on public.checklist for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users change their own checklist" on public.checklist;
create policy "Users change their own checklist"
  on public.checklist for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users untick their own checklist" on public.checklist;
create policy "Users untick their own checklist"
  on public.checklist for delete
  to authenticated
  using ((select auth.uid()) = user_id);
