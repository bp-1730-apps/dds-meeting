# Novus Ops Hub — Plant 1730, Buena Park

A set of web pages for the plant's daily DDS meeting, weekly staff meeting and KPIs.
Hosted free on GitHub Pages; data comes from Supabase, Power Automate and L2L.

## Pages

| Page | File | What it's for |
|---|---|---|
| Login | `index.html` | Sign in, or request an account (the owner approves it) |
| My account | `account.html` | Change your own name and password |
| Hub | `hub.html` | Start page; opens the DDS |
| Announcements | `dds-announcements.html` | DDS announcement cards |
| Dashboard | `dds-dashboard.html` | Department metrics, OEE, Code Reds, status bar |
| Data Entry | `data-entry.html` | Each department types its daily numbers; checked, logged, shown on the Dashboard right away |
| Weekly KPIs | `weekly-kpis.html` (shows `kpi-boards.html`) | Weekly KPI boards |
| Play Call | `play-call.html` | Plays assigned per manager |
| Needs Action | `needs-action.html` | Open action items |
| Weekly Staff Meeting | `weekly-staff-meeting.html` | Department updates and lean ideas |
| Lean Initiatives | `lean-initiatives.html` | Every lean idea across departments, with savings totals |
| Settings (admins) | `settings.html` | Layout, tabs, status rules, banner, kiosk/TV mode; Users (owner) |

Shared files every page loads: `novus-styles.css`, `novus-core.js`, `novus-settings.js`,
`novus-interactions.js`, `supabase-config.js`.

## Setup (all in the browser, about 30 minutes, once)

### 1. Supabase — sign-in settings
**Authentication → Sign In / Providers → Email**:
- **Allow new users to sign up** → **on** (people request access from the login page)
- **Confirm email** → **off** (Supabase's built-in email only reaches your own Supabase
  team, so confirmation emails would never arrive; your approval is the gate instead)

### 2. Supabase — build the database (put your email in first)
1. Open `supabase_full_setup.sql` in Notepad. In section 0 near the top, change
   `YOUR-EMAIL@novusfoods.com` (the line marked `◀◀ EDIT THIS`) to **your** work email.
   Only that email can ever become the owner, and only emails with the same ending
   (e.g. `@novusfoods.com`) can ask for access.
2. **SQL Editor → New query** → paste the whole file → **Run**.
3. The results panel should list **18** tables.

### 3. Put the Project URL and Publishable key into `supabase-config.js`
In Supabase: **Connect** (top of the project) or **Project Settings → API Keys**:
- **Project URL** — like `https://abcdxyz.supabase.co`
- **Publishable key** — starts with `sb_publishable_`

Open `supabase-config.js` in Notepad, replace `https://YOUR-PROJECT-ID.supabase.co` and
`sb_publishable_YOUR-KEY` near the top (keep the quote marks), save.

### 4. Upload everything to GitHub
Repo on github.com (branch **main**) → **Add file → Upload files** → select **everything inside**
this unzipped folder (Ctrl+A, including `.github`) → drag onto the page → **Commit changes**.

