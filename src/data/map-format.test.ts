import { describe, expect, it } from 'vitest';
import { trainable } from '../sim/production';
import { createWorld } from '../sim/world';
import { CATALOG, rulesFrom } from './catalog';
import {
  MAP_FORMAT,
  MAP_VERSION,
  MapError,
  mapToWorldOptions,
  missionOf,
  parseMap,
  startingAges,
} from './map-format';
import { currentAge } from '../sim/techs';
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
    expect(kinds).toEqual(new Set(['arbol', 'mina-oro', 'arbusto-bayas', 'asentamiento']));
  });

  it('los animales pueden ser de la naturaleza (dueño 0)', () => {
    const map = parseMap(smallMap({ units: [{ owner: 0, kind: 'ciervo', x: 1.5, y: 1.5 }] }));
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.units[0]).toMatchObject({ owner: 0, kind: 'ciervo', food: 100 });
  });

  it('las mascotas que pasean también pueden ser de la naturaleza', () => {
    const map = parseMap(smallMap({ units: [{ owner: 0, kind: 'gansito', x: 1.5, y: 1.5 }] }));
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.units[0]).toMatchObject({ owner: 0, kind: 'gansito' });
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

  it('un asentamiento se pisa, y un centro urbano justo encima lo ocupa', () => {
    const map = parseMap(
      smallMap({
        units: [{ owner: 1, kind: 'soldado', x: 1.5, y: 1.5 }],
        buildings: [{ owner: 1, kind: 'centro-urbano', x: 1, y: 4 }],
        nodes: [
          { kind: 'asentamiento', x: 0, y: 0 },
          { kind: 'asentamiento', x: 1, y: 4 },
        ],
      }),
    );
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.nodes.map((n) => [n.kind, n.x, n.y])).toEqual([['asentamiento', 0, 0]]);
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
    [
      'una casa encima de un asentamiento',
      {
        buildings: [{ owner: 1, kind: 'casa', x: 3, y: 3 }],
        nodes: [{ kind: 'asentamiento', x: 2, y: 2 }],
      },
      /Nodo 0 \(asentamiento\) pisa Edificio 0 \(casa\)/,
    ],
    [
      'un árbol encima de un asentamiento',
      {
        nodes: [
          { kind: 'asentamiento', x: 2, y: 2 },
          { kind: 'arbol', x: 3, y: 3 },
        ],
      },
      /Nodo 1 \(arbol\) pisa Nodo 0 \(asentamiento\)/,
    ],
    ['versión futura', { version: MAP_VERSION + 1 }, /más nueva/],
    ['otro tipo de archivo', { format: 'otra-cosa' }, /format/],
  ])('rechaza: %s', (_, overrides, message) => {
    expect(() => parseMap(smallMap(overrides))).toThrow(MapError);
    expect(() => parseMap(smallMap(overrides))).toThrow(message);
  });
});

/** Mapa pequeño con dos jugadores, centros urbanos, una región y objetivos (versión actual). */
function missionMap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return smallMap({
    version: MAP_VERSION,
    width: 12,
    height: 12,
    terrain: Array.from({ length: 12 }, () => 'hhhhhhhhhhhh'),
    heights: Array.from({ length: 13 }, () => '1111111111111'),
    players: [
      { id: 1, name: 'Jugador', team: 'azul', race: 'sergones', side: 1 },
      { id: 2, name: 'Rival', team: 'rojo', ai: 'facil', race: 'lohloboh', side: 2 },
    ],
    units: [{ owner: 1, kind: 'soldado', x: 1.5, y: 1.5 }],
    buildings: [
      { owner: 1, kind: 'centro-urbano', x: 1, y: 4 },
      { owner: 2, kind: 'centro-urbano', x: 8, y: 8 },
    ],
    regions: [{ id: 'colina', name: 'La colina', x: 6, y: 1, width: 3, height: 2 }],
    objectives: [
      { id: 'cuartel', text: 'Construye un cuartel', type: 'build', kind: 'cuartel' },
      { id: 'oro', text: 'Reúne 200 de oro', type: 'gather', resource: 'oro', amount: 200 },
      { id: 'colina', text: 'Sube a la colina', type: 'reach', region: 'colina', optional: true },
      {
        id: 'centro',
        text: 'Destruye su centro urbano',
        type: 'destroy',
        player: 2,
        kind: 'centro-urbano',
      },
    ],
    defeat: [
      { type: 'timeLimit', minutes: 30 },
      { type: 'lose', kind: 'centro-urbano' },
    ],
    ...overrides,
  });
}

