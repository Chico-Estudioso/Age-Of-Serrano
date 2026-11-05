import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { removeDestroyed } from './combat';
import { buildProblem } from './construction';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { settlementAt } from './structures';
import { flatMap } from './terrain';
import { createWorld, step, type World } from './world';

const RULES = rulesFrom(CATALOG);
const TC = { w: 3, h: 3 };

/**
 * Jugador 1 en la Nueva Era con recursos, su centro urbano en (2, 2), un aldeano y
 * un asentamiento abandonado en (12, 12). Jugador 2 lejos, para que nadie gane.
 */
function newWorld(): World {
  const world = createWorld(
    {
      seed: 1,
      map: flatMap(24, 24),
      players: [
        { id: 1, name: 'Jugador', team: 'azul', techs: ['nueva-era'] },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [
        { owner: 1, kind: 'centro-urbano', x: 2, y: 2 },
        { owner: 2, kind: 'centro-urbano', x: 19, y: 19 },
      ],
      nodes: [{ kind: 'asentamiento', x: 12, y: 12 }],
      units: [{ owner: 1, kind: 'aldeano', x: 10.5, y: 10.5 }],
      fog: false,
    },
    RULES,
  );
  world.players[0]!.resources = { oro: 1000, madera: 1000, comida: 1000 };
  return world;
}

const villager = (world: World) => world.units.find((u) => u.kind === 'aldeano')!;

describe('asentamientos abandonados', () => {
  it('el centro urbano solo se construye justo encima de un asentamiento', () => {
    const world = newWorld();
    expect(buildProblem(world, RULES, 1, 'centro-urbano', 12, 12)).toBeNull();
    expect(buildProblem(world, RULES, 1, 'centro-urbano', 6, 12)).toBe(
      'solo encima de un asentamiento abandonado',
    );
    // Medio encima tampoco vale; y otro edificio no lo puede tapar.
    expect(buildProblem(world, RULES, 1, 'centro-urbano', 13, 12)).toBe(
      'solo encima de un asentamiento abandonado',
    );
    expect(buildProblem(world, RULES, 1, 'casa', 13, 13)).toBe('tapa un asentamiento abandonado');
    // Sin la Nueva Era, no.
    world.players[0]!.techs = [];
    expect(buildProblem(world, RULES, 1, 'centro-urbano', 12, 12)).toBe('hace falta otra edad');
  });

  it('cuesta 300 de madera y 200 de oro, y al poner los cimientos el asentamiento queda ocupado', () => {
    const world = newWorld();
    step(world, RULES, [
      {
        type: 'build',
        player: 1,
        units: [villager(world).id],
        kind: 'centro-urbano',
        x: 12,
        y: 12,
      },
    ]);
    const site = world.buildings.find((b) => b.x === 12 && b.y === 12)!;
    expect(site).toMatchObject({ kind: 'centro-urbano', owner: 1, built: false });
    expect(world.players[0]!.resources).toMatchObject({ madera: 700, oro: 800 });
    expect(settlementAt(world, RULES, { x: 12, y: 12, ...TC })).toBeNull();
    // Y no se puede poner otro encima.
    expect(buildProblem(world, RULES, 1, 'centro-urbano', 12, 12)).not.toBeNull();
  });

  it('si el centro urbano cae, el asentamiento vuelve a quedar libre', () => {
    const world = newWorld();
    step(world, RULES, [
      {
        type: 'build',
        player: 1,
        units: [villager(world).id],
        kind: 'centro-urbano',
        x: 12,
        y: 12,
      },
    ]);
    const site = world.buildings.find((b) => b.x === 12 && b.y === 12)!;
    site.damage = 1e9;
    removeDestroyed(world, RULES);
    expect(world.buildings.some((b) => b.id === site.id)).toBe(false);
    expect(settlementAt(world, RULES, { x: 12, y: 12, ...TC })).not.toBeNull();
    // También el del principio, aunque no estuviera sobre uno.
    const home = world.buildings.find((b) => b.owner === 1)!;
    home.damage = 1e9;
    removeDestroyed(world, RULES);
    expect(settlementAt(world, RULES, { x: 2, y: 2, ...TC })).not.toBeNull();
  });

  it('el aldeano lo construye entero y se guarda igual', () => {
    const world = newWorld();
    step(world, RULES, [
      {
        type: 'build',
        player: 1,
        units: [villager(world).id],
        kind: 'centro-urbano',
        x: 12,
        y: 12,
      },
    ]);
    const copy = restoreWorld(serializeWorld(world));
    expect(hashWorld(copy)).toBe(hashWorld(world));
    for (let t = 0; t < 20 * 200 && !world.buildings.at(-1)!.built; t++) step(world, RULES);
    const site = world.buildings.find((b) => b.x === 12 && b.y === 12)!;
    expect(site.built).toBe(true);
  });

  it('un centro urbano puesto en el mapa encima de un asentamiento lo ocupa', () => {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(16, 16),
        players: [{ id: 1, name: 'Jugador', team: 'azul' }],
        buildings: [{ owner: 1, kind: 'centro-urbano', x: 4, y: 4 }],
        nodes: [
          { kind: 'asentamiento', x: 4, y: 4 },
          { kind: 'asentamiento', x: 10, y: 10 },
        ],
        fog: false,
      },
      RULES,
    );
    expect(world.nodes.map((n) => [n.x, n.y])).toEqual([[10, 10]]);
  });
});
