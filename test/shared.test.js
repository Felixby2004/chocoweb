import test from 'node:test';
import assert from 'node:assert/strict';
import { activityTypeKey, activityTypeLabel, secondsUntil } from '../public/js/shared.js';
import { dayText } from '../public/js/dom.js';

test('normaliza el tipo de actividad para etiquetas visuales', () => {
  assert.equal(activityTypeKey('dinamica'), 'dinamica');
  assert.equal(activityTypeLabel('dinamica'), 'dinámica');
  assert.equal(activityTypeLabel('reto'), 'reto');
  assert.equal(activityTypeKey('otro'), 'juego');
});

test('la cuenta del siguiente bloque usa la zona del evento', () => {
  const now = Date.parse('2026-12-11T14:15:00Z'); // 09:15 en Lima (UTC-5)
  const start = '2026-12-11T15:00:00Z';
  assert.equal(secondsUntil('09:30', 'America/Lima', now, start), 15 * 60);
  assert.equal(secondsUntil('09:00', 'America/Lima', now, start), -15 * 60);
  assert.equal(secondsUntil('09:00', 'America/Lima', now, '2026-12-12T14:00:00Z'), 23 * 3600 + 45 * 60);
  assert.equal(secondsUntil('09:00', 'America/Lima', now, null), null);
});

test('la fecha del evento se lee en la zona del evento', () => {
  assert.equal(dayText('2026-12-12T02:00:00Z', 'America/Lima'), 'viernes, 11 de diciembre');
});
