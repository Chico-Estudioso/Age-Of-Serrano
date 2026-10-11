import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../src/data/catalog';
import { nextFloat, seedRng } from '../src/sim/rng';
import { hashWorld } from '../src/sim/snapshot';
import { flatMap } from '../src/sim/terrain';
import { type Command, createWorld, step, type World } from '../src/sim/world';

/**
 * Test de estrés: 300 unidades de 4 jugadores en un mapa de 128 x 128, con niebla
 * y órdenes continuas. Presupuesto (docs/TESTING.md): media < 2 ms y p95 < 5 ms por tick.
 */
const UNITS = 300;
const SIZE = 128;
const WARMUP = 100;
const MEASURED = 500;
const BUDGET_AVG_MS = 2;
const BUDGET_P95_MS = 5;

const rules = rulesFrom(CATALOG);

function run(seed: number): { world: World; times: number[] } {
  const rng = seedRng(seed);
  const world = createWorld(
    {
      seed,
      map: flatMap(SIZE, SIZE),
      players: [1, 2, 3, 4].map((id) => ({ id, name: `Jugador ${id}`, team: 'azul' })),
      units: Array.from({ length: UNITS }, (_, k) => ({
        owner: 1 + (k % 4),
        kind: 'soldado',
        x: nextFloat(rng) * SIZE,
        y: nextFloat(rng) * SIZE,
      })),
    },
    rules,
  );
  const times: number[] = [];
  for (let t = 0; t < WARMUP + MEASURED; t++) {
    const commands: Command[] = world.units
      .filter(() => nextFloat(rng) < 0.05)
      .map((u) => ({
        type: 'move',
        player: u.owner,
        units: [u.id],
        x: nextFloat(rng) * SIZE,
        y: nextFloat(rng) * SIZE,
      }));
    const start = performance.now();
    step(world, rules, commands);
    if (t >= WARMUP) times.push(performance.now() - start);
  }
  return { world, times };
}

describe('estrés: 300 unidades', () => {
  it(`cada tick cabe en el presupuesto (media < ${BUDGET_AVG_MS} ms, p95 < ${BUDGET_P95_MS} ms)`, () => {
    const { world, times } = run(11);
    expect(world.units).toHaveLength(UNITS);
    const sorted = [...times].sort((a, b) => a - b);
    const avg = times.reduce((sum, t) => sum + t, 0) / times.length;
    const p95 = sorted[Math.floor(sorted.length * 0.95)]!;
    expect(avg, `media ${avg.toFixed(3)} ms`).toBeLessThan(BUDGET_AVG_MS);
    expect(p95, `p95 ${p95.toFixed(3)} ms`).toBeLessThan(BUDGET_P95_MS);
  });

  it('sigue siendo determinista con 300 unidades', () => {
    expect(hashWorld(run(3).world)).toBe(hashWorld(run(3).world));
  });
});
