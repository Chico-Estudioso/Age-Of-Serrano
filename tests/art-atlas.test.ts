import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CATALOG } from '../src/data/catalog';
import { loadAssets } from '../tools/art/asset';
import { isTeamColor, readPng } from '../tools/art/image';
import { packAll, PORTRAITS_FOLDER } from '../tools/art/pack';

// Empaqueta los atlas como `npm run art` (en una carpeta temporal) y comprueba que
// coinciden con las fichas de art/<id>/asset.json.
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Atlas {
  frames: Record<
    string,
    {
      frame: Rect;
      spriteSourceSize: Rect;
      sourceSize: { w: number; h: number };
      anchor: { x: number; y: number };
    }
  >;
  animations: Record<string, string[]>;
  meta: {
    image: string;
    size: { w: number; h: number };
    directions: string[];
    mirrored: Record<string, string>;
    fps: Record<string, number>;
    hits: Record<string, number>;
  };
}

const config = JSON.parse(readFileSync('tools/art/config.json', 'utf8')) as {
  directions: string[];
};
const assets = loadAssets('art');
const out = mkdtempSync(join(tmpdir(), 'atlas-'));
packAll(process.cwd(), out);

function pngSize(path: string): { w: number; h: number } {
  const buf = readFileSync(path);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

describe.each(assets)('atlas $id', (asset) => {
  const atlas = JSON.parse(readFileSync(join(out, `${asset.id}.json`), 'utf8')) as Atlas;
  const directions = asset.directions ?? config.directions;

  it('la imagen existe y mide lo que dice el JSON', () => {
    expect(pngSize(join(out, atlas.meta.image))).toEqual(atlas.meta.size);
  });

  it('tiene todas las animaciones, direcciones y fotogramas, con su capa de equipo', () => {
    expect(atlas.meta.directions).toEqual(directions);
    for (const [anim, spec] of Object.entries(asset.animations)) {
      expect(atlas.meta.fps[anim]).toBe(spec.fps);
      expect(atlas.meta.hits[anim]).toBe(spec.hit);
      for (const dir of directions) {
        const key = `${asset.id}/${anim}/${dir}`;
        expect(atlas.animations[key], key).toHaveLength(spec.frames);
        expect(atlas.animations[`${key}/equipo`], `${key}/equipo`).toHaveLength(spec.frames);
        for (const name of [...atlas.animations[key]!, ...atlas.animations[`${key}/equipo`]!]) {
          expect(atlas.frames[name], name).toBeDefined();
        }
      }
    }
  });

  it('con colores de metal en la ficha, lleva la capa de metal; sin ellos, no', () => {
    const metal = Object.keys(atlas.animations).filter((key) => key.endsWith('/metal'));
    const expected = asset.metal ? Object.keys(asset.animations).length * directions.length : 0;
    expect(metal).toHaveLength(expected);
  });

  it('cada fotograma cabe en la imagen y en su celda, y lleva el ancla de la celda', () => {
    const [w, h] = asset.cell;
    for (const [name, f] of Object.entries(atlas.frames)) {
      expect(f.frame.x + f.frame.w, name).toBeLessThanOrEqual(atlas.meta.size.w);
      expect(f.frame.y + f.frame.h, name).toBeLessThanOrEqual(atlas.meta.size.h);
      expect(f.sourceSize, name).toEqual({ w, h });
      expect(f.spriteSourceSize.x + f.frame.w, name).toBeLessThanOrEqual(w);
      expect(f.spriteSourceSize.y + f.frame.h, name).toBeLessThanOrEqual(h);
      expect(f.anchor).toEqual({ x: asset.anchor[0], y: asset.anchor[1] });
    }
  });

  it('las direcciones reflejadas apuntan a direcciones guardadas', () => {
    for (const source of Object.values(atlas.meta.mirrored)) {
      expect(directions).toContain(source);
    }
  });
});

describe('retratos de raza', () => {
  it.each(CATALOG.races)('$id tiene su retrato, recortado y sin el magenta del equipo', (race) => {
    const sprite = CATALOG.units[race.portrait!]!.sprite;
    const cell = assets.find((a) => a.id === sprite)!.cell;
    const image = readPng(join(out, PORTRAITS_FOLDER, `${race.id}.png`));
    expect(image.width).toBeLessThanOrEqual(cell[0]);
    expect(image.height).toBeLessThanOrEqual(cell[1]);
    let team = 0;
    for (let k = 0; k < image.data.length; k += 4) {
      const [r, g, b, a] = image.data.subarray(k, k + 4) as unknown as number[];
      if (a! > 0 && isTeamColor(r!, g!, b!)) team++;
    }
    expect(team).toBe(0);
  });
});
