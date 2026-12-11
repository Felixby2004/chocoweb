export const prizeImageUrl = (key) => key ? '/premios/imagen/' + key : '';
export const PRIZE_MEDIA_FIELDS = {
  winner: 'winnerImage', runnerUp: 'runnerUpImage', winnerSticker: 'winnerSticker', runnerUpSticker: 'runnerUpSticker',
};

function portrait(image, sticker, name) {
  return { image: prizeImageUrl(image), ...(sticker ? { sticker: prizeImageUrl(sticker) } : {}), name };
}

export function prizeDisplay(prize, winnerSide = 'left', revealAt) {
  const winner = portrait(prize.winnerImage, prize.winnerSticker, prize.winner || '');
  if (prize.revealed) return {
    title: prize.title,
    ...winner,
    revealed: true,
    ...(prize.revealedAt ? { revealedAt: prize.revealedAt } : {}),
  };
  const contenders = [
    winner,
    portrait(prize.runnerUpImage, prize.runnerUpSticker, prize.runnerUp || ''),
  ];
  if (winnerSide === 'right') contenders.reverse();
  return { title: prize.title, contenders, revealed: false, ...(revealAt ? { revealAt } : {}) };
}
