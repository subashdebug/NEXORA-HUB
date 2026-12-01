// The shell: sidebar, page switching, theme, online/offline status.
(function () {
  const sidebar = document.getElementById('sidebar');
  const titleEl = document.getElementById('title');
  const view = document.getElementById('view');
  const statusEl = document.getElementById('status');
  const menuBtn = document.getElementById('menuBtn');
  let cleanup = null;

  UI.applyTheme((Store.get('settings', {}) || {}).theme);

  function updateStatus() {
    const online = navigator.onLine;
    statusEl.textContent = online ? 'Online' : 'Offline';
    statusEl.className = 'status ' + (online ? 'online' : 'offline');
  }
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  updateStatus();

  function buildSidebar() {
    sidebar.innerHTML = '';
    sidebar.appendChild(UI.el('div', { class: 'brand', text: 'My Hub' }));
    GROUP_ORDER.forEach((group) => {
      const items = APPS.filter((a) => a.group === group);
      if (!items.length) return;
      const section = UI.el('div', { class: 'nav-group' }, [UI.el('div', { class: 'nav-title', text: group })]);
      items.forEach((app) => {
        section.appendChild(UI.el('a', {
          class: 'nav-link',
          href: '#/' + app.id,
          'data-id': app.id,
          onclick: () => sidebar.classList.remove('open')
        }, [
          app.icon ? UI.el('i', { class: 'ti ' + app.icon, 'aria-hidden': 'true' }) : null,
          UI.el('span', { text: app.name })
        ]));
      });
      sidebar.appendChild(section);
    });
  }

  function currentId() {
    const id = location.hash.replace(/^#\/?/, '');
    return APPS.some((a) => a.id === id) ? id : 'dashboard';
  }

  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    const id = currentId();
    const app = APPS.find((a) => a.id === id);
    titleEl.textContent = app.name;
    sidebar.querySelectorAll('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.id === id);
    });
    view.innerHTML = '';
    const result = app.mount(view);
    cleanup = typeof result === 'function' ? result : null;
    window.scrollTo(0, 0);
  }

  menuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  window.addEventListener('hashchange', route);
  buildSidebar();
  route();
})();
