import { cpSync, mkdirSync } from 'node:fs';

const assets = new URL('../public/', import.meta.url);
const output = new URL('../vercel-public/', import.meta.url);
mkdirSync(output, { recursive: true });
for (const name of ['css', 'js', 'fonts']) {
  cpSync(new URL(name, assets), new URL(name, output), { recursive: true });
}

