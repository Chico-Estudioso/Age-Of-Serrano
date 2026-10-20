import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../src/data/catalog';
import { nextFloat, type RngState, seedRng } from '../src/sim/rng';
import { hashWorld } from '../src/sim/snapshot';
import { flatMap, isPassable, type MapState } from '../src/sim/terrain';
import { type Command, createWorld, step, type UnitSpawn, type World } from '../src/sim/world';

/**
 * Tests de estrés: 300 unidades de 4 jugadores en un mapa de 128 x 128, con niebla
 * y órdenes continuas. Presupuesto (docs/TESTING.md): media < 2 ms y p95 < 5 ms por tick.
 */
const UNITS = 300;
const SIZE = 128;
const WARMUP = 100;
const MEASURED = 500;
const BUDGET_AVG_MS = 2;
const BUDGET_P95_MS = 5;

const rules = rulesFrom(CATALOG);

/** Mapa con lagos (agua profunda con orilla somera) y muros de roca, siempre el mismo. */
function obstacleMap(): MapState {
  const rng = seedRng(77);
  const grid = Array.from({ length: SIZE }, () => Array<string>(SIZE).fill('h'));
  for (let k = 0; k < 14; k++) {
    const cx = nextFloat(rng) * SIZE;
    const cy = nextFloat(rng) * SIZE;
    const r = 3 + nextFloat(rng) * 9;
    for (let j = 0; j < SIZE; j++) {
      for (let i = 0; i < SIZE; i++) {
        const d2 = (i + 0.5 - cx) * (i + 0.5 - cx) + (j + 0.5 - cy) * (j + 0.5 - cy);
        if (d2 < r * r) grid[j]![i] = 'p';
        else if (d2 < (r + 1.5) * (r + 1.5) && grid[j]![i] === 'h') grid[j]![i] = 's';
      }
    }
  }
  for (let k = 0; k < 10; k++) {
    const horizontal = nextFloat(rng) < 0.5;
    const length = 15 + Math.floor(nextFloat(rng) * 40);
    const x0 = Math.floor(nextFloat(rng) * SIZE);
    const y0 = Math.floor(nextFloat(rng) * SIZE);
    for (let t = 0; t < length; t++) {
      const i = horizontal ? x0 + t : x0;
      const j = horizontal ? y0 : y0 + t;
      if (i < SIZE && j < SIZE) grid[j]![i] = 'r';
    }
  }
  return { ...flatMap(SIZE, SIZE), terrain: grid.map((row) => row.join('')) };
}

function spawns(map: MapState, rng: RngState): UnitSpawn[] {
  const units: UnitSpawn[] = [];
  while (units.length < UNITS) {
    const x = nextFloat(rng) * SIZE;
    const y = nextFloat(rng) * SIZE;
    if (isPassable(map, rules, 'land', x, y)) {
      units.push({ owner: 1 + (units.length % 4), kind: 'soldado', x, y });
    }
  }
  return units;
}

function newWorld(seed: number, map: MapState, rng: RngState): World {
  return createWorld(
    {
      seed,
      map,
      players: [1, 2, 3, 4].map((id) => ({ id, name: `Jugador ${id}`, team: 'azul' })),
      units: spawns(map, rng),
    },
    rules,
  );
}

/** Mide cada tick tras el calentamiento. */
function measure(world: World, orders: (world: World) => Command[]): number[] {
  const times: number[] = [];
  for (let t = 0; t < WARMUP + MEASURED; t++) {
    const commands = orders(world);
    const start = performance.now();
    step(world, rules, commands);
    if (t >= WARMUP) times.push(performance.now() - start);
  }
  return times;
}

function expectBudget(times: number[]): void {
  const sorted = [...times].sort((a, b) => a - b);
  const avg = times.reduce((sum, t) => sum + t, 0) / times.length;
  const p95 = sorted[Math.floor(sorted.length * 0.95)]!;
  expect(avg, `media ${avg.toFixed(3)} ms`).toBeLessThan(BUDGET_AVG_MS);
  expect(p95, `p95 ${p95.toFixed(3)} ms`).toBeLessThan(BUDGET_P95_MS);
}

