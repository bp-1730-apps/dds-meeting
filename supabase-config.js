/**
 * supabase-config.js
 *
 * ONE file to rule them all. Drop this in your repo root alongside
 * novus-core.js and load it with:
 *
 *   <script src="supabase-config.js"></script>
 *
 * BEFORE the page's own <script> block. Every page then has access
 * to the global `NovusDB` object which has the same shape as the old
 * GAS fetch calls, just much faster.
 *
 * ─── SETUP (one time) ────────────────────────────────────────────────────
 * 1. Go to supabase.com → your project → Settings → API
 * 2. Copy "Project URL" → paste as SUPABASE_URL below
 * 3. Copy the "Publishable key" (sb_publishable_...) → paste as SUPABASE_ANON_KEY below
 * ─────────────────────────────────────────────────────────────────────────
 *
 * WHY the publishable key is fine here:
 * It only identifies the project. What anyone can read or change is decided
 * by the database rules in supabase_full_setup.sql, based on who is signed in.
 * Never paste the Secret (service_role) key into any web page.
 */

// ▼▼ PASTE YOUR NEW PROJECT'S TWO VALUES HERE (Supabase > Connect, or Settings > API Keys) ▼▼
const SUPABASE_URL      = 'https://ywvjshdoqnhxlxgrkhxe.supabase.co';  // Project URL
const SUPABASE_ANON_KEY = 'sb_publishable_uX0yHMQmoAPonIiIygPNWw_lmz0ab-M';              // Publishable key (never the Secret key)
// ▲▲ ─────────────────────────────────────────────────────────────────────────────── ▲▲

if (SUPABASE_URL.includes('YOUR-PROJECT-ID') || SUPABASE_ANON_KEY.includes('YOUR-KEY')) {
  console.error('[supabase-config.js] Supabase URL/key not filled in yet — saving and loading will fail.');
}

// The Supabase JS CDN is loaded by each HTML page. By the time this
// runs, window.supabase is available.
const _sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * NovusDB — thin wrapper that mirrors the shape of the old GAS calls.
 *
 * All methods return { data, error } just like the Supabase client.
 * Pages that used the raw GAS fetch have been updated to call these
 * instead — the business logic (rendering, state) is completely unchanged.
 */
