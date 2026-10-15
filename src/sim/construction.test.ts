import { describe, expect, it } from 'vitest';
import { buildProblem, workNeeded } from './construction';
import { populationCap } from './economy';
import { trainProblem } from './production';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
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
      gatherer: { capacity: 10, rates: { madera: 4 } },
      builds: ['casa', 'almacen'],
      cost: { comida: 50 },
      trainTime: 5,
    },
    soldado: { id: 'soldado', speed: 2, sight: 4, radius: 0.3, domain: 'land' },
  },
  terrains: {
    h: { id: 'hierba', land: true, water: false, buildable: true },
    s: { id: 'somera', land: true, water: true, buildable: false },
  },
  economy: {
    startingResources: { madera: 200, comida: 200 },
    basePopulationCap: 0,
    maxPopulation: 200,
  },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 5,
      dropSite: ['madera'],
      trains: ['aldeano'],
    },
    casa: {
      id: 'casa',
      size: [2, 2],
      sight: 2,
      population: 10,
      dropSite: [],
      cost: { madera: 25 },
      buildTime: 2,
    },
    almacen: {
      id: 'almacen',
      size: [2, 2],
      sight: 3,
      population: 0,
      dropSite: ['madera'],
      trains: ['aldeano'],
      cost: { madera: 100 },
      buildTime: 1,
    },
  },
  nodes: { arbol: { id: 'arbol', resource: 'madera', amount: 100, size: [1, 1] } },
};

/**
 * Centro urbano 1 en (1, 1)-(3, 3); árbol 2 en (13, 6). Aldeanos 3 y 4 en
 * (6,5; 5,5) y (6,5; 6,5); soldado 5. Una franja de agua somera en y = 14.
 */
