// Fondos pixel art de dinámicas y muñequitos para la arena de lucha y victoria.

const BACKDROPS = {
  arena: [
    '<rect x="4" y="3" width="2" height="17" fill="var(--line-strong)"/>',
    '<rect x="90" y="3" width="2" height="17" fill="var(--line-strong)"/>',
    '<rect x="6" y="6" width="84" height="1" fill="var(--line)"/>',
    '<rect x="6" y="10" width="84" height="1" fill="var(--line)"/>',
    '<rect x="6" y="14" width="84" height="1" fill="var(--line)"/>',
    '<rect x="2" y="20" width="92" height="2" fill="var(--line-strong)"/>',
    '<rect x="16" y="21" width="6" height="1" fill="var(--raise-2)"/>',
    '<rect x="45" y="21" width="6" height="1" fill="var(--raise-2)"/>',
    '<rect x="74" y="21" width="6" height="1" fill="var(--raise-2)"/>',
  ].join(''),
  console: [
    '<rect x="4" y="5" width="14" height="10" fill="var(--line)"/>',
    '<rect x="6" y="7" width="10" height="6" fill="var(--ground)"/>',
    '<rect x="7" y="8" width="4" height="1" fill="var(--line-strong)"/>',
    '<rect x="7" y="10" width="6" height="1" fill="var(--line-strong)"/>',
    '<rect x="78" y="5" width="14" height="10" fill="var(--line)"/>',
    '<rect x="80" y="7" width="10" height="6" fill="var(--ground)"/>',
    '<rect x="81" y="8" width="5" height="1" fill="var(--line-strong)"/>',
    '<rect x="81" y="10" width="3" height="1" fill="var(--line-strong)"/>',
    '<rect x="2" y="20" width="92" height="2" fill="var(--line-strong)"/>',
    '<rect x="22" y="19" width="52" height="1" fill="var(--line)"/>',
  ].join(''),
  festive: [
    '<rect x="8" y="8" width="1" height="1" fill="var(--gold-dark)"/>',
    '<rect x="7" y="9" width="3" height="2" fill="var(--noel-green)"/>',
    '<rect x="6" y="11" width="5" height="3" fill="var(--noel-green)"/>',
    '<rect x="5" y="14" width="7" height="4" fill="var(--noel-green)"/>',
    '<rect x="8" y="18" width="1" height="2" fill="var(--gold-dark)"/>',
    '<rect x="87" y="8" width="1" height="1" fill="var(--gold-dark)"/>',
    '<rect x="86" y="9" width="3" height="2" fill="var(--noel-green)"/>',
    '<rect x="85" y="11" width="5" height="3" fill="var(--noel-green)"/>',
    '<rect x="84" y="14" width="7" height="4" fill="var(--noel-green)"/>',
    '<rect x="87" y="18" width="1" height="2" fill="var(--gold-dark)"/>',
    '<rect x="2" y="20" width="92" height="2" fill="var(--line-strong)"/>',
  ].join(''),
};

export function backdropKind(game) {
  if (!game) return 'arena';
  if (game.type === 'dinamica' || game.icon === 'gift' || game.icon === 'mask') return 'festive';
  if (game.type === 'reto' || ['keyboard', 'bug', 'terminal', 'network'].includes(game.icon)) return 'console';
  return 'arena';
}

export function arenaBackdropSvg(game) {
  const kind = backdropKind(game);
  return `<svg class="arena-bg" viewBox="0 0 96 24" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${BACKDROPS[kind]}</svg>`;
}

// Muñequito pixel art 10x9 con espada pixelada y color configurable por bando/jugador.
const FIGHTER_ROWS = [
  '..####....',
  '.######...',
  '.#.##.#..#',
  '.######..#',
  '..####..##',
  '.######.#.',
  '.######...',
  '..#..#....',
  '..#..#....',
];

export function fighterSvg(color = 'var(--mascot)', flip = false) {
  const rects = [];
  FIGHTER_ROWS.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '#') continue;
      const isEye = y === 2 && (x === 2 || x === 5);
      const isBlade = x >= 8 && y <= 4;
      const isHilt = x >= 8 && y === 5;
      const fill = isEye ? 'var(--ground)' : isBlade ? 'var(--ink)' : isHilt ? 'var(--gold)' : color;
      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
    }
  });
  return `<svg class="arena-fighter__svg ${flip ? 'is-flip' : ''}" viewBox="0 0 10 9" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}
