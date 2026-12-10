export function prizeDisplay(prize, winnerSide = 'left') {
  const runnerUp = typeof prize.runnerUp === 'string' ? prize.runnerUp.trim() : '';
  const revealed = prize.revealed === true;
  const winner = {
    position: runnerUp ? (winnerSide === 'right' ? 'right' : 'left') : 'center',
    role: 'winner',
    name: prize.winner ?? '',
    highlighted: revealed,
  };
  const second = runnerUp
    ? {
        position: winner.position === 'left' ? 'right' : 'left',
        role: 'runner-up',
        name: runnerUp,
        highlighted: false,
      }
    : null;
  const contestants = second && !revealed
    ? (winner.position === 'left' ? [winner, second] : [second, winner])
    : [winner];

  return {
    title: prize.title ?? '',
    contestants,
    showVersus: Boolean(second && !revealed),
  };
}