window.NovusDB = {

  // ── Announcements ───────────────────────────────────────────────────────
  // Scoped per plant via plant_id (see plant_scoped_boards.sql). getAll
  // still works with no plantId -- returns every plant's announcements --
  // as a safety net for any old cached page that hasn't picked up the
  // plant-aware version yet; every page this app ships now always passes
  // its resolved ACTIVE_PLANT.id.
  announcements: {
    getAll: (plantId) => {
      let q = _sb.from('announcements').select('*').order('created_at', { ascending: false });
      if (plantId) q = q.eq('plant_id', plantId);
      return q;
    },

    add: (item) =>
      _sb.from('announcements').insert({
        id:        item.id,
        plant_id:  item.plant_id,
        number:    item.number,
        text:      item.text,
        date:      item.date,
        image:     item.image,
        color:     item.color,
      }),

    updateField: (id, field, value) =>
      _sb.from('announcements').update({ [field]: value }).eq('id', id),

    delete: (id) =>
      _sb.from('announcements').delete().eq('id', id),

    /** Real-time: callback fires on any INSERT / UPDATE / DELETE */
    subscribe: (callback) =>
      _sb
        .channel('announcements-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, callback)
        .subscribe(),
  },

  // ── Rules of Engagement ─────────────────────────────────────────────────
  rules: {
    getAll: () =>
      _sb.from('rules').select('*').order('created_at', { ascending: true }),

    add: (item) =>
      _sb.from('rules').insert({ id: item.id, text: item.text, date: item.date }),

    update: (id, text) =>
      _sb.from('rules').update({ text }).eq('id', id),

    delete: (id) =>
      _sb.from('rules').delete().eq('id', id),

    subscribe: (callback) =>
      _sb
        .channel('rules-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rules' }, callback)
        .subscribe(),
  },

  // ── Needs Action ────────────────────────────────────────────────────────
  needsAction: {
    getAll: () =>
      _sb.from('needs_action').select('*').order('created_at', { ascending: false }),

    add: (item) =>
      _sb.from('needs_action').insert({
        id:             item.id,
        date:           item.date,
        description:    item.description,
        owner:          item.owner,
        completed_date: '',
      }),

    setCompleted: (id, dateStr) =>
      _sb.from('needs_action').update({ completed_date: dateStr }).eq('id', id),

    updateDescription: (id, description) =>
      _sb.from('needs_action').update({ description }).eq('id', id),

    updateOwner: (id, owner) =>
      _sb.from('needs_action').update({ owner }).eq('id', id),

    delete: (id) =>
      _sb.from('needs_action').delete().eq('id', id),

    subscribe: (callback) =>
      _sb
        .channel('needs-action-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'needs_action' }, callback)
        .subscribe(),
  },

  // ── Weekly Staff Meeting ─────────────────────────────────────────────────
  weeklyStaffMeeting: {
    /**
     * Fetch all 13 department rows and reshape into the same
     * { [dept]: deptObj } map that the old GAS ?action=read returned.
     */
    getAll: async () => {
      const { data, error } = await _sb
        .from('weekly_staff_meeting')
        .select('*');
      if (error) return { data: null, error };
      // Reshape array → keyed object
      const map = {};
      (data || []).forEach(row => {
        map[row.dept] = {
          lwItems:    row.lw_items    || [],
          twItems:    row.tw_items    || [],
          frontTiles: row.front_tiles || [],
          tiles:      row.back_tiles  || [],
        };
      });
      return { data: map, error: null };
    },

    /**
     * Upsert one department's full data object.
     * Mirrors the old GAS { action:'write', dept, data } call.
     */
    saveDept: (dept, deptObj) =>
      _sb.from('weekly_staff_meeting').upsert({
        dept,
        lw_items:    deptObj.lwItems    || [],
        tw_items:    deptObj.twItems    || [],
        front_tiles: deptObj.frontTiles || [],
        back_tiles:  deptObj.tiles      || [],
        updated_at:  new Date().toISOString(),
      }, { onConflict: 'dept' }),

    /**
     * Upload a base64 image to Supabase Storage.
     * Returns a public URL — replaces the old GAS uploadImage action.
     * Requires a public bucket named "staff-meeting-images" in Supabase.
     */
    uploadImage: async (base64DataUrl, dept) => {
      try {
        // Strip the data:image/...;base64, prefix
        const [header, b64] = base64DataUrl.split(',');
        const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
        const ext  = mime.split('/')[1] || 'jpg';
        const path = `${dept.replace(/\s+/g, '_')}/${Date.now()}.${ext}`;

        // Convert base64 → Uint8Array
        const binary = atob(b64);
        const bytes  = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

        const { error } = await _sb.storage
          .from('staff-meeting-images')
          .upload(path, bytes, { contentType: mime, upsert: false });

        if (error) throw error;

        const { data } = _sb.storage
          .from('staff-meeting-images')
          .getPublicUrl(path);

        return { ok: true, url: data.publicUrl };
      } catch (e) {
        console.error('[NovusDB.weeklyStaffMeeting.uploadImage]', e);
        return { ok: false, error: e.message };
      }
    },

    subscribe: (callback) =>
      _sb
        .channel('weekly-staffmtg-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'weekly_staff_meeting' }, callback)
        .subscribe(),
  },
  // ── DDS Highlights ──────────────────────────────────────────────────────
    ddsHighlights: {
      getAll: () =>
        _sb.from('dds_highlights').select('*').order('dept'),
  
      upsert: (dept, employee, note, updatedBy) =>
        _sb.from('dds_highlights').upsert({
          dept,
          employee:   employee || '',
          note:       note     || '',
          updated_by: updatedBy || '',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'dept' }),
  
      subscribe: (callback) =>
        _sb
          .channel('dds-highlights-changes')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'dds_highlights' }, callback)
          .subscribe(),
    },

  // ── Custom Dashboard Widgets (admin-managed metric cards / charts) ──────
  // Backs the "Manage Custom Widgets" feature in dds-dashboard.html: any
  // admin can add a metric card or mini-chart, built from a field already
  // present in a plant's dashboard-data.json, to any existing panel. Global
  // per plant (scoped by plant_id) — every viewer of that plant sees the
  // same widgets, same as announcements/rules elsewhere in this file. Run
  // the migration in dashboard_custom_widgets.sql once before this is used.
  customWidgets: {
    /** All widgets for one plant */
    getAll: (plantId) =>
      _sb.from('dashboard_custom_widgets')
        .select('*')
        .eq('plant_id', plantId)
        .order('created_at', { ascending: true }),

    add: (widget) =>
      _sb.from('dashboard_custom_widgets').insert({
        id:          widget.id,
        plant_id:    widget.plant_id,
        panel_id:    widget.panel_id,
        sheet:       widget.sheet,
        field:       widget.field,
        widget_type: widget.widget_type,
        agg:         widget.agg || null,
        range_days:  widget.range_days ?? 30,
        target:      (widget.target === undefined || widget.target === null || widget.target === '') ? null : widget.target,
        target_dir:  widget.target_dir || 'gte',
        full_width:  !!widget.full_width,
        label:       widget.label,
        part:        widget.part || '',
        fmt:         widget.fmt || '',
        created_by:  widget.created_by || '',
        created_at:  widget.created_at || new Date().toISOString(),
      }),

    remove: (id) =>
      _sb.from('dashboard_custom_widgets').delete().eq('id', id),

    /** Change some fields of a widget, e.g. its target */
    update: (id, fields) =>
      _sb.from('dashboard_custom_widgets').update(fields).eq('id', id),

    subscribe: (callback) =>
      _sb
        .channel('dashboard-custom-widgets-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dashboard_custom_widgets' }, callback)
        .subscribe(),
  },
};

