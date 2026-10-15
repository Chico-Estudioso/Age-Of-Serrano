import { describe, expect, it } from 'vitest';
import { buildProblem } from './construction';
import type { Rules } from './rules';
import { placeNode } from './structures';
import { flatMap, isPassable } from './terrain';
import { type Command, createWorld, step, type World } from './world';

const RULES: Rules = {
  units: {
    aldeano: {
      id: 'aldeano',
      speed: 1,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      gatherer: { capacity: 5, rates: { comida: 1 } },
      builds: ['muelle'],
    },
    barco: {
      id: 'barco',
      speed: 1.5,
      sight: 4,
      radius: 0.4,
      domain: 'water',
      cost: { madera: 50 },
      trainTime: 1,
      gatherer: { capacity: 5, rates: { comida: 1 } },
    },
  },
  terrains: {
    h: { id: 'hierba', land: true, water: false },
    p: { id: 'profunda', land: false, water: true, buildable: false },
  },
  economy: { startingResources: { madera: 500 }, basePopulationCap: 20, maxPopulation: 200 },
  buildings: {
    muelle: {
      id: 'muelle',
      size: [2, 2],
      sight: 3,
      population: 0,
      dropSite: ['comida'],
      trains: ['barco'],
      cost: { madera: 100 },
      buildTime: 10,
      dock: true,
    },
    granero: { id: 'granero', size: [2, 2], sight: 2, population: 0, dropSite: ['comida'] },
  },
  nodes: {
    pez: { id: 'pez', resource: 'comida', amount: 100, size: [1, 1], water: true },
    bayas: { id: 'bayas', resource: 'comida', amount: 100, size: [1, 1] },
  },
};

/** Tierra en x < 10 y agua profunda en x >= 10, de 20 x 12. */
function lakeMap() {
  const map = flatMap(20, 12);
  map.terrain = map.terrain.map(() => 'h'.repeat(10) + 'p'.repeat(10));
  return map;
}

/**
 * Jugador 1: muelle 1 en la orilla (10, 4), granero 2 en tierra (2, 4), peces 3 en
 * el agua (14, 5), bayas 4 en tierra (7, 9). Barco 5 en el agua y aldeano 6 en tierra.
 */
function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: lakeMap(),
      players: [{ id: 1, name: 'Jugador', team: 'azul' }],
      buildings: [
        { owner: 1, kind: 'muelle', x: 10, y: 4 },
        { owner: 1, kind: 'granero', x: 2, y: 4 },
      ],
      nodes: [
        { kind: 'pez', x: 14, y: 5 },
        { kind: 'bayas', x: 7, y: 9 },
      ],
      units: [
        { owner: 1, kind: 'barco', x: 13.5, y: 8.5 },
        { owner: 1, kind: 'aldeano', x: 8.5, y: 9.5 },
      ],
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

describe('muelles y pesca', () => {
  it('el muelle va en el agua y pegado a la orilla', () => {
    const world = newWorld();
    expect(buildProblem(world, RULES, 1, 'muelle', 10, 0)).toBeNull();
    expect(buildProblem(world, RULES, 1, 'muelle', 15, 0)).toBe('no está junto a la orilla');
    expect(buildProblem(world, RULES, 1, 'muelle', 5, 0)).toBe('no está en el agua');
    expect(buildProblem(world, RULES, 1, 'muelle', 9, 0)).toBe('no está en el agua');
  });

  it('los peces van en el agua y no en tierra', () => {
    const world = newWorld();
    expect(() => placeNode(world, RULES, { kind: 'pez', x: 3, y: 0 })).toThrow(
      /no está en el agua/,
    );
    expect(() => placeNode(world, RULES, { kind: 'bayas', x: 15, y: 0 })).toThrow(
      /no está en tierra/,
    );
  });

  it('el muelle entrena barcos, que salen al agua', () => {
    const world = newWorld();
    run(world, 21, [{ type: 'train', player: 1, building: 1, unit: 'barco' }]);
    const boat = world.units.at(-1)!;
    expect(boat.kind).toBe('barco');
    expect(isPassable(world.map, RULES, 'water', boat.x, boat.y)).toBe(true);
  });

  it('el barco pesca y deja la comida en el muelle, no en el granero', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'gather', player: 1, units: [5], node: 3 }]);
    const boat = world.units.find((u) => u.id === 5)!;
    let dropSite = 0;
    for (let t = 0; t < 600 && world.players[0]!.resources.comida === undefined; t++) {
      run(world, 1);
      if (boat.task?.type === 'gather' && boat.task.dropSite) dropSite = boat.task.dropSite;
    }
    expect(dropSite).toBe(1);
    expect(world.players[0]!.resources.comida).toBe(5);
  });

  it('el aldeano no deja la comida en el muelle aunque esté más cerca', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'gather', player: 1, units: [6], node: 4 }]);
    const villager = world.units.find((u) => u.id === 6)!;
    let dropSite = 0;
    for (let t = 0; t < 600 && world.players[0]!.resources.comida === undefined; t++) {
      run(world, 1);
      if (villager.task?.type === 'gather' && villager.task.dropSite) {
        dropSite = villager.task.dropSite;
      }
    }
    expect(dropSite).toBe(2);
    expect(world.players[0]!.resources.comida).toBe(5);
  });
});
