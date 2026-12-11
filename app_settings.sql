-- app_settings.sql
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- One row per plant. `settings` holds the plant-wide settings from settings.html.

create table if not exists public.app_settings (
  plant_id    text primary key,
  settings    jsonb       not null default '{}'::jsonb,
  updated_by  text        not null default '',
  updated_at  timestamptz not null default now()
);

alter table public.app_settings enable row level security;

-- Everyone can read the settings (pages need them to draw themselves).
drop policy if exists "settings read" on public.app_settings;
create policy "settings read" on public.app_settings for select using (true);

-- ── WRITES: pick ONE of the two blocks below ────────────────────────────
-- (A) TODAY: logins are still the list in index.html, so the database can't
--     tell an admin from anyone else. This lets any page save settings —
--     the same open access the other tables have now.
drop policy if exists "settings write" on public.app_settings;
create policy "settings write" on public.app_settings
  for all using (true) with check (true);

-- (B) AFTER moving logins to Supabase Auth: delete block (A) above and run
--     this instead, so only signed-in users can change settings.
-- drop policy if exists "settings write" on public.app_settings;
-- create policy "settings write" on public.app_settings
--   for all to authenticated using (true) with check (true);