// ── Play Call ──────────────────────────────────────────────────────────────
// NOTE: was missing — this fixes play-call.html
// Scoped per plant via plant_id (see plant_scoped_boards.sql), same pattern
// as announcements above -- getAll(plantId) with no plantId returns every
// plant's plays, kept only as a safety net for a stale cached page.
window.NovusDB.playCall = {
  getAll: (plantId) => {
    let q = _sb.from('play_call').select('*').order('created_at', { ascending: true });
    if (plantId) q = q.eq('plant_id', plantId);
    return q;
  },

  add: (item) =>
    _sb.from('play_call').insert({
      id:       item.id,
      plant_id: item.plant_id,
      owner:    item.owner,
      text:     item.text,
      webhook:  item.webhook || '',
      date:     item.date    || '',
    }),

  delete: (id) =>
    _sb.from('play_call').delete().eq('id', id),

  subscribe: (callback) =>
    _sb
      .channel('play-call-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'play_call' }, callback)
      .subscribe(),
};

// ── Lean Initiatives ───────────────────────────────────────────────────────
window.NovusDB.leanInitiatives = {

  /** All initiatives — filter by dept client-side */
  getAll: () =>
    _sb.from('lean_initiatives').select('*').order('created_at', { ascending: false }),

  /** Initiatives for one department */
  getByDept: (dept) =>
    _sb.from('lean_initiatives').select('*')
      .eq('dept', dept)
      .order('created_at', { ascending: false }),

  add: (item) =>
    _sb.from('lean_initiatives').insert({
      id:                      item.id,
      dept:                    item.dept                    || '',
      title:                   item.title,
      owner:                   item.owner,
      category:                item.category                || 'Process',
      status:                  item.status                  || 'Proposed',
      est_hours_saved:         item.est_hours_saved         || 0,
      actual_hours_saved:      item.actual_hours_saved      || 0,
      est_material_savings:    item.est_material_savings    || 0,
      actual_material_savings: item.actual_material_savings || 0,
      notes:                   item.notes                   || '',
      week_flagged:            item.week_flagged            || '',
      completed_date:          item.completed_date          || '',
    }),

  updateStatus: (id, status, completedDate) => {
    const fields = { status };
    if (completedDate !== undefined) fields.completed_date = completedDate;
    return _sb.from('lean_initiatives').update(fields).eq('id', id);
  },

  update: (id, fields) =>
    _sb.from('lean_initiatives').update(fields).eq('id', id),

  delete: (id) =>
    _sb.from('lean_initiatives').delete().eq('id', id),

  subscribe: (callback) =>
    _sb
      .channel('lean-init-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lean_initiatives' }, callback)
      .subscribe(),
};

