import { Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import type { MapState } from '../sim/terrain';
import { AmbientView } from './ambient';
import type { TerrainLook } from './terrain-geometry';

const LOOKS: Record<string, TerrainLook> = {
  h: { color: [0.4, 0.6, 0.3], water: false },
  p: { color: [0.2, 0.3, 0.5], water: true },
};

/** Un lago en medio de la hierba. */
function lake(size = 40): MapState {
  const terrain = Array.from({ length: size }, (_, j) =>
    Array.from({ length: size }, (_, i) =>
      Math.abs(i - size / 2) < 5 && Math.abs(j - size / 2) < 5 ? 'p' : 'h',
    ).join(''),
  );
  const heights = Array.from({ length: size + 1 }, () => '0'.repeat(size + 1));
  return { width: size, height: size, terrain, heights };
}

describe('ambiente', () => {
  it('hay más nubes cuanto más grande es el mapa, entre 3 y 14', () => {
    expect(new AmbientView(lake(20), LOOKS, false, Texture.EMPTY).busy.clouds).toBe(3);
    expect(new AmbientView(lake(80), LOOKS, false, Texture.EMPTY).busy.clouds).toBe(14);
  });

  it('las nubes se mueven con el viento y de vez en cuando cruza una bandada', () => {
    const ambient = new AmbientView(lake(), LOOKS, false, Texture.EMPTY);
    const cloud = ambient.sky.children[0]!;
    const x = cloud.x;
    let flocks = 0;
    for (let t = 0; t < 60 * 10; t++) {
      ambient.update(100, () => true);
      flocks = Math.max(flocks, ambient.busy.flocks);
    }
    expect(cloud.x).not.toBe(x);
    expect(flocks).toBeGreaterThan(0);
  });

  it('los peces saltan en el agua que se ve, y no en la que no', () => {
    const seen = new AmbientView(lake(), LOOKS, false, Texture.EMPTY);
    const hidden = new AmbientView(lake(), LOOKS, false, Texture.EMPTY);
    let jumps = 0;
    for (let t = 0; t < 30 * 10; t++) {
      seen.update(100, () => true);
      hidden.update(100, () => false);
      jumps = Math.max(jumps, seen.busy.jumps);
      expect(hidden.busy.jumps).toBe(0);
    }
    expect(jumps).toBeGreaterThan(0);
  });

  it('pidiendo menos movimiento, nada se mueve ni salta', () => {
    const ambient = new AmbientView(lake(), LOOKS, true, Texture.EMPTY);
    const cloud = ambient.sky.children[0]!;
    const x = cloud.x;
    for (let t = 0; t < 600; t++) ambient.update(100, () => true);
    expect(cloud.x).toBe(x);
    expect(ambient.busy).toMatchObject({ flocks: 0, jumps: 0 });
  });
});
