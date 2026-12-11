import { arenaBackdropSvg, equipmentSvg, fighterSvg } from './arena-art.js';
import { activityFightStyle, FIGHT_STYLES, RESULT_TIMING, teamLetter } from './shared.js';
import { motionReduced } from './reel.js';

const COLORS = ['var(--activity-game)', 'var(--mascot)', 'var(--activity-dynamic)', 'var(--activity-challenge)', 'var(--gold)', 'var(--ink)', 'var(--noel-green)', 'var(--noel-red)'];
const MOVES = {
  espadas: { action: 'lunge', hit: '¡CLANG!', ms: 940 },
  magia: { action: 'throw', hit: '¡RAYO!', ms: 1100 },
  nieve: { action: 'throw', hit: '¡PLAF!', ms: 1000 },
  relampago: { action: 'lunge', hit: '¡ZAS!', ms: 820 },
  super: { action: 'lunge', hit: '¡IMPACTO!', ms: 1220 },
  teclado: { action: 'skill', hit: '¡LISTO!', ms: 940 },
  codigo: { action: 'skill', hit: '¡CORREGIDO!', ms: 1100 },
  dibujo: { action: 'skill', hit: '¡TRAZO!', ms: 1120 },
  redes: { action: 'throw', hit: '¡CONECTADO!', ms: 1120 },
  mimica: { action: 'skill', hit: '¡ADIVINADO!', ms: 1260 },
  regalos: { action: 'skill', hit: '¡UNO MÁS!', ms: 1080 },
  trivia: { action: 'skill', hit: '¡RESPUESTA!', ms: 1040 },
  dados: { action: 'skill', hit: '¡TIRADA!', ms: 1150 },
};
const rhythm = 'cubic-bezier(.24,.72,.28,1)';
const moveTo = (x, y) => `translate(${x}px, ${y}px)`;
const TOOL_ACTIONS = {
  teclado: [{ translate: '0 0' }, { translate: '0 16%' }, { translate: '0 0' }, { translate: '9% 15%' }, { translate: '0 0' }],
  codigo: [{ opacity: 1 }, { opacity: .4 }, { opacity: 1 }, { opacity: .6 }, { opacity: 1 }],
  dibujo: [{ translate: '-28% 10%' }, { translate: '-8% -25%' }, { translate: '22% 6%' }, { translate: '0 0' }],
  mimica: [{ rotate: '-30deg' }, { translate: '-75% -20%' }, { rotate: '24deg' }, { translate: '0 0' }],
  regalos: [{ translate: '0 0' }, { translate: '0 -145%', offset: .4 }, { translate: '20% -90%' }, { translate: '0 0' }],
  trivia: [{ scale: '.8' }, { translate: '0 -65%', scale: '1.4' }, { translate: '0 0', scale: '1' }],
  dados: [{ rotate: '0deg' }, { translate: '40% -125%', rotate: '135deg' }, { translate: '0 0', rotate: '270deg' }],
};

