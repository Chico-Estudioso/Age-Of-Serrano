import { describe, expect, it } from 'vitest';
import { buildProblem } from './construction';
import { navGrid, passableTile } from './nav';
import type { Rules } from './rules';
import { placeBuilding } from './structures';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type World } from './world';

const RULES: Rules = {
  units: {
    aldeano: {
      id: 'aldeano',
      speed: 2,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      gatherer: { capacity: 10, rates: { comida: 1, madera: 1 } },
      builds: ['granja'],
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: { startingResources: { madera: 200 }, basePopulationCap: 0, maxPopulation: 200 },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 5,
      dropSite: ['comida', 'madera'],
    },
    granja: {
      id: 'granja',
      size: [2, 2],
      sight: 2,
      population: 0,
      dropSite: [],
      cost: { madera: 60 },
      buildTime: 1,
      blocking: false,
      farm: { resource: 'comida', rate: 4 },
    },
  },
};

/** Centro urbano 1 en (1, 1); granja 2 del jugador 1 en (6, 1); aldeanos 3 y 4; aldeano 5 del rival. */
function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(16, 16),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [
        { owner: 1, kind: 'centro-urbano', x: 1, y: 1 },
        { owner: 1, kind: 'granja', x: 6, y: 1 },
      ],
      units: [
        { owner: 1, kind: 'aldeano', x: 5.5, y: 5.5 },
        { owner: 1, kind: 'aldeano', x: 6.5, y: 5.5 },
        { owner: 2, kind: 'aldeano', x: 9.5, y: 5.5 },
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

const food = (world: World) => world.players[0]!.resources.comida ?? 0;
const farm = (units: number[], player = 1): Command => ({
  type: 'gather',
  player,
  units,
  node: 2,
});

describe('granjas', () => {
  it('se pisan, pero no se puede construir encima', () => {
    const world = newWorld();
    const grid = navGrid(world, RULES, 'land');
    expect(passableTile(grid, 6, 1)).toBe(true);
    expect(passableTile(grid, 1, 1)).toBe(false);
    expect(buildProblem(world, RULES, 1, 'granja', 7, 2)).toMatch(/pisa otro edificio/);
  });

  it('el granjero trabaja dentro, lo lleva al centro urbano y vuelve, sin que se acabe', () => {
    const world = newWorld();
    run(world, 1, [farm([3])]);
    const farmer = world.units[0]!;
    expect(farmer.task).toMatchObject({ type: 'gather', node: 2, resource: 'comida' });
    for (
      let t = 0;
      t < 200 && farmer.task?.type === 'gather' && farmer.task.phase !== 'gathering';
      t++
    ) {
      step(world, RULES);
    }
    // Dentro de las casillas de la granja: (6, 1) a (7, 2).
    expect(farmer.x).toBeGreaterThanOrEqual(6);
    expect(farmer.x).toBeLessThanOrEqual(8);
    expect(farmer.y).toBeGreaterThanOrEqual(1);
    expect(farmer.y).toBeLessThanOrEqual(3);
    run(world, 20 * 60);
    expect(food(world)).toBeGreaterThan(100);
    expect(world.buildings).toHaveLength(2);
    expect(farmer.task).toMatchObject({ node: 2 });
  });

  it('un solo granjero por granja; la del rival no se cultiva', () => {
    const world = newWorld();
    run(world, 1, [farm([3, 4])]);
    expect(world.units[0]!.task).toMatchObject({ node: 2 });
    expect(world.units[1]!.task).toBeNull();
    run(world, 1, [farm([4])]);
    expect(world.units[1]!.task).toBeNull();
    run(world, 1, [farm([5], 2)]);
    expect(world.units[2]!.task).toBeNull();
    // Volver a mandar al mismo granjero no le quita la granja.
    run(world, 1, [farm([3])]);
    expect(world.units[0]!.task).toMatchObject({ node: 2 });
  });

  it('quien acaba de construir una granja se queda a cultivarla', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'build', player: 1, units: [3], kind: 'granja', x: 10, y: 9 }]);
    const site = world.buildings.at(-1)!;
    for (let t = 0; t < 400 && !site.built; t++) step(world, RULES);
    expect(site.built).toBe(true);
    run(world, 2);
    expect(world.units[0]!.task).toMatchObject({ type: 'gather', node: site.id });
  });

  it('unos cimientos de granja no se cultivan todavía', () => {
    const world = newWorld();
    const site = placeBuilding(world, RULES, { owner: 1, kind: 'granja', x: 10, y: 9 });
    site.built = false;
    run(world, 1, [{ type: 'gather', player: 1, units: [3], node: site.id }]);
    expect(world.units[0]!.task).toBeNull();
  });
});
