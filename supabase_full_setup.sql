-- supabase_full_setup.sql — Novus Ops Hub
-- Builds EVERY table, the login roles, the access rules, the image bucket and
-- the live-update settings the app uses, in a brand-new Supabase project.
-- Before running: put your email in section 0 just below (one line).
-- Then: SQL Editor > New query > paste all of this > Run.
-- Safe to run again: it skips anything that already exists.

-- ═════════════════════════════════════════════════════════════════════════
-- 0. THE OWNER — edit ONE line below before you click Run
-- ═════════════════════════════════════════════════════════════════════════
-- Put YOUR work email between the quotes. Only that email can become the
-- owner (the one account that approves people and manages accounts), and only
-- emails with the same ending (e.g. @novusfoods.com) can ask for access.
-- You can change the allowed ending later in the app: ··· > Users.
create table if not exists public.access_config (
  id              integer primary key default 1 check (id = 1),
  allowed_domain  text not null default '',
  owner_email     text not null default ''
);
alter table public.access_config add column if not exists owner_email text not null default '';
insert into public.access_config (id) values (1) on conflict (id) do nothing;

update public.access_config set owner_email = lower(trim('YOUR-EMAIL@novusfoods.com'))   -- ◀◀ EDIT THIS
where id = 1;

-- (no need to change anything below)
update public.access_config
   set owner_email = '' where id = 1 and owner_email like 'your-email@%';   -- left unedited
update public.access_config
   set allowed_domain = split_part(owner_email, '@', 2)
 where id = 1 and owner_email <> '' and allowed_domain = '';

-- ═════════════════════════════════════════════════════════════════════════
-- 1. TABLES
-- ═════════════════════════════════════════════════════════════════════════

-- DDS Announcements (dds-announcements.html)
create table if not exists public.announcements (
  id          text primary key,
  plant_id    text,
  number      text,
  text        text not null default '',
  date        text not null default '',
  image       text not null default '',
  color       text not null default '',
  created_at  timestamptz not null default now()
);

-- Rules of Engagement (··· menu)
create table if not exists public.rules (
  id          text primary key,
  text        text not null default '',
  date        text not null default '',
  created_at  timestamptz not null default now()
);

-- Needs Action (··· menu and needs-action.html)
create table if not exists public.needs_action (
  id              text primary key,
  date            text not null default '',
  description     text not null default '',
  owner           text not null default '',
  completed_date  text not null default '',
  created_at      timestamptz not null default now()
);

-- Play Call (play-call.html)
create table if not exists public.play_call (
  id          text primary key,
  plant_id    text,
  owner       text not null default '',
  text        text not null default '',
  webhook     text not null default '',
  date        text not null default '',
  created_at  timestamptz not null default now()
);

-- Weekly Staff Meeting: one row per department (weekly-staff-meeting.html)
create table if not exists public.weekly_staff_meeting (
  dept         text primary key,
  lw_items     jsonb not null default '[]'::jsonb,
  tw_items     jsonb not null default '[]'::jsonb,
  front_tiles  jsonb not null default '[]'::jsonb,
  back_tiles   jsonb not null default '[]'::jsonb,
  updated_at   timestamptz not null default now()
);

-- Lean initiatives (weekly-staff-meeting.html)
create table if not exists public.lean_initiatives (
  id                       text primary key,
  dept                     text not null default '',
  title                    text not null default '',
  owner                    text not null default '',
  category                 text not null default 'Process',
  status                   text not null default 'Proposed',
  est_hours_saved          numeric not null default 0,
  actual_hours_saved       numeric not null default 0,
  est_material_savings     numeric not null default 0,
  actual_material_savings  numeric not null default 0,
  notes                    text not null default '',
  week_flagged             text not null default '',
  completed_date           text not null default '',
  created_at               timestamptz not null default now()
);

-- Lean "current state" text per department (weekly-staff-meeting.html)
create table if not exists public.lean_dept_state (
  dept           text primary key,
  current_state  text not null default '',
  updated_at     timestamptz not null default now()
);

-- DDS Highlights: one row per department (dds-dashboard.html)
create table if not exists public.dds_highlights (
  dept        text primary key,
  employee    text not null default '',
  note        text not null default '',
  updated_by  text not null default '',
  updated_at  timestamptz not null default now()
);