// ── Lean Department State ───────────────────────────────────────────────────
window.NovusDB.leanDeptState = {

  /** Returns all 13 rows as { dept → current_state } map */
  getAll: async () => {
    const { data, error } = await _sb.from('lean_dept_state').select('*');
    if (error) return { data: null, error };
    const map = {};
    (data || []).forEach(r => { map[r.dept] = r.current_state || ''; });
    return { data: map, error: null };
  },

  /** Upsert the current-state narrative for one department */
  save: (dept, currentState) =>
    _sb.from('lean_dept_state').upsert({
      dept,
      current_state: currentState,
      updated_at:    new Date().toISOString(),
    }, { onConflict: 'dept' }),

  subscribe: (callback) =>
    _sb
      .channel('lean-dept-state-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lean_dept_state' }, callback)
      .subscribe(),
};

// ── Workbook history (table workbook_sheets) ─────────────────────────────
// One row per department sheet, holding the rows from the Excel workbook
// (the same shape the old public dashboard-data.json had). Imported by an
// owner/admin in Settings → Workbook data. Only signed-in members can read it.
window.NovusDB.workbook = {
  /** Returns { data: { synced_at, 'QA': [...], 'Production': [...], ... }, error } */
  load: async () => {
    const { data, error } = await _sb.from('workbook_sheets').select('sheet, rows, synced_at, updated_by, updated_at');
    if (error) return { data: null, error };
    if (!data || !data.length) return { data: null, error: null };
    const out = { synced_at: null, imported_by: '', imported_at: null };
    data.forEach(r => {
      out[r.sheet] = r.rows || [];
      if (!out.synced_at || (r.synced_at && r.synced_at > out.synced_at)) out.synced_at = r.synced_at;
      if (!out.imported_at || r.updated_at > out.imported_at) { out.imported_at = r.updated_at; out.imported_by = r.updated_by; }
    });
    return { data: out, error: null };
  },
  /** sheets = { 'QA': [rows], ... }. Replaces those sheets' stored rows. */
  save: (sheets, syncedAt) =>
    _sb.from('workbook_sheets').upsert(
      Object.keys(sheets).map(k => ({ sheet: k, rows: sheets[k], synced_at: syncedAt || new Date().toISOString(), updated_at: new Date().toISOString() })),
      { onConflict: 'sheet' }),
};

// ── Weekly KPIs ─────────────────────────────────────────────────────────
// Written by kpi-tools/upload_kpi_to_supabase.py with the service key (RLS is
// read-only for the anon key). One row per plant; `data` is the whole
// kpi-data.json document. Table: kpi-tools/weekly_kpi_data.sql.
window.NovusDB.kpiData = {
  get: (plantId) =>
    _sb.from('weekly_kpi_data')
      .select('data, latest_week, updated_at, source')
      .eq('plant_id', plantId)
      .maybeSingle(),

  subscribe: (plantId, callback) =>
    _sb
      .channel('weekly-kpi-' + plantId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'weekly_kpi_data', filter: 'plant_id=eq.' + plantId }, callback)
      .subscribe(),
};

