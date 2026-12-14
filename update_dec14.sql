-- Novus Ops Hub — update for Dec 14, 2026
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run again.
--
-- 1. Viewers can enter and correct daily numbers on the Data Entry page.
--    Metrics, dashboard cards, Settings and accounts stay with Owner and Admin.
-- 2. New table workbook_sheets: the Excel workbook history, readable only by
--    signed-in members (replaces the public dashboard-data.json file).

-- 1 ─────────────────────────────────────────────────────────────────────────
drop policy if exists "admin write"  on public.daily_entries;
drop policy if exists "member write" on public.daily_entries;
create policy "member write" on public.daily_entries
  for all to authenticated using (public.is_member()) with check (public.is_member());
grant select, insert, update, delete on public.daily_entries to authenticated;

-- 2 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.workbook_sheets (
  sheet       text primary key,
  rows        jsonb not null default '[]'::jsonb,
  synced_at   timestamptz,
  updated_by  text not null default '',
  updated_at  timestamptz not null default now()
);
alter table public.workbook_sheets enable row level security;
revoke all on public.workbook_sheets from anon;
drop policy if exists "signed in read" on public.workbook_sheets;
drop policy if exists "admin write"    on public.workbook_sheets;
create policy "signed in read" on public.workbook_sheets for select to authenticated using (public.is_member());
create policy "admin write"    on public.workbook_sheets for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.workbook_sheets to authenticated;

drop trigger if exists workbook_sheets_stamp on public.workbook_sheets;
create trigger workbook_sheets_stamp before insert or update on public.workbook_sheets
  for each row execute function public.stamp_updated_by();

select 'Update done' as result;