-- Custom dashboard widgets (dds-dashboard.html, ··· > Manage Custom Widgets)
create table if not exists public.dashboard_custom_widgets (
  id           text primary key,
  plant_id     text not null,
  panel_id     text not null,
  sheet        text not null,
  field        text not null,
  widget_type  text not null,
  agg          text,
  range_days   integer not null default 30,
  target       numeric,
  target_dir   text not null default 'gte',
  full_width   boolean not null default false,
  label        text not null default '',
  created_by   text not null default '',
  created_at   timestamptz not null default now()
);

-- Which line/site a widget reads ('' = whole department, a line or site name,
-- '*sum' = plant total, '*avg' = plant average) and how to show its number
-- ('pct' = percent, 'money' = dollars, '' = plain number).
alter table public.dashboard_custom_widgets add column if not exists part text not null default '';
alter table public.dashboard_custom_widgets add column if not exists fmt  text not null default '';

-- Metrics on the Data Entry page (managed there with "⚙ Metrics").
-- A row either ADDS a metric, or changes a built-in one (rename, target,
-- hide with active = false). `key` is the column name the data is saved under.
create table if not exists public.metric_defs (
  id          text primary key,              -- 'Sheet|Key'
  sheet       text not null,
  key         text not null,
  label       text not null default '',
  type        text not null default 'num' check (type in ('int', 'num', 'money', 'pct', 'yn', 'text')),
  unit        text not null default '',
  min_value   numeric,
  max_value   numeric,
  help        text not null default '',
  target      numeric,                       -- in the same units people type (97.5 for 97.5%)
  target_dir  text not null default 'gte' check (target_dir in ('gte', 'lte')),
  builtin     boolean not null default false, -- true = changes a built-in metric
  active      boolean not null default true,  -- false = hidden from the form (data is kept)
  sort        integer not null default 0,
  updated_by  text not null default '',
  updated_at  timestamptz not null default now()
);

-- Start-up action items per line (dds-dashboard.html)
create table if not exists public.startup_actions (
  id            text primary key,
  plant_id      text not null,
  line          text not null,
  text          text not null default '',
  owner         text not null default '',
  created_by    text not null default '',
  created_at    timestamptz not null default now(),
  completed_at  timestamptz,
  completed_by  text not null default ''
);

-- Weekly KPIs: one row per plant, written by the uploader (weekly-kpis.html)
create table if not exists public.weekly_kpi_data (
  plant_id     text primary key,
  data         jsonb       not null,
  latest_week  date        not null,
  generated    date,
  source       text,
  updated_at   timestamptz not null default now()
);

-- Admin settings: one row per plant (settings.html)
create table if not exists public.app_settings (
  plant_id    text primary key,
  settings    jsonb       not null default '{}'::jsonb,
  updated_by  text        not null default '',
  updated_at  timestamptz not null default now()
);


-- Daily department numbers typed into the app (data-entry.html).
-- One row per date + department (+ line or city where a department has several).
-- `data` holds the fields, named exactly like the Excel columns.
create table if not exists public.daily_entries (
  id          text primary key,              -- 'YYYY-MM-DD|Sheet|Part'
  entry_date  date not null,
  sheet       text not null,                 -- 'QA', 'Production', 'Warehouse', ...
  part        text not null default '',      -- line (Production) or city (Warehouse, Inventory Control)
  data        jsonb not null default '{}'::jsonb,
  entered_by  text not null default '',
  updated_at  timestamptz not null default now()
);
create index if not exists daily_entries_date on public.daily_entries (entry_date);

-- Excel workbook history, imported in Settings → Workbook data (replaces the
-- public dashboard-data.json). One row per department sheet.
create table if not exists public.workbook_sheets (
  sheet       text primary key,              -- 'QA', 'Production', 'Warehouse', ...
  rows        jsonb not null default '[]'::jsonb,
  synced_at   timestamptz,                   -- when the workbook itself was last updated
  updated_by  text not null default '',
  updated_at  timestamptz not null default now()
);

-- Every change to daily_entries, written automatically (audit trail).
create table if not exists public.daily_entries_log (
  log_id      bigserial primary key,
  entry_id    text not null,
  entry_date  date not null,
  sheet       text not null,
  part        text not null default '',
  old_data    jsonb,
  new_data    jsonb,
  changed_by  text not null default '',
  changed_at  timestamptz not null default now()
);
create index if not exists daily_entries_log_sheet on public.daily_entries_log (sheet, changed_at desc);