describe('misiones (formato de mapa v2)', () => {
  it('un mapa de la versión 1 se convierte solo: sin autor, regiones ni objetivos', () => {
    const map = parseMap(smallMap({ version: 1 }));
    expect(map.version).toBe(MAP_VERSION);
    expect(map.author).toBe('');
    expect(map.regions).toEqual([]);
    expect(map.objectives).toEqual([]);
    expect(map.defeat).toEqual([]);
    expect(map.players[0]?.ai).toBeNull();
    expect(missionOf(map)).toBeNull();
    expect(mapToWorldOptions(map, 1).mission).toBeNull();
  });

  it('lee regiones, objetivos y derrota, con sus valores por defecto', () => {
    const map = parseMap(missionMap());
    expect(map.players[1]?.ai).toBe('facil');
    expect(map.objectives[0]).toMatchObject({ type: 'build', count: 1, optional: false });
    expect(map.objectives[2]).toMatchObject({ type: 'reach', kind: null, optional: true });
    expect(missionOf(map)).toMatchObject({ player: 1, regions: [{ id: 'colina' }] });
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.mission?.objectives).toHaveLength(4);
    expect(world.mission?.done).toEqual([]);
  });

  it('ida y vuelta: una misión en JSON da lo mismo', () => {
    const map = parseMap(missionMap());
    expect(parseMap(JSON.parse(JSON.stringify(map)))).toEqual(map);
  });

  const objective = (o: Record<string, unknown>) => ({
    objectives: [{ id: 'o', text: 'Objetivo', ...o }],
  });
  it.each([
    [
      'región fuera del mapa',
      { regions: [{ id: 'r', name: 'R', x: 10, y: 0, width: 4, height: 1 }] },
      /se sale del mapa/,
    ],
    [
      'regiones repetidas',
      {
        regions: [
          { id: 'r', name: 'R', x: 0, y: 0, width: 1, height: 1 },
          { id: 'r', name: 'S', x: 1, y: 0, width: 1, height: 1 },
        ],
      },
      /regiones con el mismo id/,
    ],
    ['id con mayúsculas', objective({ id: 'Malo', type: 'survive', minutes: 1 }), /minúsculas/],
    [
      'objetivos repetidos',
      {
        objectives: [
          { id: 'a', text: 'A', type: 'survive', minutes: 1 },
          { id: 'a', text: 'B', type: 'survive', minutes: 2 },
        ],
      },
      /objetivos con el mismo id/,
    ],
    ['contra un jugador que no existe', objective({ type: 'conquer', player: 5 }), /Jugador 5/],
    ['contra quien juega', objective({ type: 'conquer', player: 1 }), /contra quien juega/],
    ['región desconocida', objective({ type: 'reach', region: 'rio' }), /Región "rio"/],
    [
      'variable sin declarar',
      objective({ type: 'variable', name: 'reloj', op: '>=', value: 180 }),
      /Variable "reloj" sin declarar/,
    ],
    ['tipo de objetivo desconocido', objective({ type: 'bailar' }), /type/],
    [
      'destruir algo que no tiene al empezar',
      objective({ type: 'destroy', player: 2, kind: 'cuartel' }),
      /no empieza con ningún "cuartel"/,
    ],
    ['construir algo que no existe', objective({ type: 'build', kind: 'catedral' }), /"catedral"/],
    [
      'entrenar una tropa que no existe',
      objective({ type: 'units', kind: 'dragon', count: 2 }),
      /unidad desconocida "dragon"/,
    ],
    [
      'reunir un recurso que no existe',
      objective({ type: 'gather', resource: 'plata', amount: 5 }),
      /"plata"/,
    ],
    [
      'llegar con una unidad que no existe',
      objective({ type: 'reach', region: 'colina', kind: 'dragon' }),
      /"dragon"/,
    ],
    [
      'perder algo que no tiene',
      { defeat: [{ type: 'lose', kind: 'cuartel' }] },
      /quien juega no empieza con ningún "cuartel"/,
    ],
    [
      'derrota sin objetivos',
      { objectives: [], defeat: [{ type: 'timeLimit', minutes: 5 }] },
      /ningún objetivo/,
    ],
    [
      'dificultad de IA desconocida',
      {
        players: [
          { id: 1, name: 'J', team: 'azul' },
          { id: 2, name: 'R', team: 'rojo', ai: 'imposible' },
        ],
      },
      /ai/,
    ],
  ])('rechaza: %s', (_, overrides, message) => {
    expect(() => parseMap(missionMap(overrides))).toThrow(MapError);
    expect(() => parseMap(missionMap(overrides))).toThrow(message);
  });
});

