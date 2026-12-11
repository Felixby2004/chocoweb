import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/index.js';
import { Store } from '../server/store.js';

test('las fotos de los dos puestos se guardan y solo el control puede subirlas', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chocoweb-fotos-'));
  const store = new Store({ dir, rng: () => 1 });
  const { app, auth } = createApp({ password: 'control-pruebas', dataDir: dir, store });
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const [prize] = store.state.prizes;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQ3kAAAAASUVORK5CYII=', 'base64');
  const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  const upload = (position, body, cookie, type = 'image/png') => fetch(base + '/control/premios/' + prize.id + '/foto/' + position, {
    method: 'POST', headers: { Origin: base, 'Content-Type': type, ...(cookie ? { Cookie: cookie } : {}) }, body,
  });
  try {
    const cookie = 'chocoweb_session=' + auth.issue();
    assert.equal((await upload('winner', png)).status, 401);
    assert.equal((await upload('runnerUp', Buffer.from('texto sin imagen'), cookie)).status, 415);
    const first = await upload('winner', png, cookie);
    const second = await upload('runnerUp', Buffer.concat([png, Buffer.from([0])]), cookie);
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    const winnerKey = (await first.json()).key;
    const runnerKey = (await second.json()).key;
    assert.notEqual(runnerKey, winnerKey);
    assert.equal((await upload('winner', gif, cookie, 'image/gif')).status, 415);
    const sticker = await upload('winnerSticker', gif, cookie, 'image/gif');
    assert.equal(sticker.status, 200);
    const stickerKey = (await sticker.json()).key;
    store.apply('prizes.set', { items: store.state.prizes });
    store.apply('prizes.select', { id: prize.id });
    const publicPrize = store.view().prizes[0];
    assert.deepEqual(publicPrize.display.contenders.map(({ image }) => image), [
      '/premios/imagen/' + runnerKey,
      '/premios/imagen/' + winnerKey,
    ]);
    assert.deepEqual(publicPrize.display.contenders.map(({ name }) => name), [prize.runnerUp, prize.winner]);
    assert.equal(publicPrize.winner, undefined);
    store.apply('prizes.reveal', { id: prize.id, revealed: true });
    store.flush();
    const restarted = new Store({ dir });
    assert.equal(restarted.state.prizes[0].winnerImage, winnerKey);
    assert.equal(restarted.state.prizes[0].runnerUpImage, runnerKey);
    assert.equal(restarted.state.prizes[0].winnerSticker, stickerKey);
    const restoredDisplay = restarted.view().prizes[0].display;
    assert.equal(restoredDisplay.revealAt, restarted.state.prizeRevealAt);
    assert.deepEqual(restoredDisplay.contenders.map(({ image }) => image), [
      '/premios/imagen/' + runnerKey,
      '/premios/imagen/' + winnerKey,
    ]);
    assert.deepEqual(restoredDisplay.contenders.map(({ name }) => name), [prize.runnerUp, prize.winner]);
    const image = await fetch(base + '/premios/imagen/' + winnerKey);
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
    const overlay = await fetch(base + restoredDisplay.contenders[1].sticker);
    assert.equal(overlay.headers.get('content-type'), 'image/gif');
    assert.deepEqual(Buffer.from(await overlay.arrayBuffer()), gif);
    restarted.apply('prizes.sticker.remove', { id: prize.id, position: 'winnerSticker' });
    assert.equal(restarted.state.prizes[0].winnerSticker, undefined);
    assert.equal(restarted.state.prizes[0].winnerImage, winnerKey);
    restarted.flush();
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.flush();
    rmSync(dir, { recursive: true, force: true });
  }
});
