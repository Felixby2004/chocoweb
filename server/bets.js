import { STARTING_POINTS, teamLetter } from '../public/js/shared.js';

export const UNITRU_DOMAIN = 'unitru.edu.pe';
export const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase();
export const unitruEmail = (email) => /^[^\s@]+@unitru\.edu\.pe$/.test(email);
export const totalPoints = (person) => STARTING_POINTS + (person.points ?? 0) + (person.betDelta ?? 0);
export const isActiveMarket = (market) => market.status === 'open' || market.status === 'locked';
export const activeMarket = (state, kind, targetId) => state.markets.find((market) =>
  isActiveMarket(market) && (!kind || market.kind === kind) && (targetId === undefined || market.targetId === targetId));
export const optionId = (id, team) => team === null ? `p${id}` : `t${team}`;

const prizeCategories = new Set([
  'A LOS AMIGOS CON DERECHO', 'AL APODO DEL AÑO', 'A LA PAREJA DEL AÑO', 'AL MÁS CHALÓN',
  'AL BORRACHO DEL AÑO', 'AL MEJOR DELEGADO', 'LA MÁS PODEROSA', 'AL CACHUDO/A DEL AÑO',
  'AL PROFE DEL AÑO', 'AL STICKER DEL AÑO',
].map(prizeCategoryKey));

function prizeCategoryKey(title) {
  return String(title ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/gu, ' ').toLowerCase();
}

export const prizeBetEligible = (title) => prizeCategories.has(prizeCategoryKey(title));

export function gameOptions(draw, participants) {
  if (draw.phase === 'published') {
    return participants.filter((p) => p.present && (!draw.openParticipantIds || draw.openParticipantIds.includes(p.id)))
      .map((p) => ({ id: optionId(p.id, null), label: p.name }));
  }
  if (draw.game.mode === 'teams') {
    return [...new Set(draw.players.map((p) => p.team))]
      .map((team) => ({ id: optionId(null, team), label: `Equipo ${teamLetter(team)}` }));
  }
  return draw.players.map((p) => ({ id: optionId(p.participantId, null), label: p.name }));
}

export function marketSummary(market) {
  const { bets, prizeWinnerOption, ...details } = market;
  const stakes = new Map();
  let total = 0;
  for (const bet of bets) {
    total += bet.stake;
    stakes.set(bet.optionId, (stakes.get(bet.optionId) ?? 0) + bet.stake);
  }
  return {
    ...details,
    total,
    options: market.options.map((option) => ({
      ...option,
      stake: stakes.get(option.id) ?? 0,
    })),
  };
}

function addDelta(state, participantId, delta) {
  const person = state.participants.find((p) => p.id === participantId);
  if (person) person.betDelta = (person.betDelta ?? 0) + delta;
}

export function finishMarket(state, market, winnerIds = []) {
  if (!market || !['open', 'locked'].includes(market.status)) return;
  const winners = market.bets.filter((bet) => winnerIds.includes(bet.optionId));
  const losers = market.bets.filter((bet) => !winnerIds.includes(bet.optionId));
  market.winnerIds = winnerIds;
  if (!winnerIds.length) {
    for (const bet of market.bets) bet.payout = bet.stake;
    market.status = 'refunded';
  } else if (!winners.length) {
    for (const bet of market.bets) bet.payout = 0;
    market.status = 'settled';
  } else {
    const pool = BigInt(losers.reduce((sum, bet) => sum + bet.stake, 0));
    const weight = BigInt(winners.reduce((sum, bet) => sum + bet.stake, 0));
    const shares = winners.map((bet) => {
      const weighted = pool * BigInt(bet.stake);
      return { bet, amount: Number(weighted / weight), remainder: weighted % weight };
    }).sort((a, b) => a.remainder === b.remainder
      ? a.bet.participantId - b.bet.participantId
      : a.remainder > b.remainder ? -1 : 1);
    const remainder = Number(pool) - shares.reduce((sum, share) => sum + share.amount, 0);
    shares.forEach(({ bet, amount }, i) => { bet.payout = bet.stake + amount + Number(i < remainder); });
    for (const bet of losers) bet.payout = 0;
    market.status = 'settled';
  }
  for (const bet of market.bets) addDelta(state, bet.participantId, bet.payout);
}

// Intercambia el estado de liquidación con una instantánea guardada en el historial.
export function restoreMarket(state, saved) {
  const market = state.markets.find((item) => item.id === saved.id);
  if (!market) return null;
  const previous = structuredClone(market);
  for (const bet of saved.bets) {
    const before = market.bets.find((item) => item.participantId === bet.participantId);
    addDelta(state, bet.participantId, (bet.payout ?? 0) - (before?.payout ?? 0));
  }
  Object.assign(market, structuredClone(saved));
  return previous;
}