describe('triggers en el mapa (versión 3)', () => {
  const withTriggers = (extra: Record<string, unknown>) =>
    missionMap({
      variables: { oleadas: 0 },
      objectives: [
        { id: 'oro', text: 'Reúne 200 de oro', type: 'gather', resource: 'oro', amount: 200 },
        { id: 'secreto', text: 'Defiende la colina', type: 'survive', minutes: 5, hidden: true },
      ],
      triggers: [
        {
          id: 'llegada',
          name: 'Llegada a la colina',
          event: { type: 'enterRegion', region: 'colina', player: 1 },
          conditions: [{ type: 'variable', name: 'oleadas', op: '=', value: 0 }],
          actions: [
            { type: 'spawn', player: 2, kind: 'soldado', count: 3, region: 'colina' },
            { type: 'order', player: 2, to: 'colina', attack: true },
            { type: 'showObjective', objective: 'secreto' },
            { type: 'setVariable', name: 'oleadas', op: 'add', value: 1 },
            { type: 'message', text: '¡Una emboscada!' },
          ],
        },
      ],
      ...extra,
    });

  it('lee triggers y variables, con sus valores por defecto, y los lleva a la partida', () => {
    const map = parseMap(withTriggers({}));
    const t = map.triggers[0]!;
    expect(t).toMatchObject({ enabled: true, once: true });
    expect(t.event).toEqual({ type: 'enterRegion', region: 'colina', player: 1, kind: null });
    expect(t.actions[1]).toEqual({
      type: 'order',
      player: 2,
      kind: null,
      from: null,
      to: 'colina',
      attack: true,
    });
    expect(map.objectives[1]!.hidden).toBe(true);
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.script).toMatchObject({ player: 1, variables: { oleadas: 0 }, result: null });
    expect(world.script!.regions.map((r) => r.id)).toEqual(['colina']);
  });

  it('un mapa de la versión 2 se convierte: sin triggers ni variables, y sin script en la partida', () => {
    const map = parseMap(missionMap({ version: 2 }));
    expect(map.version).toBe(MAP_VERSION);
    expect(map.triggers).toEqual([]);
    expect(map.variables).toEqual({});
    expect(createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG)).script).toBeNull();
  });

  it.each([
    [
      'región desconocida',
      { triggers: [{ id: 't', event: { type: 'enterRegion', region: 'rio', player: 1 } }] },
      /región "rio" desconocida/,
    ],
    [
      'jugador desconocido',
      { triggers: [{ id: 't', event: { type: 'unitDies', player: 5 } }] },
      /jugador 5 desconocido/,
    ],
    [
      'variable sin declarar',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'setVariable', name: 'nada', value: 1 }],
          },
        ],
      },
      /variable "nada" sin declarar/,
    ],
    [
      'tipo desconocido',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'spawn', player: 2, kind: 'dragon', count: 1, region: 'colina' }],
          },
        ],
      },
      /tipo desconocido "dragon"/,
    ],
    [
      'cambiar de bando a la naturaleza',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'changeOwner', player: 2, to: 0 }],
          },
        ],
      },
      /no se puede pasar al bando de la naturaleza/,
    ],
    [
      'cambiar de bando al mismo jugador',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'changeOwner', player: 2, to: 2, region: 'colina' }],
          },
        ],
      },
      /cambia de bando al mismo jugador/,
    ],
    [
      'transformar una unidad en otra que no existe',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'transform', player: 2, kind: 'soldado', to: 'dragon' }],
          },
        ],
      },
      /tipo desconocido "dragon"/,
    ],
    [
      'transformar una unidad en la misma',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'transform', player: 2, kind: 'soldado', to: 'soldado' }],
          },
        ],
      },
      /transforma una unidad en la misma/,
    ],
    [
      'transformar a uno de tierra en un barco',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'transform', player: 2, kind: 'soldado', to: 'barco-pesquero' }],
          },
        ],
      },
      /no van por el mismo sitio/,
    ],
    [
      'cambiar a un terreno que no existe',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'terrain', region: 'colina', terrain: 'z' }],
          },
        ],
      },
      /terreno desconocido "z"/,
    ],
    [
      'cambiar un terreno por el mismo',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'terrain', region: 'colina', terrain: 'p', from: 'p' }],
          },
        ],
      },
      /cambia un terreno por el mismo/,
    ],
    [
      'poner un edificio que no existe',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'building', player: 2, kind: 'torre-oscura', region: 'colina' }],
          },
        ],
      },
      /edificio desconocido "torre-oscura"/,
    ],
    [
      'poner un edificio de la naturaleza',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'building', player: 0, kind: 'casa', region: 'colina' }],
          },
        ],
      },
      /los edificios no pueden ser de la naturaleza/,
    ],
    [
      'quemar el bosque de una región que no existe',
      {
        triggers: [
          { id: 't', event: { type: 'start' }, actions: [{ type: 'burn', region: 'selva' }] },
        ],
      },
      /región "selva" desconocida/,
    ],
    [
      'dar un recurso que no existe',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'resources', player: 1, resource: 'diamantes', amount: 5 }],
          },
        ],
      },
      /recurso desconocido "diamantes"/,
    ],
    [
      'dar recursos a la naturaleza',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'resources', player: 0, resource: 'oro', amount: 5 }],
          },
        ],
      },
      /la naturaleza no tiene recursos/,
    ],
    [
      'dar 0 de un recurso',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'resources', player: 1, resource: 'oro', amount: 0 }],
          },
        ],
      },
      /da 0 de oro/,
    ],
    [
      'trigger desconocido',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'enableTrigger', trigger: 'otro' }],
          },
        ],
      },
      /trigger "otro" desconocido/,
    ],
    [
      'objetivo escondido que nunca se enseña',
      {
        objectives: [{ id: 'x', text: 'Algo', type: 'survive', minutes: 2, hidden: true }],
        triggers: [],
      },
      /está escondido y ningún trigger lo enseña/,
    ],
    [
      'triggers con el mismo id',
      {
        triggers: [
          { id: 't', event: { type: 'start' } },
          { id: 't', event: { type: 'start' } },
        ],
      },
      /triggers con el mismo id/,
    ],
    [
      'demasiadas unidades de una vez',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'spawn', player: 2, kind: 'soldado', count: 500, region: 'colina' }],
          },
        ],
      },
      /triggers/,
    ],
  ])('rechaza: %s', (_, overrides, message) => {
    expect(() => parseMap(withTriggers(overrides))).toThrow(MapError);
    expect(() => parseMap(withTriggers(overrides))).toThrow(message);
  });
});

