import { describe, expect, it } from 'vitest';
import { populationUsed } from './economy';
import { navGrid, passableTile } from './nav';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type World } from './world';

const RULES: Rules = {
  units: {
    aldeano: {
      id: 'aldeano',
      speed: 2,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      gatherer: { capacity: 10, rates: { comida: 4, madera: 4 } },
    },
    soldado: { id: 'soldado', speed: 2, sight: 4, radius: 0.3, domain: 'land' },
    ciervo: {
      id: 'ciervo',
      speed: 1.4,
      sight: 3,
      radius: 0.25,
      domain: 'land',
      population: 0,
      animal: { food: 100, carcass: 'carne', wanders: true },
    },
    cabra: {
      id: 'cabra',
      speed: 0.8,
      sight: 2,
      radius: 0.25,
      domain: 'land',
      population: 0,
      animal: { food: 50, carcass: 'carne', herdable: true, fattenPerMinute: 10, maxFood: 150 },
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: { startingResources: {}, basePopulationCap: 0, maxPopulation: 200 },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 15,
      dropSite: ['madera', 'comida'],
    },
  },
  nodes: {
    carne: { id: 'carne', resource: 'comida', amount: 100, size: [1, 1], blocking: false },
  },
};

/** Centro urbano 1; aldeanos 2 y 3 y soldado 4 del jugador 1; ciervo 5; cabras 6 y 7. */
function newWorld(): World {
  return createWorld(
    {
      seed: 7,
      map: flatMap(20, 20),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [{ owner: 1, kind: 'centro-urbano', x: 2, y: 2 }],
      units: [
        { owner: 1, kind: 'aldeano', x: 6.5, y: 3.5 },
        { owner: 1, kind: 'aldeano', x: 6.5, y: 4.5 },
        { owner: 1, kind: 'soldado', x: 2.5, y: 15.5 },
        { owner: 0, kind: 'ciervo', x: 10.5, y: 4.5 },
        { owner: 0, kind: 'cabra', x: 15.5, y: 15.5 },
        { owner: 0, kind: 'cabra', x: 17.5, y: 2.5 },
      ],
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const food = (world: World) => world.players[0]!.resources.comida ?? 0;
const unit = (world: World, id: number) => world.units.find((u) => u.id === id);

describe('animales', () => {
  it('empiezan con su comida, son de la naturaleza y no ocupan población', () => {
    const world = newWorld();
    expect(unit(world, 5)).toMatchObject({ owner: 0, food: 100 });
    expect(unit(world, 6)).toMatchObject({ owner: 0, food: 50 });
    expect(populationUsed(world, RULES, 1)).toBe(3);
  });

  it('el ciervo da vueltas solo; la cabra no', () => {
    const world = newWorld();
    run(world, 20 * 30);
    const deer = unit(world, 5)!;
    const goat = unit(world, 7)!;
    expect(Math.abs(deer.x - 10.5) + Math.abs(deer.y - 4.5)).toBeGreaterThan(0.5);
    expect(goat.x).toBe(17.5);
  });

  it('la cabra engorda hasta su máximo', () => {
    const world = newWorld();
    run(world, 20 * 60);
    expect(unit(world, 7)!.food).toBeCloseTo(60, 5);
    run(world, 20 * 60 * 10);
    expect(unit(world, 7)!.food).toBe(150);
  });

  it('el ganado es de quien se acerca, y otro se lo puede quedar si el dueño no está', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'move', player: 1, units: [4], x: 15.5, y: 14.5 }]);
    for (let t = 0; t < 400 && unit(world, 6)!.owner === 0; t++) step(world, RULES);
    expect(unit(world, 6)!.owner).toBe(1);
    // El soldado se va y llega uno del rival.
    run(world, 1, [{ type: 'move', player: 1, units: [4], x: 2.5, y: 15.5 }]);
    run(world, 200);
    world.units.push({
      ...unit(world, 4)!,
      id: 99,
      owner: 2,
      x: 15.5,
      y: 16.5,
      px: 15.5,
      py: 16.5,
    });
    run(world, 20);
    expect(unit(world, 6)!.owner).toBe(2);
  });

  it('cazar: el aldeano alcanza al ciervo, que se convierte en carne, y lleva la comida', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'hunt', player: 1, units: [2], animal: 5 }]);
    expect(unit(world, 2)!.task).toMatchObject({ animal: 5, resource: 'comida' });
    for (let t = 0; t < 600 && unit(world, 5); t++) step(world, RULES);
    expect(unit(world, 5)).toBeUndefined();
    const meat = world.nodes.find((n) => n.kind === 'carne')!;
    expect(meat.amount).toBe(100);
    // La carne no cierra el paso.
    expect(passableTile(navGrid(world, RULES, 'land'), meat.x, meat.y)).toBe(true);
    for (let t = 0; t < 1200 && food(world) === 0; t++) step(world, RULES);
    expect(food(world)).toBe(10);
    expect(unit(world, 2)!.task).toMatchObject({ node: meat.id });
  });

  it('dos cazadores: el que no lo alcanzó va a por la carne', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'hunt', player: 1, units: [2, 3], animal: 5 }]);
    for (let t = 0; t < 600 && unit(world, 5); t++) step(world, RULES);
    run(world, 5);
    const meat = world.nodes.find((n) => n.kind === 'carne')!;
    expect(unit(world, 2)!.task).toMatchObject({ node: meat.id });
    expect(unit(world, 3)!.task).toMatchObject({ node: meat.id });
  });

  it('la cabra cazada da la comida que haya engordado', () => {
    const world = newWorld();
    run(world, 20 * 60);
    run(world, 1, [{ type: 'hunt', player: 1, units: [2], animal: 7 }]);
    for (let t = 0; t < 1000 && unit(world, 7); t++) step(world, RULES);
    expect(world.nodes.find((n) => n.kind === 'carne')?.amount).toBe(60);
  });

  it('el soldado no caza: solo va hasta el animal', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'hunt', player: 1, units: [4], animal: 5 }]);
    expect(unit(world, 4)!.task).toBeNull();
    expect(unit(world, 4)!.target).not.toBeNull();
  });

  it('se guarda con los animales dando vueltas y la partida sigue igual', () => {
    const straight = newWorld();
    run(straight, 1, [{ type: 'hunt', player: 1, units: [2], animal: 5 }]);
    run(straight, 899);

    const saved = newWorld();
    run(saved, 1, [{ type: 'hunt', player: 1, units: [2], animal: 5 }]);
    run(saved, 299);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(loaded, 600);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});
