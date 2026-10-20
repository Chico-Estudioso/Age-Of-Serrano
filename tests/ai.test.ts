import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../src/data/catalog';
import { mapToWorldOptions, parseMap } from '../src/data/map-format';
import prueba from '../src/data/maps/prueba.json';
import valle from '../src/data/maps/valle.json';
import type { Difficulty } from '../src/sim/ai';
import { hashWorld } from '../src/sim/snapshot';
import { createWorld, step, type World } from '../src/sim/world';

const rules = rulesFrom(CATALOG);
const MINUTE = 20 * 60;

function game(map: unknown, ai: Record<number, Difficulty>): World {
  const options = mapToWorldOptions(parseMap(map), 7);
  options.players = options.players.map((p) => ({ ...p, ai: ai[p.id] ?? null }));
  return createWorld(options, rules);
}

function play(world: World, ticks: number): void {
  for (let t = 0; t < ticks; t++) step(world, rules);
}

const count = (world: World, player: number, kind: string) =>
  world.units.filter((u) => u.owner === player && u.kind === kind).length;

describe('IA', () => {
  it('desarrolla su economía: aldeanos, recoger, casas y un cuartel', () => {
    const world = game(prueba, { 2: 'normal' });
    play(world, 6 * MINUTE);
    expect(count(world, 2, 'aldeano')).toBeGreaterThanOrEqual(12);
    const buildings = world.buildings.filter((b) => b.owner === 2).map((b) => b.kind);
    expect(buildings).toContain('casa');
    expect(buildings).toContain('cuartel');
    const gathering = world.units.filter((u) => u.owner === 2 && u.task?.type === 'gather');
    expect(new Set(gathering.map((u) => (u.task as { resource: string }).resource)).size).toBe(3);
    // El jugador 1 no hace nada: sigue como empezó.
    expect(count(world, 1, 'aldeano')).toBe(3);
  });

  it('en normal ataca al jugador que no se defiende', () => {
    const world = game(prueba, { 2: 'normal' });
    play(world, 12 * MINUTE);
    const hurt =
      world.units.some((u) => u.owner === 1 && u.damage > 0) ||
      world.buildings.some((b) => b.owner === 1 && b.damage > 0) ||
      count(world, 1, 'soldado') < 5;
    expect(hurt).toBe(true);
  });

  it('cuanto más difícil, más aldeanos a la misma hora', () => {
    const villagers = (difficulty: Difficulty) => {
      const world = game(prueba, { 2: difficulty });
      play(world, 8 * MINUTE);
      return count(world, 2, 'aldeano');
    };
    expect(villagers('dificil')).toBeGreaterThan(villagers('facil'));
  });

  it('IA contra IA en Valle: determinista, y la difícil acaba haciendo daño a la fácil', () => {
    const run = () => {
      const world = game(valle, { 1: 'facil', 2: 'dificil' });
      play(world, 15 * MINUTE);
      return world;
    };
    const a = run();
    expect(hashWorld(a)).toBe(hashWorld(run()));
    const damaged =
      a.buildings.some((b) => b.owner === 1 && b.damage > 0) ||
      a.units.filter((u) => u.owner === 1).length < 8;
    expect(damaged).toBe(true);
  }, 120_000);
});