describe('personajes y diálogos (versión 4)', () => {
  const withDialogs = (extra: Record<string, unknown>) =>
    missionMap({
      characters: [{ id: 'abuela', name: 'La abuela', portrait: { unit: 'aldeano' } }],
      dialogs: [
        {
          id: 'intro',
          lines: [
            { character: 'narrador', text: 'Amanece.', audio: 'intro-01' },
            { character: 'abuela', text: '¡Arriba!' },
          ],
        },
      ],
      triggers: [
        { id: 't', event: { type: 'start' }, actions: [{ type: 'dialog', dialog: 'intro' }] },
      ],
      ...extra,
    });

  it('lee personajes y diálogos con sus valores por defecto y los lleva a la partida', () => {
    const map = parseMap(withDialogs({}));
    expect(map.characters[0]).toEqual({
      id: 'abuela',
      name: 'La abuela',
      portrait: { unit: 'aldeano', team: 'azul' },
    });
    expect(map.dialogs[0]!.lines[1]).toEqual({
      character: 'abuela',
      text: '¡Arriba!',
      audio: null,
    });
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.script!.dialogs.map((d) => d.id)).toEqual(['intro']);
    expect(world.script!.characters.map((c) => c.id)).toEqual(['abuela']);
  });

  it('un mapa de la versión 3 se convierte sin personajes ni diálogos', () => {
    const map = parseMap(missionMap({ version: 3 }));
    expect(map.characters).toEqual([]);
    expect(map.dialogs).toEqual([]);
  });

  it.each([
    [
      'personaje desconocido',
      { dialogs: [{ id: 'intro', lines: [{ character: 'nadie', text: 'Hola' }] }] },
      /personaje "nadie" desconocido/,
    ],
    [
      'diálogo desconocido',
      {
        triggers: [
          { id: 't', event: { type: 'start' }, actions: [{ type: 'dialog', dialog: 'otro' }] },
        ],
      },
      /diálogo "otro" desconocido/,
    ],
    [
      'personaje con el id de uno del juego',
      { characters: [{ id: 'narrador', name: 'Otro narrador' }] },
      /ya hay uno del juego con ese id/,
    ],
    [
      'retrato de una unidad desconocida',
      { characters: [{ id: 'abuela', name: 'La abuela', portrait: { unit: 'dragon' } }] },
      /unidad desconocida "dragon"/,
    ],
    [
      'audio con un nombre que no vale',
      {
        dialogs: [
          { id: 'intro', lines: [{ character: 'narrador', text: 'Hola', audio: 'Voz 1.wav' }] },
        ],
      },
      /minúsculas/,
    ],
    ['diálogo sin líneas', { dialogs: [{ id: 'intro', lines: [] }] }, /dialogs/],
  ])('rechaza: %s', (_, overrides, message) => {
    expect(() => parseMap(withDialogs(overrides))).toThrow(MapError);
    expect(() => parseMap(withDialogs(overrides))).toThrow(message);
  });
});

