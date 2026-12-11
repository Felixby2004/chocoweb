import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../server/store.js';
import { confessionFrame } from '../public/js/confessions.js';
import { prizeTheme } from '../public/js/prize-art.js';
import { CONFESSION_TIMING as timing } from '../public/js/shared.js';

test('Confesiones sincroniza el inicio y solo reinicia al volver a la escena', () => {
  let now = 1000;
  let seed = 17;
  const store = new Store({ now: () => now, rng: () => seed++, timers: false });
  store.apply('scene.set', { scene: 'confesiones' });
  const first = { startedAt: now, seed: 17 };
  assert.deepEqual(store.view().confessions, first);
  assert.deepEqual(store.view({ control: true }).confessions, first);

  now = 8000;
  store.apply('scene.set', { scene: 'confesiones' });
  assert.deepEqual(store.view().confessions, first);
  store.apply('scene.set', { scene: 'contador' });
  store.apply('scene.set', { scene: 'confesiones' });
  assert.deepEqual(store.view().confessions, { startedAt: now, seed: 18 });
});

test('las reacciones y los colores se barajan sin repetirse en papelitos consecutivos', () => {
  const startedAt = 7800;
  const session = { startedAt, seed: 38 };
  const frames = Array.from({ length: 25 }, (_, i) => confessionFrame(session, startedAt + i * timing.cycle));
  for (let i = 0; i < frames.length; i += 5) {
    const group = frames.slice(i, i + 5);
    assert.equal(new Set(group.map(({ paper }) => paper)).size, 5);
    assert.deepEqual(new Set(group.map(({ face }) => face.label)), new Set(['Risa', 'Alegría', 'Tristeza', 'Enojo', 'Sorpresa']));
  }
  for (let i = 1; i < frames.length; i++) {
    assert.equal(frames[i].paper, frames[i - 1].nextPaper);
    assert.notEqual(frames[i].paper, frames[i - 1].paper);
    assert.notEqual(frames[i].face.label, frames[i - 1].face.label);
  }
  assert.deepEqual(confessionFrame(session, startedAt - 100), frames[0]);
  assert.deepEqual(confessionFrame(session, startedAt + timing.cycle + 79), frames[1]);
  assert.equal(confessionFrame(session, startedAt + timing.cycle + timing.react).time, timing.react);
});

test('solo Pareja del año y Borracho del año reciben un fondo temático', () => {
  assert.equal(prizeTheme('  A LA PAREJA DEL AÑO  '), 'pareja');
  assert.equal(prizeTheme('Al borracho del año'), 'cerveza');
  assert.equal(prizeTheme('Al apodo del año'), '');
  assert.equal(prizeTheme(''), '');
});
