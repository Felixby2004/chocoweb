export const prizeImageUrl = (key) => key ? '/premios/imagen/' + key : '';

export function prizeDisplay(prize, winnerSide = 'left') {
  if (prize.revealed) return {
    title: prize.title,
    name: prize.winner,
    image: prizeImageUrl(prize.winnerImage),
    revealed: true,
  };
  const runnerPhoto = prize.runnerUp ? prize.runnerUpImage : null;
  const image = (winnerSide === 'right' && runnerPhoto) || prize.winnerImage || runnerPhoto;
  return { title: prize.title, image: prizeImageUrl(image), revealed: false };
}