describe('cinemáticas (versión 5)', () => {
  const withCinematic = (extra: Record<string, unknown>) =>
    missionMap({
      cinematics: [
        {
          id: 'llegada',
          name: 'Llegada',
          actors: [{ id: 'heroe', kind: 'soldado', x: 1.5, y: 1.5 }],
          events: [
            { type: 'fade', at: 0, duration: 1, to: 0 },
            { type: 'camera', at: 0, x: 2, y: 2 },
            { type: 'show', at: 0.5, actor: 'heroe' },
            { type: 'move', at: 1, duration: 2, actor: 'heroe', x: 4.5, y: 4.5 },
            { type: 'line', at: 1, duration: 3, character: 'narrador', text: 'Llega el héroe.' },
            { type: 'sound', at: 3, sound: 'espada' },
            { type: 'explosion', at: 1, x: 3, y: 2 },
            { type: 'music', at: 0, play: false },
          ],
        },
      ],
      triggers: [
        {
          id: 't',
          event: { type: 'missionEnd', result: 'victoria' },
          actions: [{ type: 'cinematic', cinematic: 'llegada' }],
        },
      ],
      ...extra,
    });

  it('lee cinemáticas con sus valores por defecto y las lleva a la partida', () => {
    const map = parseMap(withCinematic({}));
    const c = map.cinematics[0]!;
    expect(c.actors[0]).toEqual({
      id: 'heroe',
      kind: 'soldado',
      team: 'azul',
      x: 1.5,
      y: 1.5,
      fromMap: false,
    });
    expect(c.events[1]).toEqual({ type: 'camera', at: 0, duration: 0, x: 2, y: 2, zoom: 1 });
    expect(c.events.find((e) => e.type === 'explosion')).toEqual({
      type: 'explosion',
      at: 1,
      x: 3,
      y: 2,
      size: 1,
    });
    expect(c.events[4]).toMatchObject({ type: 'line', audio: null });
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.script!.cinematics.map((x) => x.id)).toEqual(['llegada']);
    expect(world.script!.triggers[0]!.event).toEqual({ type: 'missionEnd', result: 'victoria' });
  });

  it('un mapa de la versión 4 se convierte sin cinemáticas', () => {
    expect(parseMap(missionMap({ version: 4 })).cinematics).toEqual([]);
  });

  it('razas (versión 6): los mapas de antes juegan con los Sergones; cada jugador con la suya', () => {
    const old = parseMap(missionMap({ version: 5 }));
    expect(old.players.map((p) => p.race)).toEqual(['sergones', 'sergones']);
    const map = parseMap(missionMap());
    expect(map.players.map((p) => p.race)).toEqual(['sergones', 'lohloboh']);
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.players.map((p) => p.race)).toEqual(['sergones', 'lohloboh']);
    const players = [
      { id: 1, name: 'Jugador', team: 'azul', race: 'sergones', side: 1 },
      { id: 2, name: 'Rival', team: 'rojo', race: 'elfos', side: 2 },
    ];
    expect(() => parseMap(missionMap({ players }))).toThrow('Jugador 2: raza desconocida "elfos"');
  });

  it('un edificio puede ser del estilo de otra raza (`look`) sin cambiar lo que entrena', () => {
    const taken = { owner: 1, kind: 'cuartel', x: 2, y: 2, look: 'querberos' };
    const world = createWorld(
      mapToWorldOptions(parseMap(smallMap({ buildings: [taken] })), 1),
      rulesFrom(CATALOG),
    );
    const barracks = world.buildings[0]!;
    expect(barracks.look).toBe('querberos');
    expect(trainable(world, rulesFrom(CATALOG), barracks)).toEqual([
      'soldado',
      'lancero',
      'escudero',
    ]);
    expect(() => parseMap(smallMap({ buildings: [{ ...taken, look: 'elfos' }] }))).toThrow(
      'Edificio en (2, 2): raza desconocida "elfos"',
    );
  });

  it('un edificio puede entrenar lo de otra raza (`race`)', () => {
    const wolves = { owner: 1, kind: 'cuartel', x: 2, y: 2, race: 'lohloboh' };
    const map = parseMap(smallMap({ buildings: [wolves] }));
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    const barracks = world.buildings[0]!;
    expect(barracks.race).toBe('lohloboh');
    expect(trainable(world, rulesFrom(CATALOG), barracks)).toEqual([
      'can',
      'colmillo-alto',
      'aullador',
    ]);
    expect(() => parseMap(smallMap({ buildings: [{ ...wolves, race: 'elfos' }] }))).toThrow(
      'Edificio en (2, 2): raza desconocida "elfos"',
    );
  });

  it('un jugador puede tener tropas que no entrena en ese mapa (`bans`)', () => {
    const players = (bans: string[]) => [
      { id: 1, name: 'Jugador', team: 'azul', race: 'sergones', side: 1, bans },
      { id: 2, name: 'Rival', team: 'rojo', race: 'lohloboh', side: 2 },
    ];
    const map = parseMap(missionMap({ players: players(['carterista']) }));
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.players[0]!.bans).toEqual(['carterista']);
    expect(world.players[1]!.bans).toBeUndefined();
    expect(() => parseMap(missionMap({ players: players(['nadie']) }))).toThrow(
      'Jugador 1: tropa desconocida "nadie"',
    );
  });

  it('bandos (versión 7): en los mapas de antes cada jugador va solo; los del mismo bando son aliados', () => {
    const old = parseMap(missionMap({ version: 6 }));
    expect(old.players.map((p) => p.side)).toEqual([1, 2]);
    const players = [
      { id: 1, name: 'Jugador', team: 'azul', race: 'sergones', side: 1 },
      { id: 2, name: 'Rival', team: 'rojo', race: 'lohloboh', side: 2 },
      { id: 3, name: 'Aliado', team: 'verde', race: 'sevix', side: 1 },
    ];
    const map = parseMap(missionMap({ players }));
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.players.map((p) => p.side)).toEqual([1, 2, 1]);
    const bad = [{ ...players[0], side: 9 }, players[1]];
    expect(() => parseMap(missionMap({ players: bad }))).toThrow(MapError);
  });

  it('edad de inicio (versión 9): los mapas de antes empiezan en la primera; cada jugador, en la suya', () => {
    const old = parseMap(missionMap({ version: 8 }));
    expect(old.players.map((p) => p.age)).toEqual([null, null]);
    expect(startingAges(null)).toEqual([]);
    expect(startingAges('pasado-profundo')).toEqual([]);
    expect(startingAges('etapa-serrana')).toEqual(['nueva-era', 'etapa-serrana']);
    const players = [
      { id: 1, name: 'Jugador', team: 'azul', race: 'sergones', side: 1, age: 'etapa-serrana' },
      { id: 2, name: 'Rival', team: 'rojo', race: 'lohloboh', side: 2, age: 'futuro-arcano' },
    ];
    const map = parseMap(missionMap({ players }));
    const rules = rulesFrom(CATALOG);
    const world = createWorld(mapToWorldOptions(map, 1), rules);
    expect(world.players.map((p) => currentAge(world, rules, p.id))).toEqual([
      'etapa-serrana',
      'futuro-arcano',
    ]);
    // La edad no pasa al mundo: allí son tecnologías, como al avanzar en la partida.
    expect(world.players[0]).not.toHaveProperty('age');
    expect(world.players[0]!.techs).toEqual(['nueva-era', 'etapa-serrana']);
    const bad = [{ ...players[0], age: 'edad-de-hielo' }, players[1]];
    expect(() => parseMap(missionMap({ players: bad }))).toThrow(
      'Jugador 1: edad desconocida "edad-de-hielo"',
    );
  });

  const cinematic = (events: unknown[], actors: unknown[] = []) => ({
    cinematics: [{ id: 'c', actors, events }],
  });

  it('actores que hacen de tropas del mapa (versión 8): los de los mapas de antes eran solo de la cinemática', () => {
    const actor = { id: 'heroe', kind: 'soldado', team: 'azul', x: 1.5, y: 1.5 };
    const old = parseMap(missionMap({ version: 7, ...cinematic([], [actor]) }));
    expect(old.cinematics[0]!.actors[0]!.fromMap).toBe(false);
    const launch = {
      id: 't',
      event: { type: 'start' },
      actions: [{ type: 'cinematic', cinematic: 'c' }],
    };
    const map = parseMap(
      missionMap({ ...cinematic([], [{ ...actor, fromMap: true }]), triggers: [launch] }),
    );
    expect(map.cinematics[0]!.actors[0]!.fromMap).toBe(true);
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.script!.cinematics[0]!.actors[0]!.fromMap).toBe(true);
  });

  it.each([
    [
      'cinemática desconocida',
      {
        triggers: [
          {
            id: 't',
            event: { type: 'start' },
            actions: [{ type: 'cinematic', cinematic: 'otra' }],
          },
        ],
      },
      /cinemática "otra" desconocida/,
    ],
    ['actor desconocido', cinematic([{ type: 'show', at: 0, actor: 'nadie' }]), /actor "nadie"/],
    [
      'actor de una unidad desconocida',
      cinematic([], [{ id: 'a', kind: 'dragon', x: 1, y: 1 }]),
      /unidad desconocida "dragon"/,
    ],
    [
      'punto fuera del mapa',
      cinematic([{ type: 'camera', at: 0, x: 500, y: 2 }]),
      /fuera del mapa/,
    ],
    ['zoom que no existe', cinematic([{ type: 'camera', at: 0, x: 2, y: 2, zoom: 1.5 }]), /zoom/],
    [
      'explosión fuera del mapa',
      cinematic([{ type: 'explosion', at: 0, x: 2, y: 500 }]),
      /fuera del mapa/,
    ],
    ['explosión enorme', cinematic([{ type: 'explosion', at: 0, x: 2, y: 2, size: 4 }]), /size/],
    [
      'quien habla no existe',
      cinematic([{ type: 'line', at: 0, duration: 2, character: 'nadie', text: 'Hola' }]),
      /personaje "nadie" desconocido/,
    ],
    ['sonido desconocido', cinematic([{ type: 'sound', at: 0, sound: 'trueno' }]), /"trueno"/],
    [
      'animación que no existe',
      cinematic(
        [{ type: 'animate', at: 0, duration: 1, actor: 'a', anim: 'bailar' }],
        [{ id: 'a', kind: 'soldado', x: 1, y: 1 }],
      ),
      /anim/,
    ],
    [
      'más larga que el máximo',
      cinematic([{ type: 'fade', at: 299, duration: 5, to: 1 }]),
      /dura más de 300 s/,
    ],
  ])('rechaza: %s', (_, overrides, message) => {
    expect(() => parseMap(withCinematic(overrides))).toThrow(MapError);
    expect(() => parseMap(withCinematic(overrides))).toThrow(message);
  });
});

