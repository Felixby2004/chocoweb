import { arenaBackdropSvg, fighterSvg } from './arena-art.js';
import { FIGHT_STYLES, FIGHT_STYLE_KEYS, teamLetter } from './shared.js';
import { motionReduced } from './reel.js';

const TEAM_COLORS = [
  'var(--activity-game)',
  'var(--mascot)',
  'var(--activity-dynamic)',
  'var(--activity-challenge)',
  'var(--gold)',
  'var(--ink)',
  'var(--noel-green)',
  'var(--noel-red)',
];

function shortLabel(name) {
  return String(name ?? '').trim().split(/\s+/)[0].slice(0, 10);
}

// Crea la arena de lucha pixel art para jugadores individuales, equipos o dinámicas abiertas.
export function createArena({ game, players = [], style = 'espadas', preview = false } = {}) {
  const fightStyle = FIGHT_STYLE_KEYS.includes(style) ? style : 'espadas';
  const el = document.createElement('div');
  el.className = 'arena';
  el.dataset.mode = game?.mode === 'teams' ? 'teams' : 'ffa';
  el.dataset.style = fightStyle;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = arenaBackdropSvg(game);

  const stage = document.createElement('div');
  stage.className = 'arena-stage';
  el.append(stage);

  const fighters = [];
  const timers = new Set();
  let stopped = false;

  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!stopped) fn();
    }, ms);
    timers.add(id);
  };

  function buildFighters() {
    stage.innerHTML = '';
    fighters.length = 0;

    if (game?.mode === 'teams' && players.length) {
      const byTeam = new Map();
      for (const p of players) {
        const t = p.team ?? 0;
        if (!byTeam.has(t)) byTeam.set(t, []);
        byTeam.get(t).push(p);
      }
      const teams = [...byTeam.entries()].sort((a, b) => a[0] - b[0]);
      teams.forEach(([team, members], idx) => {
        const side = idx % 2 === 0 ? 'left' : 'right';
        const color = TEAM_COLORS[team % TEAM_COLORS.length];
        const groupEl = document.createElement('div');
        groupEl.className = `arena-team arena-team--${side}`;
        groupEl.dataset.team = String(team);
        const label = document.createElement('span');
        label.className = 'arena-team__label';
        label.textContent = `Eq. ${teamLetter(team)}`;
        groupEl.append(label);
        const row = document.createElement('div');
        row.className = 'arena-team__row';
        members.slice(0, 4).forEach((m) => {
          const f = document.createElement('div');
          f.className = 'arena-fighter';
          f.dataset.pid = String(m.participantId);
          f.dataset.team = String(team);
          f.innerHTML = `${fighterSvg(color, side === 'right')}<span class="arena-fighter__name">${shortLabel(m.name)}</span>`;
          row.append(f);
          fighters.push(f);
        });
        groupEl.append(row);
        stage.append(groupEl);
      });
      return;
    }

    const list = players.length
      ? players.slice(0, 8)
      : [
          { participantId: -1, name: 'Jugador 1' },
          { participantId: -2, name: 'Jugador 2' },
          { participantId: -3, name: 'Jugador 3' },
        ];
    const row = document.createElement('div');
    row.className = 'arena-ffa';
    list.forEach((p, i) => {
      const f = document.createElement('div');
      f.className = 'arena-fighter';
      f.dataset.pid = String(p.participantId);
      const color = TEAM_COLORS[i % TEAM_COLORS.length];
      f.innerHTML = `${fighterSvg(color, i % 2 === 1)}<span class="arena-fighter__name">${shortLabel(p.name)}</span>`;
      row.append(f);
      fighters.push(f);
    });
    stage.append(row);
  }

  buildFighters();

  const banner = document.createElement('div');
  banner.className = 'arena-banner';
  banner.hidden = true;
  el.append(banner);

  let fightTimer = 0;
  let round = 0;
  const STYLE_CFG = {
    espadas: {
      interval: 560,
      hits: ['¡CLANG!', '¡TAJO!', '¡ZAS!', '¡CRIT!'],
      colors: ['var(--changed)', 'var(--gold)', 'var(--ink)', 'var(--noel-red)'],
      effect: 'slash',
    },
    magia: {
      interval: 620,
      hits: ['¡ZAP!', '¡ARCANA!', '¡RAYO!', '¡BOOM!'],
      colors: ['var(--thanos)', 'var(--gold)', 'var(--ink)'],
      effect: 'bolt',
    },
    nieve: {
      interval: 520,
      hits: ['¡PLAF!', '¡FRÍO!', '¡BOLA!', '¡ZAS!'],
      colors: ['var(--ink)', 'var(--noel-red)', 'var(--noel-green)'],
      effect: 'snowball',
    },
    relampago: {
      interval: 420,
      hits: ['¡FLASH!', '¡VELOZ!', '¡POW!', '¡COMBO!'],
      colors: ['var(--changed)', 'var(--ink)', 'var(--gold-light)'],
      effect: 'lightning',
    },
    super: {
      interval: 720,
      hits: ['¡SMASH!', '¡IMPACTO!', '¡BOOM!', '¡KRAKOOM!'],
      colors: ['var(--noel-red)', 'var(--changed)', 'var(--gold)'],
      effect: 'shockwave',
    },
  };
  const cfg = STYLE_CFG[fightStyle];

  function spawnBurst(count = 14, spread = 12, colors = ['var(--changed)', 'var(--noel-red)', 'var(--gold)', 'var(--ink)']) {
    if (stopped || preview) return;
    for (let k = 0; k < count; k++) {
      const sp = document.createElement('span');
      sp.className = 'arena-spark';
      sp.style.background = colors[k % colors.length];
      const angle = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.45;
      const dist = 4 + Math.random() * spread;
      sp.style.setProperty('--sx', `${(Math.cos(angle) * dist).toFixed(1)}`);
      sp.style.setProperty('--sy', `${(Math.sin(angle) * dist).toFixed(1)}`);
      el.append(sp);
      later(520, () => sp.remove());
    }
  }

  function spawnEffect(dir) {
    if (cfg.effect === 'slash') {
      const slash = document.createElement('span');
      slash.className = 'arena-slash';
      el.append(slash);
      later(260, () => slash.remove());
    } else if (cfg.effect === 'bolt' || cfg.effect === 'snowball') {
      const proj = document.createElement('span');
      proj.className = cfg.effect === 'bolt' ? 'arena-bolt' : 'arena-snowball';
      proj.dataset.dir = dir > 0 ? 'r' : 'l';
      el.append(proj);
      later(420, () => proj.remove());
    } else if (cfg.effect === 'lightning') {
      const zap = document.createElement('span');
      zap.className = 'arena-lightning';
      zap.style.left = `${35 + Math.random() * 30}%`;
      el.append(zap);
      later(240, () => zap.remove());
    } else if (cfg.effect === 'shockwave') {
      const wave = document.createElement('span');
      wave.className = 'arena-shockwave';
      el.append(wave);
      later(480, () => wave.remove());
    }
  }

  function clashStep() {
    if (stopped || preview) return;
    round += 1;

    if (!motionReduced()) {
      el.classList.remove('is-shake');
      requestAnimationFrame(() => {
        if (!stopped) el.classList.add('is-shake');
      });
      later(240, () => el.classList.remove('is-shake'));
    }

    spawnEffect(round % 2 === 0 ? 1 : -1);

    const pop = document.createElement('span');
    pop.className = 'arena-pop';
    pop.textContent = cfg.hits[round % cfg.hits.length];
    pop.style.setProperty('--px', `${((Math.random() - 0.5) * 16).toFixed(1)}`);
    el.append(pop);
    later(620, () => pop.remove());

    spawnBurst(fightStyle === 'super' ? 16 : 10, fightStyle === 'super' ? 14 : 10, cfg.colors);

    if (fighters.length) {
      const attackerIdx = round % fighters.length;
      const targetIdx = (attackerIdx + Math.max(1, Math.floor(fighters.length / 2))) % fighters.length;
      const attacker = fighters[attackerIdx];
      const target = fighters[targetIdx];
      attacker.classList.add('is-attack');
      target.classList.add('is-hit', 'is-knockback');
      later(260, () => {
        attacker.classList.remove('is-attack');
        target.classList.remove('is-hit', 'is-knockback');
      });
    }
  }

  function startFight() {
    if (preview) return;
    el.dataset.state = 'fighting';
    banner.textContent = FIGHT_STYLES[fightStyle]?.toUpperCase() ?? '¡A LUCHAR!';
    banner.hidden = false;
    if (fightTimer) return;
    clashStep();
    fightTimer = setInterval(clashStep, cfg.interval);
  }

  function playVictory(result, winner) {
    if (stopped) return Promise.resolve();
    clearInterval(fightTimer);
    fightTimer = 0;
    const winIds = new Set(
      result?.placements?.find((p) => p.place === 1)?.participantIds ?? winner?.participantIds ?? [],
    );
    const winTeam = result?.placements?.find((p) => p.place === 1)?.team ?? winner?.team ?? null;

    el.dataset.state = 'victory';
    el.classList.add('is-shake');
    later(320, () => el.classList.remove('is-shake'));
    spawnBurst(24, 18, ['var(--noel-red)', 'var(--noel-green)', 'var(--gold)', 'var(--ink)', 'var(--changed)']);

    const awardMap = new Map(
      (result?.individualAwards ?? []).map((a) => [a.participantId, a.delta]),
    );
    const firstPoints = result?.pointsByPlace?.[0] ?? winner?.points ?? 0;

    for (const f of fighters) {
      f.classList.remove('is-hit', 'is-attack', 'is-knockback');
      const pid = Number(f.dataset.pid);
      const team = f.dataset.team !== undefined ? Number(f.dataset.team) : null;
      const isWin = winTeam !== null ? team === winTeam : winIds.has(pid);
      const delta = awardMap.has(pid) ? awardMap.get(pid) : isWin ? firstPoints : 0;
      f.classList.toggle('is-winner', isWin);
      f.classList.toggle('is-defeated', !isWin);
      if (delta > 0) {
        const pts = document.createElement('span');
        pts.className = 'arena-points';
        pts.textContent = `+${delta}`;
        f.append(pts);
      }
      if (!isWin && delta === 0) {
        const ko = document.createElement('span');
        ko.className = 'arena-ko';
        ko.textContent = 'K.O.';
        f.append(ko);
      }
    }
    for (const tEl of stage.querySelectorAll('.arena-team')) {
      const team = Number(tEl.dataset.team);
      const isWin = winTeam !== null && team === winTeam;
      tEl.classList.toggle('is-winner', isWin);
      tEl.classList.toggle('is-defeated', winTeam !== null && !isWin);
    }

    if (winTeam !== null) {
      banner.textContent = `¡EQUIPO ${teamLetter(winTeam)} GANA!`;
      banner.hidden = false;
    } else if (winIds.size) {
      const firstWinner = fighters.find((f) => winIds.has(Number(f.dataset.pid)));
      const label = firstWinner?.querySelector('.arena-fighter__name')?.textContent;
      banner.textContent = label ? `¡${label.toUpperCase()} GANA!` : '¡VICTORIA!';
      banner.hidden = false;
    }

    if (preview) {
      return Promise.resolve();
    }
    return new Promise((resolve) => later(2500, resolve));
  }

  function destroy() {
    stopped = true;
    clearInterval(fightTimer);
    fightTimer = 0;
    for (const id of timers) clearTimeout(id);
    timers.clear();
    el.remove();
  }

  return { el, startFight, playVictory, destroy };
}
