// Dibuja el fondo de la portada (src/ui/theme/portada.svg): cielo de atardecer con
// estrellas, tres sierras, un castillo con banderas en un cerro y un bosque delante.
// Con semilla fija: siempre sale el mismo dibujo. Uso: node tools/make-title-art.mjs
import { writeFileSync } from 'node:fs';

const W = 1600;
const H = 900;

/** Aleatorio con semilla (mulberry32): el mismo dibujo en cada ejecución. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r = (n) => Math.round(n * 10) / 10;

/** Cresta de una sierra por desplazamiento del punto medio: puntos de izquierda a derecha. */
function ridge(random, base, height, roughness, steps = 7) {
  let points = [
    [-20, base - random() * height * 0.5],
    [W + 20, base - random() * height * 0.5],
  ];
  let spread = height * 1.4;
  for (let s = 0; s < steps; s++) {
    const next = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const y = (y0 + y1) / 2 + (random() - 0.5) * spread;
      next.push([(x0 + x1) / 2, Math.min(base + height * 0.15, Math.max(base - height, y))]);
      next.push(points[i]);
    }
    points = next;
    spread *= roughness;
  }
  return points;
}

const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${r(x)} ${r(y)}`).join('');
const area = (points) => `${line(points)}L${W + 20} ${H}L-20 ${H}Z`;

/** Altura de una cresta en `x` (interpolada). */
function heightAt(points, x) {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points.at(-1)[1];
}

/** Un abeto: tres pisos de ramas. */
function fir(x, ground, h) {
  const w = h * 0.36;
  const tiers = [0, 0.3, 0.56].map((k) => {
    const top = ground - h + h * k;
    const bottom = top + h * 0.5;
    const half = w * (0.55 + k * 0.8);
    return `M${r(x)} ${r(top)}L${r(x + half)} ${r(bottom)}L${r(x - half)} ${r(bottom)}Z`;
  });
  return (
    tiers.join('') +
    `M${r(x - w * 0.08)} ${r(ground - h * 0.1)}h${r(w * 0.16)}V${ground + 4}h${r(-w * 0.16)}Z`
  );
}

/** Almenas de una torre o muro: la silueta de arriba, de izquierda a derecha. */
function crenels(x, top, width, size) {
  const n = Math.max(2, Math.round(width / (size * 2)));
  const step = width / (n * 2 - 1);
  let d = '';
  for (let i = 0; i < n * 2 - 1; i++) {
    const up = i % 2 === 0;
    d += `M${r(x + i * step)} ${r(up ? top - size : top)}h${r(step)}V${top + 1}h${r(-step)}Z`;
  }
  return d;
}

/** El castillo: muralla, torres, torre del homenaje y banderas; ventanas encendidas. */
function castle(cx, ground) {
  const body = [];
  const windows = [];
  const flags = [];
  const tower = (x, w, h, roof) => {
    const top = ground - h;
    body.push(`M${r(x)} ${ground + 30}V${top}h${w}V${ground + 30}Z`);
    if (roof) {
      body.push(`M${r(x - 6)} ${top}L${r(x + w / 2)} ${top - w * 1.1}L${r(x + w + 6)} ${top}Z`);
      flags.push([x + w / 2, top - w * 1.1]);
    } else {
      body.push(crenels(x - 3, top, w + 6, 9));
    }
    for (let k = 1; k <= Math.floor(h / 70); k++) {
      windows.push(`M${r(x + w / 2 - 3)} ${r(top + k * 60 - 30)}h6v12h-6Z`);
    }
  };
  // Muralla entre las torres, con su puerta.
  body.push(`M${cx - 150} ${ground + 30}V${ground - 70}H${cx + 150}V${ground + 30}Z`);
  body.push(crenels(cx - 150, ground - 70, 300, 8));
  tower(cx - 175, 44, 140, true);
  tower(cx + 131, 44, 140, true);
  tower(cx - 70, 50, 190, false);
  tower(cx + 20, 56, 250, true);
  windows.push(`M${cx - 14} ${ground + 30}V${ground - 18}a14 14 0 0 1 28 0V${ground + 30}Z`);
  const banners = flags
    .map(
      ([x, y]) =>
        `<path d="M${r(x)} ${r(y)}V${r(y - 34)}" stroke="#0c0a12" stroke-width="3"/>` +
        `<path d="M${r(x + 1)} ${r(y - 34)}q14 4 30 0q-6 7 0 14q-16 4 -30 0Z" fill="#9c2218"/>`,
    )
    .join('');
  return (
    `<path d="${body.join('')}" fill="#0c0a12"/>` +
    `<path d="${windows.join('')}" fill="#f2c060" opacity=".85"/>` +
    banners
  );
}

const random = rng(20261028);

const stars = Array.from({ length: 140 }, () => {
  const x = random() * W;
  const y = random() * random() * H * 0.55;
  const size = 0.5 + random() * 1.4;
  const alpha = 0.3 + random() * 0.7;
  return `<circle cx="${r(x)}" cy="${r(y)}" r="${r(size)}" opacity="${r(alpha)}"/>`;
}).join('');

const clouds = Array.from({ length: 7 }, () => {
  const x = random() * W;
  const y = 330 + random() * 170;
  return `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(120 + random() * 220)}" ry="${r(3 + random() * 5)}"/>`;
}).join('');