describe('música del mapa', () => {
  const change = (music: unknown, fade?: number) => ({
    id: 'musica',
    event: { type: 'time', seconds: 60 },
    actions: [{ type: 'music', music, ...(fade === undefined ? {} : { fade }) }],
  });

  it('sin música, la del juego; una pista con su volumen pasa a la partida', () => {
    expect(parseMap(missionMap()).music).toEqual({ kind: 'synth' });
    const map = parseMap(missionMap({ music: { kind: 'track', track: 'calma' } }));
    expect(map.music).toEqual({ kind: 'track', track: 'calma', volume: 0.8 });
    const world = createWorld(mapToWorldOptions(map, 1), rulesFrom(CATALOG));
    expect(world.music).toEqual({
      choice: { kind: 'track', track: 'calma', volume: 0.8 },
      fade: 0,
      tick: 0,
    });
  });

  it('la acción de cambiarla, con un fundido de 2 s si no dice otro', () => {
    const map = parseMap(
      missionMap({ triggers: [change({ kind: 'track', track: 'batalla', volume: 1 })] }),
    );
    expect(map.triggers[0]!.actions[0]).toEqual({
      type: 'music',
      music: { kind: 'track', track: 'batalla', volume: 1 },
      fade: 2,
    });
    expect(
      parseMap(missionMap({ triggers: [change({ kind: 'silence' }, 0)] })).triggers[0]!.actions[0],
    ).toEqual({ type: 'music', music: { kind: 'silence' }, fade: 0 });
  });

  it.each([
    ['un nombre de pista que no vale', { music: { kind: 'track', track: 'Mi Pista' } }],
    ['un volumen de más de 1', { music: { kind: 'track', track: 'calma', volume: 2 } }],
    ['otra clase de música', { music: { kind: 'radio' } }],
    ['un fundido demasiado largo', { triggers: [change({ kind: 'synth' }, 31)] }],
  ])('rechaza %s', (_, overrides) => {
    expect(() => parseMap(missionMap(overrides))).toThrow(MapError);
  });
});

