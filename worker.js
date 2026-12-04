// Nexora API on Cloudflare Workers + D1.
// Needs one D1 binding named DB (see worker/schema.sql). No secrets needed.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};
const SESSION_DAYS = 60;
const MAX_FAILS = 10;
const LOCK_MS = 15 * 60 * 1000;
const PBKDF2_ITER = 100000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randomHex = (n) => toHex(crypto.getRandomValues(new Uint8Array(n)));

async function sha256Hex(text) {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

async function pbkdf2(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITER, hash: 'SHA-256' }, key, 256
  );
  return toHex(bits);
}

async function makePasswordHash(password) {
  const salt = randomHex(16);
  return salt + '$' + (await pbkdf2(password, salt));
}

async function checkPassword(password, stored) {
  const [salt, hash] = stored.split('$');
  const candidate = await pbkdf2(password, salt);
  if (candidate.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= candidate.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}

const readBody = async (req) => { try { return await req.json(); } catch (e) { return null; } };
const cleanEmail = (v) => String(v || '').trim().toLowerCase();

function bearer(req) {
  const h = req.headers.get('Authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}

async function userFromRequest(req, env) {
  const token = bearer(req);
  if (!token) return null;
  const row = await env.DB.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .bind(await sha256Hex(token)).first();
  if (!row || row.expires_at < Date.now()) return null;
  return row.user_id;
}

async function newSession(env, userId) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256Hex(token), userId, Date.now() + SESSION_DAYS * 86400000).run();
  return token;
}

async function signup(req, env) {
  const body = (await readBody(req)) || {};
  const email = cleanEmail(body.email);
  const password = String(body.password || '');
  if (!EMAIL_RE.test(email)) return json({ error: 'Enter a valid email address.' }, 400);
  if (password.length < 8) return json({ error: 'Password must be at least 8 characters.' }, 400);
  if (password.length > 200) return json({ error: 'Password is too long.' }, 400);
  const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (exists) return json({ error: 'An account with this email already exists. Log in instead.' }, 409);
  const id = randomHex(16);
  await env.DB.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .bind(id, email, await makePasswordHash(password), Date.now()).run();
  return json({ token: await newSession(env, id), email });
}

async function login(req, env) {
  const body = (await readBody(req)) || {};
  const email = cleanEmail(body.email);
  const password = String(body.password || '');
  const now = Date.now();

  const attempt = await env.DB.prepare('SELECT fails, last_at FROM login_attempts WHERE email = ?').bind(email).first();
  if (attempt && attempt.fails >= MAX_FAILS && now - attempt.last_at < LOCK_MS) {
    return json({ error: 'Too many failed tries. Wait 15 minutes, then try again.' }, 429);
  }

  const user = await env.DB.prepare('SELECT id, password_hash FROM users WHERE email = ?').bind(email).first();
  const ok = user && (await checkPassword(password, user.password_hash));
  if (!ok) {
    await env.DB.prepare(
      'INSERT INTO login_attempts (email, fails, last_at) VALUES (?, 1, ?) ' +
      'ON CONFLICT(email) DO UPDATE SET ' +
      'fails = CASE WHEN ? - login_attempts.last_at > ? THEN 1 ELSE login_attempts.fails + 1 END, ' +
      'last_at = ?'
    ).bind(email, now, now, LOCK_MS, now).run();
    return json({ error: 'Wrong email or password.' }, 401);
  }
  await env.DB.prepare('DELETE FROM login_attempts WHERE email = ?').bind(email).run();
  return json({ token: await newSession(env, user.id), email });
}

async function logout(req, env) {
  const token = bearer(req);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
  return json({ ok: true });
}

async function getRows(url, env, userId) {
  const since = Number(url.searchParams.get('since') || 0);
  const { results } = await env.DB.prepare(
    'SELECT key, value, deleted, updated_at, synced_at FROM items WHERE user_id = ? AND synced_at > ? ORDER BY synced_at'
  ).bind(userId, since).all();
  return json({ rows: results.map((r) => ({ ...r, deleted: !!r.deleted })) });
}

async function postRows(req, env, userId) {
  const body = await readBody(req);
  const rows = body && Array.isArray(body.rows) ? body.rows : null;
  if (!rows) return json({ error: 'Bad request.' }, 400);
  if (rows.length > 500) return json({ error: 'Too many items at once.' }, 400);
  const now = Date.now();
  const stmts = rows.map((r, i) => {
    if (typeof r.key !== 'string' || !r.key || r.key.length > 100 || typeof r.updated_at !== 'number') {
      throw new Error('bad row');
    }
    const deleted = !!r.deleted || r.value === null;
    if (!deleted && (typeof r.value !== 'string' || r.value.length > 900000)) throw new Error('too big');
    return env.DB.prepare(
      'INSERT INTO items (user_id, key, value, deleted, updated_at, synced_at) VALUES (?, ?, ?, ?, ?, ?) ' +
      'ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, deleted = excluded.deleted, ' +
      'updated_at = excluded.updated_at, synced_at = excluded.synced_at ' +
      'WHERE excluded.updated_at >= items.updated_at'
    ).bind(userId, r.key, deleted ? null : r.value, deleted ? 1 : 0, r.updated_at, now + i);
  });
  if (stmts.length) await env.DB.batch(stmts);
  return json({ ok: true });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    try {
      if (url.pathname === '/') return new Response('Nexora API is running.', { headers: CORS });
      if (req.method === 'POST' && url.pathname === '/auth/signup') return await signup(req, env);
      if (req.method === 'POST' && url.pathname === '/auth/login') return await login(req, env);
      if (req.method === 'POST' && url.pathname === '/auth/logout') return await logout(req, env);
      if (url.pathname === '/sync') {
        const userId = await userFromRequest(req, env);
        if (!userId) return json({ error: 'Please log in again.' }, 401);
        if (req.method === 'GET') return await getRows(url, env, userId);
        if (req.method === 'POST') return await postRows(req, env, userId);
      }
      return json({ error: 'Not found.' }, 404);
    } catch (err) {
      if (err && (err.message === 'bad row' || err.message === 'too big')) {
        return json({ error: 'Some data could not be saved. Update the app and try again.' }, 400);
      }
      console.error(err);
      return json({ error: 'Server error. Try again.' }, 500);
    }
  }
};
