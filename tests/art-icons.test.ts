import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import resources from '../src/data/resources.json';
import { blank, encodePng, readPng } from '../tools/art/image';
import { ICON_SIZE, packIcons } from '../tools/art/pack';

/** Icono de prueba: un cuadrado opaco del contorno en el centro, del tamaño pedido. */
function icon(size: number): Buffer {
  const image = blank(size, size);
  for (let y = 4; y < size - 4; y++) {
    for (let x = 4; x < size - 4; x++) image.data.set([15, 18, 24, 255], (y * size + x) * 4);
  }
  return encodePng(image);
}

describe('iconos del HUD (art/iconos/<id>.png)', () => {
  it('hay uno por recurso y otro para la población, de 24 x 24', () => {
    for (const id of [...resources.map((r) => r.id), 'poblacion']) {
      const file = join('art/iconos', `${id}.png`);
      expect(existsSync(file), `falta ${file}`).toBe(true);
      const image = readPng(file);
      expect([image.width, image.height]).toEqual([ICON_SIZE, ICON_SIZE]);
    }
  });

  it('al empaquetar se comprueban y se copian', () => {
    const dir = mkdtempSync(join(tmpdir(), 'iconos-'));
    const src = join(dir, 'iconos');
    mkdirSync(src);
    writeFileSync(join(src, 'oro.png'), icon(ICON_SIZE));
    writeFileSync(join(src, 'notas.txt'), 'no es un icono');
    const out = join(dir, 'salida');
    expect(packIcons(src, out, undefined, () => {})).toEqual(['oro']);
    expect(readFileSync(join(out, 'oro.png'))).toEqual(readFileSync(join(src, 'oro.png')));
    expect(existsSync(join(out, 'notas.txt'))).toBe(false);
  });

  it('un icono de otro tamaño da un error que dice cuál y cómo arreglarlo', () => {
    const dir = mkdtempSync(join(tmpdir(), 'iconos-'));
    writeFileSync(join(dir, 'madera.png'), icon(32));
    expect(() => packIcons(dir, join(dir, 'salida'), undefined, () => {})).toThrow(
      /madera\.png: mide 32 px de alto.*24x24/,
    );
  });

  it('sin carpeta de iconos no hace nada', () => {
    expect(packIcons(join(tmpdir(), 'no-existe-iconos'), tmpdir(), undefined, () => {})).toEqual(
      [],
    );
  });
});
