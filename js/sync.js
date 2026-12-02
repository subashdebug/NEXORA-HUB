// Cloud sync (Cloudflare Worker + D1). Local-first: the app works offline, changes upload when online.
// Conflict rule: per page-data key, the most recent change wins.
const Sync = (function () {
  const C = window.NEXORA_CONFIG || {};
  const P = 'myhub:', L = 'nexsync:';
  const base = (C.url || '').replace(/\/+$/, '');
  const enabled = !!base;
  const get = (k, d) => { try { const r = localStorage.getItem(L + k); return r === null ? d : JSON.parse(r); } catch (e) { return d; } };
  const put = (k, v) => localStorage.setItem(L + k, JSON.stringify(v));
  let busy = false, timer = null;
  let status = !enabled ? 'Not set up' : get('session', null) ? 'Waiting to sync' : 'Not connected';

  function setStatus(s) { status = s; window.dispatchEvent(new Event('nexora-sync-status')); }

  async function api(method, path, key, body) {
    const r = await fetch(base + path, {
      method, headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) throw new Error('Wrong sync key');
    if (!r.ok) throw new Error('Server error ' + r.status);
    return r.json();
  }

  function touch(key) {
    if (!enabled || !get('session', null)) return;
    const ts = get('ts', {}); ts[key] = Date.now(); put('ts', ts);
    const dirty = new Set(get('dirty', [])); dirty.add(key); put('dirty', [...dirty]);
    clearTimeout(timer);
    timer = setTimeout(sync, 800);
  }

  async function pull(s) {
    const rows = await api('GET', '/sync?since=' + get('lastPull', 0), s.key);
    const ts = get('ts', {}), dirty = new Set(get('dirty', []));
    let changed = false, last = get('lastPull', 0);
    rows.forEach((r) => {
      if (!dirty.has(r.key) && r.updated_at > (ts[r.key] || 0)) {
        if (r.deleted) localStorage.removeItem(P + r.key);
        else localStorage.setItem(P + r.key, JSON.stringify(r.value));
        ts[r.key] = r.updated_at;
        changed = true;
      }
      if (r.synced_at > last) last = r.synced_at;
    });
    if (!get('init', false)) {
      const remote = new Set(rows.map((r) => r.key));
      Store.allKeys().forEach((k) => { if (!remote.has(k)) { ts[k] = Date.now(); dirty.add(k); } });
      put('init', true);
    }
    put('ts', ts); put('dirty', [...dirty]); put('lastPull', last);
    if (changed) window.dispatchEvent(new Event('nexora-synced'));
  }

  async function push(s) {
    const keys = get('dirty', []);
    if (!keys.length) return;
    const ts = get('ts', {});
    const rows = keys.map((k) => {
      const raw = localStorage.getItem(P + k);
      return { key: k, value: raw === null ? null : JSON.parse(raw), deleted: raw === null, updated_at: ts[k] || Date.now() };
    });
    await api('POST', '/sync', s.key, rows);
    const still = new Set(get('dirty', []));
    keys.forEach((k) => { if ((get('ts', {})[k] || 0) === (ts[k] || 0)) still.delete(k); });
    put('dirty', [...still]);
  }

  async function sync() {
    const s = get('session', null);
    if (!enabled || busy || !s) return;
    if (!navigator.onLine) { setStatus('Offline. Will sync when you are back online.'); return; }
    busy = true;
    try {
      await pull(s);
      await push(s);
      setStatus('Synced at ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) { setStatus('Sync problem: ' + e.message); }
    busy = false;
  }

  function resetState() { ['ts', 'dirty', 'init', 'lastPull'].forEach((k) => localStorage.removeItem(L + k)); }

  async function connect(key) {
    if (!key) throw new Error('Enter your sync key');
    await api('GET', '/sync?since=' + Date.now() * 2, key); // checks the key works
    put('session', { key });
    resetState();
    await sync();
  }
  function disconnect() { localStorage.removeItem(L + 'session'); resetState(); setStatus('Not connected'); }

  if (enabled) {
    setInterval(sync, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
    window.addEventListener('online', sync);
    window.addEventListener('load', () => setTimeout(sync, 300));
  }

  return { enabled, touch, sync, connect, disconnect, status: () => status, user: () => get('session', null) };
})();
