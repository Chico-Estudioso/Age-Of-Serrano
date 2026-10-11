import { describe, expect, it } from 'vitest';
import { flatMap, type MapState } from '../sim/terrain';
import { mapToWorld } from './iso';
import {
  buildTerrainChunk,
  fogAtCorner,
  hexToRgb,
  shadeOf,
  type TerrainLook,
} from './terrain-geometry';

const LOOKS: Record<string, TerrainLook> = {
  h: { color: [0.4, 0.6, 0.3], water: false },
  p: { color: [0.2, 0.3, 0.5], water: true },
};

describe('geometría del terreno', () => {
  it('dos triángulos (6 vértices) por casilla', () => {
    const data = buildTerrainChunk(flatMap(3, 2), LOOKS, 0, 0);
    expect(data.positions.length).toBe(3 * 2 * 6 * 2);
    expect(data.colors.length).toBe(3 * 2 * 6 * 3);
    expect(data.indices.length).toBe(3 * 2 * 6);
  });

  it('respeta los límites del trozo y del mapa', () => {
    const data = buildTerrainChunk(flatMap(40, 40), LOOKS, 32, 32, 32);
    expect(data.indices.length).toBe(8 * 8 * 6);
  });

  it('los vértices caen en las esquinas proyectadas con su altura', () => {
    const map = flatMap(1, 1, 'h', 2);
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    const top = mapToWorld(0, 0, 2);
    expect([data.positions[0], data.positions[1]]).toEqual([top.x, top.y]);
  });

  it('el llano tiene tono 1 y la ladera al sol es más clara que la de sombra', () => {
    expect(
      shadeOf([
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
      ]),
    ).toBe(1);
    // Sube hacia +x: mira hacia -x, donde está el sol.
    const sunny = shadeOf([
      [0, 0, 0],
      [1, 0, 2],
      [1, 1, 2],
    ]);
    const shady = shadeOf([
      [0, 0, 2],
      [1, 0, 0],
      [1, 1, 0],
    ]);
    expect(sunny).toBeGreaterThan(1);
    expect(shady).toBeLessThan(1);
  });

  it('el agua no se sombrea por pendiente', () => {
    const map: MapState = { width: 1, height: 1, terrain: ['p'], heights: ['03', '00'] };
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    for (let k = 0; k < data.colors.length; k += 3) expect(data.colors[k]).toBe(data.colors[0]);
  });

  it('cada vértice sabe a qué esquina de la rejilla pertenece', () => {
    const data = buildTerrainChunk(flatMap(2, 2), LOOKS, 0, 0);
    expect([data.corners[0], data.corners[1]]).toEqual([0, 0]);
    const last = data.corners.length - 2;
    expect(data.corners[last]! + data.corners[last + 1]!).toBeGreaterThan(0);
  });

  it('la niebla en una esquina es la media de sus cuatro casillas', () => {
    // 2 x 2: visible, explorado / oculto, visible.
    const levels = Uint8Array.from([2, 1, 0, 2]);
    expect(fogAtCorner(levels, 2, 2, 1, 1)).toBeCloseTo((1 + 0.42 + 0 + 1) / 4);
    expect(fogAtCorner(levels, 2, 2, 0, 0)).toBe(1);
    expect(fogAtCorner(levels, 2, 2, 0, 2)).toBe(0);
    expect(fogAtCorner(levels, 2, 2, 5, 5)).toBe(0);
  });

  it('hexToRgb convierte colores', () => {
    expect(hexToRgb('#ff8000')).toEqual([1, 128 / 255, 0]);
  });
});
