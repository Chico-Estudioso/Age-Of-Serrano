import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Comprueba que los atlas de public/art coinciden con tools/art/config.json.
interface AssetConfig {
  id: string;
  cell: [number, number];
  anchor: [number, number];
  directions?: string[];
  animations: Record<string, { frames: number; fps: number }>;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Atlas {
  frames: Record<string, { frame: Rect; anchor: { x: number; y: number } }>;
  animations: Record<string, string[]>;
  meta: {
    image: string;
    size: { w: number; h: number };
    directions: string[];
    mirrored: Record<string, string>;
    fps: Record<string, number>;
  };
}

const config = JSON.parse(readFileSync('tools/art/config.json', 'utf8')) as {
  directions: string[];
  assets: AssetConfig[];
};

function pngSize(path: string): { w: number; h: number } {
  const buf = readFileSync(path);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

describe.each(config.assets)('atlas $id', (asset) => {
  const atlas = JSON.parse(readFileSync(`public/art/${asset.id}.json`, 'utf8')) as Atlas;
  const directions = asset.directions ?? config.directions;

  it('la imagen existe y mide lo que dice el JSON', () => {
    expect(pngSize(`public/art/${atlas.meta.image}`)).toEqual(atlas.meta.size);
  });

  it('tiene todas las animaciones, direcciones y fotogramas, con su capa de equipo', () => {
    expect(atlas.meta.directions).toEqual(directions);
    for (const [anim, spec] of Object.entries(asset.animations)) {
      expect(atlas.meta.fps[anim]).toBe(spec.fps);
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

  it('cada fotograma cabe en la imagen, mide una celda y lleva el ancla', () => {
    const [w, h] = asset.cell;
    for (const [name, { frame, anchor }] of Object.entries(atlas.frames)) {
      expect(frame.x + frame.w, name).toBeLessThanOrEqual(atlas.meta.size.w);
      expect(frame.y + frame.h, name).toBeLessThanOrEqual(atlas.meta.size.h);
      expect(frame.w / w).toBeCloseTo(frame.h / h);
      expect(anchor).toEqual({ x: asset.anchor[0], y: asset.anchor[1] });
    }
  });

  it('las direcciones reflejadas apuntan a direcciones guardadas', () => {
    for (const source of Object.values(atlas.meta.mirrored)) {
      expect(directions).toContain(source);
    }
  });
});
