import { findBottle, countAdrift, myBottles, collectReplies, skipBottle, replyToBottle, purgeResponses, purgeExpired } from '../../discover.mjs';

export async function onRequest({ request, env, params }) {
  if (params.action === 'count' && request.method === 'GET') {
    const key = new Request(new URL('/api/count', request.url));
    const cached = await caches.default.match(key);
    if (cached) return cached;
    const total = await env.DB.prepare(countAdrift).first();
    const response = Response.json(total, { headers: { 'Cache-Control': 'public, max-age=30' } });
    await caches.default.put(key, response.clone());
    return response;
  }
  if (params.action === 'cleanup' && request.method === 'POST') {
    const batches = await env.DB.batch([env.DB.prepare(purgeResponses), env.DB.prepare(purgeExpired)]);
    return Response.json({ removed: batches[0].meta.changes + batches[1].meta.changes }, { headers: { 'Cache-Control': 'no-store' } });
  }
  const cookie = request.headers.get('Cookie') || '';
  const existing = cookie.match(/(?:^|; *)drift=([a-f0-9-]{36})(?:;|$)/)?.[1];
  if (!existing && params.action === 'me') return Response.json([], { headers: { 'Cache-Control': 'no-store' } });
  const person = existing || crypto.randomUUID();
  const headers = { 'Cache-Control': 'no-store' };
  if (!existing) headers['Set-Cookie'] = 'drift=' + person + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000';
  const send = (data, status = 200) => Response.json(data, { status, headers });
  const query = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  const action = params.action;
  if (action === 'me' && request.method === 'GET') {
    const { results } = await query(myBottles, person).all();
    return send(collectReplies(results));
  }
  if (request.method !== 'POST' || !['cast','find','release','reply'].includes(action)) return send({}, 404);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return send({}, 415);
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== 'object') return send({}, 400);
  const body = typeof data.body === 'string' ? data.body.trim() : '';
  if (['cast','reply'].includes(action) && (!body || body.length > 1000)) {
    return send({ error: 'Write between 1 and 1,000 characters.' }, 400);
  }
  const code = request.cf?.country;
  const country = /^[A-Z]{2}$/.test(code) && !['XX', 'ZZ'].includes(code) ? code : null;
  if (action === 'cast') {
    await query('INSERT INTO bottles(id,author,body,country) VALUES(?,?,?,?)', crypto.randomUUID(), person, body, country).run();
    return send({}, 201);
  }
  if (action === 'find') {
    return send(await query(findBottle, person, crypto.randomUUID()).first());
  }
  if (typeof data.id !== 'string') return send({}, 400);
  const result = action === 'reply'
    ? await query(replyToBottle, person, data.id, body, country).run()
    : await query(skipBottle, person, data.id).run();
  return result.meta.changes ? send({}) : send({ error: 'This bottle has expired or you already responded.' }, 409);
}