export function createArena({ game, players = [], style = activityFightStyle(game), preview = false } = {}) {
  const theme = Object.hasOwn(MOVES, style) ? style : activityFightStyle(game);
  const move = MOVES[theme];
  const calm = preview || motionReduced();
  const el = document.createElement('div');
  el.className = 'arena';
  el.dataset.style = theme;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = arenaBackdropSvg(game);
  const stage = document.createElement('div');
  stage.className = 'arena-stage';
  const banner = document.createElement('div');
  banner.className = 'arena-banner';
  banner.textContent = FIGHT_STYLES[theme];
  el.append(stage, banner);

  const fighters = [];
  let rosterOffset = 0;
  function buildRoster(shown) {
    stage.replaceChildren();
    fighters.length = 0;
    const groups = new Map();
    for (const p of shown) {
      const team = p.team ?? null;
      if (!groups.has(team)) groups.set(team, []);
      groups.get(team).push(p);
    }
    const byTeam = groups.size > 1 && !groups.has(null);
    el.dataset.density = shown.length > 8 ? 'alta' : shown.length > 4 ? 'media' : 'baja';
    stage.style.setProperty('--team-count', String(Math.min(4, groups.size || 1)));

    for (const [team, members] of groups) {
      const group = document.createElement('div');
      group.className = byTeam ? 'arena-team' : 'arena-ffa';
      if (byTeam) {
        const label = document.createElement('span');
        label.className = 'arena-team__label';
        label.textContent = `Equipo ${teamLetter(team)}`;
        group.append(label);
      }
      const row = document.createElement('div');
      row.className = 'arena-team__row';
      for (const person of members) {
        const color = COLORS[(byTeam ? team : fighters.length) % COLORS.length];
        const fighter = document.createElement('div');
        fighter.className = 'arena-fighter';
        fighter.innerHTML = fighterSvg(color, theme);
        if (byTeam ? team % 2 === 1 : fighters.length >= shown.length / 2) {
          fighter.firstElementChild.classList.add('is-flip');
        }
        const name = document.createElement('span');
        name.className = 'arena-fighter__name';
        name.textContent = person.name;
        fighter.append(name);
        row.append(fighter);
        fighters.push({ el: fighter, sprite: fighter.firstElementChild, id: person.participantId, team });
      }
      group.append(row);
      stage.append(group);
    }
  }
  buildRoster(players.slice(0, 16));

  let timer;
  let index = 0;
  const animations = new Set();
  function animate(node, frames, options, elapsed = 0) {
    const animation = node.animate(frames, options);
    if (elapsed) animation.currentTime = Math.min(elapsed, (options.delay ?? 0) + options.duration);
    animations.add(animation);
    animation.finished.catch(() => {}).finally(() => animations.delete(animation));
    return animation;
  }

  function relativePoint(node) {
    const root = el.getBoundingClientRect();
    const item = node.getBoundingClientRect();
    return { x: item.left + item.width / 2 - root.left, y: item.top + item.height / 2 - root.top };
  }

  function effect(from, to, delay) {
    const marker = document.createElement('span');
    marker.className = 'arena-impact';
    marker.style.left = `${to.x}px`;
    marker.style.top = `${to.y}px`;
    marker.textContent = move.hit;
    el.append(marker);
    animate(marker, [{ opacity: 0, translate: '-50% 0' }, { opacity: 1, offset: .16 }, { opacity: 1, offset: .55 }, { opacity: 0, translate: '-50% -115%' }],
      { delay, duration: 530, easing: rhythm, fill: 'both' }).finished.catch(() => {}).finally(() => marker.remove());
    if (move.action !== 'throw') return;
    const projectile = document.createElement('span');
    projectile.className = 'arena-projectile';
    projectile.style.left = `${from.x}px`;
    projectile.style.top = `${from.y}px`;
    projectile.innerHTML = equipmentSvg(theme);
    el.append(projectile);
    animate(projectile, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, offset: .22 },
      { opacity: 1, transform: moveTo(to.x - from.x, to.y - from.y) + ' rotate(24deg)' }],
      { duration: delay, easing: rhythm, fill: 'both' }).finished.catch(() => {}).finally(() => projectile.remove());
  }

  function clash() {
    if (!fighters.length) return;
    if (players.length > 16 && index && index % 16 === 0) {
      rosterOffset = (rosterOffset + 16) % players.length;
      buildRoster([...players.slice(rosterOffset), ...players.slice(0, rosterOffset)].slice(0, 16));
    }
    const attacker = fighters[index++ % fighters.length];
    const target = fighters.find((p, i) => i >= index % fighters.length && p.id !== attacker.id && (attacker.team === null || p.team !== attacker.team))
      ?? fighters.find((p) => p.id !== attacker.id && (attacker.team === null || p.team !== attacker.team));
    const from = relativePoint(attacker.sprite);
    const to = target ? relativePoint(target.sprite) : from;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const close = move.action === 'lunge' && target;
    const direction = dx < 0 ? -1 : 1;
    attacker.sprite.classList.toggle('is-flip', direction < 0);
    const reach = close ? Math.max(0, Math.min(.92, 1 - attacker.sprite.offsetWidth * .65 / Math.max(1, Math.abs(dx)))) : 0;
    const duration = 680;
    const contact = Math.round(duration * .39);
    animate(attacker.el, [
      { transform: 'none' },
      { offset: .13, transform: moveTo(-direction * 7, -3) },
      { offset: .39, transform: moveTo(dx * reach, dy * reach - (close ? 8 : 20)) },
      { offset: .54, transform: moveTo(dx * reach, dy * reach) },
      { transform: 'none' },
    ], { duration, easing: rhythm });
    const toolAction = TOOL_ACTIONS[theme] ?? [
      { rotate: '0deg' }, { rotate: '-54deg', offset: .25 }, { rotate: '47deg', offset: .58 }, { rotate: '0deg' },
    ];
    animate(attacker.sprite.querySelector('.arena-tool'), toolAction, { duration: 480, easing: rhythm });
    if (target && move.action !== 'skill') {
      animate(target.sprite, [{ transform: 'none' }, { transform: moveTo(direction * 17, -9), offset: .36, opacity: .6 }, { transform: 'none', opacity: 1 }],
        { delay: contact, duration: 340, easing: rhythm });
    }
    effect(from, move.action === 'skill' ? { ...from, y: from.y - attacker.sprite.offsetHeight * .43 } : to, contact);
  }

  function clearFight() {
    clearInterval(timer);
    for (const animation of animations) animation.cancel();
    animations.clear();
    el.querySelectorAll('.arena-projectile, .arena-impact').forEach((node) => node.remove());
  }

  function startFight() {
    el.dataset.state = 'fighting';
    if (calm || !fighters.length) return;
    timer = setInterval(clash, move.ms);
  }

  function playVictory(result, names, elapsed = 0) {
    clearFight();
    el.dataset.state = 'victory';
    const first = result.placements.find((p) => p.place === 1);
    const winners = new Set(first.participantIds);
    const champions = fighters.filter((fighter) => winners.has(fighter.id));
    const points = result.pointsByPlace[0];
    const center = { x: el.offsetWidth / 2, y: el.offsetHeight * .61 };
    const spacing = Math.min(el.offsetWidth * .65 / Math.max(1, champions.length), (champions[0]?.el.offsetWidth ?? 0) * 1.14);
    for (const [i, fighter] of fighters.entries()) {
      const from = relativePoint(fighter.sprite);
      if (winners.has(fighter.id)) {
        const x = center.x + (champions.indexOf(fighter) - (champions.length - 1) / 2) * spacing;
        const target = { x: x - from.x, y: -fighter.sprite.offsetHeight * .32 };
        animate(fighter.el, [
          { transform: 'none' },
          { transform: moveTo(target.x * .74, target.y * 1.35) + ' scale(1.16)', offset: .56 },
          { transform: moveTo(target.x, target.y) + ' scale(1.08)' },
        ], { delay: 280, duration: 850, fill: 'forwards', easing: rhythm }, elapsed);
      } else {
        const direction = from.x < center.x ? -1 : 1;
        animate(fighter.el, [
          { opacity: 1 }, { translate: `${direction * 46}% -30%`, rotate: `${direction * 15}deg`, offset: .44 },
          { opacity: 0, translate: `${direction * 94}% 95%` },
        ], { delay: 390 + i * 24, duration: 790, fill: 'forwards', easing: rhythm }, elapsed);
      }
    }
    const list = document.createElement('ul');
    list.className = 'arena-winner-list';
    for (const name of names) {
      const row = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = name;
      const award = document.createElement('span');
      award.textContent = `+${points} puntos`;
      row.append(title, award);
      list.append(row);
    }
    banner.replaceChildren(list);
    animate(banner, [{ opacity: 0, scale: '.7' }, { opacity: 1, scale: '1.04', offset: .6 }, { opacity: 1, scale: '1' }],
      { delay: RESULT_TIMING.impact, duration: 560, fill: 'both', easing: rhythm }, elapsed);
    if (elapsed < RESULT_TIMING.impact) effect(center, center, RESULT_TIMING.impact - elapsed);
  }

  function destroy() {
    clearFight();
    el.remove();
  }

  return { el, startFight, playVictory, destroy };
}
