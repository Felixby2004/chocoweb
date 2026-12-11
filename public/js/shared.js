// Constantes y utilidades que comparten el servidor y los dos clientes.

export const SCENES = ['contador', 'itinerario', 'sorteo', 'leaderboard', 'premios'];

export const SCENE_LABEL = {
  contador: 'Contador',
  itinerario: 'Itinerario',
  sorteo: 'Sorteo',
  leaderboard: 'Leaderboard',
  premios: 'Premios Sistemas',
};

export function activityTypeKey(type) {
  if (type === 'dinamica' || type === 'dinámica') return 'dinamica';
  return ['juego', 'reto'].includes(type) ? type : 'juego';
}

export function activityTypeLabel(type) {
  return { juego: 'juego', dinamica: 'dinámica', reto: 'reto' }[activityTypeKey(type)];
}

// Duración de los giros en milisegundos. El servidor marca cuándo empieza cada giro;
// las pantallas animan hasta el resultado que el servidor ya decidió.
export const SPIN = {
  game: 4200,
  player: 3600,
  stagger: 520,
};

export const MAX_SLOTS = 16;
export const DEFAULT_POINTS_BY_PLACE = [100, 50, 25, 0];

// Desempates. A veces dos candidatos se quedan con un solo cupo y lo deciden en un duelo a pantalla completa.
// El servidor elige quién gana y qué duelo toca; /pantalla solo lo anima. `ms` es lo que dura el duelo entero
// (entrada y salida incluidas), igual en todas las pantallas para que sigan sincronizadas.
// Cada duelo es un arranque dramático (DUEL.lead: cartel de empate, presentación, cara a cara con el latido) y el guion
// de la pelea. ms es todo el duelo, con las dos cortinas; beat es el latido del cara a cara, en ms.
const LEAD = 2600;
export const DUELS = {
  vaqueros: { label: 'Vaqueros', ms: 9500 + LEAD, beat: 900 },
  samurai: { label: 'Samurái', ms: 10000 + LEAD, beat: 1100 },
  tanques: { label: 'Tanques', ms: 10000 + LEAD, beat: 650 },
  magos: { label: 'Magos', ms: 10000 + LEAD, beat: 800 },
  nieve: { label: 'Bolas de nieve', ms: 10000 + LEAD, beat: 600 },
  sumo: { label: 'Sumo', ms: 10000 + LEAD, beat: 860 },
};
export const DUEL_KINDS = Object.keys(DUELS);
export const FIGHT_STYLES = {
  espadas: 'Duelo de espadas',
  magia: 'Batalla mágica',
  nieve: 'Guerra de nieve',
  relampago: 'Asalto relámpago',
  super: 'Choque titánico',
};
export const FIGHT_STYLE_KEYS = Object.keys(FIGHT_STYLES);
export const DUEL = {
  lead: LEAD, // lo que se agrega al guion de cada duelo para el arranque dramático
  chance: 0.1, // probabilidad de que un sorteo de jugadores traiga un desempate
  beat: 1400, // cuánto se ve la ruleta atascada entre los dos nombres antes del duelo
  respin: 1800, // la ruleta vuelve a girar y se queda en el ganador
};

export function slotsOf(game) {
  return game.mode === 'teams' ? game.teams * game.perTeam : game.players;
}

export function playersSpinMs(count) {
  return SPIN.player + SPIN.stagger * Math.max(0, count - 1);
}

// Desde que empieza el sorteo de jugadores hasta que todo queda quieto: giros, y si hay empate, el duelo y el giro final.
export function playersSettleMs(d) {
  const spin = playersSpinMs(d.players.length);
  return d.tie ? spin + DUEL.beat + (DUELS[d.tie.duel]?.ms ?? 0) + DUEL.respin : spin;
}

// Segundos desde la medianoche en la zona del evento. Se usa para la cuenta del siguiente bloque.
const dayFormats = new Map();
function secondsOfDay(ms, tz) {
  let fmt = dayFormats.get(tz);
  if (!fmt) {
    const opts = { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' };
    try {
      fmt = new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: tz });
    } catch {
      fmt = new Intl.DateTimeFormat('en-GB', opts);
    }
    dayFormats.set(tz, fmt);
  }
  let h = 0;
  let m = 0;
  let s = 0;
  for (const p of fmt.formatToParts(new Date(ms))) {
    if (p.type === 'hour') h = Number(p.value);
    else if (p.type === 'minute') m = Number(p.value);
    else if (p.type === 'second') s = Number(p.value);
  }
  return h * 3600 + m * 60 + s;
}

