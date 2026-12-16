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

-- Added later (#64): days to study before the exam; null means the default of 14
alter table public.modules
  add column if not exists study_days smallint check (study_days between 1 and 60);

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

-- ---------------------------------------------------------------------------
-- Stud.IP changes (#48)
-- The personal Stud.IP calendar link is a secret: anyone with it can read the
-- timetable. The browser can save, replace or remove it, but never read it back.
-- Only the studip-sync Edge Function (service role) reads it to check the feed.
-- ---------------------------------------------------------------------------

create table if not exists public.studip_feeds (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  url text not null check (url ~ '^https://studip\.tu-braunschweig\.de/' and char_length(url) <= 500),
  -- Last copy of the feed (upcoming sessions only), to compare the next one against
  snapshot jsonb,
  checked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

alter table public.studip_feeds enable row level security;

-- Column privileges: the url can be written but not read from the browser
revoke all on public.studip_feeds from anon, authenticated;
grant select (user_id, checked_at, last_error, created_at) on public.studip_feeds to authenticated;
grant insert (url) on public.studip_feeds to authenticated;
grant update (url) on public.studip_feeds to authenticated;

-- A new link is a new feed: start comparing from scratch
create or replace function public.reset_studip_feed()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.url is distinct from old.url then
    new.snapshot = null;
    new.checked_at = null;
    new.last_error = null;
  end if;
  return new;
end;
$$;

drop trigger if exists studip_feeds_reset on public.studip_feeds;
create trigger studip_feeds_reset
  before update on public.studip_feeds
  for each row execute function public.reset_studip_feed();
grant delete on public.studip_feeds to authenticated;

drop policy if exists "Users see their own Stud.IP link status" on public.studip_feeds;
create policy "Users see their own Stud.IP link status"
  on public.studip_feeds for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add their own Stud.IP link" on public.studip_feeds;
create policy "Users add their own Stud.IP link"
  on public.studip_feeds for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users replace their own Stud.IP link" on public.studip_feeds;
create policy "Users replace their own Stud.IP link"
  on public.studip_feeds for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove their own Stud.IP link" on public.studip_feeds;
create policy "Users remove their own Stud.IP link"
  on public.studip_feeds for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- The changes found, shown as notices. Written only by the Edge Function.
create table if not exists public.studip_changes (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('cancelled', 'room', 'moved')),
  title text not null,
  starts_at text not null,
  location text,
  previous text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.studip_changes enable row level security;

revoke all on public.studip_changes from anon, authenticated;
grant select, delete on public.studip_changes to authenticated;

drop policy if exists "Users read their own Stud.IP changes" on public.studip_changes;
create policy "Users read their own Stud.IP changes"
  on public.studip_changes for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users clear their own Stud.IP changes" on public.studip_changes;
create policy "Users clear their own Stud.IP changes"
  on public.studip_changes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Reminders (#60)
-- The browser works out the reminders (fee, exam registration, exams) and
-- hands them over; the send-reminders Edge Function sends the due ones as
-- Web Push to the browsers the user turned reminders on in.
-- ---------------------------------------------------------------------------

create table if not exists public.push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

revoke all on public.push_subscriptions from anon, authenticated;
grant select (endpoint, created_at), delete on public.push_subscriptions to authenticated;
grant insert (endpoint, p256dh, auth), update (p256dh, auth) on public.push_subscriptions to authenticated;

drop policy if exists "Users see their own push subscriptions" on public.push_subscriptions;
create policy "Users see their own push subscriptions"
  on public.push_subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add their own push subscriptions" on public.push_subscriptions;
create policy "Users add their own push subscriptions"
  on public.push_subscriptions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users renew their own push subscriptions" on public.push_subscriptions;
create policy "Users renew their own push subscriptions"
  on public.push_subscriptions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove their own push subscriptions" on public.push_subscriptions;
create policy "Users remove their own push subscriptions"
  on public.push_subscriptions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.reminders (
  id text not null check (char_length(id) <= 200),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  group_key text not null check (char_length(group_key) <= 200),
  send_on date not null,
  until_on date not null,
  title text not null check (char_length(title) <= 200),
  body text not null check (char_length(body) <= 500),
  -- Set by the Edge Function only: the browser cannot write it
  sent_at timestamptz,
  primary key (user_id, id)
);

create index if not exists reminders_due on public.reminders (send_on) where sent_at is null;

alter table public.reminders enable row level security;

revoke all on public.reminders from anon, authenticated;
grant select, delete on public.reminders to authenticated;
grant insert (id, group_key, send_on, until_on, title, body) on public.reminders to authenticated;
grant update (group_key, send_on, until_on, title, body) on public.reminders to authenticated;

drop policy if exists "Users read their own reminders" on public.reminders;
create policy "Users read their own reminders"
  on public.reminders for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users plan their own reminders" on public.reminders;
create policy "Users plan their own reminders"
  on public.reminders for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own reminders" on public.reminders;
create policy "Users update their own reminders"
  on public.reminders for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove their own reminders" on public.reminders;
create policy "Users remove their own reminders"
  on public.reminders for delete
  to authenticated
  using ((select auth.uid()) = user_id);
