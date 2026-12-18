import { describe, expect, it } from 'vitest';
import { buildingMaxHp, damageAgainst, MAX_ARMOR, SITE_HP } from './combat';
import { SIM_TICKS_PER_SECOND } from './constants';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { addEffect } from './status';
import { unitSpeed } from './techs';
import { flatMap } from './terrain';
import {
  type Building,
  type Command,
  createWorld,
  step,
  type Unit,
  type UnitSpawn,
  type World,
} from './world';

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
    ariete: {
      id: 'ariete',
      speed: 1,
      sight: 4,
      radius: 0.4,
      domain: 'land',
      hp: 100,
      classes: ['asedio'],
      attack: { damage: { aplastamiento: 20 }, range: 0.25, reload: 1, buildingsOnly: true },
    },
    honda: {
      id: 'honda',
      speed: 1,
      sight: 8,
      radius: 0.4,
      domain: 'land',
      hp: 60,
      classes: ['asedio'],
      attack: { damage: { aplastamiento: 10 }, range: 6, minRange: 2.5, reload: 1 },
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
    atalaya: {
      id: 'atalaya',
      size: [2, 2],
      sight: 6,
      population: 0,
      dropSite: [],
      buildTime: 10,
      hp: 200,
      armor: { corte: 0.5 },
      classes: ['edificio'],
      attack: { damage: { perforacion: 10 }, range: 4, reload: 1 },
    },
    castillo: {
      id: 'castillo',
      size: [2, 2],
      sight: 6,
      population: 0,
      dropSite: [],
      buildTime: 10,
      hp: 400,
      classes: ['edificio'],
      attack: { damage: { perforacion: 10 }, range: 4, reload: 1, arrows: 3 },
    },
  },
  nodes: { carne: { id: 'carne', resource: 'comida', amount: 100, size: [1, 1], blocking: false } },
  techs: {
    saeteras: {
      id: 'saeteras',
      building: 'torre',
      researchTime: 1,
      effects: [{ type: 'arrows', add: 1, buildings: ['castillo'] }],
    },
    sillar: {
      id: 'sillar',
      building: 'torre',
      researchTime: 1,
      effects: [{ type: 'buildingHp', multiply: 2, buildings: ['castillo'] }],
    },
    puntas: {
      id: 'puntas',
      building: 'torre',
      researchTime: 1,
      effects: [{ type: 'buildingAttack', multiply: 1.5, buildings: ['atalaya'] }],
    },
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
      shot: null,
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
      shot: null,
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

/** Reglas con un héroe que tiene de todo y un saco que aguanta golpes. */
const HEROES: Rules = {
  ...RULES,
  units: {
    ...RULES.units,
    heroe: {
      id: 'heroe',
      speed: 1,
      sight: 6,
      radius: 0.3,
      domain: 'land',
      hp: 100,
      regen: 2,
      attack: {
        damage: { corte: 10 },
        range: 0.25,
        reload: 1,
        strike: { every: 3, multiply: 2, push: 1, stun: 2 },
        lifesteal: 0.5,
      },
    },
    bala: {
      id: 'bala',
      speed: 1,
      sight: 8,
      radius: 0.3,
      domain: 'land',
      hp: 100,
      attack: {
        damage: { perforacion: 10 },
        range: 5,
        reload: 1,
        splash: { radius: 1.5, fraction: 0.5 },
      },
    },
    saco: { id: 'saco', speed: 1, sight: 2, radius: 0.3, domain: 'land', hp: 1000 },
  },
};

function heroWorld(units: UnitSpawn[]): World {
  return createWorld(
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
    HEROES,
  );
}

function runHeroes(world: World, ticks: number, commands: Command[] = []): void {
  step(world, HEROES, commands);
  for (let t = 1; t < ticks; t++) step(world, HEROES);
}

/** Ticks hasta que la unidad `id` haya recibido `hits` golpes (o 400). */
function untilHit(world: World, id: number, hits: number): void {
  for (let t = 0, seen = 0, last = unit(world, id)!.damage; t < 400 && seen < hits; t++) {
    runHeroes(world, 1);
    const now = unit(world, id)!.damage;
    if (now > last) seen++;
    last = now;
  }
}

describe('edificios que disparan', () => {
  /** Una atalaya del jugador 2 en (10, 10)-(12, 12): alcanza 4 casillas desde su borde. */
  const atalaya = (changes: Partial<World['buildings'][number]> = {}) => ({
    id: 50,
    owner: 2,
    kind: 'atalaya',
    x: 10,
    y: 10,
    queue: [],
    progress: 0,
    built: true,
    work: 0,
    rally: null,
    damage: 0,
    shot: null,
    ...changes,
  });

  it('acabada, dispara cada recarga a la tropa enemiga más cercana a su alcance', () => {
    // El aldeano 1, a 2,25 de su borde; el 2, a 4,25: fuera de alcance.
    const world = newWorld(
      [
        { owner: 1, kind: 'aldeano', x: 14.5, y: 11 },
        { owner: 1, kind: 'aldeano', x: 16.5, y: 11 },
      ],
      [atalaya()],
    );
    const shots: number[] = [];
    for (let t = 0; t < 120 && unit(world, 1); t++) {
      const before = unit(world, 1)!.damage;
      run(world, 1);
      if (unit(world, 1) && unit(world, 1)!.damage > before) shots.push(world.tick);
    }
    // 10 por disparo: el aldeano (25 de vida) cae al tercero; uno por segundo.
    expect(unit(world, 1)).toBeUndefined();
    expect(shots).toHaveLength(2);
    expect(shots[1]! - shots[0]!).toBe(SIM_TICKS_PER_SECOND);
    expect(unit(world, 2)!.damage).toBe(0);
    run(world, 2 * SIM_TICKS_PER_SECOND);
    expect(unit(world, 2)!.damage).toBe(0);
    expect(world.buildings[0]!.shot).toBeNull();
  });

  /** Hasta la primera andanada: el daño de cada una de esas unidades. */
  const firstVolley = (world: World, ids: number[]) => {
    for (let t = 0; t < 60 && ids.every((id) => unit(world, id)!.damage === 0); t++) run(world, 1);
    return ids.map((id) => unit(world, id)!.damage);
  };

  it('con varias flechas, una andanada da a su objetivo y a los demás a tiro; si no hay, todas a él', () => {
    const riders = (n: number) =>
      [11, 10.2, 11.8]
        .slice(0, n)
        .map((y, k) => ({ owner: 1, kind: 'jinete', x: 14.5 + 0.5 * k, y }));
    const three = newWorld(riders(3), [atalaya({ kind: 'castillo' })]);
    expect(firstVolley(three, [1, 2, 3])).toEqual([10, 10, 10]);
    expect(three.buildings[0]!.shot?.volley).toHaveLength(2);
    // Con uno solo, las tres a él; con dos, una al segundo y dos al primero (el más cercano).
    const one = newWorld(riders(1), [atalaya({ kind: 'castillo' })]);
    expect(firstVolley(one, [1])).toEqual([30]);
    const two = newWorld(riders(2), [atalaya({ kind: 'castillo' })]);
    const [a, b] = firstVolley(two, [1, 2]);
    expect(a! + b!).toBe(30);
    expect(Math.min(a!, b!)).toBe(10);
    // La atalaya, de una en una.
    const tower = newWorld(riders(3), [atalaya()]);
    expect(firstVolley(tower, [1, 2, 3]).filter((d) => d > 0)).toHaveLength(1);
    expect(tower.buildings[0]!.shot?.volley).toBeUndefined();
  });

  it('las mejoras le dan una flecha más y el doble de vida (solo a ese edificio)', () => {
    const world = newWorld(
      [{ owner: 1, kind: 'jinete', x: 14.5, y: 11 }],
      [atalaya({ kind: 'castillo' }), atalaya({ id: 51, x: 2, y: 2 })],
    );
    world.players[1]!.techs.push('saeteras', 'sillar');
    expect(buildingMaxHp(RULES, world.buildings[0]!, world)).toBe(800);
    expect(buildingMaxHp(RULES, world.buildings[1]!, world)).toBe(200);
    expect(firstVolley(world, [1])).toEqual([40]);
  });

  it('una mejora de sus flechas multiplica su daño (solo el de esos edificios)', () => {
    const rider = [{ owner: 1, kind: 'jinete', x: 14.5, y: 11 }];
    const [plain] = firstVolley(newWorld(rider, [atalaya()]), [1]);
    const better = newWorld(rider, [atalaya()]);
    better.players[1]!.techs.push('puntas');
    expect(firstVolley(better, [1])).toEqual([plain! * 1.5]);
    // El castillo no es una atalaya: sus flechas siguen igual.
    const fort = newWorld(rider, [atalaya({ kind: 'castillo' })]);
    const [fortPlain] = firstVolley(fort, [1]);
    const fortBetter = newWorld(rider, [atalaya({ kind: 'castillo' })]);
    fortBetter.players[1]!.techs.push('puntas');
    expect(firstVolley(fortBetter, [1])).toEqual([fortPlain]);
  });

  it('no dispara a los suyos, a los animales, a las escondidas ni siendo cimientos', () => {
    const world = newWorld(
      [
        { owner: 2, kind: 'espada', x: 13.5, y: 11 },
        { owner: 0, kind: 'ciervo', x: 11, y: 13.5 },
        { owner: 1, kind: 'aldeano', x: 8.5, y: 11 },
      ],
      [atalaya()],
    );
    addEffect(unit(world, 3)!, 'hidden', 30);
    run(world, 3 * SIM_TICKS_PER_SECOND);
    expect(world.units.every((u) => u.damage === 0)).toBe(true);
    expect(world.buildings[0]!.shot).toBeNull();

    const site = newWorld(
      [{ owner: 1, kind: 'aldeano', x: 13.5, y: 11 }],
      [atalaya({ built: false })],
    );
    run(site, 3 * SIM_TICKS_PER_SECOND);
    expect(unit(site, 1)!.damage).toBe(0);
  });

  it('deja de disparar a quien se va de su alcance', () => {
    const world = newWorld([{ owner: 1, kind: 'jinete', x: 14.5, y: 11 }], [atalaya()]);
    run(world, 2 * SIM_TICKS_PER_SECOND);
    expect(world.buildings[0]!.shot).toMatchObject({ target: 1 });
    run(world, 1, [{ type: 'move', player: 1, units: [1], x: 28.5, y: 11 }]);
    run(world, 5 * SIM_TICKS_PER_SECOND);
    const hurt = unit(world, 1)!.damage;
    expect(hurt).toBeGreaterThan(0);
    expect(world.buildings[0]!.shot).toBeNull();
    run(world, 3 * SIM_TICKS_PER_SECOND);
    expect(unit(world, 1)!.damage).toBe(hurt);
  });

  it('la tropa parada a la que dispara va a por ella; tres espadas la tiran y una sola, no', () => {
    const world = newWorld([{ owner: 1, kind: 'espada', x: 14.5, y: 11 }], [atalaya()]);
    run(world, 2 * SIM_TICKS_PER_SECOND);
    expect(unit(world, 1)!.task).toMatchObject({ type: 'attack', target: 50 });
    // La espada aguanta 5 disparos de 10; le da 10 por golpe (x 2 contra
    // edificios, menos la mitad) a una atalaya de 200.
    run(world, 30 * SIM_TICKS_PER_SECOND);
    expect(unit(world, 1)).toBeUndefined();
    expect(world.buildings[0]!.damage).toBeGreaterThan(0);

    const three = newWorld(
      [14.5, 15, 15.5].map((x) => ({ owner: 1, kind: 'espada', x, y: 11 })),
      [atalaya()],
    );
    run(three, 1, [{ type: 'attack', player: 1, units: [1, 2, 3], target: 50 }]);
    run(three, 30 * SIM_TICKS_PER_SECOND);
    expect(three.buildings).toHaveLength(0);
    expect(three.units.length).toBeGreaterThan(0);
  });

  it('dispara a lo que ataca desde lejos, que le contesta', () => {
    const world = newWorld([{ owner: 1, kind: 'arco', x: 15, y: 11 }], [atalaya()]);
    run(world, 2 * SIM_TICKS_PER_SECOND);
    expect(unit(world, 1)!.damage).toBeGreaterThan(0);
    expect(unit(world, 1)!.task).toMatchObject({ type: 'attack', target: 50 });
  });

  it('a medio disparar, sigue igual tras guardar y cargar', () => {
    const make = () =>
      newWorld(
        [
          { owner: 1, kind: 'espada', x: 14.5, y: 11 },
          { owner: 1, kind: 'aldeano', x: 11, y: 14.5 },
        ],
        [atalaya()],
      );
    const straight = make();
    run(straight, 70);
    const saved = make();
    run(saved, 33);
    const loaded = restoreWorld(serializeWorld(saved));
    run(loaded, 37);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
    expect(straight.buildings[0]!.shot).not.toBeNull();
  });
});

describe('mecánicas pasivas', () => {
  it('cada 3 golpes, uno especial: el doble de daño, lo empuja y lo deja aturdido', () => {
    const world = heroWorld([
      { owner: 1, kind: 'heroe', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'saco', x: 6.1, y: 5.5 },
    ]);
    runHeroes(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    untilHit(world, 2, 2);
    expect(unit(world, 2)!.damage).toBeCloseTo(20);
    const before = unit(world, 2)!.x;
    untilHit(world, 2, 1);
    expect(unit(world, 2)!.damage).toBeCloseTo(40);
    // Hacia el este, alejándose de quien le pega.
    expect(unit(world, 2)!.x - before).toBeCloseTo(1);
    // 2 s aturdido, menos el tick que ya ha pasado.
    expect(unit(world, 2)!.effects).toEqual([{ type: 'stun', ticks: 39, amount: 0 }]);
    expect(unit(world, 1)!.hits).toBe(3);
  });

  it('un empujón no atraviesa lo que no se pisa', () => {
    const world = heroWorld([
      { owner: 1, kind: 'heroe', x: 27.5, y: 5.5 },
      { owner: 2, kind: 'saco', x: 28.1, y: 5.5 },
    ]);
    // Una pared de roca justo al lado.
    world.map.terrain[5] = `${'h'.repeat(29)}r`;
    world.obstacleRevision++;
    unit(world, 1)!.hits = 2;
    runHeroes(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    untilHit(world, 2, 1);
    expect(unit(world, 2)!.x).toBeLessThan(29);
  });

  it('aturdido, ni se mueve ni pega; al pasarse, sigue', () => {
    const world = heroWorld([
      { owner: 1, kind: 'heroe', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'saco', x: 6.1, y: 5.5 },
    ]);
    addEffect(unit(world, 1)!, 'stun', 2);
    runHeroes(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    runHeroes(world, 30);
    expect(unit(world, 2)!.damage).toBe(0);
    runHeroes(world, 30);
    expect(unit(world, 1)!.effects).toEqual([]);
    expect(unit(world, 2)!.damage).toBeGreaterThan(0);
  });

  it('lento, anda más despacio; el estado se gasta solo', () => {
    const world = heroWorld([{ owner: 1, kind: 'heroe', x: 5.5, y: 5.5 }]);
    addEffect(unit(world, 1)!, 'slow', 1, 0.5);
    expect(unitSpeed(world, HEROES, unit(world, 1)!)).toBe(0.5);
    runHeroes(world, 20);
    expect(unitSpeed(world, HEROES, unit(world, 1)!)).toBe(1);
  });

  it('se cura solo con el tiempo y roba vida al pegar', () => {
    const alone = heroWorld([{ owner: 1, kind: 'heroe', x: 5.5, y: 5.5 }]);
    unit(alone, 1)!.damage = 50;
    // Un segundo: 2 de vida.
    runHeroes(alone, 20);
    expect(unit(alone, 1)!.damage).toBeCloseTo(48);
    runHeroes(alone, 600);
    expect(unit(alone, 1)!.damage).toBe(0);

    const world = heroWorld([
      { owner: 1, kind: 'heroe', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'saco', x: 6.1, y: 5.5 },
    ]);
    unit(world, 1)!.damage = 50;
    runHeroes(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    const before = unit(world, 1)!.damage;
    untilHit(world, 2, 1);
    // La mitad de los 10 del golpe, y lo poco que se ha curado mientras tanto.
    expect(unit(world, 1)!.damage).toBeLessThan(before - 5);
    expect(unit(world, 1)!.damage).toBeGreaterThan(before - 7);
  });

  it('el daño en área alcanza a los enemigos de alrededor, no a los suyos ni a los lejanos', () => {
    const world = heroWorld([
      { owner: 1, kind: 'bala', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'saco', x: 9.5, y: 5.5 },
      { owner: 2, kind: 'saco', x: 10.5, y: 5.5 },
      { owner: 2, kind: 'saco', x: 13.5, y: 5.5 },
      { owner: 1, kind: 'saco', x: 9.5, y: 6.5 },
    ]);
    runHeroes(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    untilHit(world, 2, 1);
    expect(unit(world, 2)!.damage).toBeCloseTo(10);
    expect(unit(world, 3)!.damage).toBeCloseTo(5);
    expect(unit(world, 4)!.damage).toBe(0);
    expect(unit(world, 5)!.damage).toBe(0);
  });

  it('con estados a medias, sigue igual tras guardar y cargar', () => {
    const make = () =>
      heroWorld([
        { owner: 1, kind: 'heroe', x: 5.5, y: 5.5 },
        { owner: 2, kind: 'heroe', x: 6.1, y: 5.5 },
      ]);
    const straight = make();
    const saved = make();
    runHeroes(straight, 90);
    runHeroes(saved, 90);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    runHeroes(straight, 200);
    runHeroes(loaded, 200);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});

describe('asedio', () => {
  const tower = (x: number, y: number): Building => ({
    id: 50,
    owner: 2,
    kind: 'torre',
    x,
    y,
    queue: [],
    progress: 0,
    built: true,
    work: 0,
    rally: null,
    damage: 0,
    shot: null,
  });
  const gapBetween = (world: World, a: number, b: number) => {
    const ua = unit(world, a)!;
    const ub = unit(world, b)!;
    const radius = (u: Unit) => RULES.units[u.kind]!.radius;
    return Math.sqrt((ua.x - ub.x) ** 2 + (ua.y - ub.y) ** 2) - radius(ua) - radius(ub);
  };

  it('el ariete no ataca tropas: no las busca, mandado contra una solo va y no contesta', () => {
    const world = newWorld([
      { owner: 1, kind: 'ariete', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'espada', x: 7.5, y: 5.5 },
    ]);
    // La espada le pega; el ariete, quieto, no le contesta.
    run(world, 100);
    expect(unit(world, 1)!.damage).toBeGreaterThan(0);
    expect(unit(world, 1)!.task).toBeNull();
    expect(unit(world, 2)!.damage).toBe(0);
    // Mandado contra ella, solo va hasta ella.
    run(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    expect(unit(world, 1)!.task?.type).not.toBe('attack');
    run(world, 40);
    expect(unit(world, 2)!.damage).toBe(0);
  });

  it('el ariete busca solo los edificios que tiene a la vista y los tira a golpes', () => {
    const world = newWorld(
      [
        { owner: 1, kind: 'ariete', x: 7.5, y: 6.5 },
        // Un aldeano enemigo más cerca: no le hace caso.
        { owner: 2, kind: 'aldeano', x: 6.5, y: 7.5 },
      ],
      [tower(10, 5)],
    );
    run(world, 20);
    expect(unit(world, 1)!.task).toMatchObject({ type: 'attack', target: 50 });
    // 20 de aplastamiento, sin armadura para él: 5 golpes para los 100 de vida.
    run(world, 150);
    expect(world.buildings).toHaveLength(0);
    expect(unit(world, 2)!.damage).toBe(0);
  });

  it('la catapulta no tira a lo que tiene encima: se aparta hasta su alcance mínimo y dispara', () => {
    const world = newWorld([
      { owner: 1, kind: 'honda', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 6.5, y: 5.5 },
    ]);
    run(world, 1, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    let t = 0;
    for (; t < 200 && unit(world, 2)!.damage === 0; t++) run(world, 1);
    expect(unit(world, 2)!.damage).toBeGreaterThan(0);
    // Cuando dispara, lo tiene más allá del alcance mínimo (y dentro del suyo).
    expect(gapBetween(world, 1, 2)).toBeGreaterThanOrEqual(2.5);
    expect(gapBetween(world, 1, 2)).toBeLessThanOrEqual(6);
  });

  it('la catapulta, con uno encima y otro a tiro, tira al de lejos; parada, también', () => {
    const units: UnitSpawn[] = [
      { owner: 1, kind: 'honda', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 6.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 10.5, y: 5.5 },
    ];
    const ordered = newWorld(units);
    run(ordered, 2, [{ type: 'attack', player: 1, units: [1], target: 2 }]);
    expect(unit(ordered, 1)!.task).toMatchObject({ type: 'attack', target: 3 });
    const idle = newWorld(units);
    run(idle, 20);
    expect(unit(idle, 1)!.task).toMatchObject({ type: 'attack', target: 3 });
  });
});
