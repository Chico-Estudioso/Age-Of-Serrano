import { describe, expect, it } from 'vitest';
import { hasRoomFor, MAX_QUEUE, trainable, trainProblem, updateProduction } from './production';
import type { Rules } from './rules';
import { placeNode } from './structures';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type World } from './world';

const RULES: Rules = {
  units: {
    aldeano: {
      id: 'aldeano',
      speed: 1,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      cost: { comida: 50 },
      trainTime: 2,
      gatherer: { capacity: 10, rates: { madera: 1 } },
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: { startingResources: { comida: 200 }, basePopulationCap: 0, maxPopulation: 200 },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 3,
      dropSite: [],
      trains: ['aldeano'],
    },
    casa: { id: 'casa', size: [2, 2], sight: 2, population: 10, dropSite: [] },
  },
  nodes: { arbol: { id: 'arbol', resource: 'madera', amount: 100, size: [1, 1] } },
};

/** Centro urbano 1 y casa 2 del jugador 1; un aldeano 3. Población 1 de 3. */
function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(16, 16),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [
        { owner: 1, kind: 'centro-urbano', x: 4, y: 4 },
        { owner: 2, kind: 'casa', x: 12, y: 12 },
      ],
      units: [{ owner: 1, kind: 'aldeano', x: 1.5, y: 1.5 }],
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const train = (n = 1): Command[] =>
  Array.from({ length: n }, () => ({
    type: 'train',
    player: 1,
    building: 1,
    unit: 'aldeano',
  }));
const food = (world: World) => world.players[0]!.resources.comida;

describe('razas', () => {
  it('cada jugador entrena las unidades de su raza y las que no son de ninguna', () => {
    const villager = RULES.units.aldeano!;
    const rules: Rules = {
      ...RULES,
      units: {
        ...RULES.units,
        humano: { id: 'humano', speed: 1, sight: 4, radius: 0.3, domain: 'land', race: 'humanos' },
        lobo: { id: 'lobo', speed: 1, sight: 4, radius: 0.3, domain: 'land', race: 'lobos' },
      },
      buildings: {
        ...RULES.buildings,
        'centro-urbano': {
          ...RULES.buildings!['centro-urbano']!,
          trains: ['aldeano', 'humano', 'lobo'],
        },
      },
      races: [
        { id: 'humanos', traits: [] },
        { id: 'lobos', traits: [] },
      ],
    };
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(16, 16),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'lobos' },
          // Sin raza, la primera.
          { id: 2, name: 'Rival', team: 'rojo' },
        ],
        buildings: [
          { owner: 1, kind: 'centro-urbano', x: 2, y: 2 },
          { owner: 2, kind: 'centro-urbano', x: 10, y: 10 },
        ],
        fog: false,
      },
      rules,
    );
    expect(villager.race).toBeUndefined();
    expect(world.players.map((p) => p.race)).toEqual(['lobos', 'humanos']);
    const [mine, theirs] = world.buildings;
    expect(trainable(world, rules, mine!)).toEqual(['aldeano', 'lobo']);
    expect(trainable(world, rules, theirs!)).toEqual(['aldeano', 'humano']);
    expect(trainProblem(world, rules, 1, mine!, 'humano')).toBe('aquí no se entrena');
    expect(trainProblem(world, rules, 1, mine!, 'lobo')).toBeNull();
    // Lo que le veta la misión, tampoco, aunque sea de su raza.
    world.players[0]!.bans = ['lobo'];
    expect(trainable(world, rules, mine!)).toEqual(['aldeano']);
    expect(trainProblem(world, rules, 1, mine!, 'lobo')).toBe('aquí no se entrena');
  });
});

