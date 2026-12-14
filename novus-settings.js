/**
 * novus-settings.js — Novus Foods Ops Hub
 * ========================================
 * Admin settings for every page. Load it on each page AFTER
 * supabase-config.js and novus-core.js:
 *
 *   <script src="novus-settings.js"></script>
 *
 * Two kinds of settings:
 *   PLANT settings  — shared by everyone at a plant. Saved in the Supabase
 *                     table `app_settings` (run app_settings.sql once), and
 *                     cached in this browser so pages load instantly.
 *   DEVICE settings — only for this browser (theme, text size, kiosk mode…).
 *                     Saved in localStorage.
 *
 * Pages read a value with  NovusSettings.get('oeeGreen')
 * The admin page is settings.html.
 */

window.NovusSettings = (function () {

  // ── Every setting and its default value ───────────────────────────────────
  // Changing a default here changes it for every plant that hasn't saved
  // its own value.
  const PLANT_DEFAULTS = {
    // Appearance
    accentColor:      '#1d4ed8',   // buttons, active tab, links
    cornerRadius:     12,          // px, cards and panels
    density:          'comfortable', // compact | comfortable | spacious
    // Navigation
    navTabs: [
      { href: 'dds-announcements.html',    label: 'Announcements',  visible: true  },
      { href: 'dds-dashboard.html',        label: 'Dashboard',      visible: true  },
      { href: 'data-entry.html',           label: 'Data Entry',     visible: true  },
      { href: 'weekly-kpis.html',          label: 'Weekly KPIs',    visible: true  },
      { href: 'play-call.html',            label: 'Play Call',      visible: true  },
      { href: 'needs-action.html',         label: 'Needs Action',   visible: false },
      { href: 'weekly-staff-meeting.html', label: 'Staff Meeting',  visible: false },
      { href: 'lean-initiatives.html',     label: 'Lean Initiatives', visible: false },
    ],
    landingPage:      'hub.html',  // first page after login
    mobileMenu:       true,        // menu button when the tabs don't fit (≤1024 px)
    hiddenMenuItems:  [],          // ··· menu items to hide: 'needsAction','rules','coreValues','help','maintenance'
    // Dashboard
    hiddenPanels:     [],          // dashboard panel ids to hide, e.g. 'panel-sap'
    oeeGreen:         65,          // % — plant OEE at or above this (and 0 Code Reds) = Green
    oeeAmber:         55,          // % — plant OEE below this = Red
    codeRedAmberMax:  1,           // Code Reds allowed before the status turns Red
    countZeroOeeLines: true,       // include lines at 0% OEE in the plant average
    freshHours:       24,          // data newer than this = "fresh"
    staleHours:       48,          // data older than this = "stale data"
    autoRefreshOn:    false,       // start auto-refresh when the dashboard opens
    autoRefreshMins:  15,          // 5 | 10 | 15 | 30
    // Plant-wide banner shown at the top of every page
    bannerText:       '',
    bannerColor:      'amber',     // blue | amber | red | green
    // People list offered when typing an owner (Needs Action)
    people:           [],
    // Security
    idleLogoutMins:   0,           // 0 = off
  };

  const DEVICE_DEFAULTS = {
    theme:            'light',     // light | dark | auto
    textScale:        100,         // % of normal text size
    reduceMotion:     false,
    highContrast:     false,
    lockLayout:       false,       // stop dragging/resizing dashboard panels
    kiosk:            false,       // hide the header; for floor TVs
    kioskPages:       ['dds-announcements.html', 'dds-dashboard.html'],
    kioskSeconds:     60,          // seconds on each page before moving on (0 = don't rotate)
  };

  const MENU_ITEMS = {
    needsAction: 'showNeedsAction',
    rules:       'showRules',
    coreValues:  'showCoreValues',
    help:        'showHelp',
    maintenance: 'showMaintenance',
  };

  const DEVICE_KEY = 'novus_settings_device';

  // ── Small helpers ─────────────────────────────────────────────────────────
  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (_) { return {}; }
  }
  function writeJSON(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (_) {}
  }
  function copy(obj) { return JSON.parse(JSON.stringify(obj)); }

  function plantId() {
    if (window.ACTIVE_PLANT && window.ACTIVE_PLANT.id) return window.ACTIVE_PLANT.id;
    const fromUrl = new URLSearchParams(location.search).get('plant');
    if (fromUrl) return fromUrl;
    try { return localStorage.getItem('novus_active_plant') || '1730'; } catch (_) { return '1730'; }
  }
  function plantKey() { return 'novus_settings_plant_' + plantId(); }

  function currentPage() {
    const name = location.pathname.split('/').pop();
    return name || 'index.html';
  }

  // ── Current values ────────────────────────────────────────────────────────
  // A tab list saved before a new page existed won't have that page in it:
  // add any missing pages to the end, hidden.
  function addMissingTabs(p) {
    const have = (p.navTabs || []).map(t => t.href);
    PLANT_DEFAULTS.navTabs.forEach(t => { if (!have.includes(t.href)) p.navTabs.push(Object.assign({}, t, { visible: false })); });
    return p;
  }

  let plant  = addMissingTabs(Object.assign(copy(PLANT_DEFAULTS),  readJSON(plantKey())));
  let device = Object.assign(copy(DEVICE_DEFAULTS), readJSON(DEVICE_KEY));
  const listeners = [];

  function all() { return Object.assign({}, plant, device); }
  function get(key) { return all()[key]; }

  // ── Loading plant settings from Supabase ──────────────────────────────────
  async function loadFromServer() {
    if (!window.NovusDB || !window.NovusDB.appSettings) return;
    try {
      const { data, error } = await window.NovusDB.appSettings.get(plantId());
      if (error || !data || !data.settings) return;
      plant = addMissingTabs(Object.assign(copy(PLANT_DEFAULTS), data.settings));
      writeJSON(plantKey(), data.settings);
      apply();
    } catch (e) {
      console.warn('[NovusSettings] could not load plant settings:', e);
    }
  }

  // ── Saving ────────────────────────────────────────────────────────────────
  // values: one object with any mix of plant and device keys.
  async function save(values) {
    const newPlant = {}, newDevice = {};
    Object.keys(PLANT_DEFAULTS).forEach(k => { if (k in values) newPlant[k] = values[k]; });
    Object.keys(DEVICE_DEFAULTS).forEach(k => { if (k in values) newDevice[k] = values[k]; });

    device = Object.assign(copy(DEVICE_DEFAULTS), device, newDevice);
    writeJSON(DEVICE_KEY, device);

    plant = Object.assign(copy(PLANT_DEFAULTS), plant, newPlant);
    writeJSON(plantKey(), plant);
    apply();

    if (!window.NovusDB || !window.NovusDB.appSettings) {
      return { ok: false, error: 'Supabase not loaded — saved in this browser only.' };
    }
    const user = (window.NovusCore && NovusCore.getUser()) || {};
    const { error } = await window.NovusDB.appSettings.save(plantId(), plant, user.username || '');
    if (error) return { ok: false, error: error.message || String(error) };
    return { ok: true };
  }

  // Show values on the page without saving them (used by settings.html
  // for live preview). A page reload brings back the saved values.
  function preview(values) {
    Object.keys(PLANT_DEFAULTS).forEach(k => { if (k in values) plant[k] = values[k]; });
    Object.keys(DEVICE_DEFAULTS).forEach(k => { if (k in values) device[k] = values[k]; });
    apply();
  }

  function resetDevice() {
    device = copy(DEVICE_DEFAULTS);
    writeJSON(DEVICE_KEY, device);
    apply();
  }

  // ── Applying settings to the page ─────────────────────────────────────────
  function apply() {
    const s = all();
    const root = document.documentElement;

    // Theme, text size, motion, contrast, kiosk
    let theme = s.theme;
    if (theme === 'auto') {
      theme = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    root.dataset.theme = theme;
    root.style.fontSize = (Number(s.textScale) || 100) + '%';
    root.classList.toggle('ns-reduce-motion', !!s.reduceMotion);
    root.classList.toggle('ns-high-contrast', !!s.highContrast);
    root.classList.toggle('ns-kiosk', !!s.kiosk || new URLSearchParams(location.search).get('kiosk') === '1');
    root.dataset.density = s.density;

    // Accent colour and corners
    root.style.setProperty('--green',   s.accentColor);
    root.style.setProperty('--green-d', s.accentColor);
    root.style.setProperty('--ns-radius', (Number(s.cornerRadius) || 0) + 'px');

    // Page-specific CSS built from settings (hidden panels, hidden menu items)
    let css = '';
    (s.hiddenPanels || []).forEach(id => { css += '#' + id + '{display:none!important}'; });
    (s.hiddenMenuItems || []).forEach(item => {
      const fn = MENU_ITEMS[item];
      if (fn) css += '.sd-item[onclick*="' + fn + '"]{display:none!important}';
    });
    let tag = document.getElementById('ns-dynamic-css');
    if (!tag) {
      tag = document.createElement('style');
      tag.id = 'ns-dynamic-css';
      document.head.appendChild(tag);
    }
    tag.textContent = css;

    if (document.body) {
      document.querySelectorAll('img.cmd-logo').forEach(img => {
        img.src = theme === 'dark' ? 'novus-logo-white.png' : 'novus-logo.png';
      });
      buildNav(s);
      buildBanner(s);
      addSettingsLink();
      addPeopleList(s);
    }
    listeners.forEach(fn => { try { fn(s); } catch (_) {} });
  }

  // Rebuild the header tabs from the navTabs setting
  function buildNav(s) {
    const nav = document.querySelector('.cmd-nav');
    if (!nav) return;
    const here = currentPage();
    const plantParam = new URLSearchParams(location.search).get('plant');
    nav.innerHTML = '';
    (s.navTabs || []).filter(t => t.visible).forEach(t => {
      const a = document.createElement('a');
      a.className = 'cmd-tab' + (t.href === here ? ' active' : '');
      a.href = t.href + (plantParam ? '?plant=' + encodeURIComponent(plantParam) : '');
      a.textContent = t.label;
      nav.appendChild(a);
    });

    // Menu button for small screens, where the CSS hides .cmd-nav
    let btn = document.getElementById('ns-menu-btn');
    if (!s.mobileMenu) { if (btn) btn.remove(); return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'ns-menu-btn';
      btn.className = 'btn-cmd-icon';
      btn.title = 'Pages';
      btn.setAttribute('aria-label', 'Pages');
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
      btn.onclick = function (e) {
        e.stopPropagation();
        document.getElementById('ns-menu-panel').classList.toggle('open');
      };
      nav.parentNode.insertBefore(btn, nav);
      const panel = document.createElement('div');
      panel.id = 'ns-menu-panel';
      document.body.appendChild(panel);
      document.addEventListener('click', () => panel.classList.remove('open'));
    }
    const panel = document.getElementById('ns-menu-panel');
    panel.innerHTML = '';
    nav.querySelectorAll('a').forEach(a => panel.appendChild(a.cloneNode(true)));
  }

  // Plant-wide message bar
  function buildBanner(s) {
    let bar = document.getElementById('ns-banner');
    if (!s.bannerText) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ns-banner';
      document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.className = 'ns-banner ns-banner-' + s.bannerColor;
    bar.textContent = s.bannerText;   // textContent: typed text can never run as code
  }

  // ··· menu additions (or the Hub's top bar):
  //   My account — everyone          Settings — admins
  //   Users (N waiting) — the owner, plus a one-time reminder when people wait
  const GEAR = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  const PERSON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  const PEOPLE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';

  function addSettingsLink() {
    if (!window.NovusCore || document.getElementById('ns-account-link')) return;
    const BOOK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
    const links = [{ id: 'ns-help-link', href: 'help.html', icon: BOOK, text: 'How to use' },
                   { id: 'ns-account-link', href: 'account.html', icon: PERSON, text: 'My account' }];
    if (NovusCore.isAdmin()) links.push({ id: 'ns-settings-link', href: 'settings.html', icon: GEAR, text: 'Settings' });
    if (NovusCore.isOwner()) links.push({ id: 'ns-users-link', href: 'settings.html#sec-users', icon: PEOPLE, text: 'Users' });

    const dd = document.getElementById('more-dropdown');
    const topbar = document.querySelector('.hub-topbar');
    links.forEach(l => {
      if (('/' + l.href).endsWith('/' + currentPage()) ) return;   // not a link to this page
      const a = document.createElement('a');
      a.id = l.id; a.href = l.href;
      if (dd) {
        a.className = 'sd-item';
        a.innerHTML = l.icon + ' <span>' + l.text + '</span>';
        const session = dd.querySelector('.sd-item-danger');
        const divider = session && session.previousElementSibling ? session.previousElementSibling.previousElementSibling : null;
        dd.insertBefore(a, divider || session || null);
      } else if (topbar) {
        a.className = 'ns-hub-settings';
        a.textContent = l.text;
        topbar.appendChild(a);
      }
    });
    if (NovusCore.isOwner()) showWaiting();
    firstVisitTip();
  }

  // One time per browser: point new people to the tutorial.
  function firstVisitTip() {
    try {
      if (localStorage.getItem('novus_seen_help') || currentPage() === 'help.html') { localStorage.setItem('novus_seen_help', '1'); return; }
      localStorage.setItem('novus_seen_help', '1');
    } catch (_) { return; }
    if (NovusCore.Toast) NovusCore.Toast.info('New here? Open ··· → How to use for a one-minute guide.', 8000);
  }

  // Owner: how many people are waiting for approval?
  async function showWaiting() {
    if (!window.NovusDB || !NovusDB.users) return;
    try {
      const { count } = await NovusDB.users.pendingCount();
      if (!count) return;
      const link = document.getElementById('ns-users-link');
      if (link) {
        const badge = document.createElement('span');
        badge.className = 'ns-badge';
        badge.textContent = count + ' waiting';
        link.appendChild(badge);
      }
      if (!sessionStorage.getItem('ns_waiting_shown') && NovusCore.Toast) {
        sessionStorage.setItem('ns_waiting_shown', '1');
        NovusCore.Toast.info(count + (count === 1 ? ' person is' : ' people are') + ' waiting for access — ··· → Users');
      }
    } catch (_) {}
  }

  // Suggest names from the people list when typing an owner
  function addPeopleList(s) {
    let list = document.getElementById('ns-people');
    if (!list) {
      list = document.createElement('datalist');
      list.id = 'ns-people';
      document.body.appendChild(list);
    }
    list.innerHTML = '';
    (s.people || []).forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      list.appendChild(opt);
    });
    ['new-owner', 'na-new-owner'].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.setAttribute('list', 'ns-people');
    });
  }

  // ── Kiosk page rotation ───────────────────────────────────────────────────
  function startKioskRotation() {
    const s = all();
    const kioskOn = s.kiosk || new URLSearchParams(location.search).get('kiosk') === '1';
    const secs = Number(s.kioskSeconds) || 0;
    const pages = s.kioskPages || [];
    if (!kioskOn || secs <= 0 || pages.length < 2) return;
    const i = pages.indexOf(currentPage());
    if (i === -1) return;
    const next = pages[(i + 1) % pages.length];
    setTimeout(() => { location.href = next + location.search; }, secs * 1000);
  }

  // ── Log out after a period with no activity ───────────────────────────────
  function startIdleLogout() {
    const mins = Number(get('idleLogoutMins')) || 0;
    if (mins <= 0 || get('kiosk') || currentPage() === 'index.html') return;
    let last = Date.now();
    ['mousemove', 'keydown', 'touchstart', 'scroll'].forEach(ev =>
      window.addEventListener(ev, () => { last = Date.now(); }, { passive: true }));
    setInterval(() => {
      if (Date.now() - last > mins * 60000 && window.NovusCore) NovusCore.logout();
    }, 30000);
  }

  // ── Styles the settings need on every page ────────────────────────────────
  function injectBaseCSS() {
    if (document.getElementById('ns-base-css')) return;
    const css = `
      .panel, .card, .hub-card { border-radius: var(--ns-radius, 12px); }
      html[data-density="compact"]  .panel-body { padding-top: 6px; padding-bottom: 6px; }
      html[data-density="spacious"] .panel-body { padding-top: 18px; padding-bottom: 18px; }
      html.ns-reduce-motion *, html.ns-reduce-motion *::before, html.ns-reduce-motion *::after {
        animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
      html.ns-high-contrast { --text-2: #000; --text-3: #1d1d1f; --text-4: #3d3d3f; --border: rgba(0,0,0,.35); --border-2: rgba(0,0,0,.5); }
      html.ns-kiosk .cmd-header, html.ns-kiosk .hub-topbar { display: none !important; }
      html[data-theme="dark"] {
        --bg: #0f1115; --surface: #171a21; --surface-2: #1d2129; --surface-3: #252a34;
        --border: rgba(255,255,255,.10); --border-2: rgba(255,255,255,.18);
        --text-1: #f2f3f5; --text-2: #d3d6dc; --text-3: #9aa1ad; --text-4: #6b7280;
        color-scheme: dark; }
      html[data-theme="dark"] body { background: var(--bg); color: var(--text-1); }
      html[data-theme="dark"] .plant-status-bar[data-status="green"] { background:#0f2a1a; }
      html[data-theme="dark"] .plant-status-bar[data-status="amber"] { background:#2a2110; }
      html[data-theme="dark"] .plant-status-bar[data-status="red"]   { background:#2a1212; }
      html[data-theme="dark"] [data-status="green"] .psb-status-text { color:#93c5fd; }
      html[data-theme="dark"] [data-status="amber"] .psb-status-text { color:#fcd34d; }
      html[data-theme="dark"] [data-status="red"]   .psb-status-text { color:#fca5a5; }
      html[data-theme="dark"] .cmd-header { background: rgba(23,26,33,.92); border-bottom-color: var(--border); }
      html[data-theme="dark"] .cmd-tab.active { background: var(--surface-3); color: #fff; }
      html[data-theme="dark"] .panel-header { background: var(--surface-2) !important; }
      html[data-theme="dark"] .tf-yesterday { background: linear-gradient(135deg,#2a2f3a,#1d2129); }
      .ns-banner { padding: 8px 20px; font-size: .85rem; font-weight: 700; text-align: center; }
      .ns-banner-blue  { background: #dbeafe; color: #1e3a8a; }
      .ns-banner-amber { background: #fef3c7; color: #78350f; }
      .ns-banner-red   { background: #fee2e2; color: #7f1d1d; }
      .ns-banner-green { background: #dcfce7; color: #14532d; }
      #ns-menu-btn { display: none; margin-right: 6px; }
      #ns-menu-panel { display: none; position: fixed; top: 56px; left: 12px; z-index: 9998; min-width: 200px;
        background: var(--surface); border: 1px solid var(--border-2); border-radius: 12px; padding: 6px;
        box-shadow: 0 8px 30px rgba(0,0,0,.18); }
      #ns-menu-panel.open { display: block; }
      #ns-menu-panel a { display: block; padding: 12px 14px; border-radius: 8px; color: var(--text-1);
        text-decoration: none; font-weight: 600; font-size: .95rem; }
      #ns-menu-panel a.active { background: var(--green-xll); color: var(--green); }
      @media (max-width: 1024px) { #ns-menu-btn { display: inline-flex; } }
      .ns-badge { margin-left: 8px; font-size: .68rem; font-weight: 800; color: #fff; background: #dc2626; border-radius: 10px; padding: 1px 7px; }
      .ns-hub-settings { margin-left: 12px; font-size: .8rem; font-weight: 700; color: var(--text-3); text-decoration: none; }
    `;
    const tag = document.createElement('style');
    tag.id = 'ns-base-css';
    tag.textContent = css;
    document.head.appendChild(tag);
  }

  // ── Start-up ──────────────────────────────────────────────────────────────
  injectBaseCSS();
  apply();   // as early as possible, from the cached copy, so there's no flash
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    loadFromServer();
    startKioskRotation();
    startIdleLogout();
  });
  if (window.matchMedia) {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (get('theme') === 'auto') apply(); });
  }

  return {
    get, all, save, preview, apply, resetDevice, loadFromServer,
    onChange: fn => listeners.push(fn),
    PLANT_DEFAULTS: copy(PLANT_DEFAULTS),
    DEVICE_DEFAULTS: copy(DEVICE_DEFAULTS),
    plantId,
  };

}());