function newWorld(fog = false): World {
  const map = flatMap(16, 16);
  map.terrain[14] = 's'.repeat(16);
  return createWorld(
    {
      seed: 1,
      map,
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [{ owner: 1, kind: 'centro-urbano', x: 1, y: 1 }],
      nodes: [{ kind: 'arbol', x: 13, y: 6 }],
      units: [
        { owner: 1, kind: 'aldeano', x: 6.5, y: 5.5 },
        { owner: 1, kind: 'aldeano', x: 6.5, y: 6.5 },
        { owner: 1, kind: 'soldado', x: 4.5, y: 9.5 },
      ],
      fog,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

/** Ticks hasta que el edificio `id` está acabado (o `limit`). */
function ticksUntilBuilt(world: World, id: number, limit = 2000): number {
  let t = 0;
  while (t < limit && !world.buildings.find((b) => b.id === id)?.built) {
    step(world, RULES);
    t++;
  }
  return t;
}

const build = (units: number[], kind: string, x: number, y: number): Command => ({
  type: 'build',
  player: 1,
  units,
  kind,
  x,
  y,
});
const wood = (world: World) => world.players[0]!.resources.madera ?? 0;

describe('construcción', () => {
  it('pone los cimientos cobrándolos y el aldeano construye la casa; entonces da población', () => {
    const world = newWorld();
    run(world, 1, [build([3], 'casa', 8, 5)]);
    const house = world.buildings.at(-1)!;
    expect(house).toMatchObject({ id: 6, kind: 'casa', owner: 1, x: 8, y: 5, built: false });
    expect(wood(world)).toBe(175);
    expect(world.units[0]!.task).toMatchObject({ type: 'build', building: 6 });
    // Los cimientos no dan población.
    expect(populationCap(world, RULES, 1)).toBe(5);
    expect(ticksUntilBuilt(world, 6)).toBeLessThan(80);
    expect(house.work).toBe(workNeeded(RULES, 'casa'));
    expect(populationCap(world, RULES, 1)).toBe(15);
    run(world, 1);
    expect(world.units[0]!.task).toBeNull();
    expect(world.units[0]!.target).toBeNull();
  });

  it('dos aldeanos construyen el doble de rápido', () => {
    const alone = newWorld();
    run(alone, 1, [build([3], 'casa', 8, 5)]);
    const one = ticksUntilBuilt(alone, 6);
    const pair = newWorld();
    run(pair, 1, [build([3, 4], 'casa', 8, 5)]);
    const two = ticksUntilBuilt(pair, 6);
    expect(workNeeded(RULES, 'casa')).toBe(40);
    expect(two).toBeLessThan(one - 15);
  });

  it('dónde no se puede construir', () => {
    const world = newWorld();
    const problem = (kind: string, x: number, y: number) =>
      buildProblem(world, RULES, 1, kind, x, y);
    expect(problem('casa', 8, 5)).toBeNull();
    expect(problem('casa', 15, 5)).toMatch(/se sale del mapa/);
    expect(problem('casa', 2, 2)).toMatch(/pisa otro edificio/);
    expect(problem('casa', 6, 13)).toMatch(/terreno/);
    expect(problem('casa', 6, 5)).toMatch(/unidades en medio/);
    expect(problem('centro-urbano', 8, 5)).toMatch(/no se puede construir/);
    world.players[0]!.resources.madera = 10;
    expect(problem('casa', 8, 5)).toMatch(/faltan recursos/);
    // Con niebla: solo donde se ha explorado.
    const fogged = newWorld(true);
    expect(buildProblem(fogged, RULES, 1, 'casa', 6, 2)).toBeNull();
    expect(buildProblem(fogged, RULES, 1, 'casa', 12, 12)).toMatch(/sin explorar/);
  });

  it('sin poder construir no pone nada ni cobra; el soldado no sabe construir', () => {
    const world = newWorld();
    run(world, 1, [build([3], 'casa', 2, 2)]);
    run(world, 1, [build([5], 'casa', 8, 5)]);
    run(world, 1, [{ ...build([3], 'casa', 8, 5), player: 2 }]);
    expect(world.buildings).toHaveLength(1);
    expect(wood(world)).toBe(200);
  });

  it('mientras son cimientos no se entrena en ellos ni se deja nada', () => {
    const world = newWorld();
    run(world, 1, [build([3], 'almacen', 10, 5)]);
    const store = world.buildings.at(-1)!;
    expect(trainProblem(world, RULES, 1, store, 'aldeano')).toMatch(/en construcción/);
    // Nadie lo construye; el otro aldeano recoge y lo lleva al centro urbano, no a los cimientos.
    run(world, 1, [
      { type: 'stop', player: 1, units: [3] },
      { type: 'gather', player: 1, units: [4], node: 2 },
    ]);
    const villager = world.units[1]!;
    for (let t = 0; t < 400; t++) {
      if (villager.task?.type === 'gather' && villager.task.phase === 'toDrop') break;
      step(world, RULES);
    }
    expect(villager.task).toMatchObject({ phase: 'toDrop', dropSite: 1 });
    expect(store.built).toBe(false);
  });

  it('al acabar un almacén, el aldeano se pone a recoger lo que haya cerca', () => {
    const world = newWorld();
    run(world, 1, [build([3], 'almacen', 10, 5)]);
    ticksUntilBuilt(world, 6);
    run(world, 1);
    expect(world.units[0]!.task).toMatchObject({ type: 'gather', node: 2 });
  });

  it('ayudar a construir unos cimientos ya puestos; el soldado solo va hasta ellos', () => {
    const world = newWorld();
    run(world, 1, [build([3], 'casa', 8, 5)]);
    run(world, 1, [{ type: 'construct', player: 1, units: [4, 5], building: 6 }]);
    expect(world.units[1]!.task).toMatchObject({ type: 'build', building: 6 });
    expect(world.units[2]!.task).toBeNull();
    expect(world.units[2]!.target).not.toBeNull();
    // Los dos aldeanos van a casillas distintas.
    const spots = [world.units[0]!.task, world.units[1]!.task].map((t) =>
      t?.type === 'build' ? t.spot : -2,
    );
    expect(spots[0]).not.toBe(spots[1]);
    ticksUntilBuilt(world, 6);
    run(world, 1);
    expect(world.units[1]!.task).toBeNull();
    // Ya acabado no hay nada que construir.
    run(world, 1, [{ type: 'construct', player: 1, units: [4], building: 6 }]);
    expect(world.units[1]!.task).toBeNull();
  });

  it('mover a un aldeano le hace dejar la obra, que se queda a medias', () => {
    const world = newWorld();
    run(world, 1, [build([3], 'casa', 8, 5)]);
    run(world, 30);
    run(world, 1, [{ type: 'move', player: 1, units: [3], x: 3, y: 10 }]);
    const work = world.buildings.at(-1)!.work;
    run(world, 40);
    expect(world.units[0]!.task).toBeNull();
    expect(world.buildings.at(-1)!).toMatchObject({ built: false, work });
  });

  it('se guarda a medio construir y sigue igual al cargar', () => {
    const straight = newWorld();
    run(straight, 1, [build([3, 4], 'almacen', 10, 5)]);
    run(straight, 199);
    const saved = newWorld();
    run(saved, 1, [build([3, 4], 'almacen', 10, 5)]);
    run(saved, 24);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(loaded, 175);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});
