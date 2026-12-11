export const prizeImageUrl = (key) => key ? '/premios/imagen/' + key : '';

export function prizeDisplay(prize, winnerSide = 'left', revealAt) {
  if (prize.revealed) return {
    title: prize.title,
    name: prize.winner,
    image: prizeImageUrl(prize.winnerImage),
    revealed: true,
    ...(prize.revealedAt ? { revealedAt: prize.revealedAt } : {}),
  };
  const contenders = [
    { image: prizeImageUrl(prize.winnerImage), name: prize.winner || '' },
    { image: prizeImageUrl(prize.runnerUpImage), name: prize.runnerUp || '' },
  ];
  if (winnerSide === 'right') contenders.reverse();
  return { title: prize.title, contenders, revealed: false, ...(revealAt ? { revealAt } : {}) };
}
