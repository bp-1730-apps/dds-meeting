# Novus Ops Hub — Plant 1730, Buena Park

A set of web pages for the plant's daily DDS meeting, weekly staff meeting and KPIs.
Hosted free on GitHub Pages; all data lives in Supabase, behind the sign-in (Data Entry, the imported Excel history, and L2L).

## Pages

| Page | File | What it's for |
|---|---|---|
| Login | `index.html` | Sign in, or request an account (the owner approves it) |
| How to use | `help.html` | Five one-minute guides for users (··· → How to use) |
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
| Settings (admins) | `settings.html` | Layout, tabs, status rules, banner, kiosk/TV mode, **Workbook data** (Excel import); Users (owner) |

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

**Move the Excel history in, then delete it:** `dashboard-data.json` (Power Automate's Excel copy) is
public, so anyone with the link can read it. Download it first (open it → **Download raw file**), then
in the app: **··· → Settings → Workbook data → Choose file** → check the row counts → **Import**.
Then turn off the Power Automate flow and delete `dashboard-data.json` from the repo. If someone
updates the workbook later, import the `.xlsx` the same way; Data Entry numbers always win for the same day.

## Running it day to day (no Supabase needed)

| What happens | Who does what |
|---|---|
| Someone new needs access | They click **New here? Request access** on the login page. You get a reminder when you sign in, and a red count on **··· → Users**. |
| Approve or reject | **··· → Users → Waiting for approval** → *Approve as viewer*, *Approve as admin* or *Reject*. Until approved they can't see anything. |
| Change what someone can do | **··· → Users → Accounts** → Access: Admin (enters data + changes setup) · Viewer (enters data) · Turned off |
| Someone forgot their password | **··· → Users → Reset password** → give them a temporary one in person; they change it under **··· → My account**. |
| Someone leaves | **··· → Users → Remove** (their past entries stay, with their name). |
| You hand the app over | **··· → Users → Hand over ownership** → pick the new owner. You become an admin. |
| Anyone changes their own name or password | **··· → My account** |

**Roles:** *Owner* (one account — manages accounts, enters data) · *Admin* (enters data, changes metrics, cards and Settings) ·
*Viewer* (enters and corrects daily numbers; can't change setup) · *Pending* (asked, not approved — sees nothing) · *Turned off* (sees nothing).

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
| A viewer changes setup | The database refuses: viewers can only write daily numbers; metrics, cards, Settings and accounts need an admin. |
| Someone saves under another person's name | "Entered by" is filled in by the database from the sign-in. |
| Someone signs up uninvited | They wait as *pending* and see nothing until the owner approves; only the company email domain can ask. |
| Someone makes themselves admin or owner | Only the owner changes roles; the owner role passes only through "Hand over ownership". |
| Typed text running as code on the TV screens | All typed text is shown as plain text. |
| Plant numbers on the public website | Department history, L2L and KPI numbers are stored in Supabase and readable only after sign-in. The pages no longer read any public data file. |
| A save fails quietly | Any refused or failed save shows a red "Not saved" message on every page. |
| Secret keys leaking | The Secret key and L2L key live only in GitHub Secrets. |
| A shared PC left signed in | Settings → Security → "Log out after no activity". |

## Data Entry — how it works
- **Date first.** The big date at the top says which day you're entering ("Mon, Dec 14 · today").
  Future dates are refused; more than 7 days back shows a warning.
- **Checklist on the left** shows every department (✓ done, half-filled = some lines done,
  "unsaved" = numbers typed but not saved). **Next not entered →** jumps to the next one.
- **One sheet per department.** Production shows all six lines side by side, and Warehouse and
  Inventory show both sites, like a spreadsheet. On a phone it's one line or site at a time.
- **Warehouse — Walmart.** Walmart ships from Buena Park only. Buena Park enters its
  all-customer cases (Walmart included) plus Walmart cases scheduled and shipped; both fill
  rates are worked out. The Walmart rows show "—" for Cerritos. On the dashboard the Warehouse
  panel has three groups: Buena Park (all customers), Walmart, and Cerritos.
- **Typing:** commas, % and $ are fine. Enter or ↓ moves down a column, ↑ moves up, Ctrl+S saves.
  Percents are typed as you'd say them (96.5) and saved like the workbook (0.965).
- **Red box = must fix** (letters, negative counts, decimals in a count, outside the allowed range).
  **Amber box = check it** (about 10× last time, more than double, a 15-point percent jump, or
  0.965 typed for a percent with a one-click "Use 96.5%"). Save stays locked until each amber
  box is fixed or marked **It's correct**.
- **Goals:** a box turns green ✓ or red ✗ against its goal as you type.
- **Review panel** (right side; bottom on tablets and phones) lists what will be saved and
  anything to fix, with links that jump to the box. The Save button says exactly what and when.
- **Nothing is lost:** typed numbers are kept in the browser until saved, through switching
  department, closing the tab or reloading. After saving, **Undo** is offered for 10 seconds.
- **Two people at once:** each save only changes the boxes that person edited, so nobody wipes
  out someone else's numbers. Emptying a box removes that one number.
- **Copy last values** fills only empty boxes from the last entry, shown dashed until checked.
- OEE, Downtime and Code Red/Yellow aren't on the forms; they come from L2L.
- Every change is recorded with who, when, old and new value (**Change log** at the bottom).

## Metrics, goals and dashboard cards (admins)
On **Data Entry → ⚙ Metrics**:
- The list shows each metric with its kind, goal and dashboard cards. ↑ ↓ change the order on the
  form; **Hide / Show** takes a metric off the form (saved numbers are kept) with Undo.
- **Edit** or **+ Add a metric** opens a panel on the right. Nothing changes until you click Save.
  - Name must be unique in the department.
  - Kind: Count, Amount, Percent, Dollars, Yes / No or Notes. Built-in metrics and metrics that
    already have numbers can't change kind (add a new metric instead).
  - Lowest/highest allowed and a goal (at least / at most). The goal must be inside the range, and
    a sentence says exactly what will turn green.
  - **On the DDS Dashboard:** pick Number card, Line, Bar or Area chart; for Production, Warehouse
    and Inventory pick one line/site, the plant total or the plant average; pick the panel.
    Adding and removing happen right away, with Undo.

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
| Department history (Excel) | Settings → Workbook data (import) | Supabase `workbook_sheets` |
| OEE, downtime, Code Red/Yellow | L2L → GitHub Action every 3 h | Supabase `l2l_data` |
| Announcements, actions, plays, staff meeting, widgets | Supabase | see `supabase_full_setup.sql` |
| Weekly KPIs | Excel → uploader | Supabase `weekly_kpi_data` |
| Admin settings | Settings page | Supabase `app_settings` |
