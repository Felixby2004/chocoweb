import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { listTracks } from '../server/music.js';

const assets = new URL('../public/', import.meta.url);
const output = new URL('../vercel-public/', import.meta.url);
mkdirSync(output, { recursive: true });
for (const name of ['css', 'js', 'fonts']) {
  cpSync(new URL(name, assets), new URL(name, output), { recursive: true });
}

// El CDN sirve las canciones incluidas en Git. La función sirve la lista que incluye las subidas.
const music = new URL('musica-fondo/', assets);
const musicOut = new URL('musica-fondo/', output);
mkdirSync(musicOut, { recursive: true });
const tracks = listTracks(fileURLToPath(music));
for (const { name } of tracks) cpSync(new URL(encodeURIComponent(name), music), new URL(encodeURIComponent(name), musicOut));
rmSync(new URL('lista.json', musicOut), { force: true });
