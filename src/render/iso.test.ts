import { describe, expect, it } from 'vitest';
import {
  depthOf,
  HEIGHT_STEP,
  mapToWorld,
  pickMap,
  TILE_HEIGHT,
  TILE_WIDTH,
  worldToMap,
} from './iso';

describe('proyección isométrica', () => {
  it('la casilla es un rombo 2:1', () => {
    expect(TILE_WIDTH / TILE_HEIGHT).toBe(2);
    const top = mapToWorld(0, 0);
    const right = mapToWorld(1, 0);
    const bottom = mapToWorld(1, 1);
    expect(right.x - top.x).toBe(TILE_WIDTH / 2);
    expect(bottom.y - top.y).toBe(TILE_HEIGHT);
  });

  it('avanzar en x baja a la derecha y en y baja a la izquierda', () => {
    // Casilla de 96 x 48 píxeles: medio ancho y medio alto por paso.
    expect(mapToWorld(1, 0)).toEqual({ x: 48, y: 24 });
    expect(mapToWorld(0, 1)).toEqual({ x: -48, y: 24 });
  });

  it('la altura sube el punto en pantalla', () => {
    expect(mapToWorld(3, 3, 2).y).toBe(mapToWorld(3, 3).y - 2 * HEIGHT_STEP);
  });

  it('worldToMap invierte mapToWorld a la misma altura', () => {
    for (const [x, y, h] of [
      [0, 0, 0],
      [5.25, 2.5, 0],
      [10.1, 31.7, 3],
    ] as const) {
      const w = mapToWorld(x, y, h);
      const back = worldToMap(w.x, w.y, h);
      expect(back.x).toBeCloseTo(x, 9);
      expect(back.y).toBeCloseTo(y, 9);
    }
  });

  it('pickMap encuentra el punto correcto sobre una colina', () => {
    // Colina suave: altura máxima 4 en (10, 10).
    const hill = (x: number, y: number): number =>
      Math.max(0, 4 - 0.25 * ((x - 10) ** 2 + (y - 10) ** 2));
    for (const [x, y] of [
      [10, 10],
      [9, 11.5],
      [12, 9],
      [3, 3],
    ] as const) {
      const w = mapToWorld(x, y, hill(x, y));
      const picked = pickMap(w.x, w.y, hill);
      expect(picked.x).toBeCloseTo(x, 2);
      expect(picked.y).toBeCloseTo(y, 2);
    }
  });

  it('lo que está más abajo en pantalla se dibuja después', () => {
    expect(depthOf(2, 2)).toBeGreaterThan(depthOf(1, 2));
    expect(depthOf(5, 0)).toBe(depthOf(0, 5));
  });
});
