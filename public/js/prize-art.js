import { html } from './dom.js';
import { pathsOf } from './sprites.js';

const HEART = [
  '.aa...aa.', 'aaaa.aaaa', 'abaa.aaaa', 'abaaaaaaa', 'aaaaaaaaa',
  '.aaaaaaa.', '..aaaaa..', '...aaa...', '....a....',
];

const MUG = [
  '.bbbbbb...', 'bbbbbbba..', 'bbaabaaaa.', '.aaaaaa.aa', '.abaaa..aa',
  '.abaaaaaa.', '.abaaaaa..', '.aaaaaa...', '.aaaaaa...', '..bbbb....',
];

const ART = {
  pareja: {
    motif: pathsOf(HEART),
    stamps: [[17, 9, 3], [47, 20, 1], [10, 35, 1], [8, 45, 1.5], [31, 51, 1],
      [122, 10, 2.5], [146, 32, 1], [125, 45, 1], [136, 45, 1.7], [109, 53, 1]],
  },
  cerveza: {
    motif: pathsOf(MUG),
    stamps: [[13, 11, 3], [44, 26, 1.3], [8, 40, 1.8], [31, 49, 1.1],
      [121, 10, 2.8], [146, 34, 1.1], [132, 41, 1.9], [112, 49, 1.1]],
  },
};

export function prizeTheme(title) {
  switch (String(title ?? '').trim().replace(/\s+/g, ' ').toLowerCase()) {
    case 'a la pareja del año': return 'pareja';
    case 'al borracho del año': return 'cerveza';
    default: return '';
  }
}

export function prizeBackdrop(theme) {
  if (!theme) return '';
  const { motif, stamps } = ART[theme];
  return html`<svg class="prize-backdrop" viewBox="0 0 160 74" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
    ${stamps.map(([x, y, scale]) => html`<g transform="translate(${x} ${y}) scale(${scale})">
      <path class="prize-backdrop-main" d="${motif.a}"/><path class="prize-backdrop-detail" d="${motif.b}"/>
    </g>`)}
  </svg>`;
}
