import { $, html, mount } from './dom.js';
import { CONFESSION_TIMING as TIMING } from './shared.js';
import { CLAUDE, svgInner } from './sprites.js';

const FACES = [
  { label: 'Risa', lines: 'M4 2h2v1H4zM10 2h2v1h-2zM6 4h4v2H6z', motion: [[0, 0], [0, -2], [0, -4], [0, -2]] },
  { label: 'Alegría', lines: 'M4 2h2v1H4zM10 2h2v1h-2zM5 3h1v1H5zM10 3h1v1h-1zM6 4h1v1H6zM9 4h1v1H9zM7 5h2v1H7z', motion: [[0, 0], [0, -3], [0, -8], [0, -5], [0, -2], [0, 0]] },
  { label: 'Tristeza', lines: 'M4 2h2v1H4zM10 2h2v1h-2zM7 4h2v1H7zM6 5h1v1H6zM9 5h1v1H9z', marks: 'M5 3h1v2H5zM10 3h1v2h-1z', motion: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { label: 'Enojo', lines: 'M4 1h1v1H4zM5 2h2v1H5zM11 1h1v1h-1zM9 2h2v1H9zM6 5h4v1H6z', motion: [[0, 0], [-2, 0], [2, 0], [0, 0]] },
  { label: 'Sorpresa', lines: 'M5 1h1v2H5zM10 1h1v2h-1zM7 4h2v2H7z', motion: [[0, 0], [0, -5], [0, -9], [0, -5], [0, -1], [0, 0]] },
];

const PAPERS = ['rosa', 'dorado', 'cielo', 'lila', 'menta'];

// Cada grupo de cinco baraja los colores y las reacciones con la semilla de la sesión.
function shuffle(items, seed, round) {
  const deck = [...items];
  let random = (seed + Math.imul(round + 1, 0x9e3779b9)) | 0;
  if (!random) random = 1;
  for (let i = deck.length - 1; i > 0; i--) {
    random ^= random << 13;
    random ^= random >>> 17;
    random ^= random << 5;
    const j = (random >>> 0) % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function shuffledItem(items, seed, slot) {
  const round = Math.floor(slot / items.length);
  const index = slot % items.length;
  const deck = shuffle(items, seed, round);
  // Cambiar los dos primeros deja el último intacto y evita repetir al empezar otra ronda.
  if (round > 0 && index < 2 && deck[0] === shuffle(items, seed, round - 1).at(-1)) {
    return deck[1 - index];
  }
  return deck[index];
}

export function confessionFrame({ startedAt, seed }, now) {
  const frame = Math.floor(Math.max(0, now - startedAt) / TIMING.step);
  const ms = frame * TIMING.step;
  const slot = Math.floor(ms / TIMING.cycle);
  const time = ms % TIMING.cycle;
  return { frame, time, face: shuffledItem(FACES, seed, slot), paper: shuffledItem(PAPERS, seed ^ 0x78dd2eb4, slot),
    nextPaper: shuffledItem(PAPERS, seed ^ 0x78dd2eb4, slot + 1) };
}

function pose({ time, face }) {
  if (time < TIMING.pick) {
    const p = time / TIMING.pick;
    return { x: Math.round(31 + 63 * p), y: Math.round(39 - 10 * Math.sin(p * Math.PI)), lean: [-Math.round(9 * (1 - p)), 0] };
  }
  if (time < TIMING.react) return { x: 94, y: 39 - (Math.floor(time / (TIMING.step * 5)) % 2) };
  if (time < TIMING.toss) {
    const i = Math.floor((time - TIMING.react) / TIMING.step);
    return { x: 98, y: 42, reaction: true, lean: face.motion[i % face.motion.length] };
  }
  const p = Math.min(1, (time - TIMING.toss) / (TIMING.land - TIMING.toss));
  return { x: Math.round(98 + 36 * p), y: Math.round(42 + 3 * p - 21 * Math.sin(p * Math.PI)), turn: Math.round(p * 270),
    lid: Math.round(-33 * Math.sin(p * Math.PI)), dropped: time >= TIMING.land };
}

export function createConfessionsScene(root, { now, still }) {
  mount(root, html`<section class="sc sc-confessions">
    <h1 class="title">Confesiones</h1>
    <svg class="confession-stage" viewBox="0 0 160 72" shape-rendering="crispEdges" role="img"
      aria-label="Claude lee papelitos de colores, reacciona y los tira a la papelera">
      <path class="confession-floor" d="M6 59h148v1H6zM23 63h114v1H23zM43 67h74v1H43z"/>
      <g class="confession-desk">
        <path d="M16 45h34v4H16zM19 49h3v10h-3zM44 49h3v10h-3z"/>
        <path class="confession-edge" d="M16 45h34v1H16z"/>
        <path class="confession-page" data-paper="lila" d="M22 43h18v2H22z"/>
        <path class="confession-page" data-paper="cielo" d="M25 41h18v2H25z"/>
        <path class="confession-page" data-stack d="M27 39h13v2H27z"/>
      </g>
      <g data-claude>
        <g transform="translate(54 27) scale(4)" data-sprite></g>
      </g>
      <g data-slip>
        <path class="confession-page" d="M0 0h13v7H0z"/>
        <path class="confession-page-lines" d="M2 2h9v1H2zM2 4h6v1H2z"/>
      </g>
      <g class="confession-bin">
        <path d="M123 42h22v5h-1v6h-1v6h-18v-6h-1v-6h-1z"/>
        <path class="confession-bin-slats" d="M127 46h2v10h-2zM133 46h2v10h-2zM139 46h2v10h-2z"/>
        <path class="confession-edge" data-lid d="M128 38h12v2h5v1h2v2h-26v-2h2v-1h5z"/>
      </g>
      <text class="confession-reaction" data-reaction x="80" y="14" text-anchor="middle"></text>
    </svg>
  </section>`);

  const sprite = $('[data-sprite]', root);
  sprite.innerHTML = svgInner(CLAUDE.stand) + '<path class="confession-face-mask"/><path class="confession-face"/><path class="confession-tears"/>';
  const mask = $('.confession-face-mask', sprite);
  const expression = $('.confession-face', sprite);
  const tears = $('.confession-tears', sprite);
  const claude = $('[data-claude]', root);
  const slip = $('[data-slip]', root);
  const stack = $('[data-stack]', root);
  const lid = $('[data-lid]', root);
  const caption = $('[data-reaction]', root);
  let session;
  let painted;
  let raf = 0;

  function draw() {
    const staticView = still();
    const frame = confessionFrame(session, staticView ? session.startedAt + TIMING.pick : now());
    if (frame.frame === painted) return;
    painted = frame.frame;
    const p = pose(frame);
    const [dx, dy] = p.lean ?? [0, 0];
    claude.setAttribute('transform', `translate(${dx} ${dy})`);
    mask.setAttribute('d', p.reaction ? 'M4 1h8v5H4z' : '');
    expression.setAttribute('d', p.reaction ? frame.face.lines : '');
    tears.setAttribute('d', p.reaction ? frame.face.marks ?? '' : '');
    const label = p.reaction ? frame.face.label : '';
    if (caption.textContent !== label) caption.textContent = label;
    slip.dataset.paper = frame.paper;
    stack.dataset.paper = frame.nextPaper;
    slip.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.turn ?? 0} 6 3)`);
    slip.setAttribute('visibility', p.dropped ? 'hidden' : 'visible');
    lid.setAttribute('transform', `rotate(${p.lid ?? 0} 145 42)`);
  }

  function tick() {
    raf = 0;
    draw();
    if (!still()) raf = requestAnimationFrame(tick);
  }

  function resume() {
    if (session && !raf) tick();
  }

  return {
    update(state) {
      const next = state.confessions;
      if (!next) return;
      if (next.startedAt !== session?.startedAt || next.seed !== session?.seed) painted = undefined;
      session = next;
      resume();
    },
    tick: resume,
    destroy() { cancelAnimationFrame(raf); },
  };
}