// ── Startup Actions ─────────────────────────────────────────────────────
// Action items tied to a line's STARTUP status on dds-dashboard.html.
// Scoped per plant. Run startup_actions.sql once before this is used.
window.NovusDB.startupActions = {
  getAll: (plantId) =>
    _sb.from('startup_actions')
      .select('*')
      .eq('plant_id', plantId)
      .order('created_at', { ascending: true }),

  add: (item) =>
    _sb.from('startup_actions').insert({
      id:         item.id,
      plant_id:   item.plant_id,
      line:       item.line,
      text:       item.text,
      owner:      item.owner || '',
      created_by: item.created_by || '',
    }),

  setDone: (id, done, user) =>
    _sb.from('startup_actions').update({
      completed_at: done ? new Date().toISOString() : null,
      completed_by: done ? (user || '') : '',
    }).eq('id', id),

  remove: (id) =>
    _sb.from('startup_actions').delete().eq('id', id),

  subscribe: (callback) =>
    _sb
      .channel('startup-actions-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'startup_actions' }, callback)
      .subscribe(),
};

// ── App Settings (settings.html) ──────────────────────────────────────────
// One row per plant; `settings` holds every plant-wide setting as JSON.
// Table: app_settings.sql. Device-only settings stay in localStorage.
window.NovusDB.appSettings = {
  get: (plantId) =>
    _sb.from('app_settings')
      .select('settings, updated_at, updated_by')
      .eq('plant_id', plantId)
      .maybeSingle(),

  save: (plantId, settings, updatedBy) =>
    _sb.from('app_settings').upsert({
      plant_id:   plantId,
      settings,
      updated_by: updatedBy || '',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'plant_id' }),
};

// ── Daily data entry (data-entry.html) ────────────────────────────────────
// One row per date + department (+ line or city). Table: daily_entries.
// Every change is copied to daily_entries_log by a database trigger.
window.NovusDB.entries = {
  /** All entries for one date ('YYYY-MM-DD') */
  forDate: (date) =>
    _sb.from('daily_entries').select('*').eq('entry_date', date),

  /** All entries on or after a date — the dashboard reads these */
  since: (date) =>
    _sb.from('daily_entries').select('entry_date, sheet, part, data')
      .gte('entry_date', date).order('entry_date', { ascending: true }).limit(5000),

  /** Latest entry for one department/part before a date (for "last value" hints) */
  previous: (sheet, part, date) =>
    _sb.from('daily_entries').select('entry_date, data')
      .eq('sheet', sheet).eq('part', part || '').lt('entry_date', date)
      .order('entry_date', { ascending: false }).limit(1).maybeSingle(),

  save: (date, sheet, part, data, enteredBy) =>
    _sb.from('daily_entries').upsert({
      id:         date + '|' + sheet + '|' + (part || ''),
      entry_date: date,
      sheet,
      part:       part || '',
      data,
      entered_by: enteredBy || '',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'id' }),

  /** Recent changes for one department */
  history: (sheet, limit) =>
    _sb.from('daily_entries_log').select('*')
      .eq('sheet', sheet).order('changed_at', { ascending: false }).limit(limit || 15),
};

// ── Sign-in (Supabase Auth) ───────────────────────────────────────────────
// Accounts are created in Supabase > Authentication > Users. Each account's
// role (owner / admin / viewer / pending / disabled) lives in the `profiles`
// table and is enforced by the
// database: a viewer's browser can't change data even if someone edits the page.
// The page keeps a small copy of { username, role } in sessionStorage
// ('novus1730_user') only to decide which buttons to show.
window.NovusAuth = {
  /** Sign in; on success returns { user: {username, plant, role, email} } */
  signIn: async (email, password) => {
    const { data, error } = await _sb.auth.signInWithPassword({ email, password });
    if (error) return { error };
    return NovusAuth.cacheProfile(data.user);
  },

  /** Read the signed-in person's profile and keep a copy for the page */
  cacheProfile: async (authUser) => {
    const { data: p, error } = await _sb.from('profiles')
      .select('username, role, email').eq('id', authUser.id).maybeSingle();
    if (error) return { error };
    const user = {
      username:  (p && p.username) || (authUser.email || '').split('@')[0],
      email:     authUser.email || '',
      role:      (p && p.role) || 'viewer',
      plant:     '1730',
      loginTime: new Date().toISOString(),
    };
    try { sessionStorage.setItem('novus1730_user', JSON.stringify(user)); } catch (_) {}
    return { user };
  },

  /** The current Supabase session, or null */
  session: async () => {
    const { data } = await _sb.auth.getSession();
    return data ? data.session : null;
  },

  signOut: () => _sb.auth.signOut(),

  /** Request access: creates the account as 'pending' until the owner approves it */
  signUp: (fullName, email, password) =>
    _sb.auth.signUp({ email, password, options: { data: { full_name: fullName } } }),

  /** Which email domain may request access ('' = any). Readable before sign-in. */
  signupDomain: () => _sb.rpc('signup_domain'),

  /** Change your own password (while signed in) */
  setPassword: (password) => _sb.auth.updateUser({ password }),

  onChange: (callback) => _sb.auth.onAuthStateChange(callback),
};

// ── Users (Settings > Users — the owner manages accounts) ─────────────────
// The database checks every one of these: only the owner can change roles,
// reset passwords, remove accounts or hand over ownership.
window.NovusDB.users = {
  list: () =>
    _sb.from('profiles').select('id, email, username, role, created_at').order('created_at'),
  pendingCount: () =>
    _sb.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'pending'),
  me: (id) =>
    _sb.from('profiles').select('id, email, username, role').eq('id', id).maybeSingle(),
  update: (id, fields) =>
    _sb.from('profiles').update(fields).eq('id', id),
  setPassword: (id, password) =>
    _sb.rpc('admin_set_password', { target: id, new_password: password }),
  remove: (id) =>
    _sb.rpc('admin_delete_user', { target: id }),
  transferOwnership: (id) =>
    _sb.rpc('transfer_ownership', { target: id }),
  setSignupDomain: (domain) =>
    _sb.rpc('set_signup_domain', { domain }),
  ownerContact: () => _sb.rpc('owner_contact'),
};