// Diferencia en segundos hasta una hora HH:MM del mismo día del evento.
// Negativa si esa hora ya pasó: el itinerario va atrasado y se muestra así.
export function secondsUntil(time, tz, now) {
  const [h, m] = String(time).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 3600 + m * 60 - secondsOfDay(now, tz);
}

// Dirección en hexadecimal de un participante o de un juego: 0x0007.
export function hex(n, width = 4) {
  return '0x' + Math.max(0, n | 0).toString(16).toUpperCase().padStart(width, '0');
}

export function teamLetter(i) {
  return String.fromCharCode(65 + (i % 26));
}

export function modeText(game) {
  if (game.mode === 'teams') {
    return `por equipos · ${game.teams} equipos de ${game.perTeam}`;
  }
  return `todos contra todos · ${game.players} jugadores`;
}

// Iconos pixel art de 8x8 para actividades (datos puros).
export const ACTIVITY_ICONS = {
  joystick: {
    label: 'Mando',
    rows: [
      '...##...',
      '...##...',
      '.######.',
      '########',
      '##.##.##',
      '########',
      '.######.',
      '..#..#..',
    ],
  },
  keyboard: {
    label: 'Teclado',
    rows: [
      '........',
      '########',
      '#.#.#.#.',
      '########',
      '#.#.#.#.',
      '#..###.#',
      '########',
      '........',
    ],
  },
  bug: {
    label: 'Bug',
    rows: [
      '..#..#..',
      '...##...',
      '.######.',
      '#.####.#',
      '.######.',
      '#..##..#',
      '.######.',
      '..#..#..',
    ],
  },
  terminal: {
    label: 'Terminal',
    rows: [
      '########',
      '#......#',
      '#.#....#',
      '#..#...#',
      '#.#....#',
      '#..###.#',
      '#......#',
      '########',
    ],
  },
  brush: {
    label: 'Pincel',
    rows: [
      '......##',
      '.....###',
      '....###.',
      '...##...',
      '..##....',
      '.###....',
      '###.....',
      '##......',
    ],
  },
  network: {
    label: 'Red',
    rows: [
      '...##...',
      '...##...',
      '...##...',
      '.######.',
      '.#....#.',
      '##....##',
      '##....##',
      '........',
    ],
  },
  mask: {
    label: 'Máscara',
    rows: [
      '.######.',
      '########',
      '#.#..#.#',
      '########',
      '###..###',
      '.######.',
      '..####..',
      '........',
    ],
  },
  gift: {
    label: 'Regalo',
    rows: [
      '..#..#..',
      '.######.',
      '########',
      '###..###',
      '###..###',
      '########',
      '########',
      '........',
    ],
  },
  trophy: {
    label: 'Trofeo',
    rows: [
      '.######.',
      '########',
      '#.####.#',
      '#.####.#',
      '.######.',
      '..####..',
      '...##...',
      '.######.',
    ],
  },
  bolt: {
    label: 'Rayo',
    rows: [
      '....###.',
      '...###..',
      '..###...',
      '.######.',
      '...###..',
      '..###...',
      '.###....',
      '.#......',
    ],
  },
  star: {
    label: 'Estrella',
    rows: [
      '...##...',
      '...##...',
      '########',
      '.######.',
      '..####..',
      '.##..##.',
      '##....##',
      '........',
    ],
  },
  dice: {
    label: 'Dado',
    rows: [
      '########',
      '#......#',
      '#.#..#.#',
      '#......#',
      '#..##..#',
      '#......#',
      '#.#..#.#',
      '########',
    ],
  },
  saludo: {
    label: 'Saludo',
    rows: [
      '..##.##.',
      '..##.##.',
      '..##.##.',
      '..#####.',
      '.#######',
      '.######.',
      '..####..',
      '...#....',
    ],
  },
};

export const ACTIVITY_ICON_KEYS = Object.keys(ACTIVITY_ICONS);

export function defaultActivityIcon(type) {
  const key = activityTypeKey(type);
  if (key === 'dinamica') return 'mask';
  if (key === 'reto') return 'bolt';
  return 'joystick';
}

export function normalizeActivityIcon(icon, type) {
  const key = String(icon ?? '').trim();
  return Object.hasOwn(ACTIVITY_ICONS, key) ? key : defaultActivityIcon(type);
}
