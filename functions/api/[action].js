export async function onRequest({ request, env, params }) {
  const cookie = request.headers.get('Cookie') || '';
  const existing = cookie.match(/(?:^|; *)drift=([a-f0-9-]{36})(?:;|$)/)?.[1];
  const person = existing || crypto.randomUUID();
  const headers = { 'Cache-Control': 'no-store' };
  if (!existing) headers['Set-Cookie'] = 'drift=' + person + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000';
  const send = (data, status = 200) => Response.json(data, { status, headers });
  const query = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  const action = params.action;
  if (action === 'me' && request.method === 'GET') {
    const { results } = await query('SELECT body, reply FROM bottles WHERE author=? ORDER BY rowid DESC', person).all();
    return send(results);
  }
  if (request.method !== 'POST' || !['cast','find','release','reply'].includes(action)) return send({}, 404);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return send({}, 415);
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== 'object') return send({}, 400);
  const body = typeof data.body === 'string' ? data.body.trim() : '';
  if (['cast','reply'].includes(action) && (!body || body.length > 1000)) {
    return send({ error: 'Write between 1 and 1,000 characters.' }, 400);
  }
  if (action === 'cast') {
    await query('INSERT INTO bottles(id,author,body) VALUES(?,?,?)', crypto.randomUUID(), person, body).run();
    return send({}, 201);
  }
  const now = Date.now();
  if (action === 'find') {
    const item = await query(`UPDATE bottles SET holder=?, until=? WHERE id=COALESCE(
      (SELECT id FROM bottles WHERE holder=? AND until>? AND reply IS NULL LIMIT 1),
      (SELECT id FROM bottles WHERE author!=? AND (holder IS NULL OR until<=?) AND reply IS NULL
       AND id NOT IN (SELECT id FROM skips WHERE person=?) ORDER BY random() LIMIT 1)
    ) RETURNING id, body`, person, now + 3600000, person, now, person, now, person).first();
    return send(item);
  }
  if (typeof data.id !== 'string') return send({}, 400);
  const held = 'id=? AND holder=? AND until>? AND reply IS NULL';
  const args = [data.id, person, now];
  let result;
  if (action === 'reply') {
    result = await query('UPDATE bottles SET reply=?, holder=NULL WHERE ' + held, body, ...args).run();
  } else {
    const results = await env.DB.batch([
      query('INSERT OR IGNORE INTO skips SELECT id, holder FROM bottles WHERE ' + held, ...args),
      query('UPDATE bottles SET holder=NULL WHERE ' + held, ...args),
    ]);
    result = results[1];
  }
  return result.meta.changes ? send({}) : send({ error: 'This bottle has drifted away.' }, 409);
}
