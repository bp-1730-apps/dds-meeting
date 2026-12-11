# Novus Ops Hub — Plant 1730, Buena Park

A set of web pages for the plant's daily DDS meeting, weekly staff meeting and KPIs.
Hosted free on GitHub Pages; data comes from Supabase, Power Automate and L2L.

## Pages

| Page | File | What it's for |
|---|---|---|
| Login | `index.html` | Username/password (the list is inside this file) |
| Hub | `hub.html` | Start page; opens the DDS |
| Announcements | `dds-announcements.html` | DDS announcement cards |
| Dashboard | `dds-dashboard.html` | Department metrics, OEE, Code Reds, status bar |
| Weekly KPIs | `weekly-kpis.html` (shows `kpi-boards.html`) | Weekly KPI boards |
| Play Call | `play-call.html` | Plays assigned per manager |
| Needs Action | `needs-action.html` | Open action items |
| Weekly Staff Meeting | `weekly-staff-meeting.html` | Department updates and lean ideas |
| Lean Initiatives | `lean-initiatives.html` | Every lean idea across departments, with savings totals |
| Settings (admins) | `settings.html` | Layout, tabs, status rules, banner, kiosk/TV mode and more |

Shared files every page loads: `novus-styles.css`, `novus-core.js`, `novus-settings.js`,
`novus-interactions.js`, `supabase-config.js`.

## Setup (all in the browser, about 20 minutes)

### 1. Supabase — build the database
1. supabase.com → your project → **SQL Editor** → **New query**.
2. Paste all of `supabase_full_setup.sql` → **Run**.
3. The results panel should list **12** tables.

### 2. Supabase — copy two values
**Connect** (top of the project) or **Project Settings → API Keys**:
- **Project URL** — like `https://abcdxyz.supabase.co`
- **Publishable key** — starts with `sb_publishable_`
  (never use the **Secret** key in the website)

### 3. Put the two values into `supabase-config.js`
Before uploading, open `supabase-config.js` in Notepad. Near the top, replace
`https://YOUR-PROJECT-ID.supabase.co` and `sb_publishable_YOUR-KEY` with your two values.
Keep the quote marks. Save.

### 4. Upload everything to GitHub
1. Open the repo on github.com (branch **main**) → **Add file → Upload files**.
2. Open this unzipped folder, select **everything inside it** (Ctrl+A, including the
   `.github` folder) and drag it onto the page.
   Drag the contents, not the folder itself.
3. Commit message `Full Ops Hub update` → **Commit changes**.

### 5. Delete old files from the repo
Uploading adds and replaces files but never deletes. Open each file below on github.com →
**···** (top right of the file) → **Delete file** → **Commit changes**.

**Must delete** (it contains your real L2L API key):
- `config.py`

**Should delete** (no longer used or duplicates):
- `sharepoint-config.js`, `download`, `l2l-sync.yml` (the one in the top folder only —
  keep `.github/workflows/l2l-sync.yml`), `weekly_kpi_data.sql`
- `README (6).md`, `README (7).md`
- `dashboard-data (1).json` … `dashboard-data (7).json`
- `l2l-data (1).json` … `l2l-data (6).json`
- every `.pyc` file, and the `__pycache__` folder (open the folder → **···** → **Delete directory**)
- the `1710`, `1720` and `1740` folders (this app is Plant 1730 only), the same way

### 6. Replace the L2L key
The old key was public in `config.py`, so treat it as known to others:
1. In L2L, create a new API key and disable the old one.
2. In GitHub: repo **Settings → Secrets and variables → Actions** → `L2L_API_KEY` →
   **Update** → paste the new key.
3. **Actions** tab → **Sync L2L data** → **Run workflow** to check it still works (green tick).
   The workflow writes its own `config.py` each run from that secret, so nothing else is needed.

### 7. Check
1. **Actions** tab: wait for **pages build and deployment** to show a green tick.
2. Open the site, press **Ctrl+Shift+R**, log in as an admin.
3. Post a test announcement → it should appear in Supabase → **Table Editor → announcements**.
4. **···** → **Settings** → type a Banner message → **Save** → it shows on every page.

## Moving old data across (optional)
Your old Supabase project still holds the old announcements, actions, plays and staff-meeting
entries. For each table: old project **Table Editor** → open the table → **Export → CSV**;
new project → same table → **Insert → Import data from CSV**.

## Weekly KPI uploads (only if you use them)
`sync_kpis.bat` and the Power Automate flow (`README_AUTOMATION.md`, `README_EXCEL_AUTOMATION.md`)
need the new **Project URL** and the **Secret** key. If an upload is refused with a 401 error,
use the `service_role` key from the **Legacy API Keys** tab instead.

## Logins
Accounts are the `ALLOWED_USERS` list in `index.html` (username, password, plant `'1730'`,
role `'admin'` or `'viewer'`). Edit it on github.com with the pencil icon.
Anyone can read this list with "View page source", so moving to Supabase Auth email logins
is the next recommended step.

## Where the data comes from
| Data | Source | File / table |
|---|---|---|
| Department metrics | Excel → Power Automate | `dashboard-data.json` |
| OEE, downtime, Code Red/Yellow | L2L → GitHub Action every 3 h | `l2l-data.json` |
| Everything typed in the app | Supabase | 11 tables (see `supabase_full_setup.sql`) |
| Weekly KPIs | Excel → uploader | Supabase `weekly_kpi_data` |
| Admin settings | Settings page | Supabase `app_settings` |
