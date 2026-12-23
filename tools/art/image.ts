/** Imágenes RGBA en memoria y el color de equipo (magenta) de las hojas de sprites. */
import { readFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { PNG } from 'pngjs';

/** Imagen RGBA en memoria. */
export interface Rgba {
  width: number;
  height: number;
  data: Uint8Array;
}

export function readPng(path: string): Rgba {
  const png = PNG.sync.read(readFileSync(path));
  return { width: png.width, height: png.height, data: new Uint8Array(png.data) };
}

/** Trozo de un PNG: longitud, tipo, datos y suma de comprobación. */
function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** PNG con paleta (un byte por píxel), o null si la imagen tiene más de 256 colores. */
function encodeIndexed(image: Rgba): Buffer | null {
  const { width, height, data } = image;
  const pixels = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const index = new Map<number, number>();
  const rows = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      // Lo transparente es un solo color, tenga lo que tenga debajo.
      const color = data[at + 3] === 0 ? 0 : pixels.getUint32(at);
      let entry = index.get(color);
      if (entry === undefined) {
        if (index.size === 256) return null;
        entry = index.size;
        index.set(color, entry);
      }
      rows[y * (width + 1) + 1 + x] = entry;
    }
  }
  const palette = new Uint8Array(index.size * 3);
  const alpha = new Uint8Array(index.size);
  for (const [color, entry] of index) {
    palette.set([color >>> 24, (color >>> 16) & 255, (color >>> 8) & 255], entry * 3);
    alpha[entry] = color & 255;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', palette),
    chunk('tRNS', alpha),
    // Al nivel 9 ocupa un 3 % menos, pero tarda siete veces más.
    chunk('IDAT', deflateSync(rows, { level: 7, memLevel: 9 })),
    chunk('IEND', new Uint8Array()),
  ]);
}

/** PNG de la imagen, sin perder nada: con paleta si le bastan 256 colores, que pesa menos. */
export function encodePng(image: Rgba): Buffer {
  const indexed = encodeIndexed(image);
  if (indexed) return indexed;
  const png = new PNG({ width: image.width, height: image.height });
  png.data = Buffer.from(image.data.buffer, image.data.byteOffset, image.data.byteLength);
  return PNG.sync.write(png, { deflateLevel: 9 });
}

export function blank(width: number, height: number): Rgba {
  return { width, height, data: new Uint8Array(width * height * 4) };
}

/**
 * ¿Es un píxel de color de equipo? Magenta con algo de margen para lo pintado a
 * mano: rojo y azul parecidos y casi nada de verde.
 */
export function isTeamColor(r: number, g: number, b: number): boolean {
  const high = Math.max(r, b);
  const low = Math.min(r, b);
  return high >= 48 && g <= low * 0.35 && high - low <= high * 0.25;
}

/** Tono de gris de la capa de equipo más cercano a un magenta, según la rampa de la paleta. */
export function teamShade(r: number, b: number, ramp: readonly number[]): number {
  const level = (r + b) / 2 / 255;
  let best = ramp[0] ?? 1;
  for (const value of ramp) if (Math.abs(value - level) < Math.abs(best - level)) best = value;
  return Math.floor(best * 255);
}