create or replace function public.log_daily_entry() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    insert into daily_entries_log (entry_id, entry_date, sheet, part, old_data, new_data, changed_by)
    values (old.id, old.entry_date, old.sheet, old.part, old.data, null, old.entered_by);
    return old;
  end if;
  if tg_op = 'UPDATE' and new.data is not distinct from old.data then
    return new;   -- nothing changed
  end if;
  insert into daily_entries_log (entry_id, entry_date, sheet, part, old_data, new_data, changed_by)
  values (new.id, new.entry_date, new.sheet, new.part,
          case when tg_op = 'UPDATE' then old.data end, new.data, new.entered_by);
  return new;
end $$;

drop trigger if exists daily_entries_audit on public.daily_entries;
create trigger daily_entries_audit after insert or update or delete on public.daily_entries
  for each row execute function public.log_daily_entry();


-- L2L numbers, written by the GitHub Action every 3 hours (replaces the
-- public l2l-data.json file). One row per date + line; line '' holds the
-- day's Code Red / Code Yellow counts.
create table if not exists public.l2l_data (
  id           text primary key,             -- 'YYYY-MM-DD|LINE'
  entry_date   date not null,
  line         text not null default '',
  oee          numeric,
  downtime     numeric,                       -- minutes, unplanned
  code_red     integer,
  code_yellow  integer,
  synced_at    timestamptz not null default now()
);
create index if not exists l2l_data_date on public.l2l_data (entry_date);

-- ── ACCOUNTS ──────────────────────────────────────────────────────────────
-- One row per login account, created automatically when someone requests
-- access on the login page (or is added in Supabase > Authentication).
-- role:
--   owner    — the one account that manages users (approve, roles, passwords,
--              remove). The very first account becomes the owner.
--   admin    — can enter and change data
--   viewer   — can look, not change
--   pending  — asked for access, waiting for the owner; sees nothing
--   disabled — access turned off by the owner; sees nothing
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null default '',
  username    text not null default '',
  role        text not null default 'pending',
  created_at  timestamptz not null default now()
);
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('owner', 'admin', 'viewer', 'pending', 'disabled'));
alter table public.profiles alter column role set default 'pending';
create unique index if not exists profiles_one_owner on public.profiles ((true)) where role = 'owner';


-- New account → new profile. The owner email (section 0) becomes the owner;
-- if none was set, the very first account does. Everyone else waits.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cfg    access_config%rowtype;
  email  text := lower(coalesce(new.email, ''));
  name   text := trim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  role   text := 'pending';
begin
  select * into cfg from access_config where id = 1;
  if not exists (select 1 from profiles where profiles.role = 'owner') then
    if (cfg.owner_email <> '' and email = cfg.owner_email)
       or (cfg.owner_email = '' and not exists (select 1 from profiles)) then
      role := 'owner';
    end if;
  end if;
  if role <> 'owner' and cfg.allowed_domain <> '' and email not like '%@' || cfg.allowed_domain then
    raise exception 'Only @% email addresses can request access', cfg.allowed_domain;
  end if;
  insert into profiles (id, email, username, role)
  values (new.id, email,
          case when name <> '' then left(name, 40) else split_part(email, '@', 1) end,
          role)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that existed before this script ran get a profile too.
insert into public.profiles (id, email, username, role)
select u.id, lower(coalesce(u.email, '')), split_part(coalesce(u.email, ''), '@', 1), 'viewer'
from auth.users u
on conflict (id) do nothing;
-- No owner yet (new project, or upgrading from the admin/viewer version)?
-- The earliest admin — or else the earliest account — becomes the owner.
-- If the owner email already has an account, it becomes the owner now.
update public.profiles set role = 'owner'
where not exists (select 1 from public.profiles where role = 'owner')
  and email = (select owner_email from public.access_config where id = 1);
-- No owner email set? The earliest admin — or else the earliest account — becomes owner.
update public.profiles set role = 'owner'
where not exists (select 1 from public.profiles where role = 'owner')
  and (select owner_email from public.access_config where id = 1) = ''
  and id = (select id from public.profiles
            order by (role = 'admin') desc, created_at limit 1);

-- Role checks used by the access rules below
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from profiles where id = auth.uid()), '');
$$;
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() in ('owner', 'admin', 'viewer');
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() in ('owner', 'admin');
$$;
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'owner';
$$;
create or replace function public.current_username() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select username from profiles where id = auth.uid()), '');
$$;