/** Campo abierto: el 5 % de las unidades recibe una orden suelta en cada tick. */
function runOpen(seed: number): { world: World; times: number[] } {
  const rng = seedRng(seed);
  const world = newWorld(seed, flatMap(SIZE, SIZE), rng);
  const times = measure(world, (w) =>
    w.units
      .filter(() => nextFloat(rng) < 0.05)
      .map((u) => ({
        type: 'move',
        player: u.owner,
        units: [u.id],
        x: nextFloat(rng) * SIZE,
        y: nextFloat(rng) * SIZE,
      })),
  );
  return { world, times };
}

/**
 * Con obstáculos: cada 2 segundos un grupo de 25 unidades cercanas cruza el mapa,
 * y además hay una orden suelta por tick de media (20 por segundo).
 */
function runObstacles(seed: number): { world: World; times: number[]; maxQueue: number } {
  const rng = seedRng(seed);
  const world = newWorld(seed, obstacleMap(), rng);
  let maxQueue = 0;
  const times = measure(world, (w) => {
    maxQueue = Math.max(maxQueue, w.pathQueue.length);
    const commands: Command[] = [];
    for (const u of w.units) {
      if (nextFloat(rng) < 1 / UNITS) {
        const x = nextFloat(rng) * SIZE;
        const y = nextFloat(rng) * SIZE;
        commands.push({ type: 'move', player: u.owner, units: [u.id], x, y });
      }
    }
    if (w.tick % 40 === 0) {
      const lead = w.units[Math.floor(nextFloat(rng) * w.units.length)]!;
      const group = w.units
        .filter((u) => u.owner === lead.owner)
        .sort((a, b) => dist2(a, lead) - dist2(b, lead))
        .slice(0, 25);
      const x = nextFloat(rng) * SIZE;
      const y = nextFloat(rng) * SIZE;
      commands.push({ type: 'move', player: lead.owner, units: group.map((u) => u.id), x, y });
    }
    return commands;
  });
  return { world, times, maxQueue };
}

/** Batalla: dos ejércitos de 150 soldados atacan y mueven el uno contra el otro. */
function runBattle(seed: number): { world: World; times: number[]; maxQueue: number } {
  const units: UnitSpawn[] = [];
  for (let k = 0; k < UNITS; k++) {
    const owner = k % 2 === 0 ? 1 : 2;
    const n = Math.floor(k / 2);
    const x = 40 + (n % 15) * 1.2 + (owner === 1 ? 0 : 32);
    const y = 50 + Math.floor(n / 15) * 1.2;
    units.push({ owner, kind: 'soldado', x, y });
  }
  const world = createWorld(
    {
      seed,
      map: flatMap(SIZE, SIZE),
      players: [1, 2].map((id) => ({ id, name: `Jugador ${id}`, team: 'azul' })),
      units,
    },
    rules,
  );
  let maxQueue = 0;
  const times = measure(world, (w) => {
    maxQueue = Math.max(maxQueue, w.pathQueue.length);
    if (w.tick !== 0) return [];
    return [1, 2].map((player) => ({
      type: 'attackMove',
      player,
      units: w.units.filter((u) => u.owner === player).map((u) => u.id),
      x: player === 1 ? 100 : 20,
      y: 56,
    }));
  });
  return { world, times, maxQueue };
}

function dist2(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
}

describe('estrés: 300 unidades', () => {
  it(`campo abierto: cada tick cabe en el presupuesto (media < ${BUDGET_AVG_MS} ms, p95 < ${BUDGET_P95_MS} ms)`, () => {
    const { world, times } = runOpen(11);
    expect(world.units).toHaveLength(UNITS);
    expectBudget(times);
  });

  it('con lagos y muros: caminos y evitación caben en el presupuesto y la cola no crece', () => {
    const { times, maxQueue } = runObstacles(5);
    expectBudget(times);
    expect(maxQueue, 'peticiones de camino en espera').toBeLessThan(20);
  });

  it('batalla de 150 contra 150: el combate cabe en el presupuesto y la cola no crece', () => {
    const { world, times, maxQueue } = runBattle(9);
    expectBudget(times);
    expect(maxQueue, 'peticiones de camino en espera').toBeLessThan(20);
    // Ha habido batalla de verdad.
    expect(world.units.length).toBeLessThan(UNITS * 0.8);
  });

  it('sigue siendo determinista con 300 unidades', () => {
    expect(hashWorld(runOpen(3).world)).toBe(hashWorld(runOpen(3).world));
    expect(hashWorld(runObstacles(3).world)).toBe(hashWorld(runObstacles(3).world));
  });
});