// ── L2L numbers (written by the GitHub Action, read by the dashboard) ─────
window.NovusDB.l2l = {
  since: (date) =>
    _sb.from('l2l_data').select('entry_date, line, oee, downtime, code_red, code_yellow')
      .gte('entry_date', date).order('entry_date').limit(5000),
};

// ── Metric settings for the Data Entry page (table metric_defs) ───────────
// Rows add a metric or change a built-in one (label, target, hidden).
window.NovusDB.metrics = {
  list: () =>
    _sb.from('metric_defs').select('*').order('sheet').order('sort'),
  save: (def) =>
    _sb.from('metric_defs').upsert({ ...def, id: def.sheet + '|' + def.key, updated_at: new Date().toISOString() },
                                   { onConflict: 'id' }),
};

// Remove one saved day for a department/line (used by Undo on the Data Entry page)
window.NovusDB.entries.remove = (date, sheet, part) =>
  _sb.from('daily_entries').delete().eq('id', date + '|' + sheet + '|' + (part || ''));

// ── Safety net: never let a failed save pass silently ─────────────────────
// Supabase reports a refused or failed write as { error }, not by throwing,
// so a page that forgot to check would still say "saved". Every write method
// above (add, update, delete, save, …) is wrapped: on an error it shows a red
// "Not saved" message. The result is returned unchanged, so pages that check
// { error } themselves keep working. Pages with their own error messages set
// window.NOVUS_OWN_ERRORS = true to avoid a second message.
(function () {
  const WRITE = /^(add|update|delete|remove|save|set|upsert|transfer)/i;
  function report(err) {
    if (window.NOVUS_OWN_ERRORS) return;
    const msg = 'Not saved: ' + ((err && err.message) || 'the database refused the change') + '. Check your connection and try again.';
    if (window.NovusCore && NovusCore.Toast && NovusCore.Toast.error) NovusCore.Toast.error(msg);
    else console.error(msg);
  }
  Object.keys(window.NovusDB).forEach(group => {
    const g = window.NovusDB[group];
    if (!g || typeof g !== 'object') return;
    Object.keys(g).forEach(name => {
      const fn = g[name];
      if (typeof fn !== 'function' || !WRITE.test(name)) return;
      g[name] = function () {
        let res;
        try { res = fn.apply(this, arguments); } catch (e) { report(e); throw e; }
        return Promise.resolve(res).then(r => { if (r && r.error) report(r.error); return r; },
                                         e => { report(e); throw e; });
      };
    });
  });
})();
