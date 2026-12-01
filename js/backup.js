// Backup & Restore. Used by the Settings page.
function renderBackup() {
  const msg = UI.el('p', { class: 'notice' });

  const exportBtn = UI.el('button', { class: 'btn primary', onclick: () => {
    const data = {};
    Store.allKeys().forEach((k) => { data[k] = Store.get(k, null); });
    const payload = { app: 'nexora', version: 2, exportedAt: new Date().toISOString(), data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = UI.el('a', { href: url, download: 'nexora-backup-' + UI.dateKey(new Date()) + '.json' });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    msg.textContent = 'Backup saved to your downloads.';
  } }, 'Save backup file');

  const fileInput = UI.el('input', { type: 'file', accept: '.json,application/json', onchange: (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(reader.result);
        if ((payload.app !== 'nexora' && payload.app !== 'my-hub') || typeof payload.data !== 'object') {
          throw new Error('This is not a Nexora backup file.');
        }
        if (!confirm('Restore this backup? Matching data on this device will be replaced.')) {
          msg.textContent = 'Restore cancelled.';
          return;
        }
        Object.keys(payload.data).forEach((k) => Store.set(k, payload.data[k]));
        msg.textContent = 'Restored. Open each page to see your data.';
      } catch (err) {
        msg.textContent = 'Could not restore: ' + err.message;
      }
    };
    reader.readAsText(file);
  } });

  return UI.el('div', { class: 'form' }, [
    UI.el('p', { class: 'muted small', text: 'Save all data from every page into one file. Keep it somewhere safe.' }),
    exportBtn,
    UI.el('p', { class: 'muted small', text: 'Restoring overwrites matching data on this device.' }),
    fileInput,
    msg
  ]);
}
