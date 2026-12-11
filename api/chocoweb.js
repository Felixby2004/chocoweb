import { createApp } from '../server/index.js';
import { createSupabase } from '../server/supabase.js';

let app;
function configuredApp() {
  const { CONTROL_PASSWORD, SESSION_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, PUBLIC_URL } = process.env;
  if (!CONTROL_PASSWORD || !SESSION_SECRET) throw new Error('Configura CONTROL_PASSWORD y SESSION_SECRET.');
  if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET && !GOOGLE_REDIRECT_URI && !PUBLIC_URL) {
    throw new Error('Configura PUBLIC_URL para el retorno de Google.');
  }
  const supabase = createSupabase({
    url: process.env.SUPABASE_URL,
    key: process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  return createApp({
    password: CONTROL_PASSWORD, secret: SESSION_SECRET, trustProxy: true, supabase,
    playerOAuth: {
      clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET,
      redirectUri: GOOGLE_REDIRECT_URI || (PUBLIC_URL ? new URL('/jugador/google/retorno', PUBLIC_URL).href : undefined),
    },
  }).app;
}

export default function handler(req, res) {
  const url = new URL(req.url, 'http://chocoweb.local');
  const rewritten = url.searchParams.getAll('__chocoweb').at(-1);
  if (url.pathname === '/api/chocoweb') {
    if (!rewritten || !/^\/(?:pantalla|control|jugador|premios|estado|musica-fondo|healthz)(?:\/[\w.-]+)*\/?$/.test(rewritten) || rewritten.split('/').some((p) => p === '.' || p === '..')) {
      res.writeHead(404).end();
      return;
    }
    url.pathname = rewritten;
  }
  url.searchParams.delete('__chocoweb');
  req.url = url.pathname + url.search;
  try {
    app ??= configuredApp();
  } catch (error) {
    console.error('[chocoweb]', error.message);
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: 'Completa la configuración de Chocoweb en Vercel.' }));
    return;
  }
  return app(req, res);
}
