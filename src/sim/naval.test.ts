import { describe, expect, it } from 'vitest';
import type { Rules } from './rules';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type UnitSpawn, type World } from './world';

const RULES: Rules = {
  units: {
    galera: {
      id: 'galera',
      speed: 1.5,
      sight: 7,
      radius: 0.5,
      domain: 'water',
      hp: 160,
      armor: { perforacion: 0.4 },
      classes: ['barco'],
      attack: { damage: { perforacion: 6 }, range: 5, reload: 2, bonus: { barco: 1.5 } },
    },
    pesquero: {
      id: 'pesquero',
      speed: 1.4,
      sight: 4,
      radius: 0.4,
      domain: 'water',
      hp: 60,
      classes: ['barco'],
      gatherer: { capacity: 5, rates: { comida: 1 } },
    },
    soldado: {
      id: 'soldado',
      speed: 1.2,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      hp: 60,
      classes: ['infanteria'],
      attack: { damage: { corte: 7 }, range: 0.25, reload: 1.5 },
    },
    arquero: {
      id: 'arquero',
      speed: 1.1,
      sight: 7,
      radius: 0.3,
      domain: 'land',
      hp: 40,
      attack: { damage: { perforacion: 5 }, range: 5, reload: 2 },
    },
  },
  terrains: {
    h: { id: 'hierba', land: true, water: false },
    p: { id: 'profunda', land: false, water: true, buildable: false },
  },
};

/** Tierra en x < 10 y agua profunda en x >= 10, de 30 x 16. */
function newWorld(units: UnitSpawn[]): World {
  const map = flatMap(30, 16);
  map.terrain = map.terrain.map(() => 'h'.repeat(10) + 'p'.repeat(20));
  return createWorld(
    {
      seed: 1,
      map,
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units,
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const unit = (world: World, id: number) => world.units.find((u) => u.id === id);

describe('unidades navales', () => {
  it('la galera ataca sola a los barcos enemigos que ve y los hunde', () => {
    const world = newWorld([
      { owner: 1, kind: 'galera', x: 14.5, y: 3.5 },
      { owner: 2, kind: 'pesquero', x: 18.5, y: 8.5 },
    ]);
    run(world, 600);
    expect(unit(world, 2)).toBeUndefined();
  });

  it('dispara a los de tierra en la orilla; un soldado no puede alcanzarla ni lo intenta', () => {
    const world = newWorld([
      { owner: 1, kind: 'galera', x: 12.5, y: 5.5 },
      { owner: 2, kind: 'soldado', x: 8.5, y: 5.5 },
    ]);
    run(world, 200);
    const soldier = unit(world, 2)!;
    expect(soldier.damage).toBeGreaterThan(0);
    expect(soldier.task).toBeNull();
    expect(unit(world, 1)!.damage).toBe(0);
  });

  it('un arquero en la orilla sí le dispara, y la galera responde', () => {
    const world = newWorld([
      { owner: 1, kind: 'galera', x: 12.5, y: 5.5 },
      { owner: 2, kind: 'arquero', x: 8.5, y: 5.5 },
    ]);
    run(world, 1, [{ type: 'attack', player: 2, units: [2], target: 1 }]);
    run(world, 200);
    expect(unit(world, 1)!.damage).toBeGreaterThan(0);
    expect(unit(world, 2)?.damage ?? 40).toBeGreaterThan(0);
  });

  it('la orden de atacar a un barco desde tierra, cuerpo a cuerpo, se acaba dejando', () => {
    const world = newWorld([
      { owner: 1, kind: 'pesquero', x: 14.5, y: 5.5 },
      { owner: 2, kind: 'soldado', x: 6.5, y: 5.5 },
    ]);
    run(world, 1, [{ type: 'attack', player: 2, units: [2], target: 1 }]);
    run(world, 20 * 60);
    expect(unit(world, 2)!.task).toBeNull();
    expect(unit(world, 1)!.damage).toBe(0);
  });
});
