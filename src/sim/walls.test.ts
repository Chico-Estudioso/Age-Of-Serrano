import { describe, expect, it } from 'vitest';
import { navGrid, passableTile, zoneAt } from './nav';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { placeBuilding } from './structures';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type World } from './world';

/** Un aldeano que construye murallas y puertas, y un soldado. */
const RULES: Rules = {
  units: {
    aldeano: {
      id: 'aldeano',
      speed: 2,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      hp: 25,
      builds: ['muralla', 'puerta'],
    },
    soldado: { id: 'soldado', speed: 2, sight: 4, radius: 0.3, domain: 'land', hp: 40 },
  },
  terrains: { h: { id: 'hierba', land: true, water: false, buildable: true } },
  economy: { startingResources: { madera: 500 }, basePopulationCap: 50, maxPopulation: 200 },
  buildings: {
    muralla: {
      id: 'muralla',
      size: [1, 1],
      sight: 1,
      population: 0,
      dropSite: [],
      cost: { madera: 4 },
      buildTime: 1,
      hp: 100,
      line: true,
    },
    puerta: {
      id: 'puerta',
      size: [1, 1],
      sight: 1,
      population: 0,
      dropSite: [],
      cost: { madera: 10 },
      buildTime: 1,
      hp: 100,
      line: true,
      gate: true,
    },
  },
};

function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(12, 12),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: 'aldeano', x: 2.5, y: 2.5 },
        { owner: 1, kind: 'soldado', x: 2.5, y: 8.5 },
        { owner: 2, kind: 'soldado', x: 4.5, y: 8.5 },
      ],
      fog: false,
    },
    RULES,
  );
}

/** Una muralla de arriba abajo en la columna 6, con la puerta del jugador 1 en (6, 6). */
function walled(): World {
  const world = newWorld();
  for (let y = 0; y < 12; y++) {
    placeBuilding(world, RULES, { owner: 1, kind: y === 6 ? 'puerta' : 'muralla', x: 6, y });
  }
  return world;
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

describe('murallas', () => {
  it('cierran el paso; la puerta solo deja pasar a las unidades de su dueño', () => {
    const world = walled();
    const own = navGrid(world, RULES, 'land', 1);
    const enemy = navGrid(world, RULES, 'land', 2);
    expect(passableTile(own, 6, 6)).toBe(true);
    expect(passableTile(enemy, 6, 6)).toBe(false);
    expect(passableTile(own, 6, 5)).toBe(false);
    // A un lado y a otro: para el dueño, la misma zona; para el rival, no.
    expect(zoneAt(own, 2.5, 2.5)).toBe(zoneAt(own, 10.5, 2.5));
    expect(zoneAt(enemy, 2.5, 2.5)).not.toBe(zoneAt(enemy, 10.5, 2.5));
    // Mandados al otro lado: el soldado del jugador cruza por la puerta y el rival no.
    run(world, 1, [
      { type: 'move', player: 1, units: [2], x: 10.5, y: 8.5 },
      { type: 'move', player: 2, units: [3], x: 10.5, y: 8.5 },
    ]);
    run(world, 400);
    expect(world.units.find((u) => u.id === 2)!.x).toBeGreaterThan(9);
    expect(world.units.find((u) => u.id === 3)!.x).toBeLessThan(6);
  });

  it('el aldeano que acaba un tramo sigue con el de al lado, hasta acabar la fila', () => {
    const world = newWorld();
    // Como al colocar una fila: del último tramo al primero.
    const commands: Command[] = [3, 2, 1].map((y) => ({
      type: 'build',
      player: 1,
      units: [1],
      kind: 'muralla',
      x: 4,
      y,
    }));
    run(world, 1, commands);
    expect(world.buildings).toHaveLength(3);
    run(world, 400);
    expect(world.buildings.every((b) => b.built)).toBe(true);
    expect(world.players[0]!.resources.madera).toBe(500 - 3 * 4);
  });

  it('si la puerta cambia de dueño, deja pasar al nuevo y no al de antes', () => {
    const world = walled();
    expect(passableTile(navGrid(world, RULES, 'land', 2), 6, 6)).toBe(false);
    world.buildings.find((b) => b.kind === 'puerta')!.owner = 2;
    world.obstacleRevision++;
    expect(passableTile(navGrid(world, RULES, 'land', 2), 6, 6)).toBe(true);
    expect(passableTile(navGrid(world, RULES, 'land', 1), 6, 6)).toBe(false);
  });

  it('con murallas a medio hacer, sigue igual tras guardar y cargar', () => {
    const make = () => {
      const world = walled();
      run(world, 1, [{ type: 'move', player: 1, units: [2], x: 10.5, y: 8.5 }]);
      return world;
    };
    const straight = make();
    const saved = make();
    run(straight, 30);
    run(saved, 30);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(straight, 200);
    run(loaded, 200);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});
