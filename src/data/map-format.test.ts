import { describe, expect, it } from 'vitest';
import { createWorld } from '../sim/world';
import { CATALOG, rulesFrom } from './catalog';
import { MAP_FORMAT, MapError, mapToWorldOptions, parseMap } from './map-format';
import prueba from './maps/prueba.json';

function smallMap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: MAP_FORMAT,
    version: 1,
    name: 'Mini',
    width: 8,
    height: 8,
    terrain: Array.from({ length: 8 }, () => 'hhhhhhpp'),
    heights: Array.from({ length: 9 }, () => '111111100'),
    players: [{ id: 1, name: 'Jugador', team: 'azul' }],
    units: [{ owner: 1, kind: 'soldado', x: 1.5, y: 1.5 }],
    ...overrides,
  };
}

describe('formato de mapa', () => {
  it('carga el mapa de prueba y crea el mundo', () => {
    const map = parseMap(prueba);
    expect(map.name).toBe('Prueba');
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.units).toHaveLength(10);
    expect(world.map.terrain).toHaveLength(32);
  });

  it('rellena los valores por defecto', () => {
    const map = parseMap(smallMap());
    expect(map.fog).toBe(true);
    expect(map.description).toBe('');
  });

  it('ida y vuelta: JSON -> mapa -> JSON da lo mismo', () => {
    const map = parseMap(prueba);
    expect(parseMap(JSON.parse(JSON.stringify(map)))).toEqual(map);
  });

  it.each([
    ['filas de terreno de menos', { terrain: ['hhhhhhhh'] }, /filas de terreno/],
    ['fila de ancho incorrecto', { terrain: ['hhh', ...Array(7).fill('hhhhhhhh')] }, /8 casillas/],
    ['alturas que no son dígitos', { heights: Array(9).fill('11111111x') }, /dígitos/],
    ['terreno desconocido', { terrain: Array(8).fill('hhhhhhhz') }, /Terreno desconocido: "z"/],
    ['color de equipo desconocido', { players: [{ id: 1, name: 'J', team: 'fucsia' }] }, /equipo/],
    ['unidad desconocida', { units: [{ owner: 1, kind: 'dragon', x: 1, y: 1 }] }, /dragon/],
    ['unidad en el agua', { units: [{ owner: 1, kind: 'soldado', x: 7.5, y: 1 }] }, /transitable/],
    ['unidad fuera del mapa', { units: [{ owner: 1, kind: 'soldado', x: 9, y: 1 }] }, /fuera/],
    ['dueño desconocido', { units: [{ owner: 5, kind: 'soldado', x: 1, y: 1 }] }, /Jugador 5/],
    ['versión futura', { version: 2 }, /más nueva/],
    ['otro tipo de archivo', { format: 'otra-cosa' }, /format/],
  ])('rechaza: %s', (_, overrides, message) => {
    expect(() => parseMap(smallMap(overrides))).toThrow(MapError);
    expect(() => parseMap(smallMap(overrides))).toThrow(message);
  });
});
