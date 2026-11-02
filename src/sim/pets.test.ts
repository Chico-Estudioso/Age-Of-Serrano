import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { isDefeated } from './outcome';
import { flatMap } from './terrain';
import { createWorld, step, type World } from './world';

const rules = rulesFrom(CATALOG);

/** Soldado 1 y aldeano 2 del jugador 1; Karuna 3 sin dueño; Nero 4 del jugador 2 (lo único que tiene). */
function newWorld(): World {
  return createWorld(
    {
      seed: 3,
      map: flatMap(24, 24),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: 'soldado', x: 5.5, y: 5.5 },
        { owner: 1, kind: 'aldeano', x: 6.5, y: 5.5 },
        { owner: 0, kind: 'karuna', x: 12.5, y: 12.5 },
        { owner: 2, kind: 'nero', x: 18.5, y: 18.5 },
      ],
    },
    rules,
  );
}

describe('mascotas que pasean', () => {
  it('las que no son de nadie dan vueltas solas; las de un jugador se quedan donde están', () => {
    const world = newWorld();
    const start = { ...world.units[2]! };
    for (let k = 0; k < 20 * 60; k++) step(world, rules, []);
    const karuna = world.units[2]!;
    expect(Math.abs(karuna.x - start.x) + Math.abs(karuna.y - start.y)).toBeGreaterThan(0.5);
    expect(world.units[3]).toMatchObject({ x: 18.5, y: 18.5 });
  });

  it('no se pueden atacar ni cazar', () => {
    const world = newWorld();
    step(world, rules, [
      { type: 'attack', player: 1, units: [1], target: 3 },
      { type: 'hunt', player: 1, units: [2], animal: 3 },
    ]);
    for (let k = 0; k < 20 * 10; k++) step(world, rules, []);
    expect(world.units.find((u) => u.id === 3)?.damage).toBe(0);
    expect(world.units.find((u) => u.id === 1)?.task?.type).not.toBe('attack');
    expect(world.units.find((u) => u.id === 2)?.task?.type).not.toBe('hunt');
  });

  it('no cuentan para la partida: quien solo tiene una mascota ha perdido', () => {
    const world = newWorld();
    expect(isDefeated(world, rules, 2)).toBe(true);
    expect(isDefeated(world, rules, 1)).toBe(false);
  });
});
