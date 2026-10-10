// Genera los iconos provisionales de la PWA (un bloque de terreno isométrico)
// sin dependencias: rasteriza polígonos y codifica PNG con zlib.
// Uso: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const BG = [0x1b, 0x1f, 0x2a, 0xff];
const TOP = [0x6f, 0xae, 0x4f, 0xff];
const LEFT = [0x8a, 0x5a, 0x35, 0xff];
const RIGHT = [0x6b, 0x44, 0x28, 0xff];

/** Caras del bloque para un lienzo de lado `size`; `scale` controla el margen. */
function blockFaces(size, scale) {
  const a = size * scale; // semiancho de la cara superior
  const d = size * scale * 0.5; // grosor del bloque
  const cx = size / 2;
  const cy = size / 2 - d / 2;
  return [
    {
      color: TOP,
      poly: [
        [cx, cy - a / 2],
        [cx + a, cy],
        [cx, cy + a / 2],
        [cx - a, cy],
      ],
    },
    {
      color: LEFT,
      poly: [
        [cx - a, cy],
        [cx, cy + a / 2],
        [cx, cy + a / 2 + d],
        [cx - a, cy + d],
      ],
    },
    {
      color: RIGHT,
      poly: [
        [cx, cy + a / 2],
        [cx + a, cy],
        [cx + a, cy + d],
        [cx, cy + a / 2 + d],
      ],
    },
  ];
}

/** Punto dentro de un polígono convexo en sentido horario (coordenadas de pantalla). */
function inside(poly, x, y) {
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    if ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1) < 0) return false;
  }
  return true;
}

function rasterize(size, scale) {
  const faces = blockFaces(size, scale);
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const face = faces.find((f) => inside(f.poly, x + 0.5, y + 0.5));
      rgba.set(face ? face.color : BG, (y * size + x) * 4);
    }
  }
  return rgba;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // filtro "ninguno"
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function svg(size, scale) {
  const hex = (c) =>
    '#' +
    c
      .slice(0, 3)
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('');
  const polys = blockFaces(size, scale)
    .map(
      (f) =>
        `<polygon fill="${hex(f.color)}" points="${f.poly.map((p) => p.join(',')).join(' ')}"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${polys}</svg>\n`;
}

const icons = [
  { file: 'public/icons/icon-192.png', size: 192, scale: 0.4 },
  { file: 'public/icons/icon-512.png', size: 512, scale: 0.4 },
  // Las maskable necesitan el dibujo dentro del 80 % central.
  { file: 'public/icons/icon-maskable-512.png', size: 512, scale: 0.3 },
  { file: 'public/apple-touch-icon.png', size: 180, scale: 0.38 },
];

mkdirSync('public/icons', { recursive: true });
for (const { file, size, scale } of icons) {
  writeFileSync(file, encodePng(size, rasterize(size, scale)));
  console.log(`${file} (${size}x${size})`);
}
writeFileSync('public/favicon.svg', svg(32, 0.45));
console.log('public/favicon.svg');
