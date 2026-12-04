// Cloud sync with accounts (Cloudflare Worker + D1). Local-first: the app works offline,
// and changes upload when online. Conflict rule: per data key, the most recent change wins.
const Sync = (function () {
  const C = window.NEXORA_CONFIG || {};
  const P = 'myhub:', L = 'nexsync:';
  const base = (C.url || '').replace(/\/+$/, '');
  const enabled = !!base;
  const get = (k, d) => { try { const r = localStorage.getItem(L + k); return r === null ? d : JSON.parse(r); } catch (e) { return d; } };
  const put = (k, v) => localStorage.setItem(L + k, JSON.stringify(v));
  const session = () => get('session', null);
  let busy = false, timer = null;
  let status = !enabled ? 'Not set up' : session() ? 'Waiting to sync' : 'Not logged in';

  function setStatus(s) {
    status = s;
    window.dispatchEvent(new Event('nexora-sync-status'));
  }

  async function api(method, path, token, body) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body) headers['Content-Type'] = 'application/json';
    let r;
    try {
      r = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw new Error('Could not reach the server. Check your internet.');
    }
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && token) {
      put('session', null);
      throw new Error('Your login ended. Log in again.');
    }
    if (!r.ok) throw new Error(data.error || 'Server error ' + r.status);
    return data;
  }

  function touch(key) {
    if (!enabled) return;
    const ts = get('ts', {}); ts[key] = Date.now(); put('ts', ts);
    const dirty = new Set(get('dirty', [])); dirty.add(key); put('dirty', [...dirty]);
    if (!session()) return;
    clearTimeout(timer);
    timer = setTimeout(sync, 800);
  }

  async function pull(s) {
    const sameAccount = get('account', '') === s.email;
    const data = await api('GET', '/sync?since=' + (sameAccount ? get('lastPull', 0) : 0), s.token);
    const rows = data.rows || [];
    // Read local state after the network call, so changes made meanwhile are not lost.
    const ts = get('ts', {}), dirty = new Set(get('dirty', []));
    let changed = false, last = sameAccount ? get('lastPull', 0) : 0;
    rows.forEach((r) => {
      if (r.updated_at > (ts[r.key] || 0)) {
        if (r.deleted) localStorage.removeItem(P + r.key);
        else localStorage.setItem(P + r.key, r.value);
        ts[r.key] = r.updated_at;
        dirty.delete(r.key);
        changed = true;
      }
      if (r.synced_at > last) last = r.synced_at;
    });
    if (!sameAccount) {
      // First time this device joins this account: anything it has that the account lacks gets uploaded.
      const remote = new Set(rows.map((r) => r.key));
      Store.allKeys().forEach((k) => { if (!remote.has(k)) { ts[k] = Date.now(); dirty.add(k); } });
      put('account', s.email);
    }
    put('ts', ts); put('dirty', [...dirty]); put('lastPull', last);
    if (changed) window.dispatchEvent(new Event('nexora-synced'));
  }

  async function push(s) {
    const keys = get('dirty', []);
    if (!keys.length) return;
    const sent = get('ts', {});
    for (let i = 0; i < keys.length; i += 200) {
      const rows = keys.slice(i, i + 200).map((k) => {
        const raw = localStorage.getItem(P + k);
        return { key: k, value: raw, deleted: raw === null, updated_at: sent[k] || Date.now() };
      });
      await api('POST', '/sync', s.token, { rows });
    }
    const now = get('ts', {});
    const still = new Set(get('dirty', []));
    keys.forEach((k) => { if ((now[k] || 0) === (sent[k] || 0)) still.delete(k); });
    put('dirty', [...still]);
  }

  async function sync() {
    const s = session();
    if (!enabled || busy || !s) return;
    if (!navigator.onLine) { setStatus('Offline. Will sync when you are back online.'); return; }
    busy = true;
    try {
      await pull(s);
      await push(s);
      setStatus('Synced at ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      setStatus('Sync problem: ' + e.message);
    }
    busy = false;
  }

  function resetState() { ['ts', 'dirty', 'account', 'lastPull'].forEach((k) => localStorage.removeItem(L + k)); }

  async function startSession(d) {
    put('session', { token: d.token, email: d.email });
    await sync();
  }

  // Log in or sign up, then start syncing.
  async function login(email, password) {
    await startSession(await api('POST', '/auth/login', null, { email, password }));
  }
  async function signup(email, password) {
    await startSession(await api('POST', '/auth/signup', null, { email, password }));
  }

  // Logging out removes this account's data from this device. The cloud copy is kept.
  async function logout() {
    const s = session();
    if (s) { try { await api('POST', '/auth/logout', s.token); } catch (e) { /* offline: the session expires on its own */ } }
    Object.keys(localStorage).filter((k) => k.startsWith(P)).forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem(L + 'session');
    resetState();
    setStatus('Not logged in');
  }

  if (enabled) {
    setInterval(sync, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
    window.addEventListener('online', sync);
    window.addEventListener('load', () => setTimeout(sync, 300));
  }

  return {
    enabled,
    touch,
    sync,
    login,
    signup,
    logout,
    status: () => status,
    user: () => { const s = session(); return s ? { email: s.email } : null; }
  };
})();
