import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import {
  blankMap,
  brushArea,
  cornerLevel,
  flattenCorners,
  mergeAreas,
  paintTerrain,
  raiseCorners,
} from './map-doc';

const doc = () => blankMap({ name: 'Nuevo', width: 10, height: 8, terrain: 'h', level: 1 });

describe('documento del editor', () => {
  it('un mapa nuevo es válido, del tamaño pedido, con dos jugadores', () => {
    const map = doc();
    expect(parseMap(map)).toEqual(map);
    expect(map.terrain).toHaveLength(8);
    expect(map.terrain[0]).toBe('hhhhhhhhhh');
    expect(map.heights).toHaveLength(9);
    expect(map.heights[0]).toBe('11111111111');
    expect(map.players.map((p) => p.team)).toEqual(['azul', 'rojo']);
  });

  it('el pincel cubre un cuadrado centrado y no se sale del mapa', () => {
    const map = doc();
    expect(brushArea(map, 5, 4, 1)).toEqual({ i0: 5, j0: 4, i1: 5, j1: 4 });
    expect(brushArea(map, 5, 4, 3)).toEqual({ i0: 4, j0: 3, i1: 6, j1: 5 });
    expect(brushArea(map, 0, 0, 5)).toEqual({ i0: 0, j0: 0, i1: 2, j1: 2 });
    expect(brushArea(map, 9, 7, 3)).toEqual({ i0: 8, j0: 6, i1: 9, j1: 7 });
    expect(brushArea(map, 20, 20, 1)).toBeNull();
  });

  it('pintar terreno cambia solo la zona y no toca el original', () => {
    const map = doc();
    const painted = paintTerrain(map, { i0: 2, j0: 1, i1: 3, j1: 2 }, 'p');
    expect(painted.terrain[0]).toBe('hhhhhhhhhh');
    expect(painted.terrain[1]).toBe('hhpphhhhhh');
    expect(painted.terrain[2]).toBe('hhpphhhhhh');
    expect(map.terrain[1]).toBe('hhhhhhhhhh');
    // Pintar lo que ya está así devuelve el mismo mapa (nada que deshacer).
    expect(paintTerrain(painted, { i0: 2, j0: 1, i1: 2, j1: 1 }, 'p')).toBe(painted);
  });

  it('subir, bajar y allanar las esquinas de una zona, entre 0 y 9', () => {
    const map = doc();
    const up = raiseCorners(map, { i0: 1, j0: 1, i1: 1, j1: 1 }, 1);
    // Una casilla tiene cuatro esquinas.
    expect([
      cornerLevel(up, 1, 1),
      cornerLevel(up, 2, 1),
      cornerLevel(up, 1, 2),
      cornerLevel(up, 2, 2),
    ]).toEqual([2, 2, 2, 2]);
    expect(cornerLevel(up, 3, 1)).toBe(1);
    const down = raiseCorners(map, { i0: 0, j0: 0, i1: 9, j1: 7 }, -5);
    expect(down.heights.every((row) => /^0+$/.test(row))).toBe(true);
    const top = raiseCorners(map, { i0: 0, j0: 0, i1: 0, j1: 0 }, 20);
    expect(cornerLevel(top, 0, 0)).toBe(9);
    const flat = flattenCorners(up, { i0: 0, j0: 0, i1: 9, j1: 7 }, 4);
    expect(flat.heights.every((row) => /^4+$/.test(row))).toBe(true);
    expect(parseMap(flat).heights).toEqual(flat.heights);
  });

  it('las zonas se unen en la que las contiene', () => {
    expect(mergeAreas(null, { i0: 1, j0: 2, i1: 3, j1: 4 })).toEqual({
      i0: 1,
      j0: 2,
      i1: 3,
      j1: 4,
    });
    expect(mergeAreas({ i0: 1, j0: 2, i1: 3, j1: 4 }, { i0: 0, j0: 3, i1: 5, j1: 3 })).toEqual({
      i0: 0,
      j0: 2,
      i1: 5,
      j1: 4,
    });
  });
});
