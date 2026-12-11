import test from 'node:test';
import assert from 'node:assert/strict';
import { prizeDisplay } from '../public/js/prize-display.js';

test('antes de revelar se ven ambos contendientes y el VS en los lados sorteados', () => {
  for (const winnerSide of ['left', 'right']) {
    const display = prizeDisplay({
      title: 'Premio de prueba',
      winner: 'Ganador definitivo',
      runnerUp: 'Segundo puesto',
      revealed: false,
    }, winnerSide);
    const winner = display.contestants.find((contestant) => contestant.role === 'winner');
    const second = display.contestants.find((contestant) => contestant.role === 'runner-up');

    assert.equal(display.contestants.length, 2);
    assert.equal(display.showVersus, true);
    assert.equal(winner.position, winnerSide);
    assert.equal(second.position, winnerSide === 'left' ? 'right' : 'left');
    assert.equal(winner.highlighted, false);
  }
});

test('al revelar desaparecen el segundo y el VS, y el ganador queda en su lado con ámbar', () => {
  for (const winnerSide of ['left', 'right']) {
    const display = prizeDisplay({
      title: 'Premio de prueba',
      winner: 'Ganador definitivo',
      runnerUp: 'Segundo puesto',
      revealed: true,
    }, winnerSide);

    assert.deepEqual(display.contestants, [{
      position: winnerSide,
      role: 'winner',
      name: 'Ganador definitivo',
      highlighted: true,
    }]);
    assert.equal(display.showVersus, false);
  }
});

test('la frase icónica muestra solo al ganador', () => {
  const display = prizeDisplay({
    title: 'A LA FRASE ICÓNICA DEL AÑO',
    winner: 'Frase ganadora',
    runnerUp: '',
    revealed: true,
  });

  assert.deepEqual(display.contestants, [{
    position: 'center',
    role: 'winner',
    name: 'Frase ganadora',
    highlighted: true,
  }]);
  assert.equal(display.showVersus, false);
});
