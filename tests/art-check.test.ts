import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkSheet, isUpscaled, paletteSet } from '../tools/art/check';
import type { Rgba } from '../tools/art/image';
import { packAll } from '../tools/art/pack';

const GREEN = [0x4a, 0x7f, 0x3a] as const;
const PALETTE = paletteSet(['#4a7f3a', '#0f1218']);

/** Hoja de `frames` fotogramas de w x h con un píxel verde de la paleta en el centro de cada uno. */
function sheet(frames: number, w = 4, h = 4): Rgba {
  const data = new Uint8Array(w * frames * h * 4);
  for (let f = 0; f < frames; f++) {
    const i = ((h >> 1) * w * frames + f * w + (w >> 1)) * 4;
    data.set([...GREEN, 255], i);
  }
  return { width: w * frames, height: h, data };
}

function set(image: Rgba, x: number, y: number, rgba: number[]): void {
  image.data.set(rgba, (y * image.width + x) * 4);
}

function upscale(image: Rgba, k: number): Rgba {
  const out: Rgba = {
    width: image.width * k,
    height: image.height * k,
    data: new Uint8Array(image.width * k * image.height * k * 4),
  };
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const src = (Math.floor(y / k) * image.width + Math.floor(x / k)) * 4;
      out.data.set(image.data.subarray(src, src + 4), (y * out.width + x) * 4);
    }
  }
  return out;
}

const check = (image: Rgba, frames = 3) =>
  checkSheet(image, 'andar-S.png', [4, 4], frames, PALETTE);

describe('comprobaciones de las hojas', () => {
  it('una hoja correcta no da errores ni avisos', () => {
    expect(check(sheet(3))).toEqual({ errors: [], warnings: [] });
  });

  it('detecta una hoja exportada al 200 % y dice cómo arreglarlo', () => {
    const big = upscale(sheet(3), 2);
    expect(isUpscaled(big, 2)).toBe(true);
    expect(check(big).errors[0]).toMatch(/exportada al 200 %.*tamaño real \(100 %\): 12x4/);
  });

  it('explica el alto, el ancho y el número de fotogramas', () => {
    expect(check(sheet(3, 4, 5)).errors[0]).toMatch(/5 px de alto.*debe medir 4/);
    expect(check({ ...sheet(3), width: 10, data: new Uint8Array(10 * 4 * 4) }).errors[0]).toMatch(
      /no es múltiplo.*una sola fila/,
    );
    expect(check(sheet(2)).errors[0]).toMatch(/tiene 2 fotogramas y asset\.json dice 3/);
  });

  it('avisa de colores fuera de la paleta con un ejemplo, pero no del magenta de equipo', () => {
    const image = sheet(3);
    set(image, 5, 1, [255, 0, 255, 255]);
    expect(check(image).warnings).toEqual([]);
    set(image, 9, 2, [0x12, 0xab, 0x34, 255]);
    expect(check(image).warnings[0]).toMatch(
      /1 píxel con colores fuera de la paleta \(por ejemplo, #12ab34 en el fotograma 3 \(x 1, y 2\)\)/,
    );
  });

  it('avisa de píxeles semitransparentes, fotogramas vacíos y dibujos que tocan el borde', () => {
    const image = sheet(3);
    set(image, 6, 2, [...GREEN, 128]);
    image.data.fill(0, 0, image.data.length);
    set(image, 4, 0, [...GREEN, 255]);
    const { warnings } = check(image);
    expect(warnings.join('\n')).toMatch(/fotogramas 1, 3 vacíos/);
    expect(warnings.join('\n')).toMatch(/toca el borde de la celda en el fotograma 2/);
    const translucent = sheet(3);
    set(translucent, 6, 2, [...GREEN, 128]);
    expect(check(translucent).warnings[0]).toMatch(/1 píxel semitransparente/);
  });

  it('el arte del repositorio se empaqueta sin avisos', () => {
    const warnings: string[] = [];
    packAll(process.cwd(), mkdtempSync(join(tmpdir(), 'atlas-')), (w) => warnings.push(w));
    expect(warnings).toEqual([]);
    // Empaqueta todo el arte del juego: tarda unos segundos.
  }, 60_000);
});
