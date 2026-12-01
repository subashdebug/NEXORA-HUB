// Settings: your name, theme, backup and restore, and clearing data.
(function () {
  function mount(el) {
    const s = Store.get('settings', {}) || {};
    const name = UI.el('input', { value: s.name || '', placeholder: 'Your name (shown on the dashboard)' });
    const theme = UI.el('select', {}, [
      UI.el('option', { value: 'dark', text: 'Dark' }),
      UI.el('option', { value: 'light', text: 'Light' })
    ]);
    theme.value = s.theme || 'dark';
    const saved = UI.el('p', { class: 'notice' });

    function save() {
      Store.set('settings', { name: name.value.trim(), theme: theme.value });
      UI.applyTheme(theme.value);
      saved.textContent = 'Settings saved.';
    }

    function clearAll() {
      if (!confirm('Delete ALL My Hub data on this device? Save a backup first.')) return;
      if (!confirm('Are you sure? This cannot be undone.')) return;
      Store.allKeys().forEach((k) => Store.remove(k));
      UI.applyTheme('dark');
      theme.value = 'dark';
      name.value = '';
      saved.textContent = 'All data deleted.';
    }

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
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Backup & restore' }), renderBackup()]),
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Danger zone' }),
        UI.el('p', { class: 'muted small', text: 'Removes every page’s data from this device.' }),
        UI.el('button', { class: 'btn danger', onclick: clearAll }, 'Delete all data')
      ])
    );
  }

  registerApp({ id: 'settings', name: 'Settings', group: 'Settings', icon: 'ti-settings', mount });
})();
