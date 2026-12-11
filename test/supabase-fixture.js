import { createServer } from 'node:http';

export async function fakeSupabase({ data, delayWrites } = {}) {
  const photoPrefix = '/storage/v1/object/';
  const photos = new Map();
  const presences = new Map();
  const attempts = new Map();
  let row = data ? { id: 1, version: 0, data: structuredClone(data) } : null;
  let conflicts = 0;
  const server = createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Allow-Headers': 'Content-Type' }).end();
      return;
    }
    const reply = (value, status = 200) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(value));
    const url = new URL(req.url, 'http://local');
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    const body = req.headers['content-type']?.includes('application/json') && bytes.length ? JSON.parse(bytes) : null;
    const key = url.pathname.split('/').at(-1);
    const bucket = url.pathname.split('/').at(-2);
    if (url.pathname.startsWith(photoPrefix + 'upload/sign/') && req.method === 'PUT' && url.searchParams.get('token') === 'mock-upload') {
      photos.set(key, { bytes, type: req.headers['content-type'] });
      return reply({ Key: key });
    }
    if (url.pathname.startsWith(photoPrefix + 'sign/') && url.searchParams.get('token') === 'mock-read') {
      const photo = photos.get(key);
      return photo ? res.writeHead(200, { 'Content-Type': photo.type }).end(photo.bytes) : reply({}, 404);
    }
    if (req.headers.apikey !== 'sb_secret_pruebas') return reply({}, 401);
    if (url.pathname === '/rest/v1/chocoweb_state') {
      if (req.method === 'POST') {
        if (row) return reply([]);
        row = { ...body, version: 0 };
        return reply([{ version: row.version }], 201);
      }
      if (req.method === 'PATCH') {
        if (delayWrites) await new Promise((resolve) => setTimeout(resolve, 20));
        if (!row || url.searchParams.get('version') !== 'eq.' + row.version) {
          conflicts += 1;
          return reply([]);
        }
        row = { ...row, ...body };
        return reply([{ version: row.version }]);
      }
      const filter = url.searchParams.get('or');
      if (filter && row && filter.includes('(version.neq.' + row.version + ',')) {
        const draw = row.data.draw;
        const trivia = row.data.trivia;
        const due = (row.data.scene === 'sorteo' && draw?.phase === 'result' && draw.result.advanceAt <= Date.now()) ||
          (row.data.scene === 'premios' && row.data.prizeRevealAt <= Date.now() && filter.includes('data->prizeRevealAt.lte.')) ||
          (trivia?.phase === 'question' && trivia.endsAt <= Date.now() && filter.includes('and(data->trivia->>phase.eq.question,data->trivia->endsAt.lte.'));
        if (!due) return reply([]);
      }
      return reply(row ? [{ version: row.version, data: row.data }] : []);
    }
    if (url.pathname.endsWith('/rpc/chocoweb_heartbeat')) {
      presences.set(body.p_client, body.p_role);
      const roles = [...presences.values()];
      return reply({ screens: roles.filter((r) => r === 'screen').length, controls: roles.filter((r) => r === 'control').length });
    }
    if (url.pathname.endsWith('/rpc/chocoweb_login_hit')) {
      if (body.p_clear) { attempts.delete(body.p_fingerprint); return reply(true); }
      const sum = (attempts.get(body.p_fingerprint) ?? 0) + 1;
      attempts.set(body.p_fingerprint, sum);
      return reply(sum <= 8);
    }
    if (url.pathname.startsWith(photoPrefix + 'upload/sign/')) return reply({ url: '/object/upload/sign/' + bucket + '/' + key + '?token=mock-upload' });
    if (url.pathname.startsWith(photoPrefix + 'sign/')) return photos.has(key) ? reply({ signedURL: '/object/sign/' + bucket + '/' + key + '?token=mock-read' }) : reply({}, 404);
    if (url.pathname.startsWith(photoPrefix + 'authenticated/')) {
      const photo = photos.get(key);
      if (!photo) return reply({}, 404);
      const length = Math.min(32, photo.bytes.length);
      return res.writeHead(206, { 'Content-Type': photo.type, 'Content-Range': `bytes 0-${length - 1}/${photo.bytes.length}` }).end(photo.bytes.subarray(0, length));
    }
    if (url.pathname.startsWith(photoPrefix + 'chocoweb-premios/') && req.method === 'POST') {
      photos.set(key, { bytes, type: req.headers['content-type'] });
      return reply({ Key: key });
    }
    return reply({}, 404);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    get row() { return row; },
    get conflicts() { return conflicts; },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
