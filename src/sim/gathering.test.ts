import { describe, expect, it } from 'vitest';
import { distanceToFootprint } from './reach';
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
      gatherer: { capacity: 10, rates: { madera: 4, oro: 4, comida: 4 } },
    },
    soldado: { id: 'soldado', speed: 2, sight: 4, radius: 0.3, domain: 'land' },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: { startingResources: {}, basePopulationCap: 0, maxPopulation: 200 },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 15,
      dropSite: ['oro', 'madera', 'comida'],
    },
    granero: { id: 'granero', size: [2, 2], sight: 4, population: 0, dropSite: ['comida'] },
  },
  nodes: {
    arbol: { id: 'arbol', resource: 'madera', amount: 100, size: [1, 1] },
    'mina-oro': { id: 'mina-oro', resource: 'oro', amount: 1500, size: [2, 2] },
    'arbusto-bayas': { id: 'arbusto-bayas', resource: 'comida', amount: 200, size: [1, 1] },
  },
};

/**
 * Centro urbano en (2, 2)-(4, 4); árboles en (10, 3) con 25 de madera y (11, 3);
 * mina en (3, 10); bayas en (12, 12). Aldeanos 6, 7 y 8; soldado 9.
 */
function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(16, 16),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [{ owner: 1, kind: 'centro-urbano', x: 2, y: 2 }],
      nodes: [
        { kind: 'arbol', x: 10, y: 3, amount: 25 },
        { kind: 'arbol', x: 11, y: 3 },
        { kind: 'mina-oro', x: 3, y: 10 },
        { kind: 'arbusto-bayas', x: 12, y: 12 },
      ],
      units: [
        { owner: 1, kind: 'aldeano', x: 6.5, y: 3.5 },
        { owner: 1, kind: 'aldeano', x: 6.5, y: 4.5 },
        { owner: 1, kind: 'aldeano', x: 6.5, y: 5.5 },
        { owner: 1, kind: 'soldado', x: 7.5, y: 6.5 },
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

const wood = (world: World) => world.players[0]!.resources.madera ?? 0;

describe('recolección', () => {
  it('distancia de un punto a unas casillas', () => {
    const f = { x: 2, y: 2, w: 3, h: 3 };
    expect(distanceToFootprint({ x: 3, y: 3 }, f)).toBe(0);
    expect(distanceToFootprint({ x: 6, y: 3 }, f)).toBe(1);
    expect(distanceToFootprint({ x: 6, y: 6 }, f)).toBeCloseTo(Math.SQRT2);
  });

  it('un aldeano va al árbol, recoge hasta llenarse, lo lleva al centro urbano y vuelve', () => {
    const world = newWorld();
    const villager = world.units[0]!;
    run(world, 1, [{ type: 'gather', player: 1, units: [villager.id], node: 2 }]);
    expect(villager.task).toMatchObject({ node: 2, phase: 'toNode', resource: 'madera' });

    let gathered = false;
    let carried = false;
    for (let t = 0; t < 400 && wood(world) === 0; t++) {
      step(world, RULES);
      if (villager.task?.phase === 'gathering') gathered = true;
      if (villager.task?.phase === 'toDrop') carried = true;
    }
    expect(gathered && carried).toBe(true);
    expect(wood(world)).toBe(10);
    expect(villager.carry).toBeNull();
    expect(world.nodes.find((n) => n.id === 2)?.amount).toBe(15);
    expect(villager.task?.phase).toBe('toNode');
  });

  it('cuando se agota el árbol, sigue con el de al lado y la casilla queda libre', () => {
    const world = newWorld();
    const villager = world.units[0]!;
    run(world, 1, [{ type: 'gather', player: 1, units: [villager.id], node: 2 }]);
    for (let t = 0; t < 1500 && world.nodes.some((n) => n.id === 2); t++) step(world, RULES);
    expect(world.nodes.some((n) => n.id === 2)).toBe(false);
    run(world, 100);
    expect(villager.task).toMatchObject({ node: 3 });
    run(world, 1200);
    expect(wood(world)).toBeGreaterThan(25);
  });

  it('varios aldeanos se reparten las casillas alrededor de la mina', () => {
    const world = newWorld();
    const ids = world.units.filter((u) => u.kind === 'aldeano').map((u) => u.id);
    run(world, 1, [{ type: 'gather', player: 1, units: ids, node: 4 }]);
    const spots = world.units.filter((u) => u.task).map((u) => u.task!.spot);
    expect(new Set(spots).size).toBe(3);
    run(world, 200);
    for (const u of world.units.filter((v) => v.kind === 'aldeano')) {
      expect(u.task?.phase === 'gathering' || u.task?.phase === 'toDrop').toBe(true);
    }
  });

  it('la comida va al edificio más cercano que la admite', () => {
    const world = newWorld();
    world.buildings.push({
      id: 99,
      owner: 1,
      kind: 'granero',
      x: 12,
      y: 9,
      queue: [],
      progress: 0,
      built: true,
      work: 0,
      rally: null,
      damage: 0,
      shot: null,
    });
    world.obstacleRevision++;
    const villager = world.units[2]!;
    run(world, 1, [{ type: 'gather', player: 1, units: [villager.id], node: 5 }]);
    for (let t = 0; t < 600 && villager.task?.phase !== 'toDrop'; t++) step(world, RULES);
    expect(villager.task).toMatchObject({ dropSite: 99 });
  });

  it('el soldado no sabe recoger: solo va hasta el recurso', () => {
    const world = newWorld();
    const soldier = world.units[3]!;
    run(world, 1, [{ type: 'gather', player: 1, units: [soldier.id], node: 5 }]);
    expect(soldier.task).toBeNull();
    expect(soldier.target).not.toBeNull();
  });

  it('mover o parar deja el trabajo pero no lo que lleva encima', () => {
    const world = newWorld();
    const villager = world.units[0]!;
    run(world, 1, [{ type: 'gather', player: 1, units: [villager.id], node: 2 }]);
    for (let t = 0; t < 400 && !(villager.carry && villager.carry.amount >= 3); t++) {
      step(world, RULES);
    }
    const carried = villager.carry!.amount;
    run(world, 1, [{ type: 'move', player: 1, units: [villager.id], x: 8.5, y: 8.5 }]);
    expect(villager.task).toBeNull();
    expect(villager.carry?.amount).toBe(carried);
    run(world, 1, [{ type: 'stop', player: 1, units: [villager.id] }]);
    expect(villager.carry?.amount).toBe(carried);
  });

  it('al cambiar de recurso tira lo que llevaba', () => {
    const world = newWorld();
    const villager = world.units[0]!;
    villager.carry = { resource: 'madera', amount: 6 };
    run(world, 1, [{ type: 'gather', player: 1, units: [villager.id], node: 4 }]);
    expect(villager.carry).toBeNull();
  });

  it('sin edificio donde dejarlo, se queda quieto con la carga', () => {
    const world = newWorld();
    world.buildings.length = 0;
    world.obstacleRevision++;
    const villager = world.units[0]!;
    run(world, 1, [{ type: 'gather', player: 1, units: [villager.id], node: 2 }]);
    run(world, 600);
    expect(villager.task).toBeNull();
    expect(villager.carry).toEqual({ resource: 'madera', amount: 10 });
  });

  it('las órdenes de un jugador no mueven a los aldeanos de otro', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'gather', player: 2, units: [world.units[0]!.id], node: 2 }]);
    expect(world.units[0]!.task).toBeNull();
  });

  it('se guarda a mitad de trabajo y la partida sigue igual al cargarla', () => {
    const straight = newWorld();
    const ids = straight.units.map((u) => u.id);
    run(straight, 1, [{ type: 'gather', player: 1, units: ids, node: 2 }]);
    run(straight, 499);

    const saved = newWorld();
    run(saved, 1, [{ type: 'gather', player: 1, units: ids, node: 2 }]);
    run(saved, 199);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(loaded, 300);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});
