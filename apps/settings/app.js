// Settings: name, theme, install, backup and restore, clearing data.
(function () {
  function mount(el) {
    const s = Store.get('settings', {}) || {};
    const name = UI.el('input', { value: s.name || '', placeholder: 'Your name (shown on Home)' });
    const theme = UI.el('select', {}, [
      UI.el('option', { value: 'light', text: 'Light' }),
      UI.el('option', { value: 'dark', text: 'Dark' }),
      UI.el('option', { value: 'system', text: 'Match this device' })
    ]);
    theme.value = s.theme || 'light';
    const saved = UI.el('p', { class: 'notice' });

    function save() {
      Store.set('settings', { ...(Store.get('settings', {}) || {}), name: name.value.trim(), theme: theme.value });
      UI.applyTheme(theme.value);
      saved.textContent = 'Settings saved.';
    }

    function clearAll() {
      if (!confirm('Delete ALL Nexora data on this device? Save a backup first.')) return;
      if (!confirm('Are you sure? This cannot be undone.')) return;
      Store.allKeys().forEach((k) => Store.remove(k));
      UI.applyTheme('light');
      theme.value = 'light';
      name.value = '';
      saved.textContent = 'All data deleted.';
    }

    const installNote = UI.el('p', { class: 'muted small' });
    const installBtn = UI.el('button', { class: 'btn primary', onclick: async () => {
      const e = window.__install;
      if (!e) return;
      e.prompt();
      await e.userChoice;
      window.__install = null;
      drawInstall();
    } }, 'Install Nexora');
    function drawInstall() {
      const installed = window.matchMedia('(display-mode: standalone)').matches;
      installBtn.classList.toggle('hidden', installed || !window.__install);
      installNote.textContent = installed
        ? 'Nexora is installed on this device.'
        : window.__install
          ? 'Install for a full-screen app that works offline.'
          : 'On Android, open the Chrome menu and choose Install app. On a PC, use the install icon in the address bar.';
    }
    window.addEventListener('nexora-install-ready', drawInstall);
    drawInstall();

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Profile & appearance' }),
        UI.el('div', { class: 'form' }, [
          UI.el('label', { class: 'small muted' }, ['Name', name]),
          UI.el('label', { class: 'small muted' }, ['Theme', theme]),
          UI.el('button', { class: 'btn primary', onclick: save }, 'Save settings'),
          saved
        ])
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Install on this device' }), UI.el('div', { class: 'form' }, [installNote, installBtn])]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Backup & restore' }), renderBackup()]),
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Danger zone' }),
        UI.el('p', { class: 'muted small', text: 'Removes every page’s data from this device.' }),
        UI.el('button', { class: 'btn danger', onclick: clearAll }, 'Delete all data')
      ])
    );
    return () => window.removeEventListener('nexora-install-ready', drawInstall);
  }

  registerApp({ id: 'settings', name: 'Settings', group: 'Settings', icon: 'settings', mount });
})();