describe('producción con cola', () => {
  it('cobra al poner en la cola y la unidad sale junto al edificio al acabar', () => {
    const world = newWorld();
    run(world, 1, train());
    expect(food(world)).toBe(150);
    expect(world.buildings[0]!.queue).toEqual(['aldeano']);
    // 2 segundos son 40 ticks: el primero ya contó.
    run(world, 38);
    expect(world.units).toHaveLength(1);
    run(world, 1);
    expect(world.units).toHaveLength(2);
    const unit = world.units[1]!;
    expect(unit).toMatchObject({ owner: 1, kind: 'aldeano' });
    // Por el frente: la esquina de abajo en pantalla (x e y mayores), fuera de sus casillas.
    expect(unit.x + unit.y).toBeGreaterThan(4 + 4 + 3 + 3 - 1);
    expect(world.buildings[0]!.queue).toEqual([]);
  });

  it('la IA saca las unidades hacia el centro del mapa: los dos lados, igual', () => {
    const exits = (ai: 'normal' | null) => {
      const world = createWorld(
        {
          seed: 1,
          map: flatMap(20, 20),
          players: [
            { id: 1, name: 'Jugador', team: 'azul', ai },
            { id: 2, name: 'Rival', team: 'rojo', ai },
          ],
          // Simétricos respecto al centro del mapa.
          buildings: [
            { owner: 1, kind: 'centro-urbano', x: 3, y: 5 },
            { owner: 2, kind: 'centro-urbano', x: 14, y: 12 },
          ],
          fog: false,
        },
        RULES,
      );
      for (const b of world.buildings) b.queue = ['aldeano'];
      for (let t = 0; t < 40; t++) updateProduction(world, RULES);
      expect(world.units.map((u) => u.owner)).toEqual([1, 2]);
      return world.units.map(({ x, y }) => ({ x, y }));
    };
    const [one, two] = exits('normal');
    expect(one!.x + one!.y).toBeGreaterThan(3 + 5 + 3 + 3 - 1);
    expect(two).toEqual({ x: 20 - one!.x, y: 20 - one!.y });
    // Las de una persona, siempre por la esquina de abajo en pantalla: ahí se ven.
    const [, seen] = exits(null);
    expect(seen!.x + seen!.y).toBeGreaterThan(14 + 12 + 3 + 3 - 1);
  });

  it('entrena una detrás de otra y no deja pasar de la cola máxima ni sin recursos', () => {
    const world = newWorld();
    world.players[0]!.resources.comida = 1000;
    run(world, 1, train(MAX_QUEUE + 2));
    expect(world.buildings[0]!.queue).toHaveLength(MAX_QUEUE);
    expect(food(world)).toBe(1000 - 50 * MAX_QUEUE);
    expect(trainProblem(world, RULES, 1, world.buildings[0]!, 'aldeano')).toMatch(/llena/);
    world.players[0]!.resources.comida = 10;
    world.buildings[0]!.queue.length = 1;
    expect(trainProblem(world, RULES, 1, world.buildings[0]!, 'aldeano')).toMatch(/recursos/);
    expect(trainProblem(world, RULES, 2, world.buildings[0]!, 'aldeano')).toMatch(/no es tuyo/);
  });

  it('espera si no hay población y sigue cuando hay una casa', () => {
    const world = newWorld();
    world.players[0]!.resources.comida = 1000;
    run(world, 1, train(4));
    run(world, 20 * 10);
    // Población máxima 3: el aldeano que había y dos más.
    expect(world.units).toHaveLength(3);
    expect(world.buildings[0]!.queue).toHaveLength(2);
    expect(hasRoomFor(world, RULES, world.buildings[0]!)).toBe(false);
    const progress = world.buildings[0]!.progress;
    run(world, 40);
    expect(world.buildings[0]!.progress).toBe(progress);
    world.buildings.push({
      id: 50,
      owner: 1,
      kind: 'casa',
      x: 8,
      y: 12,
      queue: [],
      progress: 0,
      built: true,
      work: 0,
      rally: null,
      damage: 0,
      shot: null,
    });
    world.obstacleRevision++;
    run(world, 20 * 5);
    expect(world.units).toHaveLength(5);
  });

  it('cancelar devuelve lo que costó; la primera empieza de cero', () => {
    const world = newWorld();
    run(world, 1, train(2));
    run(world, 10);
    expect(food(world)).toBe(100);
    run(world, 1, [{ type: 'cancelTrain', player: 1, building: 1, index: 0 }]);
    expect(food(world)).toBe(150);
    expect(world.buildings[0]!.queue).toEqual(['aldeano']);
    expect(world.buildings[0]!.progress).toBeLessThan(0.1);
    // El rival no puede cancelar lo mío.
    run(world, 1, [{ type: 'cancelTrain', player: 2, building: 1, index: 0 }]);
    expect(world.buildings[0]!.queue).toEqual(['aldeano']);
  });

  it('con punto de reunión, la unidad nueva va hasta él', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'rally', player: 1, building: 1, x: 12.5, y: 3.5, node: 0 }]);
    expect(world.buildings[0]!.rally).toEqual({ x: 12.5, y: 3.5, node: 0 });
    run(world, 1, train());
    run(world, 40);
    const unit = world.units[1]!;
    expect(unit.target).toEqual({ x: 12.5, y: 3.5 });
    run(world, 200);
    expect(Math.sqrt((unit.x - 12.5) ** 2 + (unit.y - 3.5) ** 2)).toBeLessThan(0.6);
  });

  it('el punto de reunión sobre un recurso pone a recoger a la unidad nueva', () => {
    const world = newWorld();
    const tree = placeNode(world, RULES, { kind: 'arbol', x: 11, y: 2 });
    run(world, 1, [{ type: 'rally', player: 1, building: 1, x: 11.5, y: 2.5, node: tree.id }]);
    run(world, 1, train());
    run(world, 40);
    expect(world.units.at(-1)!.task).toMatchObject({ type: 'gather', node: tree.id });
  });

  it('el rival no puede poner el punto de reunión; un recurso que no existe deja solo el sitio', () => {
    const world = newWorld();
    run(world, 1, [{ type: 'rally', player: 2, building: 1, x: 2, y: 2, node: 0 }]);
    expect(world.buildings[0]!.rally).toBeNull();
    // La casa del rival no entrena: no tiene punto de reunión.
    run(world, 1, [{ type: 'rally', player: 2, building: 2, x: 2, y: 2, node: 0 }]);
    expect(world.buildings[1]!.rally).toBeNull();
    run(world, 1, [{ type: 'rally', player: 1, building: 1, x: 99, y: 2, node: 777 }]);
    // Fuera del mapa se queda en el borde.
    expect(world.buildings[0]!.rally).toMatchObject({ y: 2, node: 0 });
    expect(world.buildings[0]!.rally!.x).toBeCloseTo(16, 2);
  });

  it('se guarda con la cola a medias y sigue igual al cargar', () => {
    const straight = newWorld();
    run(straight, 1, train(3));
    run(straight, 199);
    const saved = newWorld();
    run(saved, 1, train(3));
    run(saved, 59);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(loaded, 140);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});

