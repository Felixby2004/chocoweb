import test from 'node:test';
import assert from 'node:assert/strict';
import { prizeDisplay } from '../public/js/prize-display.js';

const prize = { title: 'Categoría de ensayo', winner: 'Ganador', runnerUp: 'Finalista', winnerImage: 'ganador.png', runnerUpImage: 'finalista.png' };

test('las dos fotos muestran sus nombres sin indicar el ganador', () => {
  assert.deepEqual(prizeDisplay(prize, 'right'), {
    title: prize.title,
    contenders: [
      { image: '/premios/imagen/finalista.png', name: prize.runnerUp },
      { image: '/premios/imagen/ganador.png', name: prize.winner },
    ],
    revealed: false,
  });
  assert.deepEqual(prizeDisplay(prize, 'left').contenders, [
    { image: '/premios/imagen/ganador.png', name: prize.winner },
    { image: '/premios/imagen/finalista.png', name: prize.runnerUp },
  ]);
});

test('al revelar aparecen la foto del ganador y su nombre', () => {
  assert.deepEqual(prizeDisplay({ ...prize, revealed: true }, 'right'), {
    title: prize.title, name: prize.winner, image: '/premios/imagen/ganador.png', revealed: true,
  });
});

test('si falta una foto se muestra la disponible y se conserva la revelación', () => {
  assert.deepEqual(
    prizeDisplay({ ...prize, runnerUpImage: null }, 'right').contenders.map(({ image }) => image),
    ['', '/premios/imagen/ganador.png'],
  );
  assert.equal(prizeDisplay({ ...prize, winnerImage: null, revealed: true }).name, prize.winner);
  assert.equal(prizeDisplay({ ...prize, runnerUp: '' }, 'right').contenders[0].name, '');
});
