// The shell: sidebar (desktop), bottom tabs and "All pages" sheet (phone), theme, install, online status.
(function () {
  const sidebar = document.getElementById('sidebar');
  const tabs = document.getElementById('tabs');
  const sheet = document.getElementById('sheet');
  const titleEl = document.getElementById('title');
  const view = document.getElementById('view');
  const statusEl = document.getElementById('status');
  const themeBtn = document.getElementById('themeBtn');
  const TAB_IDS = ['dashboard', 'lead-tracker', 'sales-log', 'focus-timer'];
  const TAB_LABELS = { 'dashboard': 'Home', 'lead-tracker': 'Leads', 'sales-log': 'Money', 'focus-timer': 'Focus' };
  let cleanup = null;

  const settings = () => Store.get('settings', {}) || {};
  UI.applyTheme(settings().theme);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => UI.applyTheme(settings().theme));

  function drawThemeBtn() {
    themeBtn.innerHTML = '';
    themeBtn.appendChild(UI.icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'));
  }
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    Store.set('settings', { ...settings(), theme: next });
    UI.applyTheme(next);
    drawThemeBtn();
  });
  drawThemeBtn();

  function updateStatus() {
    const online = navigator.onLine;
    statusEl.textContent = online ? 'Online' : 'Offline';
    statusEl.className = 'status ' + (online ? 'online' : 'offline');
  }
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  updateStatus();

  // Android / Chrome install prompt, used by Settings
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__install = e;
    window.dispatchEvent(new Event('nexora-install-ready'));
  });

  function link(app, cls, label) {
    return UI.el('a', { class: cls, href: '#/' + app.id, 'data-id': app.id }, [UI.icon(app.icon), UI.el('span', { text: label || app.name })]);
  }

  function buildSidebar() {
    sidebar.innerHTML = '';
    sidebar.appendChild(UI.el('div', { class: 'brand' }, [UI.el('span', { class: 'mark', text: 'N' }), 'Nexora']));
    GROUP_ORDER.forEach((group) => {
      const items = APPS.filter((a) => a.group === group);
      if (!items.length) return;
      const section = UI.el('div', { class: 'nav-group' }, [UI.el('div', { class: 'nav-title', text: group })]);
      items.forEach((app) => section.appendChild(link(app, 'nav-link')));
      sidebar.appendChild(section);
    });
  }

  function buildTabs() {
    tabs.innerHTML = '';
    TAB_IDS.forEach((id) => {
      const app = APPS.find((a) => a.id === id);
      if (app) tabs.appendChild(link(app, 'tab', TAB_LABELS[id]));
    });
    tabs.appendChild(UI.el('button', { class: 'tab', id: 'moreBtn', onclick: openSheet }, [UI.icon('more'), UI.el('span', { text: 'More' })]));
  }

  function buildSheet() {
    const panel = UI.el('div', { class: 'sheet-panel', role: 'dialog', 'aria-label': 'All pages' }, [UI.el('div', { class: 'handle' })]);
    GROUP_ORDER.forEach((group) => {
      const items = APPS.filter((a) => a.group === group);
      if (!items.length) return;
      panel.appendChild(UI.el('div', { class: 'nav-title', text: group }));
      const grid = UI.el('div', { class: 'sheet-grid' });
      items.forEach((app) => grid.appendChild(link(app, 'sheet-link')));
      panel.appendChild(grid);
    });
    sheet.innerHTML = '';
    sheet.append(UI.el('div', { class: 'sheet-bg', onclick: closeSheet }), panel);
  }

  function openSheet() { sheet.classList.remove('hidden'); }
  function closeSheet() { sheet.classList.add('hidden'); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  function currentId() {
    const id = location.hash.replace(/^#\/?/, '');
    return APPS.some((a) => a.id === id) ? id : 'dashboard';
  }

  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    closeSheet();
    const id = currentId();
    const app = APPS.find((a) => a.id === id);
    titleEl.textContent = app.name;
    document.title = app.name + ' · Nexora';
    document.querySelectorAll('.nav-link, .tab[data-id], .sheet-link').forEach((l) => {
      l.classList.toggle('active', l.dataset.id === id);
    });
    document.getElementById('moreBtn').classList.toggle('active', !TAB_IDS.includes(id));
    view.innerHTML = '';
    const result = app.mount(view);
    cleanup = typeof result === 'function' ? result : null;
    window.scrollTo(0, 0);
  }

  function startApp() {
    document.body.classList.remove('gated');
    window.addEventListener('nexora-synced', () => {
      UI.applyTheme(settings().theme);
      drawThemeBtn();
      const a = document.activeElement;
      if (currentId() === 'focus-timer' || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return;
      route();
    });
    window.addEventListener('hashchange', route);
    buildSidebar();
    buildTabs();
    buildSheet();
    route();
  }

  if (typeof Sync !== 'undefined' && Sync.enabled && !Sync.user()) Gate.show(startApp);
  else startApp();
})();
