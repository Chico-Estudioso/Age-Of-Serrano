import { describe, expect, it } from 'vitest';
import { visibilityAt, VISIBLE } from './fog';
import { navGrid, passableTile, zoneAt } from './nav';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import {
  buildingLook,
  footprintCenter,
  nodeFootprint,
  occupancy,
  placeNode,
  placementProblem,
  removeNode,
  structureAt,
} from './structures';
import { flatMap } from './terrain';
import { createWorld, step, type World } from './world';

const RULES: Rules = {
  units: { aldeano: { id: 'aldeano', speed: 1, sight: 2, radius: 0.3, domain: 'land' } },
  terrains: {
    h: { id: 'hierba', land: true, water: false },
    p: { id: 'profunda', land: false, water: true },
  },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 15,
      dropSite: ['oro', 'madera', 'comida'],
    },
  },
  nodes: {
    arbol: { id: 'arbol', resource: 'madera', amount: 100, size: [1, 1] },
    'mina-oro': { id: 'mina-oro', resource: 'oro', amount: 1500, size: [2, 2] },
  },
};

function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(16, 16),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [{ owner: 1, kind: 'centro-urbano', x: 2, y: 2 }],
      nodes: [
        { kind: 'mina-oro', x: 10, y: 2 },
        { kind: 'arbol', x: 6, y: 9, amount: 40 },
      ],
      units: [{ owner: 1, kind: 'aldeano', x: 5.5, y: 3.5 }],
    },
    RULES,
  );
}

describe('edificios y nodos de recursos', () => {
  it('se colocan con ids comunes a las unidades y su cantidad inicial', () => {
    const world = newWorld();
    expect(world.buildings).toEqual([
      {
        id: 1,
        owner: 1,
        kind: 'centro-urbano',
        x: 2,
        y: 2,
        queue: [],
        progress: 0,
        built: true,
        work: 0,
        rally: null,
        damage: 0,
        shot: null,
      },
    ]);
    expect(world.nodes.map((n) => [n.id, n.kind, n.amount])).toEqual([
      [2, 'mina-oro', 1500],
      [3, 'arbol', 40],
    ]);
    expect(world.units[0]!.id).toBe(4);
  });

  it('cada casilla sabe qué la ocupa', () => {
    const world = newWorld();
    expect(structureAt(world, RULES, 4, 4)?.id).toBe(1);
    expect(structureAt(world, RULES, 5, 4)).toBeNull();
    expect(structureAt(world, RULES, 11, 3)?.kind).toBe('mina-oro');
    expect(structureAt(world, RULES, -1, 0)).toBeNull();
    expect(footprintCenter(nodeFootprint(RULES, world.nodes[0]!))).toEqual({ x: 11, y: 3 });
  });

  it('no se pueden solapar, salir del mapa ni ponerse en el agua', () => {
    const world = createWorld(
      {
        seed: 1,
        map: { ...flatMap(8, 8), terrain: [...flatMap(8, 8).terrain.slice(0, 7), 'hhhhhhpp'] },
        players: [],
      },
      RULES,
    );
    placeNode(world, RULES, { kind: 'mina-oro', x: 2, y: 2 });
    const owners = occupancy(world, RULES);
    expect(placementProblem(world, RULES, { x: 3, y: 3, w: 2, h: 2 }, owners)).toMatch(/pisa/);
    expect(placementProblem(world, RULES, { x: 7, y: 0, w: 2, h: 2 })).toMatch(/se sale/);
    expect(placementProblem(world, RULES, { x: 6, y: 6, w: 2, h: 2 })).toMatch(/tierra/);
    expect(placementProblem(world, RULES, { x: 4, y: 4, w: 2, h: 2 })).toBeNull();
    expect(() => placeNode(world, RULES, { kind: 'arbol', x: 3, y: 2 })).toThrow(/pisa/);
    expect(() => placeNode(world, RULES, { kind: 'roca', x: 0, y: 0 })).toThrow(/desconocido/);
  });

  it('bloquean el paso y las unidades no pueden empezar encima', () => {
    const world = newWorld();
    const grid = navGrid(world, RULES, 'land');
    expect(passableTile(grid, 3, 3)).toBe(false);
    expect(passableTile(grid, 6, 9)).toBe(false);
    expect(passableTile(grid, 5, 3)).toBe(true);
    expect(() =>
      createWorld(
        {
          seed: 1,
          map: flatMap(8, 8),
          players: [{ id: 1, name: 'J', team: 'azul' }],
          nodes: [{ kind: 'arbol', x: 1, y: 1 }],
          units: [{ owner: 1, kind: 'aldeano', x: 1.5, y: 1.5 }],
        },
        RULES,
      ),
    ).toThrow(/no transitable/);
  });

  it('al agotarse un nodo, su casilla vuelve a ser transitable', () => {
    // Un bosque que cierra el paso de un lado a otro del mapa.
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(5, 3),
        players: [],
        nodes: [0, 1, 2].map((y) => ({ kind: 'arbol', x: 2, y })),
      },
      RULES,
    );
    const closed = navGrid(world, RULES, 'land');
    expect(zoneAt(closed, 0.5, 0.5)).not.toBe(zoneAt(closed, 4.5, 0.5));
    removeNode(world, world.nodes[1]!.id);
    const open = navGrid(world, RULES, 'land');
    expect(open).not.toBe(closed);
    expect(zoneAt(open, 0.5, 0.5)).toBe(zoneAt(open, 4.5, 0.5));
  });

  it('una unidad rodea un edificio para llegar al otro lado', () => {
    const world = newWorld();
    const unit = world.units[0]!;
    unit.x = 1.5;
    unit.y = 3.5;
    step(world, RULES, [{ type: 'move', player: 1, units: [unit.id], x: 5.5, y: 3.5 }]);
    let crossed = false;
    for (let t = 0; t < 400 && unit.target; t++) {
      step(world, RULES);
      if (unit.x > 2 && unit.x < 5 && unit.y > 2 && unit.y < 5) crossed = true;
    }
    expect(crossed).toBe(false);
    expect(unit.x).toBeCloseTo(5.5, 0);
    expect(unit.y).toBeCloseTo(3.5, 0);
  });

  it('los edificios dan visión a su dueño', () => {
    const world = newWorld();
    // El centro urbano (centro en 3.5, 3.5) ve 6 casillas; el aldeano, solo 2.
    expect(visibilityAt(world, 1, 3, 9)).toBe(VISIBLE);
    expect(visibilityAt(world, 2, 3, 3)).not.toBe(VISIBLE);
  });

  it('un edificio es del estilo de quien lo levantó: `look`, la raza de la que entrena o la de su dueño', () => {
    const world = newWorld();
    world.players[0]!.race = 'sergones';
    const building = world.buildings[0]!;
    expect(buildingLook(world, building)).toBe('sergones');
    building.race = 'lohloboh';
    expect(buildingLook(world, building)).toBe('lohloboh');
    building.look = 'sevix';
    expect(buildingLook(world, building)).toBe('sevix');
  });

  it('se guardan con la partida y siguen bloqueando al cargarla', () => {
    const world = newWorld();
    removeNode(world, world.nodes[1]!.id);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(world))));
    expect(hashWorld(loaded)).toBe(hashWorld(world));
    expect(passableTile(navGrid(loaded, RULES, 'land'), 3, 3)).toBe(false);
    expect(passableTile(navGrid(loaded, RULES, 'land'), 6, 9)).toBe(true);
  });
});
