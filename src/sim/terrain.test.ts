import { describe, expect, it } from 'vitest';
import type { Rules } from './rules';
import { flatMap, heightAt, isPassable, type MapState, tileAt, vertexHeight } from './terrain';

const RULES: Rules = {
  units: {},
  terrains: {
    h: { id: 'hierba', land: true, water: false },
    s: { id: 'somera', land: true, water: true },
    p: { id: 'profunda', land: false, water: true },
    r: { id: 'roca', land: false, water: false },
  },
};

// 4 x 3 casillas: hierba, agua somera, profunda y roca. Alturas en las 5 x 4 esquinas.
const MAP: MapState = {
  width: 4,
  height: 3,
  terrain: ['hhsp', 'hhsp', 'rhhh'],
  heights: ['00000', '02000', '00000', '00009'],
};

describe('terreno', () => {
  it('flatMap crea filas del tamaño correcto', () => {
    const map = flatMap(3, 2, 'h', 1);
    expect(map.terrain).toEqual(['hhh', 'hhh']);
    expect(map.heights).toEqual(['1111', '1111', '1111']);
  });

  it('lee casillas y alturas de esquina, con borde fuera del mapa', () => {
    expect(tileAt(MAP, 3, 0)).toBe('p');
    expect(tileAt(MAP, 0, 2)).toBe('r');
    expect(tileAt(MAP, 99, -5)).toBe('p');
    expect(vertexHeight(MAP, 1, 1)).toBe(2);
    expect(vertexHeight(MAP, 4, 3)).toBe(9);
    expect(vertexHeight(MAP, 50, 50)).toBe(9);
  });

  it('interpola la altura dentro de una casilla', () => {
    expect(heightAt(MAP, 1, 1)).toBe(2);
    expect(heightAt(MAP, 0.5, 0.5)).toBe(0.5);
    expect(heightAt(MAP, 1.5, 1)).toBe(1);
    expect(heightAt(MAP, 3.75, 2.75)).toBeCloseTo(9 * 0.75 * 0.75);
  });

  it('las unidades de tierra pisan hierba y agua somera, no profunda ni roca', () => {
    expect(isPassable(MAP, RULES, 'land', 0.5, 0.5)).toBe(true);
    expect(isPassable(MAP, RULES, 'land', 2.5, 0.5)).toBe(true);
    expect(isPassable(MAP, RULES, 'land', 3.5, 0.5)).toBe(false);
    expect(isPassable(MAP, RULES, 'land', 0.5, 2.5)).toBe(false);
  });

  it('los barcos navegan agua somera y profunda', () => {
    expect(isPassable(MAP, RULES, 'water', 3.5, 1.5)).toBe(true);
    expect(isPassable(MAP, RULES, 'water', 2.5, 1.5)).toBe(true);
    expect(isPassable(MAP, RULES, 'water', 1.5, 1.5)).toBe(false);
  });

  it('fuera del mapa no se puede estar', () => {
    expect(isPassable(MAP, RULES, 'land', -0.1, 1)).toBe(false);
    expect(isPassable(MAP, RULES, 'land', 4, 1)).toBe(false);
  });
});
