import { describe, expect, it } from 'vitest';
import { trainProblem } from './production';
import type { Rules } from './rules';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type World } from './world';

/** Un centro urbano que entrena a un héroe con su perro. */
const RULES: Rules = {
  units: {
    heroe: {
      id: 'heroe',
      speed: 1,
      sight: 6,
      radius: 0.3,
      domain: 'land',
      hp: 100,
      cost: { comida: 10 },
      trainTime: 1,
      hero: true,
      companion: 'perro',
    },
    perro: {
      id: 'perro',
      speed: 2,
      sight: 3,
      radius: 0.25,
      domain: 'land',
      population: 0,
      follows: 'heroe',
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: { startingResources: { comida: 100 }, basePopulationCap: 10, maxPopulation: 200 },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 0,
      dropSite: [],
      trains: ['heroe'],
    },
  },
};

function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [{ owner: 1, kind: 'centro-urbano', x: 4, y: 4 }],
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

const train: Command = { type: 'train', player: 1, building: 1, unit: 'heroe' };

describe('héroes', () => {
  it('uno de cada a la vez: ni otro en la cola ni otro si ya lo tienes', () => {
    const world = newWorld();
    const center = world.buildings[0]!;
    run(world, 1, [train]);
    expect(trainProblem(world, RULES, 1, center, 'heroe')).toBe('ya lo tienes');
    run(world, 40);
    expect(world.units.filter((u) => u.kind === 'heroe')).toHaveLength(1);
    expect(trainProblem(world, RULES, 1, center, 'heroe')).toBe('ya lo tienes');
    // Si muere, se puede volver a entrenar.
    world.units = world.units.filter((u) => u.kind !== 'heroe');
    expect(trainProblem(world, RULES, 1, center, 'heroe')).toBeNull();
  });

  it('sale con su mascota, que lo sigue cuando se aleja y se va si él no está', () => {
    const world = newWorld();
    run(world, 40, [train]);
    const hero = world.units.find((u) => u.kind === 'heroe')!;
    const pet = world.units.find((u) => u.kind === 'perro')!;
    expect(pet.owner).toBe(1);
    expect(dist(pet, hero)).toBeLessThan(2);
    run(world, 1, [{ type: 'move', player: 1, units: [hero.id], x: 20.5, y: 20.5 }]);
    run(world, 600);
    expect(dist(hero, { x: 20.5, y: 20.5 })).toBeLessThan(1);
    expect(dist(pet, hero)).toBeLessThan(2.6);
    world.units = world.units.filter((u) => u !== hero);
    run(world, 1);
    expect(world.units.some((u) => u.kind === 'perro')).toBe(false);
  });
});
