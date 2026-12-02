// Nexora sync API on Cloudflare Workers + D1.
// Needs: D1 binding named DB, and a secret named SYNC_KEY.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    if (url.pathname !== '/sync') return new Response('Nexora sync is running.', { headers: CORS });
    if (!env.SYNC_KEY || req.headers.get('Authorization') !== 'Bearer ' + env.SYNC_KEY) {
      return json({ error: 'Wrong sync key' }, 401);
    }
    if (req.method === 'GET') {
      const since = Number(url.searchParams.get('since') || 0);
      const { results } = await env.DB.prepare(
        'SELECT key, value, deleted, updated_at, synced_at FROM kv WHERE synced_at > ? ORDER BY synced_at'
      ).bind(since).all();
      return json(results.map((r) => ({ ...r, value: r.value ? JSON.parse(r.value) : null, deleted: !!r.deleted })));
    }
    if (req.method === 'POST') {
      const rows = await req.json();
      const now = Date.now();
      const stmts = rows.map((r, i) =>
        env.DB.prepare(
          'INSERT INTO kv (key, value, deleted, updated_at, synced_at) VALUES (?, ?, ?, ?, ?) ' +
          'ON CONFLICT(key) DO UPDATE SET value = excluded.value, deleted = excluded.deleted, ' +
          'updated_at = excluded.updated_at, synced_at = excluded.synced_at WHERE excluded.updated_at >= kv.updated_at'
        ).bind(r.key, JSON.stringify(r.value), r.deleted ? 1 : 0, r.updated_at, now + i)
      );
      if (stmts.length) await env.DB.batch(stmts);
      return json({ ok: true });
    }
    return json({ error: 'Not allowed' }, 405);
  }
};
