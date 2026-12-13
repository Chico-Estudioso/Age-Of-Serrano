import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { navGrid, zoneAt } from './nav';
import { flatMap } from './terrain';
import { createWorld, step } from './world';

const RULES = rulesFrom(CATALOG);

describe('adornos (los cristales del Yacimiento)', () => {
  it('no se recogen ni se agotan, y no dejan pasar', () => {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(16, 16),
        players: [
          { id: 1, name: 'Jugador', team: 'azul' },
          { id: 2, name: 'Rival', team: 'rojo' },
        ],
        buildings: [
          { owner: 1, kind: 'centro-urbano', x: 2, y: 2 },
          { owner: 2, kind: 'centro-urbano', x: 12, y: 12 },
        ],
        // Una fila de cristales de lado a lado parte el mapa en dos.
        nodes: Array.from({ length: 16 }, (_, x) => ({ kind: 'cristales', x, y: 8 })),
        units: [{ owner: 1, kind: 'aldeano', x: 6.5, y: 7.5 }],
        fog: false,
      },
      RULES,
    );
    const villager = world.units[0]!;
    const crystal = world.nodes.find((n) => n.x === 6)!;
    step(world, RULES, [{ type: 'gather', player: 1, units: [villager.id], node: crystal.id }]);
    for (let t = 0; t < 200; t++) step(world, RULES);
    expect(villager.task).toBeNull();
    expect(villager.carry).toBeNull();
    expect(world.nodes).toHaveLength(16);
    expect(crystal.amount).toBe(CATALOG.nodes.cristales!.amount);
    const grid = navGrid(world, RULES, 'land', 1);
    expect(zoneAt(grid, 6.5, 6.5)).not.toBe(zoneAt(grid, 6.5, 9.5));
  });
});
