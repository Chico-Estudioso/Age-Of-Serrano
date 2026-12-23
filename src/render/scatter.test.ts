import { describe, expect, it } from 'vitest';
import { flatMap, type MapState } from '../sim/terrain';
import { mapToWorld } from './iso';
import { type ScatterItem, scatterChunk } from './scatter';
import type { TerrainLook } from './terrain-geometry';

const LOOKS: Record<string, TerrainLook> = {
  h: {
    color: [0.3, 0.5, 0.2],
    water: false,
    scatter: [
      { sprite: 'hierba', chance: 0.2 },
      { sprite: 'flores', chance: 0.1, patchy: true },
    ],
  },
  a: { color: [0.1, 0.2, 0.8], water: true },
};

const count = (items: readonly ScatterItem[], sprite: string) =>
  items.filter((item) => item.sprite === sprite).length;

describe('detalles repartidos por el suelo', () => {
  const map = flatMap(64, 64);
  const all = [0, 32].flatMap((j0) => [0, 32].flatMap((i0) => scatterChunk(map, LOOKS, i0, j0)));

  it('salen siempre en el mismo sitio, como mucho uno por casilla', () => {
    expect(scatterChunk(map, LOOKS, 0, 0)).toEqual(scatterChunk(map, LOOKS, 0, 0));
    expect(new Set(all.map((item) => `${item.i},${item.j}`)).size).toBe(all.length);
  });

  it('abundan lo que dicen los datos', () => {
    const tiles = 64 * 64;
    expect(count(all, 'hierba') / tiles).toBeGreaterThan(0.17);
    expect(count(all, 'hierba') / tiles).toBeLessThan(0.23);
    expect(count(all, 'flores') / tiles).toBeGreaterThan(0.05);
    expect(count(all, 'flores') / tiles).toBeLessThan(0.15);
  });

  it('lo que sale a rodales deja zonas enteras sin nada', () => {
    // En cuadros de 4 x 4 casillas: al azar, vacíos quedarían menos de uno de cada cinco.
    const cells = new Array<number>(256).fill(0);
    for (const item of all) {
      if (item.sprite === 'flores') cells[(item.j >> 2) * 16 + (item.i >> 2)]!++;
    }
    expect(cells.filter((n) => n === 0).length / cells.length).toBeGreaterThan(0.3);
    expect(Math.max(...cells)).toBeGreaterThan(5);
  });

  it('van dentro de su casilla y de atrás a delante', () => {
    const items = scatterChunk(map, LOOKS, 32, 0);
    expect(items.length).toBeGreaterThan(0);
    for (const [k, item] of items.entries()) {
      const top = mapToWorld(item.i, item.j);
      const bottom = mapToWorld(item.i + 1, item.j + 1);
      expect(item.i).toBeGreaterThanOrEqual(32);
      expect(item.y).toBeGreaterThan(top.y);
      expect(item.y).toBeLessThan(bottom.y);
      if (k > 0) expect(item.y).toBeGreaterThanOrEqual(items[k - 1]!.y);
    }
  });

  it('solo en los terrenos que los llevan', () => {
    const half: MapState = {
      ...flatMap(32, 32),
      terrain: Array.from({ length: 32 }, () => 'a'.repeat(16) + 'h'.repeat(16)),
    };
    const items = scatterChunk(half, LOOKS, 0, 0);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((item) => item.i >= 16)).toBe(true);
  });
});