describe('música en las cinemáticas', () => {
  const withEvents = (events: unknown[]) =>
    missionMap({
      cinematics: [{ id: 'c', actors: [], events }],
      triggers: [
        { id: 't', event: { type: 'start' }, actions: [{ type: 'cinematic', cinematic: 'c' }] },
      ],
    });

  it('una pista (con sus valores por defecto) y los tramos de volumen', () => {
    const map = parseMap(
      withEvents([
        { type: 'track', at: 0, track: 'tension' },
        { type: 'musicVolume', at: 2, duration: 1, to: 0.3 },
        { type: 'track', at: 5, track: null, fade: 0 },
      ]),
    );
    expect(map.cinematics[0]!.events).toEqual([
      { type: 'track', at: 0, track: 'tension', volume: 0.8, fade: 1, duck: 1 },
      { type: 'musicVolume', at: 2, duration: 1, to: 0.3 },
      { type: 'track', at: 5, track: null, volume: 0.8, fade: 0, duck: 1 },
    ]);
  });

  it.each([
    ['una pista con un nombre que no vale', { type: 'track', at: 0, track: 'Mi Pista' }],
    ['un volumen de más de 1', { type: 'musicVolume', at: 0, duration: 1, to: 1.5 }],
    ['bajar con las voces de más', { type: 'track', at: 0, track: 'a', duck: 2 }],
    ['una ilustración sin nombre', { type: 'image', at: 0, duration: 2, image: '' }],
    [
      'una ilustración con un nombre que no vale',
      { type: 'image', at: 0, duration: 2, image: 'Mi Dibujo' },
    ],
    ['un efecto que no hay', { type: 'image', at: 0, duration: 2, image: 'a', effect: 'girar' }],
    ['un fundido de más', { type: 'image', at: 0, duration: 2, image: 'a', fade: 9 }],
  ])('rechaza %s', (_, event) => {
    expect(() => parseMap(withEvents([event]))).toThrow(MapError);
  });

  it('una ilustración, con su efecto y su fundido por defecto', () => {
    const map = parseMap(withEvents([{ type: 'image', at: 1, duration: 4, image: 'llegada-01' }]));
    expect(map.cinematics[0]!.events).toEqual([
      { type: 'image', at: 1, duration: 4, image: 'llegada-01', effect: 'quieta', fade: 1 },
    ]);
  });
});