### 5. Create your owner account
Once **Actions** shows a green tick for **pages build and deployment**: open the site →
**Ctrl+Shift+R** → **New here? Request access** → your name, **the email from step 2**, a strong
password. You become the owner and go straight in.
Check: Supabase → **Table Editor → profiles** shows you with role `owner`.
(If someone else requested access first, they're simply waiting for your approval.)

### 6. GitHub — secrets for the L2L sync
Repo **Settings → Secrets and variables → Actions → New repository secret**:
- `SUPABASE_URL` = your Project URL
- `SUPABASE_SECRET_KEY` = Supabase **Secret key** (`sb_secret_...`) — only ever here, never in a file
- `L2L_API_KEY` = a **new** L2L key (the old one was public in `config.py`; disable it in L2L)

Then **Actions → Sync L2L data → Run workflow** with start date `2026-09-01` and end date today
to load the history. After that it runs by itself every 3 hours.

### 7. Delete old files from the repo
Uploading never deletes. File: open it → **···** → **Delete file** → commit.
Folder: open it → **···** → **Delete directory**.

**Must delete** (private data that is public on the website):
`config.py` (old L2L key), `l2l-data.json`, `kpi-data.json`

**Should delete** (unused or duplicates):
`sharepoint-config.js`, `download`, `weekly_kpi_data.sql`, `app_settings.sql`, `l2l-sync.yml` in the
top folder only (keep `.github/workflows/l2l-sync.yml`), `README (6).md`, `README (7).md`,
`dashboard-data (1).json` … `(7)`, `l2l-data (1).json` … `(6)`, every `.pyc` file, `__pycache__`,
and the `1710`, `1720`, `1740` folders.

**Delete later:** `dashboard-data.json` (Power Automate's Excel copy) is still public. Once every
department enters on the Data Entry page, turn off the flow and delete it. The dashboard works without it.

## Running it day to day (no Supabase needed)

| What happens | Who does what |
|---|---|
| Someone new needs access | They click **New here? Request access** on the login page. You get a reminder when you sign in, and a red count on **··· → Users**. |
| Approve or reject | **··· → Users → Waiting for approval** → *Approve as viewer*, *Approve as admin* or *Reject*. Until approved they can't see anything. |
| Change what someone can do | **··· → Users → Accounts** → Access: Admin (enters data) · Viewer (looks only) · Turned off |
| Someone forgot their password | **··· → Users → Reset password** → give them a temporary one in person; they change it under **··· → My account**. |
| Someone leaves | **··· → Users → Remove** (their past entries stay, with their name). |
| You hand the app over | **··· → Users → Hand over ownership** → pick the new owner. You become an admin. |
| Anyone changes their own name or password | **··· → My account** |

**Roles:** *Owner* (one account — manages accounts, enters data) · *Admin* (enters and changes data) ·
*Viewer* (looks only) · *Pending* (asked, not approved — sees nothing) · *Turned off* (sees nothing).

**If the owner is locked out** (forgot the password): Supabase → **SQL Editor** → run, with your
email and a new password:
```sql
update auth.users set encrypted_password = extensions.crypt('Your-New-Password-123', extensions.gen_salt('bf'))
where email = 'you@novusfoods.com';
```

## Security — what protects what
| Risk | Protection |
|---|---|
| Passwords visible in the page | Gone. Sign-in is Supabase email + password; passwords are stored scrambled by Supabase, never in any file. |
| Someone changes data without signing in | The database refuses: no sign-in, no access. |
| A viewer changes data | The database refuses: only admins can write, whatever the page shows. |
| Someone saves under another person's name | "Entered by" is filled in by the database from the sign-in. |
| Someone signs up uninvited | They wait as *pending* and see nothing until the owner approves; only the company email domain can ask. |
| Someone makes themselves admin or owner | Only the owner changes roles; the owner role passes only through "Hand over ownership". |
| Typed text running as code on the TV screens | All typed text is shown as plain text. |
| L2L and KPI numbers on the public website | Stored in Supabase, readable only after sign-in. |
| Secret keys leaking | The Secret key and L2L key live only in GitHub Secrets. |
| A shared PC left signed in | Settings → Security → "Log out after no activity". |

## Data Entry — how it works
- One form per department: HR & Training, Quality & Sanitation, Production (one per line),
  Costs, SAP, Warehouse and Inventory Control (one per site: Buena Park, Cerritos), Maintenance.
- Admins can enter and edit; viewers can only look.
- Percent boxes take the number you'd say out loud (97.5), and are saved as a fraction (0.975) like the workbook.
- Attainment, Fill Rate %, Completion % and Total Overtime are worked out automatically.
- Each box shows the last value entered ("Last: 49 · Wed, Dec 10") to catch typos.
- Bad values are refused (negative counts, percents over 100, letters in number boxes).
- A blank box means "not entered" — the Excel value for that day still shows, if there is one.
- OEE, Downtime and Code Red/Yellow are not on the forms: they come from L2L.
- Every save is recorded in `daily_entries_log` with who, when, the old values and the new ones.
  The last 15 changes per department show at the bottom of the page.
- Once every department enters here, the Power Automate flow can be turned off.

## Metrics, goals and dashboard cards (admins)
On **Data Entry**, open a department and click **⚙ Metrics**:
- **On form** — untick to hide a metric; numbers already saved are kept.
- **Metric** — click the name to rename it.
- **Goal** — "at least" or "at most" a number (percents as you'd say them: 95 for 95%).
  The box turns green or red as people type, with "✓ meets goal" / "✗ misses goal" in words,
  and the goal is drawn as a dashed line on charts.
- **On the dashboard → + Add** — show it on the DDS Dashboard as a number card or a line, bar
  or area chart. For Production, Warehouse and Inventory choose one line/site, the plant total
  (e.g. pounds) or the plant average (e.g. yield). × takes it off.
- **Add a metric** — name, kind (whole number, decimal, percent, dollars, yes/no, text), unit and
  allowed range. It appears on the form right away.

Helpers on the form: a progress bar with **Next not entered →**, **Copy last values into empty
boxes**, Enter to jump to the next box, Ctrl+S to save, and a warning when a number is far from
the last one (e.g. an extra zero) before it's saved.

## Moving old data across (optional)
Your old Supabase project still holds the old announcements, actions, plays and staff-meeting
entries. For each table: old project **Table Editor** → open the table → **Export → CSV**;
new project → same table → **Insert → Import data from CSV**.

## Weekly KPI uploads (only if you use them)
`sync_kpis.bat` and the Power Automate flow (`README_AUTOMATION.md`, `README_EXCEL_AUTOMATION.md`)
need the new **Project URL** and the **Secret** key (`sb_secret_...`), sent in the `apikey` header only.


## Where the data comes from
| Data | Source | File / table |
|---|---|---|
| Department metrics | **Data Entry page** (wins for the same day) | Supabase `daily_entries` (+ `daily_entries_log` for every change) |
| Department metrics (older / still in Excel) | Excel → Power Automate | `dashboard-data.json` (public — retire it, see step 8) |
| OEE, downtime, Code Red/Yellow | L2L → GitHub Action every 3 h | Supabase `l2l_data` |
| Announcements, actions, plays, staff meeting, widgets | Supabase | see `supabase_full_setup.sql` |
| Weekly KPIs | Excel → uploader | Supabase `weekly_kpi_data` |
| Admin settings | Settings page | Supabase `app_settings` |
