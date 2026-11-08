import { describe, expect, it } from 'vitest';
import { SIM_TICKS_PER_SECOND } from './constants';
import { nextFloat, nextInt, seedRng } from './rng';
import type { Rules } from './rules';
import { flatMap } from './terrain';
import { hashWorld } from './snapshot';
import { aiPhaseFor, type Command, createWorld, spawnUnit, step, type World } from './world';

const RULES: Rules = {
  units: { soldado: { id: 'soldado', speed: 1, sight: 5, radius: 0.3, domain: 'land' } },
  terrains: {
    h: { id: 'hierba', land: true, water: false },
    p: { id: 'profunda', land: false, water: true },
  },
};

function newWorld(seed = 1): World {
  return createWorld(
    {
      seed,
      map: flatMap(32, 32),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: 'soldado', x: 2.5, y: 2.5 },
        { owner: 2, kind: 'soldado', x: 10.5, y: 10.5 },
      ],
    },
    RULES,
  );
}

/** Órdenes aleatorias pero deterministas, sacadas del propio RNG del mundo. */
function randomCommands(world: World): Command[] {
  if (world.tick % 10 !== 0) return [];
  const unit = world.units[nextInt(world.rng, world.units.length)]!;
  return [
    {
      type: 'move',
      player: unit.owner,
      units: [unit.id],
      x: nextFloat(world.rng) * world.map.width,
      y: nextFloat(world.rng) * world.map.height,
    },
  ];
}

describe('simulación', () => {
  it('la fase en que piensa la IA sale de la semilla y del jugador, sin gastar del azar', () => {
    expect(aiPhaseFor(1, 1)).toBe(aiPhaseFor(1, 1));
    const phases = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => aiPhaseFor(seed, 1) % 30));
    expect(phases.size).toBeGreaterThan(4);
    expect(aiPhaseFor(1, 1)).not.toBe(aiPhaseFor(1, 2));
    for (const seed of [0, 1, 2 ** 31 - 1, -5]) {
      const phase = aiPhaseFor(seed, 3);
      expect(Number.isInteger(phase) && phase >= 0 && phase < 10000).toBe(true);
    }
    const world = newWorld(7);
    expect(world.players.map((p) => p.aiPhase)).toEqual([aiPhaseFor(7, 1), aiPhaseFor(7, 2)]);
    // El azar de la partida sigue sin tocar.
    expect(world.rng).toEqual(seedRng(7));
  });

  it('crea las unidades iniciales con ids consecutivos', () => {
    const world = newWorld();
    expect(world.units.map((u) => u.id)).toEqual([1, 2]);
    expect(world.nextId).toBe(3);
    expect(world.tick).toBe(0);
  });

  it('mueve una unidad en línea recta a su velocidad y se detiene en el destino', () => {
    const world = newWorld();
    step(world, RULES, [{ type: 'move', player: 1, units: [1], x: 6.5, y: 2.5 }]);
    const unit = world.units[0]!;
    expect(unit.x).toBeCloseTo(2.5 + 1 / SIM_TICKS_PER_SECOND);
    expect(unit.px).toBe(2.5);

    for (let i = 0; i < SIM_TICKS_PER_SECOND * 5; i++) step(world, RULES);
    expect(unit.x).toBe(6.5);
    expect(unit.y).toBe(2.5);
    expect(unit.target).toBeNull();
  });

  it('ignora órdenes a unidades de otro jugador', () => {
    const world = newWorld();
    step(world, RULES, [{ type: 'move', player: 1, units: [2], x: 0, y: 0 }]);
    expect(world.units[1]!.target).toBeNull();
  });

  it('parar cancela el movimiento', () => {
    const world = newWorld();
    step(world, RULES, [{ type: 'move', player: 1, units: [1], x: 20, y: 20 }]);
    step(world, RULES, [{ type: 'stop', player: 1, units: [1] }]);
    const { x, y } = world.units[0]!;
    step(world, RULES);
    expect(world.units[0]!).toMatchObject({ x, y, target: null });
  });

  it('no deja salir del mapa ni crear unidades desconocidas', () => {
    const world = newWorld();
    step(world, RULES, [{ type: 'move', player: 1, units: [1], x: -50, y: 999 }]);
    expect(world.units[0]!.target).toEqual({ x: 0, y: 31.999 });
    expect(() => spawnUnit(world, RULES, { owner: 1, kind: 'dragon', x: 1, y: 1 })).toThrow();
    expect(() => spawnUnit(world, RULES, { owner: 9, kind: 'soldado', x: 1, y: 1 })).toThrow();
  });

  it('una unidad de tierra mandada al agua profunda se queda en la orilla', () => {
    const map = flatMap(10, 4);
    map.terrain = map.terrain.map((row) => 'hhhhhppppp'.slice(0, row.length));
    const world = createWorld(
      {
        seed: 1,
        map,
        players: [{ id: 1, name: 'Jugador', team: 'azul' }],
        units: [{ owner: 1, kind: 'soldado', x: 1.5, y: 1.5 }],
      },
      RULES,
    );
    step(world, RULES, [{ type: 'move', player: 1, units: [1], x: 8.5, y: 1.5 }]);
    for (let i = 0; i < SIM_TICKS_PER_SECOND * 10; i++) step(world, RULES);
    const unit = world.units[0]!;
    expect(unit.target).toBeNull();
    expect(unit.x).toBeLessThan(5);
    expect(unit.x).toBeGreaterThan(4.9);
  });

  it('no deja crear unidades de tierra en el agua', () => {
    const map = flatMap(4, 4, 'p');
    expect(() =>
      createWorld(
        {
          seed: 1,
          map,
          players: [{ id: 1, name: 'Jugador', team: 'azul' }],
          units: [{ owner: 1, kind: 'soldado', x: 1, y: 1 }],
        },
        RULES,
      ),
    ).toThrow(/no transitable/);
  });

  it('es determinista: misma semilla y mismas órdenes, mismo resultado', () => {
    const run = (seed: number): string => {
      const world = newWorld(seed);
      for (let i = 0; i < 2000; i++) step(world, RULES, randomCommands(world));
      return hashWorld(world);
    };
    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(8));
  });
});
