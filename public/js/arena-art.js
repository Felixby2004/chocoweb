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


const EQUIPMENT = {
  espadas: ['...II', '..II.', 'HII..', '.H...', 'H....'],
  magia: ['.PPP.', 'PIIIP', '.PPP.', '..H..', '..H..'],
  nieve: ['.III.', 'IIIII', 'IIIII', '.III.', '.....'],
  relampago: ['..HH.', '.HH..', '..HH.', '...H.', '..H..'],
  super: ['.HH..', 'HIIH.', 'HHHH.', '.HH..', '.....'],
  teclado: ['.....', 'IIIII', 'IHIHI', 'IIIII', '.....'],
  codigo: ['P...P', '.P.P.', 'P...P', 'IIIII', '.....'],
  dibujo: ['....I', '...HI', '..HH.', '.HH..', 'P....'],
  redes: ['.III.', 'I...I', '..H..', '.HPH.', '..H..'],
  mimica: ['.III.', 'I.I.I', 'IIIII', '.I.I.', '..I..'],
  regalos: ['.H.H.', '..H..', 'HHHHH', 'PHIHP', 'PHHHP'],
  trivia: ['.III.', 'I...I', '...I.', '..I..', '..I..'],
  dados: ['IIIII', 'IPIII', 'IIPII', 'IIIPI', 'IIIII'],
};

const FIGHTER_ROWS = [
  '..####..', '.######.', '.#.##.#.', '.######.', '..####..',
  '.######.', '.######.', '..#..#..', '..#..#..',
];

export function equipmentSvg(style, cssClass = '') {
  const pixels = EQUIPMENT[style] ?? EQUIPMENT.espadas;
  const colors = { I: 'var(--ink)', H: 'var(--gold-light)', P: 'var(--changed)' };
  const art = pixels.flatMap((row, y) => [...row].map((pixel, x) => colors[pixel]
    ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[pixel]}"/>` : '')).join('');
  return `<svg class="${cssClass}" viewBox="0 0 5 5" shape-rendering="crispEdges" aria-hidden="true">${art}</svg>`;
}

export function fighterSvg(color, style) {
  const body = FIGHTER_ROWS.flatMap((row, y) => [...row].map((pixel, x) => pixel === '#'
    ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${y === 2 && (x === 2 || x === 5) ? 'var(--ground)' : color}"/>` : '')).join('');
  return `<div class="arena-sprite" aria-hidden="true"><svg viewBox="0 0 8 9" shape-rendering="crispEdges">${body}</svg>${equipmentSvg(style, 'arena-tool')}</div>`;
}
