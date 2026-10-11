import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Asset } from '../tools/art/asset';
import {
  encodePng,
  isTeamColor,
  packAsset,
  type Rgba,
  splitFrame,
  teamShade,
} from '../tools/art/pack';

const RAMP = [0.42, 0.62, 0.82, 1.0];
const CONFIG = { directions: ['S', 'N'], mirrored: { NE: 'N', SE: 'S', E: 'O' } };

/** Hoja de `frames` fotogramas de 2x2: píxel (0,0) verde, (1,0) magenta, el resto vacío. */
function sheet(frames: number, w = 2, h = 2): Rgba {
  const data = new Uint8Array(w * frames * h * 4);
  for (let f = 0; f < frames; f++) {
    data.set([40, 160, 60, 255], (f * w + 0) * 4);
    data.set([200, 0, 210, 255], (f * w + 1) * 4);
  }
  return { width: w * frames, height: h, data };
}

const ASSET: Asset = {
  id: 'prueba',
  name: 'Prueba',
  type: 'unit',
  source: { kind: 'procedural', model: 'soldier' },
  cell: [2, 2],
  anchor: [0.5, 1],
  animations: { andar: { frames: 3, fps: 8 } },
};

function artDir(sheets: Record<string, Rgba>): string {
  const dir = mkdtempSync(join(tmpdir(), 'pack-'));
  mkdirSync(join(dir, 'prueba', 'render'), { recursive: true });
  for (const [name, image] of Object.entries(sheets)) {
    writeFileSync(join(dir, 'prueba', 'render', name), encodePng(image));
  }
  return dir;
}

describe('color de equipo en magenta', () => {
  it('reconoce el magenta con margen y no confunde otros colores', () => {
    expect(isTeamColor(255, 0, 255)).toBe(true);
    expect(isTeamColor(107, 0, 107)).toBe(true);
    expect(isTeamColor(200, 30, 230)).toBe(true);
    expect(isTeamColor(94, 74, 110)).toBe(false); // morado de la paleta
    expect(isTeamColor(255, 0, 0)).toBe(false);
    expect(isTeamColor(20, 0, 20)).toBe(false); // casi negro
    expect(isTeamColor(240, 240, 240)).toBe(false);
  });

  it('lleva cada magenta al tono más cercano de la rampa', () => {
    expect(teamShade(255, 255, RAMP)).toBe(255);
    expect(teamShade(107, 107, RAMP)).toBe(107);
    expect(teamShade(150, 170, RAMP)).toBe(158);
  });

  it('separa base y equipo y descarta lo semitransparente', () => {
    const s = sheet(1);
    s.data.set([10, 10, 10, 100], 2 * 4 * 1); // (0,1) casi transparente
    const { base, team } = splitFrame(s, 0, 2, 2, RAMP);
    expect([...base.data.slice(0, 4)]).toEqual([40, 160, 60, 255]);
    expect([...base.data.slice(4, 8)]).toEqual([0, 0, 0, 0]);
    expect([...team.data.slice(4, 8)]).toEqual([209, 209, 209, 255]);
    expect(base.data[8 + 3]).toBe(0);
  });
});

describe('empaquetado de un asset', () => {
  it('monta el atlas con todas las direcciones, la capa de equipo y los metadatos', () => {
    const dir = artDir({ 'andar-S.png': sheet(3), 'andar-N.png': sheet(3) });
    const { image, json } = packAsset(ASSET, CONFIG, RAMP, dir);
    const frames = json.frames as Record<string, { frame: { w: number } }>;
    expect(Object.keys(frames)).toHaveLength(12);
    expect(frames['prueba/andar/N/2/equipo']?.frame.w).toBe(2);
    expect(json.meta).toMatchObject({
      directions: ['S', 'N'],
      mirrored: { NE: 'N', SE: 'S' },
      fps: { andar: 8 },
      size: { w: image.width, h: image.height },
    });
  });

  it('dice qué hoja falta', () => {
    const dir = artDir({ 'andar-S.png': sheet(3) });
    expect(() => packAsset(ASSET, CONFIG, RAMP, dir)).toThrow(/falta la hoja .*andar-N\.png/);
  });

  it('dice cuánto debería medir una hoja mal recortada', () => {
    const dir = artDir({ 'andar-S.png': sheet(2), 'andar-N.png': sheet(3) });
    expect(() => packAsset(ASSET, CONFIG, RAMP, dir)).toThrow(
      /mide 4x2.*6x2 \(3 fotogramas de 2x2\)/,
    );
  });
});