describe('personajes del respeto', () => {
  const rules: Rules = {
    ...RULES,
    units: {
      ...RULES.units,
      cerbero: {
        id: 'cerbero',
        speed: 1.5,
        sight: 4,
        radius: 0.25,
        domain: 'land',
        cost: { comida: 50 },
        trainTime: 2,
        spawnCount: 3,
      },
    },
  };

  it('con el personaje elegido, el botón de su tropa lo entrena a él', () => {
    const world = newWorld();
    const center = world.buildings[0]!;
    expect(trainable(world, rules, center)).toEqual(['aldeano']);
    world.players[0]!.swaps = { aldeano: 'cerbero' };
    expect(trainable(world, rules, center)).toEqual(['cerbero']);
    expect(trainProblem(world, rules, 1, center, 'aldeano')).toBe('aquí no se entrena');
    // Un personaje que no está en las reglas no cambia nada.
    world.players[0]!.swaps = { aldeano: 'no-existe' };
    expect(trainable(world, rules, center)).toEqual(['aldeano']);
  });

  it('Cerbero sale de tres en tres, y cada uno ocupa su plaza de población', () => {
    const world = newWorld();
    world.players[0]!.swaps = { aldeano: 'cerbero' };
    const center = world.buildings[0]!;
    const order: Command = { type: 'train', player: 1, building: 1, unit: 'cerbero' };
    // Población 1 de 3: no caben tres más.
    step(world, rules, [order]);
    expect(hasRoomFor(world, rules, center)).toBe(false);
    // Con la casa del rival para el jugador 1, 13 plazas.
    world.buildings[1]!.owner = 1;
    for (let t = 0; t < 45; t++) step(world, rules);
    expect(world.units.filter((u) => u.kind === 'cerbero')).toHaveLength(3);
    expect(center.queue).toEqual([]);
  });
});
