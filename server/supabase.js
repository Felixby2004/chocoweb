import { CmdError, Store } from './store.js';

export const PHOTO_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
export const PHOTO_KEY = /^[a-f0-9]{64}\.(png|jpg|webp|gif)$/;
export const PHOTO_LIMIT = 8 * 1024 * 1024;
const BUCKET = 'chocoweb-premios';
export const MUSIC_BUCKET = 'chocoweb-musica';

export function createSupabase({ url, key, fetcher = fetch } = {}) {
  const token = key?.trim();
  if (!url?.trim() || !token) throw new Error('Configura SUPABASE_URL y SUPABASE_SECRET_KEY.');
  const endpoint = new URL(url.trim());
  if ((endpoint.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(endpoint.hostname)) ||
      endpoint.username || endpoint.password || endpoint.pathname !== '/' || endpoint.search || endpoint.hash) {
    throw new Error('SUPABASE_URL debe ser el origen del proyecto.');
  }
  const origin = endpoint.origin;
  const credentials = { apikey: token };
  if (!token.startsWith('sb_secret_')) {
    let role;
    const parts = token.split('.');
    if (parts.length === 3) {
      try {
        // Solo identifica el tipo de clave. Supabase verifica la firma.
        role = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))?.role;
      } catch {
        // Una carga ilegible no corresponde a una clave heredada válida.
      }
    }
    if (role !== 'service_role') {
      throw new Error('Usa en SUPABASE_SECRET_KEY una clave sb_secret_ de servidor o la clave heredada service_role.');
    }
    credentials.Authorization = 'Bearer ' + token;
  }

  async function request(path, { method = 'GET', body, headers = {}, allowMissing = false } = {}) {
    const json = body !== undefined && !Buffer.isBuffer(body);
    const operation = method + ' ' + path.split('?')[0];
    let response;
    try {
      response = await fetcher(origin + path, {
        method,
        headers: { ...credentials, ...(json ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: json ? JSON.stringify(body) : body,
        signal: AbortSignal.timeout(6500),
      });
    } catch (error) {
      const code = error.cause?.code ?? error.name;
      const detail = /^[a-z0-9_]+$/i.test(code) ? ` (${code})` : '';
      throw new Error(`No se pudo conectar con Supabase en ${operation}${detail}.`);
    }
    if (allowMissing && (response.status === 404 || response.status === 400)) return null;
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      const code = error?.code ?? error?.sb_error_code;
      const detail = typeof code === 'string' && /^[a-z0-9_]{1,60}$/i.test(code) ? ` (${code})` : '';
      throw new Error(`Supabase respondió ${response.status}${detail} en ${operation}.`);
    }
    return response;
  }

  const table = '/rest/v1/chocoweb_state';
  const pathFor = (params) => table + '?' + new URLSearchParams(params);
  const rpc = async (name, body) => (await request('/rest/v1/rpc/' + name, { method: 'POST', body })).json();
  const objectPath = (key, bucket) => bucket + '/' + encodeURIComponent(key);

  async function read(knownVersion) {
    const params = { id: 'eq.1', select: 'version,data' };
    if (Number.isSafeInteger(knownVersion)) {
      const now = Date.now();
      const dueTrivia = `and(data->trivia->>phase.eq.question,data->trivia->endsAt.lte.${now})`;
      params.or = `(version.neq.${knownVersion},advance_at.lte.${now},data->prizeRevealAt.lte.${now},${dueTrivia})`;
    }
    const [row] = await (await request(pathFor(params))).json();
    return row ?? null;
  }

  async function insert(data) {
    const response = await request(table + '?on_conflict=id&select=version', {
      method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: { id: 1, data },
    });
    return (await response.json()).length > 0;
  }

  async function save(version, data) {
    const response = await request(pathFor({ id: 'eq.1', version: 'eq.' + version, select: 'version' }), {
      method: 'PATCH', headers: { Prefer: 'return=representation' }, body: { version: version + 1, data },
    });
    return (await response.json()).length > 0;
  }

  function signedUrl(value) {
    const storage = origin + '/storage/v1';
    if (typeof value !== 'string') throw new Error('Supabase no devolvió una URL firmada.');
    if (value.startsWith('/storage/v1/')) return origin + value;
    if (value.startsWith('/object/')) return storage + value;
    const target = new URL(value);
    if (target.origin !== origin || !target.pathname.startsWith('/storage/v1/object/')) throw new Error('URL de Storage no válida.');
    return target.href;
  }

  return {
    origin, read, save, insert,
    heartbeat: (client, role) => rpc('chocoweb_heartbeat', { p_client: client, p_role: role }),
    loginHit: (fingerprint, clear = false) => rpc('chocoweb_login_hit', { p_fingerprint: fingerprint, p_clear: clear }),
    async uploadUrl(photo, bucket = BUCKET) {
      const response = await request('/storage/v1/object/upload/sign/' + objectPath(photo, bucket), { method: 'POST', body: {} });
      return signedUrl((await response.json()).url);
    },
    download: (photo, range, bucket = BUCKET) => request('/storage/v1/object/authenticated/' + objectPath(photo, bucket), {
      headers: range ? { Range: range } : {}, allowMissing: true,
    }),
    async photoUrl(photo, bucket = BUCKET, expiresIn = 600) {
      const response = await request('/storage/v1/object/sign/' + objectPath(photo, bucket), {
        method: 'POST', body: { expiresIn }, allowMissing: true,
      });
      return response ? signedUrl((await response.json()).signedURL) : null;
    },
    upload: async (photo, bytes, mime) => {
      await request('/storage/v1/object/' + objectPath(photo, BUCKET), {
        method: 'POST', body: bytes, headers: { 'Content-Type': mime, 'x-upsert': 'false' },
      });
    },
  };
}

export function createCloudStore(supabase) {
  const maxAttempts = 8;

  async function current() {
    const row = await supabase.read();
    if (row) return row;
    await supabase.insert(new Store({ timers: false }).state);
    const initialized = await supabase.read();
    if (!initialized) throw new Error('No se pudo iniciar el estado de Chocoweb.');
    return initialized;
  }

  return {
    async access(select, { write = false, knownVersion } = {}) {
      let row = Number.isSafeInteger(knownVersion) ? await supabase.read(knownVersion) : await current();
      if (!row) return null;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const { version, data } = row;
        const store = new Store({ initialState: data, timers: false });
        const advanced = store.advanceDuePresentation();
        if (version === knownVersion && !advanced && !write) return null;
        // Primero persiste un avance pendiente si el comando falla por el nuevo estado.
        if (advanced && write) {
          if (await supabase.save(version, store.state)) row = { version: version + 1, data: store.state };
          else row = await current();
          continue;
        }
        const value = select(store);
        if (!write && !advanced) return { version, value };
        if (await supabase.save(version, store.state)) return { version: version + 1, value };
        await new Promise((resolve) => setTimeout(resolve, 12 * (attempt + 1) + Math.random() * 18));
        row = await current();
      }
      throw new CmdError('Hay cambios en curso. Vuelve a intentar la acción.');
    },
  };
}
