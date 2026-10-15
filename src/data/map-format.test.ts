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
    expect(world.units).toHaveLength(28);
    expect(world.map.terrain).toHaveLength(32);
  });

  it('rellena los valores por defecto', () => {
    const map = parseMap(smallMap());
    expect(map.fog).toBe(true);
    expect(map.description).toBe('');
    expect(map.buildings).toEqual([]);
    expect(map.nodes).toEqual([]);
  });

  it('el mapa de prueba tiene un centro urbano por jugador y recursos', () => {
    const map = parseMap(prueba);
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.buildings.map((b) => [b.owner, b.kind])).toEqual([
      [1, 'centro-urbano'],
      [2, 'centro-urbano'],
    ]);
    const kinds = new Set(world.nodes.map((n) => n.kind));
    expect(kinds).toEqual(new Set(['arbol', 'mina-oro', 'arbusto-bayas']));
  });

  it('los animales pueden ser de la naturaleza (dueño 0)', () => {
    const map = parseMap(smallMap({ units: [{ owner: 0, kind: 'ciervo', x: 1.5, y: 1.5 }] }));
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.units[0]).toMatchObject({ owner: 0, kind: 'ciervo', food: 100 });
  });

  it('acepta edificios y nodos con cantidad propia', () => {
    const map = parseMap(
      smallMap({
        buildings: [{ owner: 1, kind: 'casa', x: 2, y: 3 }],
        nodes: [{ kind: 'arbol', x: 0, y: 6, amount: 30 }],
      }),
    );
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.buildings[0]).toMatchObject({ owner: 1, kind: 'casa', x: 2, y: 3 });
    expect(world.nodes[0]).toMatchObject({ kind: 'arbol', amount: 30 });
  });

  it('los muelles y los peces van en el agua; lo demás, no', () => {
    // Columnas 6 y 7 de agua profunda: el muelle de 2 x 2 toca la orilla en la 5.
    const map = parseMap(
      smallMap({
        buildings: [{ owner: 1, kind: 'muelle', x: 6, y: 2 }],
        nodes: [{ kind: 'pez', x: 7, y: 6 }],
      }),
    );
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.buildings[0]).toMatchObject({ kind: 'muelle', x: 6, y: 2 });
    expect(world.nodes[0]).toMatchObject({ kind: 'pez' });
    expect(() => parseMap(smallMap({ nodes: [{ kind: 'pez', x: 1, y: 6 }] }))).toThrow(
      /Nodo 0 \(pez\) está sobre hierba/,
    );
    expect(() => parseMap(smallMap({ nodes: [{ kind: 'arbusto-bayas', x: 7, y: 6 }] }))).toThrow(
      /está sobre agua profunda/,
    );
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
    [
      'edificio de un jugador desconocido',
      { buildings: [{ owner: 3, kind: 'casa', x: 1, y: 1 }] },
      /Jugador 3/,
    ],
    [
      'edificio desconocido',
      { buildings: [{ owner: 1, kind: 'castillo', x: 1, y: 1 }] },
      /castillo/,
    ],
    ['edificio en el agua', { buildings: [{ owner: 1, kind: 'casa', x: 5, y: 1 }] }, /agua/],
    ['edificio fuera del mapa', { buildings: [{ owner: 1, kind: 'casa', x: 7, y: 7 }] }, /se sale/],
    [
      'nodos que se pisan',
      {
        nodes: [
          { kind: 'mina-oro', x: 3, y: 3 },
          { kind: 'arbol', x: 4, y: 4 },
        ],
      },
      /Nodo 1 \(arbol\) pisa Nodo 0 \(mina-oro\)/,
    ],
    [
      'un soldado de la naturaleza',
      { units: [{ owner: 0, kind: 'soldado', x: 1.5, y: 1.5 }] },
      /solo los animales/,
    ],
    ['unidad encima de un árbol', { nodes: [{ kind: 'arbol', x: 1, y: 1 }] }, /encima de Nodo 0/],
    ['versión futura', { version: 2 }, /más nueva/],
    ['otro tipo de archivo', { format: 'otra-cosa' }, /format/],
  ])('rechaza: %s', (_, overrides, message) => {
    expect(() => parseMap(smallMap(overrides))).toThrow(MapError);
    expect(() => parseMap(smallMap(overrides))).toThrow(message);
  });
});
