import { describe, expect, it } from 'vitest';
import { buildingMaxHp, damageAgainst, MAX_ARMOR, SITE_HP } from './combat';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type UnitSpawn, type World } from './world';

const RULES: Rules = {
  units: {
    espada: {
      id: 'espada',
      speed: 1,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      hp: 50,
      armor: { corte: 0.2 },
      classes: ['infanteria'],
      attack: { damage: { corte: 10 }, range: 0.25, reload: 1, bonus: { edificio: 2 } },
    },
    lanza: {
      id: 'lanza',
      speed: 1,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      hp: 50,
      classes: ['infanteria'],
      attack: { damage: { corte: 5 }, range: 0.25, reload: 1, bonus: { caballeria: 3 } },
    },
    jinete: {
      id: 'jinete',
      speed: 2,
      sight: 5,
      radius: 0.4,
      domain: 'land',
      hp: 80,
      classes: ['caballeria'],
      attack: { damage: { corte: 6 }, range: 0.25, reload: 1 },
    },
    arco: {
      id: 'arco',
      speed: 1,
      sight: 7,
      radius: 0.3,
      domain: 'land',
      hp: 30,
      attack: { damage: { perforacion: 4 }, range: 5, reload: 1 },
    },
    aldeano: {
      id: 'aldeano',
      speed: 1,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      hp: 25,
      gatherer: { capacity: 10, rates: { madera: 1 } },
      attack: { damage: { corte: 2 }, range: 0.25, reload: 2 },
    },
    ciervo: {
      id: 'ciervo',
      speed: 1,
      sight: 3,
      radius: 0.25,
      domain: 'land',
      population: 0,
      animal: { food: 100, carcass: 'carne' },
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  buildings: {
    torre: {
      id: 'torre',
      size: [2, 2],
      sight: 4,
      population: 0,
      dropSite: [],
      buildTime: 10,
      hp: 100,
      armor: { corte: 0.5 },
      classes: ['edificio'],
    },
  },
  nodes: { carne: { id: 'carne', resource: 'comida', amount: 100, size: [1, 1], blocking: false } },
  techs: {
    forja: {
      id: 'forja',
      building: 'torre',
      researchTime: 1,
      effects: [
        { type: 'attack', multiply: 2, units: ['espada'] },
        { type: 'armor', add: 0.5, units: ['espada'] },
        { type: 'equipment', material: 'bronce', units: ['espada'] },
      ],
    },
  },
};

function newWorld(units: UnitSpawn[], buildings: World['buildings'] = []): World {
  const world = createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units,
      fog: false,
    },
    RULES,
  );
  world.buildings.push(...buildings);
  return world;
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const unit = (world: World, id: number) => world.units.find((u) => u.id === id);

describe('daño', () => {
  it('la armadura para su parte de cada tipo de daño y el bonus multiplica contra su clase', () => {
    const lanza = RULES.units.lanza!.attack!;
    expect(damageAgainst(lanza, undefined, ['infanteria'])).toBe(5);
    expect(damageAgainst(lanza, undefined, ['caballeria'])).toBe(15);
    expect(damageAgainst(lanza, { corte: 0.2 }, ['caballeria'])).toBeCloseTo(12);
    const mixed = { damage: { corte: 4, perforacion: 6 }, range: 0, reload: 1 };
    expect(damageAgainst(mixed, { corte: 0.5, perforacion: 0.5 }, [])).toBe(5);
  });

  it('las mejoras multiplican el golpe y suman armadura de cada tipo, hasta el máximo', () => {
    const mixed = { damage: { corte: 4, perforacion: 6 }, range: 0, reload: 1 };
    expect(damageAgainst(mixed, { corte: 0.5 }, [], 1.5)).toBeCloseTo(12);
    // +0,25 a cada tipo: corte 0,75 y perforación 0,25.
    expect(damageAgainst(mixed, { corte: 0.5 }, [], 1, 0.25)).toBeCloseTo(5.5);
    // La armadura no pasa de MAX_ARMOR: siempre entra algo.
    expect(damageAgainst(mixed, { corte: 0.9 }, [], 1, 0.5)).toBeCloseTo(
      4 * (1 - MAX_ARMOR) + 6 * 0.5,
    );
  });

  it('unos cimientos tienen poca vida y les crece al construirlos', () => {
    const site = {
      id: 9,
      owner: 2,
      kind: 'torre',
      x: 10,
      y: 10,
      queue: [],
      progress: 0,
      built: false,
      work: 0,
      rally: null,
      damage: 0,
    };
    expect(buildingMaxHp(RULES, site)).toBeCloseTo(100 * SITE_HP);
    site.work = 100; // la mitad de 10 s
    expect(buildingMaxHp(RULES, site)).toBeCloseTo(100 * (SITE_HP + (1 - SITE_HP) / 2));
    site.built = true;
    expect(buildingMaxHp(RULES, site)).toBe(100);
  });
});

describe('combate', () => {
  it('atacar: va hasta el enemigo, le pega cada recarga y al morir desaparece', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 9.5, y: 5.5 },
    ]);
    run(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    expect(unit(world, 1)!.task).toMatchObject({ type: 'attack', target: 2 });
    // 3 golpes de 10 (el aldeano tiene 25 de vida): unos 4 s de camino y 2,5 s pegando.
    let hits = 0;
    for (let t = 0; t < 200 && unit(world, 2); t++) {
      const before = unit(world, 2)!.damage;
      run(world, 1);
      if (unit(world, 2) && unit(world, 2)!.damage > before) hits++;
    }
    expect(unit(world, 2)).toBeUndefined();
    expect(hits).toBe(2);
    // Al siguiente tick ve que no queda nadie y se queda parado.
    run(world, 1);
    expect(unit(world, 1)!.task).toBeNull();
  });

  it('con la forja, pega el doble y para más de lo que le pegan; el rival, igual que antes', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'espada', x: 6.3, y: 5.5 },
    ]);
    world.players[0]!.techs.push('forja');
    for (let t = 0; t < 100 && unit(world, 2)!.damage === 0; t++) run(world, 1);
    // 10 de corte contra el 20 % de armadura, por 2; y 10 contra el 20 % + 50 %.
    expect(unit(world, 2)!.damage).toBeCloseTo(16);
    expect(unit(world, 1)!.damage).toBeCloseTo(3);
  });

  it('el contador gana: la lanza tumba al jinete aunque tenga más vida', () => {
    const world = newWorld([
      { owner: 1, kind: 'lanza', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'jinete', x: 6.3, y: 5.5 },
    ]);
    run(world, 400);
    expect(world.units.map((u) => u.kind)).toEqual(['lanza']);
  });

  it('dos iguales que se atacan a la vez caen a la vez: el orden de la lista no decide', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'espada', x: 7.5, y: 5.5 },
    ]);
    run(world, 1, [
      { type: 'attack', player: 1, units: [1], target: 2 },
      { type: 'attack', player: 2, units: [2], target: 1 },
    ]);
    for (let t = 0; t < 400 && world.units.length === 2; t++) run(world, 1);
    expect(world.units).toEqual([]);
  });

  it('parados, los soldados atacan solos a los enemigos que ven; los aldeanos no', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 5.5, y: 5.5 },
      { owner: 1, kind: 'aldeano', x: 5.5, y: 8.5 },
      { owner: 2, kind: 'espada', x: 9.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 25.5, y: 25.5 },
    ]);
    run(world, 20);
    expect(unit(world, 1)!.task).toMatchObject({ type: 'attack', target: 3 });
    expect(unit(world, 3)!.task).toMatchObject({ type: 'attack', target: 1 });
    expect(unit(world, 2)!.task).toBeNull();
    expect(unit(world, 4)!.task).toBeNull();
  });

  it('no atacan a los animales ni a los suyos', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 5.5, y: 5.5 },
      { owner: 1, kind: 'espada', x: 6.5, y: 5.5 },
      { owner: 0, kind: 'ciervo', x: 7.5, y: 5.5 },
    ]);
    run(world, 40, [
      { type: 'attack', player: 1, units: [1], target: 2 },
      { type: 'attack', player: 1, units: [2], target: 3 },
    ]);
    expect(world.units.every((u) => u.damage === 0 && u.task === null)).toBe(true);
  });

  it('a distancia dispara sin acercarse más de lo que alcanza', () => {
    const world = newWorld([
      { owner: 1, kind: 'arco', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 13.5, y: 5.5 },
    ]);
    run(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    run(world, 120);
    const archer = unit(world, 1)!;
    expect(unit(world, 2)!.damage).toBeGreaterThan(0);
    // Se para a unos 5 de borde a borde: el centro, a menos de 8 del aldeano.
    expect(archer.x).toBeLessThan(13.5 - 5);
    expect(archer.x).toBeGreaterThan(7);
  });

  it('el atacado parado se defiende', () => {
    const world = newWorld([
      { owner: 1, kind: 'arco', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'jinete', x: 12.5, y: 5.5 },
    ]);
    // El jinete ve 5: no ve al arquero hasta que este le dispara desde 7 (alcance 5 más los cuerpos).
    run(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    run(world, 40);
    expect(unit(world, 2)!.task).toMatchObject({ type: 'attack', target: 1 });
  });

  it('atacar y mover: ataca lo que encuentra por el camino y luego sigue hasta el punto', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 3.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 12.5, y: 5.5 },
    ]);
    run(world, 1, [{ type: 'attackMove', player: 1, units: [1], x: 25.5, y: 5.5 }]);
    let attacked = false;
    for (let t = 0; t < 800; t++) {
      run(world, 1);
      const task = unit(world, 1)!.task;
      if (task?.type === 'attack' && task.target === 2) attacked = true;
    }
    expect(attacked).toBe(true);
    expect(unit(world, 2)).toBeUndefined();
    const sword = unit(world, 1)!;
    expect(sword.x).toBeGreaterThan(24);
    expect(sword.task).toBeNull();
  });

  it('mover deja el ataque', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'jinete', x: 6.5, y: 5.5 },
    ]);
    run(world, 30, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    run(world, 1, [{ type: 'move', player: 1, units: [1], x: 1.5, y: 20.5 }]);
    expect(unit(world, 1)!.task).toBeNull();
    expect(unit(world, 1)!.target).not.toBeNull();
  });

  it('los edificios se destruyen y sus casillas quedan libres', () => {
    const tower = {
      id: 50,
      owner: 2,
      kind: 'torre',
      x: 10,
      y: 5,
      queue: [],
      progress: 0,
      built: true,
      work: 0,
      rally: null,
      damage: 0,
    };
    const world = newWorld([{ owner: 1, kind: 'espada', x: 6.5, y: 6.5 }], [tower]);
    world.obstacleRevision++;
    const revision = world.obstacleRevision;
    run(world, 1, [{ type: 'attack', player: 1, units: [1], target: 50 }]);
    // 10 de corte x 2 contra edificios, menos la mitad: 10 por golpe, 10 golpes.
    run(world, 300);
    expect(world.buildings).toHaveLength(0);
    expect(world.obstacleRevision).toBeGreaterThan(revision);
    expect(unit(world, 1)!.task).toBeNull();
  });

  it('una batalla es determinista y sigue igual tras guardar y cargar', () => {
    const army = (owner: number, x: number): UnitSpawn[] =>
      [0, 1, 2, 3].flatMap((k) => [
        { owner, kind: 'espada', x, y: 5.5 + k },
        { owner, kind: k % 2 ? 'arco' : 'lanza', x: x + (owner === 1 ? -1 : 1), y: 5.5 + k },
      ]);
    const straight = newWorld([...army(1, 8.5), ...army(2, 14.5)]);
    const saved = newWorld([...army(1, 8.5), ...army(2, 14.5)]);
    const charge: Command = {
      type: 'attackMove',
      player: 1,
      units: [1, 2, 3, 4, 5, 6, 7, 8],
      x: 20.5,
      y: 7.5,
    };
    run(straight, 1, [charge]);
    run(saved, 1, [charge]);
    run(straight, 99);
    run(saved, 99);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(straight, 300);
    run(loaded, 300);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
    expect(straight.units.length).toBeLessThan(16);
  });
});
