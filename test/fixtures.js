import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Store } from '../server/store.js';

export function fixtureStore(options = {}) {
  const saved = options.dir && existsSync(join(options.dir, 'state.json'));
  const store = new Store(options);
  if (!saved) {
    store.state.participants = Array.from({ length: 24 }, (_, i) => ({
      id: i + 1, name: 'Participante ' + (i + 1), present: true, points: 0, played: false,
    }));
    store.state.itinerary.items = [
      { id: 1, time: '09:00', title: 'Inicio' },
      { id: 2, time: '10:00', title: 'Actividades' },
      { id: 3, time: '11:00', title: 'Cierre' },
    ];
  }
  return store;
}
