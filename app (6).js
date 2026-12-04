// Settings: name, theme, install, backup and restore, clearing data.
(function () {
  function syncPanel() {
    const box = UI.el('div', { class: 'panel' });
    let mode = 'login';
    const draw = () => {
      if (box.dataset.ready && !box.isConnected) { window.removeEventListener('nexora-sync-status', draw); return; }
      if (box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      box.innerHTML = '';
      box.appendChild(UI.el('h2', { text: 'Account & sync' }));
      if (!Sync.enabled) {
        box.appendChild(UI.el('p', { class: 'muted small', text: 'Sync is not set up yet. Add your Cloudflare Worker URL in js/config.js.' }));
        return;
      }
      const me = Sync.user();
      if (me) {
        box.append(
          UI.el('p', { class: 'small', text: 'Logged in as ' + me.email }),
          UI.el('p', { class: 'muted small', text: Sync.status() }),
          UI.el('div', { class: 'btn-row' }, [
            UI.el('button', { class: 'btn primary', onclick: () => Sync.sync() }, 'Sync now'),
            UI.el('button', { class: 'btn danger', onclick: async () => {
              if (!confirm('Log out on this device? All Nexora data will be removed from this device. Your data stays in your account. Save a backup first if you want a copy.')) return;
              await Sync.logout();
              location.reload();
            } }, 'Log out')
          ])
        );
        return;
      }
      const email = UI.el('input', { type: 'email', placeholder: 'Email', autocomplete: 'email' });
      const password = UI.el('input', { type: 'password', placeholder: 'Password (at least 8 characters)', autocomplete: mode === 'login' ? 'current-password' : 'new-password' });
      const msg = UI.el('p', { class: 'notice' });
      const submit = UI.el('button', { class: 'btn primary', onclick: async () => {
        msg.textContent = 'Please wait...';
        try {
          if (mode === 'login') await Sync.login(email.value.trim(), password.value);
          else await Sync.signup(email.value.trim(), password.value);
          draw();
        } catch (e) { msg.textContent = e.message; }
      } }, mode === 'login' ? 'Log in' : 'Create account');
      box.append(
        UI.el('div', { class: 'seg' }, [
          UI.el('button', { class: mode === 'login' ? 'on' : '', onclick: () => { mode = 'login'; draw(); } }, 'Log in'),
          UI.el('button', { class: mode === 'signup' ? 'on' : '', onclick: () => { mode = 'signup'; draw(); } }, 'Create account')
        ]),
        UI.el('div', { class: 'form', style: 'margin-top:14px' }, [email, password, submit, msg]),
        UI.el('p', { class: 'muted small', text: 'Your data is saved to your account. Log in on any device to see it there. If you already have data on this device, create the account here and it will be uploaded.' })
      );
    };
    draw();
    box.dataset.ready = '1';
    window.addEventListener('nexora-sync-status', draw);
    return box;
  }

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
      if (!confirm('Delete ALL Nexora data? If sync is on, it is deleted from your other devices too. Save a backup first.')) return;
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
      syncPanel(),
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
