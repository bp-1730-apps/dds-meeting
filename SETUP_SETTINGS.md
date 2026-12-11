# Settings page: setup steps (all in the browser)

Time needed: about 15 minutes. Nothing runs on your computer.

## What's in this folder (14 files)

| File | New or replaces | What it is |
|---|---|---|
| `settings.html` | New | The admin Settings page |
| `novus-settings.js` | New | Applies the settings on every page |
| `app_settings.sql` | New | Creates the Supabase table that stores plant-wide settings |
| `SETUP_SETTINGS.md` | New | These steps (optional to upload) |
| `supabase-config.js` | Replaces | Adds the save/load calls for settings |
| `novus-core.js` | Replaces | Help text now points to Settings → Status rules |
| `index.html` | Replaces | Opens the "page after login" setting; fixes hdiaz's role typo |
| `dds-dashboard.html` | Replaces | Uses the status, refresh, freshness and layout settings; status-bar fixes |
| `dds-announcements.html` | Replaces | Loads `novus-settings.js` (one added line) |
| `hub.html` | Replaces | Loads `novus-settings.js` (one added line) |
| `needs-action.html` | Replaces | Loads `novus-settings.js` (one added line) |
| `play-call.html` | Replaces | Loads `novus-settings.js` (one added line) |
| `weekly-kpis.html` | Replaces | Loads `novus-settings.js` (one added line) |
| `weekly-staff-meeting.html` | Replaces | Loads `novus-settings.js` (one added line) |

## Step 1 — Create the table in Supabase

1. Open supabase.com → your project (`easfrwilbxypcdooawtt`).
2. Left sidebar → **SQL Editor** → **New query**.
3. Open `app_settings.sql` in Notepad, copy all of it, and paste it into the editor.
4. Click **Run**. You should see "Success. No rows returned."
5. Check: left sidebar → **Table Editor**. A table named `app_settings` is now listed (it's empty until the first save).

## Step 2 — Upload the files to GitHub

1. Open github.com/albertstevenmendoza-byte/Novus-Foods-1730. Make sure the branch picker (top left of the file list) says **main**.
2. Click **Add file** → **Upload files**.
3. Open this unzipped folder, select the **files inside it** (Ctrl+A) and drag them onto the page.
   Don't drag the folder itself, or GitHub puts everything in a sub-folder and the site won't use it.
4. GitHub lists 13–14 files. The 10 existing ones are replaced; nothing else in the repo changes.
5. Under "Commit changes", type a message such as `Add admin Settings page`, leave **Commit directly to the main branch** selected, and click **Commit changes**.

## Step 3 — Wait for GitHub Pages

1. In the repo, click the **Actions** tab.
2. Wait for the newest **pages build and deployment** run to show a green tick (usually 1–2 minutes).

## Step 4 — Check it works

1. Open the site and press **Ctrl+Shift+R** (forces the browser to load the new files instead of old cached ones).
2. Log in with an admin account.
3. Open any DDS page → **···** menu → **Settings** (it sits just above "Session / Logout"). On the Hub it's **⚙ Settings** in the top bar.
4. In **Banner**, type a test message and click **Save** (bottom of the screen).
   - Expected: a green "Settings saved for Plant 1730" message, and the banner on every page.
5. Open the site on a second computer or phone. The banner should show there too. That confirms the setting is saved in Supabase for the whole plant.
6. Clear the banner text and Save again to remove it.

## If something's wrong

| What you see | Cause | Fix |
|---|---|---|
| No "Settings" in the ··· menu | Old files cached, or a viewer account | Ctrl+Shift+R; log in as an admin |
| "Saved in this browser, but not for the plant…" | The table doesn't exist | Do Step 1 again and check for a red error |
| Settings page says "Admins only" | Account's role is viewer | Change the role in `index.html` (or log in as an admin) |
| A page looks unchanged | Its file wasn't uploaded | Repeat Step 2 for that file |

## Undo

In GitHub: **Code** tab → click the clock icon "Commits" → open the `Add admin Settings page` commit → the **···** menu → **Revert** (if offered), or upload your earlier copies of the 10 replaced files. The `app_settings` table can stay; nothing else uses it.

## Separate, but do it soon

`config.py` in the repo holds your real L2L API key and the repo is public. Rotate the key in L2L, paste the new one into the repo's **Settings → Secrets and variables → Actions → L2L_API_KEY**, then delete `config.py` from the repo (open it → ··· → **Delete file**).
