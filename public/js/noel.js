// Navidad en /pantalla: nieve que cae y una guirnalda de luces en el borde de arriba.
// Todo se dibuja en un canvas de 384×216 (2 píxeles por unidad) que se amplía sin suavizar, y se repinta
// 12 veces por segundo: la nieve avanza a saltos, las luces se prenden por turnos.
//
// La nieve queda detrás del contenido (el canvas va primero en el escenario y no recibe clics), así que
// nunca tapa un texto. La guirnalda vive en los primeros 3u de arriba, encima del marco, sin tocarlo.

const FPS = 12;
const rand = (a, b) => a + Math.random() * (b - a);

export function createNoel({ canvas }) {
  const W = canvas.width;
  let H = canvas.height;
  const ctx = canvas.getContext('2d');
  let timer = 0;
  let on = false;
  let still = false; // sin movimiento: solo la guirnalda quieta
  let storm = 0; // ventisca: hasta cuándo (performance.now)
  let flakes = [];
  let t0 = 0;
  const css = getComputedStyle(canvas);
  const color = (name, fallback) => css.getPropertyValue(name).trim() || fallback;

  const flake = (anywhere = true) => ({
    x: rand(0, W),
    y: anywhere ? rand(0, H) : rand(-10, 0),
    vy: rand(8, 20),
    vx: rand(-2.5, 2.5),
    s: Math.random() < 0.12 ? 3 : Math.random() < 0.24 ? 2 : 1,
    a: [0.35, 0.55, 0.85][Math.floor(Math.random() * 3)],
  });

  function reset() {
    flakes = Array.from({ length: 110 }, () => flake());
  }

  // La guirnalda: seis arcos de lado a lado, con focos de cuatro colores.
  const bulbs = [];
  (function layout() {
    const arcs = 6;
    const x0 = 4;
    const x1 = W - 4;
    const per = (x1 - x0) / arcs;
    let i = 0;
    for (let a = 0; a < arcs; a++) {
      for (let k = 0; k <= 6; k++) {
        if (k === 6 && a < arcs - 1) continue;
        const t = k / 6;
        const x = Math.round(x0 + a * per + t * per);
        const y = Math.round(1 + 3 * Math.sin(Math.PI * t));
        bulbs.push({ x, y, i: i++ });
      }
    }
  })();

  // Estrellitas navideñas en los bordes superiores/laterales.
  const stars = [
    { x: 18, y: 12, p: 0 },
    { x: 46, y: 10, p: 1 },
    { x: 96, y: 9, p: 2 },
    { x: 162, y: 11, p: 3 },
    { x: 224, y: 10, p: 1 },
    { x: 288, y: 9, p: 2 },
    { x: 338, y: 11, p: 0 },
    { x: 366, y: 13, p: 3 },
  ];

  function paintGarland(t) {
    const pine = color('--noel-green', '#3fae6a');
    const wire = color('--line-strong', '#777');
    const hues = [
      color('--noel-red', '#e0483a'),
      color('--noel-green', '#3fae6a'),
      color('--gold', '#ffd54a'),
      color('--ink', '#faf8f3'),
    ];
    const dim = color('--ink-3', '#aaa');
    ctx.globalAlpha = 1;
    // Cable y ramitas de pino a lo largo de los arcos.
    const arcs = 6;
    const per = (W - 8) / arcs;
    for (let x = 4; x <= W - 4; x++) {
      const t01 = ((x - 4) % per) / per;
      const y = Math.round(3 * Math.sin(Math.PI * t01));
      ctx.fillStyle = wire;
      ctx.fillRect(x, y, 1, 1);
      if (x % 3 === 0) {
        ctx.fillStyle = pine;
        ctx.fillRect(x, y + 1, 1, 1);
      }
    }
    const phase = still ? 0 : Math.floor(t / 400);
    for (const b of bulbs) {
      const lit = (b.i + phase) % 4 !== 0;
      const col = hues[b.i % hues.length];
      if (lit) {
        // Destello pixelado alrededor del foco encendido.
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(b.x - 2, b.y + 2, 1, 1);
        ctx.fillRect(b.x + 2, b.y + 2, 1, 1);
        ctx.fillRect(b.x, b.y + 4, 1, 1);
      }
      ctx.fillStyle = lit ? col : dim;
      ctx.globalAlpha = lit ? 1 : 0.3;
      ctx.fillRect(b.x - 1, b.y + 1, 3, 3); // foco
      ctx.fillStyle = wire;
      ctx.globalAlpha = 1;
      ctx.fillRect(b.x, b.y, 1, 1); // casquillo
    }
    // Estrellitas que titilan.
    const starPhase = still ? 0 : Math.floor(t / 550);
    const gold = color('--gold', '#ffd54a');
    for (const s of stars) {
      const x = Math.round(s.x * W / 384);
      const bright = (s.p + starPhase) % 3 === 0;
      ctx.fillStyle = gold;
      ctx.globalAlpha = bright ? 0.85 : 0.2;
      ctx.fillRect(x, s.y, 1, 1);
      if (bright) {
        ctx.fillRect(x - 1, s.y, 1, 1);
        ctx.fillRect(x + 1, s.y, 1, 1);
        ctx.fillRect(x, s.y - 1, 1, 1);
        ctx.fillRect(x, s.y + 1, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  function paintCornerTree(x, y, t, flip = false) {
    const green = color('--noel-green', '#3fae6a');
    const red = color('--noel-red', '#e0483a');
    const gold = color('--gold', '#ffd54a');
    const trunk = color('--gold-dark', '#8b6a3a');
    const ink = color('--ink', '#faf8f3');
    const phase = still ? 0 : Math.floor(t / 500);
    // Estrella arriba del abeto.
    ctx.globalAlpha = 1;
    ctx.fillStyle = phase % 2 === 0 ? gold : ink;
    ctx.fillRect(x + 3, y, 1, 1);
    // Copa del árbol (7px de ancho, 7px de alto).
    ctx.fillStyle = green;
    ctx.fillRect(x + 3, y + 1, 1, 1);
    ctx.fillRect(x + 2, y + 2, 3, 1);
    ctx.fillRect(x + 2, y + 3, 3, 1);
    ctx.fillRect(x + 1, y + 4, 5, 1);
    ctx.fillRect(x + 1, y + 5, 5, 1);
    ctx.fillRect(x, y + 6, 7, 1);
    ctx.fillRect(x, y + 7, 7, 1);
    // Tronco.
    ctx.fillStyle = trunk;
    ctx.fillRect(x + 3, y + 8, 1, 2);
    // Luces en el árbol.
    const lights = [
      [x + 3, y + 2, red],
      [x + 2, y + 4, gold],
      [x + 4, y + 5, ink],
      [x + 1, y + 6, red],
      [x + 5, y + 7, gold],
    ];
    lights.forEach(([lx, ly, col], idx) => {
      const onLight = (idx + phase) % 2 === 0;
      ctx.fillStyle = onLight ? col : green;
      ctx.fillRect(lx, ly, 1, 1);
    });
    // Regalo junto al árbol.
    const gx = flip ? x - 6 : x + 8;
    const gy = y + 6;
    ctx.fillStyle = flip ? green : red;
    ctx.fillRect(gx, gy, 4, 4);
    ctx.fillStyle = gold;
    ctx.fillRect(gx + 1, gy, 1, 4);
    ctx.fillRect(gx, gy + 1, 4, 1);
    ctx.fillRect(gx + 1, gy - 1, 2, 1);
  }

  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    const t = now - t0;
    const stormy = now < storm;
    ctx.fillStyle = color('--ink', '#faf8f3');
    if (!still) {
      const want = stormy ? 280 : 110;
      while (flakes.length < want) flakes.push(flake(false));
      const dt = 1 / FPS;
      for (const f of flakes) {
        f.y += f.vy * dt * (stormy ? 3.2 : 1);
        f.x += (f.vx + (stormy ? -26 : Math.sin(t / 850 + f.y / 28) * 3.5)) * dt;
        if (f.y > H || f.x < -4) {
          if (flakes.length > 110 && !stormy) f.dead = true;
          else {
            f.y = rand(-8, 0);
            f.x = stormy ? rand(0, W + 60) : rand(0, W);
          }
        }
        ctx.globalAlpha = f.a;
        const fx = Math.floor(f.x);
        const fy = Math.floor(f.y);
        if (f.s === 3) {
          ctx.fillRect(fx, fy - 1, 1, 3);
          ctx.fillRect(fx - 1, fy, 3, 1);
        } else {
          ctx.fillRect(fx, fy, f.s, f.s);
        }
      }
      if (!stormy && flakes.length > 110) flakes = flakes.filter((f) => !f.dead);
      ctx.globalAlpha = 1;
    }
    paintGarland(t);
    paintCornerTree(3, H - 11, t, false);
    paintCornerTree(W - 10, H - 11, t, true);
  }

  function start() {
    if (timer) return;
    t0 = performance.now();
    reset();
    frame(t0);
    if (!still) timer = setInterval(() => frame(performance.now()), 1000 / FPS);
    else timer = -1;
  }

  function stop() {
    if (timer > 0) clearInterval(timer);
    timer = 0;
    ctx.clearRect(0, 0, W, H);
  }

  return {
    resize(height) {
      if (height === H) return;
      H = height;
      canvas.height = H;
      reset();
      if (on) frame(performance.now());
    },
    // on: ¿tema encendido? calm: con movimiento reducido solo queda la guirnalda quieta.
    set(next, { calm = false } = {}) {
      if (next === on && still === calm) return;
      on = next;
      still = calm;
      stop();
      canvas.hidden = !on;
      if (on) start();
    },
    // Ventisca por `ms` milisegundos.
    blizzard(ms) {
      if (!on || still) return;
      storm = performance.now() + ms;
    },
    get on() {
      return on;
    },
  };
}