const far = ridge(random, 600, 300, 0.62);
const mid = ridge(random, 680, 190, 0.58);
const near = ridge(random, 770, 70, 0.45, 6);

// El cerro del castillo, a la izquierda, encima de las colinas cercanas.
const hillX = 360;
const hillTop = 640;
const hill = `M60 ${H}C160 ${hillTop + 90} ${hillX - 140} ${hillTop} ${hillX} ${hillTop}C${hillX + 160} ${hillTop} ${hillX + 300} ${hillTop + 110} ${hillX + 420} ${H}Z`;

const trees = [];
for (let x = -30; x < W + 40; x += 18 + random() * 26) {
  // Menos árboles delante del castillo, para que se vea.
  if (x > hillX - 220 && x < hillX + 220 && random() < 0.7) continue;
  const ground = Math.max(heightAt(near, x) + 40, H - 40 - random() * 40);
  trees.push(fir(x, ground + 30, 70 + random() * 110));
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<!-- Generado por tools/make-title-art.mjs: no editar a mano. -->
<defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#090d22"/><stop offset=".38" stop-color="#26204a"/><stop offset=".58" stop-color="#6a3a52"/><stop offset=".7" stop-color="#c46a3e"/><stop offset=".8" stop-color="#f0a85a"/>
</linearGradient>
<radialGradient id="sol" cx="1160" cy="520" r="440" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#ffe2a0" stop-opacity=".9"/><stop offset=".18" stop-color="#ffb860" stop-opacity=".55"/><stop offset="1" stop-color="#ff9050" stop-opacity="0"/>
</radialGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#d08a7a" stop-opacity="0"/><stop offset=".5" stop-color="#d08a7a" stop-opacity=".22"/><stop offset="1" stop-color="#d08a7a" stop-opacity="0"/>
</linearGradient>
<radialGradient id="vineta" cx=".5" cy=".45" r=".75">
<stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/>
</radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#cielo)"/>
<g fill="#fff6dc">${stars}</g>
<rect width="${W}" height="${H}" fill="url(#sol)"/>
<circle cx="1160" cy="520" r="58" fill="#ffe6b0"/>
<g fill="#e08a6a" opacity=".2">${clouds}</g>
<path d="${area(far)}" fill="#3e2e58"/>
<path d="${line(far)}" fill="none" stroke="#c08aa0" stroke-opacity=".45" stroke-width="2"/>
<rect y="520" width="${W}" height="160" fill="url(#bruma)"/>
<path d="${area(mid)}" fill="#281f3e"/>
<path d="${line(mid)}" fill="none" stroke="#a06a80" stroke-opacity=".35" stroke-width="1.5"/>
<rect y="640" width="${W}" height="140" fill="url(#bruma)"/>
<path d="${area(near)}" fill="#18132a"/>
<path d="${hill}" fill="#120e1e"/>
${castle(hillX, hillTop + 4)}
<path d="${trees.join('')}" fill="#0a0810"/>
<rect width="${W}" height="${H}" fill="url(#vineta)"/>
</svg>
`;

writeFileSync(new URL('../src/ui/theme/portada.svg', import.meta.url), svg);
console.log(`src/ui/theme/portada.svg (${(svg.length / 1024).toFixed(1)} KB)`);
