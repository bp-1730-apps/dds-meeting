-- supabase_full_setup.sql — Novus Ops Hub
-- Builds EVERY table, the image bucket and the live-update settings the app
-- uses, in a brand-new Supabase project.
-- Run once: SQL Editor > New query > paste all of this > Run.
-- Safe to run again: it skips anything that already exists.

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

-- ═════════════════════════════════════════════════════════════════════════
-- 2. ACCESS RULES (row-level security)
-- ═════════════════════════════════════════════════════════════════════════
-- TODAY the app's logins are the list in index.html, so the database can't
-- tell one user from another. These rules therefore match how your old
-- project worked: the app can read and write these tables. This is the
-- "open database" risk from the review. Once logins move to Supabase Auth,
-- change "to anon, authenticated" below to "to authenticated" and re-run.

do $$
declare t text;
begin
  foreach t in array array[
    'announcements','rules','needs_action','play_call','weekly_staff_meeting',
    'lean_initiatives','lean_dept_state','dds_highlights',
    'dashboard_custom_widgets','startup_actions','app_settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "app read" on public.%I', t);
    execute format('create policy "app read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "app write" on public.%I', t);
    execute format('create policy "app write" on public.%I for all to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Table permissions for the app's key (newer Supabase projects don't
-- always add these automatically).
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on
  public.announcements, public.rules, public.needs_action, public.play_call,
  public.weekly_staff_meeting, public.lean_initiatives, public.lean_dept_state,
  public.dds_highlights, public.dashboard_custom_widgets, public.startup_actions,
  public.app_settings
  to anon, authenticated;
grant select on public.weekly_kpi_data to anon, authenticated;
grant all on all tables in schema public to service_role;

-- Weekly KPIs: the app may only READ. The uploader uses the secret
-- (service_role) key, which skips these rules.
alter table public.weekly_kpi_data enable row level security;
drop policy if exists "kpi read" on public.weekly_kpi_data;
create policy "kpi read" on public.weekly_kpi_data for select to anon, authenticated using (true);

-- ═════════════════════════════════════════════════════════════════════════
-- 3. LIVE UPDATES (other open screens refresh when data changes)
-- ═════════════════════════════════════════════════════════════════════════
do $$
declare t text;
begin
  foreach t in array array[
    'announcements','rules','needs_action','play_call','weekly_staff_meeting',
    'lean_initiatives','lean_dept_state','dds_highlights',
    'dashboard_custom_widgets','startup_actions','weekly_kpi_data'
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
  for insert to anon, authenticated
  with check (bucket_id = 'staff-meeting-images');

-- ═════════════════════════════════════════════════════════════════════════
-- 5. CHECK: lists the 12 tables. Expect 12 rows in the results panel.
-- ═════════════════════════════════════════════════════════════════════════
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('announcements','rules','needs_action','play_call','weekly_staff_meeting',
                     'lean_initiatives','lean_dept_state','dds_highlights','dashboard_custom_widgets',
                     'startup_actions','weekly_kpi_data','app_settings')
order by table_name;
