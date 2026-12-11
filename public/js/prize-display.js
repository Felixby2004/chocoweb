export const prizeImageUrl = (key) => key ? '/premios/imagen/' + key : '';

export function prizeDisplay(prize, winnerSide = 'left', revealAt) {
  if (prize.revealed) return {
    title: prize.title,
    name: prize.winner,
    image: prizeImageUrl(prize.winnerImage),
    revealed: true,
    ...(prize.revealedAt ? { revealedAt: prize.revealedAt } : {}),
  };
  const photos = [prizeImageUrl(prize.winnerImage), prizeImageUrl(prize.runnerUpImage)];
  if (winnerSide === 'right') photos.reverse();
  return { title: prize.title, photos, revealed: false, ...(revealAt ? { revealAt } : {}) };
}