-- Guard on profile edits:
--   • anyone can change their own display name, nothing else
--   • only the owner changes roles; the owner can't demote themselves or
--     hand out 'owner' this way (use transfer_ownership)
--   • the Supabase dashboard / SQL editor (no signed-in user) isn't limited
create or replace function public.guard_profile_edit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if new.id <> old.id or new.email <> old.email then
    raise exception 'Email and id can''t be changed here';
  end if;
  if new.role <> old.role then
    if not is_owner() then raise exception 'Only the owner can change roles'; end if;
    if old.role = 'owner' then raise exception 'The owner role can only be passed on with "Transfer ownership"'; end if;
    if new.role = 'owner' then raise exception 'Use "Transfer ownership" to make someone the owner'; end if;
  end if;
  if not is_owner() and new.id <> auth.uid() then
    raise exception 'You can only edit your own profile';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_edit();

-- ── OWNER TOOLS (Settings > Users) ───────────────────────────────────────
-- Each checks that the caller is the owner before doing anything.

-- Set a new password for someone (e.g. they forgot theirs). They can change
-- it themselves afterwards under ··· > My account.
create or replace function public.admin_set_password(target uuid, new_password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_owner() then raise exception 'Only the owner can reset passwords'; end if;
  if length(coalesce(new_password, '')) < 10 then raise exception 'Use at least 10 characters'; end if;
  update auth.users
     set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf')),
         updated_at = now()
   where id = target;
end $$;

-- Remove an account completely (their profile goes with it).
create or replace function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Only the owner can remove accounts'; end if;
  if target = auth.uid() then raise exception 'You can''t remove your own account'; end if;
  delete from auth.users where id = target;
end $$;

-- Hand the owner role to someone else (e.g. when you change jobs).
-- You become an admin.
create or replace function public.transfer_ownership(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Only the owner can transfer ownership'; end if;
  if target = auth.uid() then return; end if;
  if not exists (select 1 from profiles where id = target and role in ('admin', 'viewer')) then
    raise exception 'Pick an approved account';
  end if;
  alter table profiles disable trigger profiles_guard;
  update profiles set role = 'admin' where id = auth.uid();
  update profiles set role = 'owner' where id = target;
  alter table profiles enable trigger profiles_guard;
end $$;

-- Which email domain may request access (owner sets it; login page reads it)
create or replace function public.set_signup_domain(domain text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Only the owner can change this'; end if;
  update access_config set allowed_domain = lower(trim(both '@ ' from coalesce(domain, ''))) where id = 1;
end $$;
-- Who to ask: the owner's name and email, for signed-in members only
create or replace function public.owner_contact() returns text
language sql stable security definer set search_path = public as $$
  select case when public.is_member()
              then (select username || ' (' || email || ')' from profiles where role = 'owner')
         end;
$$;

create or replace function public.signup_domain() returns text
language sql stable security definer set search_path = public as $$
  select allowed_domain from access_config where id = 1;
$$;

-- "Entered by" / "updated by" are filled in by the database from the login,
-- so nobody can save under someone else's name.
create or replace function public.stamp_entered_by() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then new.entered_by := current_username(); end if;
  return new;
end $$;
drop trigger if exists daily_entries_stamp on public.daily_entries;
create trigger daily_entries_stamp before insert or update on public.daily_entries
  for each row execute function public.stamp_entered_by();

create or replace function public.stamp_updated_by() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then new.updated_by := current_username(); end if;
  return new;
end $$;
drop trigger if exists app_settings_stamp on public.app_settings;
create trigger app_settings_stamp before insert or update on public.app_settings
  for each row execute function public.stamp_updated_by();
drop trigger if exists metric_defs_stamp on public.metric_defs;
create trigger metric_defs_stamp before insert or update on public.metric_defs
  for each row execute function public.stamp_updated_by();
drop trigger if exists workbook_sheets_stamp on public.workbook_sheets;
create trigger workbook_sheets_stamp before insert or update on public.workbook_sheets
  for each row execute function public.stamp_updated_by();
drop trigger if exists dds_highlights_stamp on public.dds_highlights;
create trigger dds_highlights_stamp before insert or update on public.dds_highlights
  for each row execute function public.stamp_updated_by();

-- ═════════════════════════════════════════════════════════════════════════
-- 2. ACCESS RULES (row-level security) — enforced by the database itself
-- ═════════════════════════════════════════════════════════════════════════
-- • Not signed in, or pending / disabled: can't read or change anything.
-- • Viewer:          can read everything, change nothing.
-- • Admin, owner:    can read and change everything.
-- • Owner only:      manage accounts (functions above).
-- • Change log, Weekly KPIs, L2L data: read-only for everyone in the app
--   (written by the database trigger, the KPI uploader, the GitHub Action).

-- Remove the old open access from earlier versions of this script.
do $$
declare t text;
begin
  foreach t in array array[
    'announcements','rules','needs_action','play_call','weekly_staff_meeting',
    'lean_initiatives','lean_dept_state','dds_highlights','dashboard_custom_widgets',
    'startup_actions','app_settings','daily_entries','daily_entries_log',
    'weekly_kpi_data','l2l_data','profiles','metric_defs','workbook_sheets'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "app read" on public.%I', t);
    execute format('drop policy if exists "app write" on public.%I', t);
    execute format('drop policy if exists "kpi read" on public.%I', t);
    execute format('drop policy if exists "log read" on public.%I', t);
    execute format('drop policy if exists "signed in read" on public.%I', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- Read: signed-in users. Write: admins (daily numbers: see below).
do $$
declare t text;
begin
  foreach t in array array[
    'announcements','rules','needs_action','play_call','weekly_staff_meeting',
    'lean_initiatives','lean_dept_state','dds_highlights','dashboard_custom_widgets',
    'startup_actions','app_settings','metric_defs','workbook_sheets'
  ] loop
    execute format('create policy "signed in read" on public.%I for select to authenticated using (public.is_member())', t);
    execute format('create policy "admin write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;

  foreach t in array array['daily_entries_log','weekly_kpi_data','l2l_data'] loop
    execute format('create policy "signed in read" on public.%I for select to authenticated using (public.is_member())', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

-- Daily numbers: every approved account (owner, admin, viewer) can enter and correct them.
-- Every change is still recorded in daily_entries_log with who and when.
drop policy if exists "member write" on public.daily_entries;
create policy "signed in read" on public.daily_entries for select to authenticated using (public.is_member());
create policy "member write" on public.daily_entries for all to authenticated using (public.is_member()) with check (public.is_member());
grant select, insert, update, delete on public.daily_entries to authenticated;

-- Profiles: everyone sees their own; the owner sees and edits everyone's.
-- (guard_profile_edit above decides which fields may change.)
drop policy if exists "own or admin read" on public.profiles;
drop policy if exists "admin edit" on public.profiles;
drop policy if exists "own or owner read" on public.profiles;
drop policy if exists "own or owner edit" on public.profiles;
create policy "own or owner read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_owner());
create policy "own or owner edit" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_owner()) with check (id = auth.uid() or public.is_owner());
grant select, update (username, role) on public.profiles to authenticated;

alter table public.access_config enable row level security;   -- reached only through the functions
revoke all on public.access_config from anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
revoke execute on function public.admin_set_password(uuid, text), public.admin_delete_user(uuid),
  public.transfer_ownership(uuid), public.set_signup_domain(text) from public, anon;
grant execute on function public.admin_set_password(uuid, text), public.admin_delete_user(uuid),
  public.transfer_ownership(uuid), public.set_signup_domain(text),
  public.is_admin(), public.is_member(), public.is_owner(), public.my_role(), public.current_username(),
  public.owner_contact()
  to authenticated;
grant execute on function public.signup_domain() to anon, authenticated;

-- ═════════════════════════════════════════════════════════════════════════
-- 3. LIVE UPDATES (other open screens refresh when data changes)
-- ═════════════════════════════════════════════════════════════════════════
do $$
declare t text;
begin
  foreach t in array array[
    'announcements','rules','needs_action','play_call','weekly_staff_meeting',
    'lean_initiatives','lean_dept_state','dds_highlights',
    'dashboard_custom_widgets','startup_actions','weekly_kpi_data','daily_entries','l2l_data','metric_defs'
  ] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ═════════════════════════════════════════════════════════════════════════
-- 4. IMAGE STORAGE (Weekly Staff Meeting photos)
-- ═════════════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public)
values ('staff-meeting-images', 'staff-meeting-images', true)
on conflict (id) do nothing;

drop policy if exists "staff images upload" on storage.objects;
create policy "staff images upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'staff-meeting-images' and public.is_admin());

-- ═════════════════════════════════════════════════════════════════════════
-- 5. CHECK: lists the 19 tables. Expect 19 rows in the results panel.
-- ═════════════════════════════════════════════════════════════════════════
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('announcements','rules','needs_action','play_call','weekly_staff_meeting',
                     'lean_initiatives','lean_dept_state','dds_highlights','dashboard_custom_widgets',
                     'startup_actions','weekly_kpi_data','app_settings','daily_entries','daily_entries_log',
                     'l2l_data','profiles','access_config','metric_defs','workbook_sheets')
order by table_name;
