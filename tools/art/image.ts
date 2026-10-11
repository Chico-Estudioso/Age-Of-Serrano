/** Imágenes RGBA en memoria y el color de equipo (magenta) de las hojas de sprites. */
import { readFileSync } from 'node:fs';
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

export function encodePng(image: Rgba): Buffer {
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
