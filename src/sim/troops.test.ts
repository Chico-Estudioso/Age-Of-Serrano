import { describe, expect, it } from 'vitest';
import { BURN_EVERY, lightFire } from './fires';
import type { Rules, UnitRules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { addEffect, rageFactor, speedFactor } from './status';
import { flatMap } from './terrain';
import { createWorld, step, type Unit, type UnitSpawn, type World } from './world';

const troop = (id: string, extra: Partial<UnitRules> = {}): UnitRules => ({
  id,
  speed: 1,
  sight: 8,
  radius: 0.3,
  domain: 'land',
  hp: 100,
  ...extra,
});
const sword = { damage: { corte: 10 }, range: 0.3, reload: 1 };

/** Una tropa por mecánica, y un poste que ni pega ni se mueve. */
const RULES: Rules = {
  units: {
    poste: troop('poste'),
    soldado: troop('soldado', { attack: sword }),
    aldeano: troop('aldeano', { gatherer: { capacity: 10, rates: {} } }),
    barco: troop('barco', { domain: 'water' }),
    aullador: troop('aullador', { aura: { radius: 3, attack: 1.2, speed: 1.1 } }),
    jefe: troop('jefe', { aura: { radius: 3, attack: 1.4 } }),
    dron: troop('dron', { aura: { radius: 3, shield: 8 } }),
    flagelante: troop('flagelante', {
      attack: { ...sword, desperation: 1 },
      lastBreath: { radius: 3, heal: 15 },
    }),
    brasas: troop('brasas', {
      attack: { ...sword, fire: { radius: 1, seconds: 3, damage: 6 } },
    }),
    tripode: troop('tripode', {
      attack: {
        damage: { perforacion: 20 },
        range: 5,
        reload: 1,
        pierce: { length: 7, width: 0.6, fraction: 0.5 },
      },
    }),
    rompehuesos: troop('rompehuesos', {
      attack: {
        ...sword,
        splash: { radius: 1.5, fraction: 0.5 },
        strike: { every: 1, push: 1 },
      },
    }),
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  races: [
    { id: 'sergones', traits: [] },
    {
      id: 'sevix',
      traits: [{ effects: [{ type: 'shield', fraction: 0.2, delay: 10, recharge: 8 }] }],
    },
  ],
};

function battle(units: UnitSpawn[], race = 'sergones'): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'Jugador', team: 'azul', race },
        { id: 2, name: 'Rival', team: 'rojo' },
        { id: 3, name: 'Aliado', team: 'verde', side: 1 },
      ],
      units,
      fog: false,
    },
    RULES,
  );
}

const at = (owner: number, kind: string, x: number, y = 10): UnitSpawn => ({ owner, kind, x, y });
const run = (world: World, ticks: number) => {
  for (let t = 0; t < ticks; t++) step(world, RULES);
};
const of = (world: World, kind: string, owner = 1): Unit =>
  world.units.find((u) => u.kind === kind && u.owner === owner)!;

describe('auras', () => {
  it('dan golpe y velocidad a los de su bando que tienen cerca, y a nadie más', () => {
    const world = battle([
      at(1, 'aullador', 10),
      at(1, 'soldado', 12),
      at(3, 'soldado', 10, 12),
      at(1, 'poste', 20),
      at(1, 'aldeano', 8),
    ]);
    run(world, 1);
    expect(rageFactor(of(world, 'soldado'))).toBe(1.2);
    expect(speedFactor(of(world, 'soldado'))).toBe(1.1);
    expect(rageFactor(of(world, 'soldado', 3))).toBe(1.2);
    // Lejos, los aldeanos y quien la tiene, nada.
    for (const kind of ['poste', 'aldeano', 'aullador']) {
      expect(rageFactor(of(world, kind)), kind).toBe(1);
    }
  });

  it('no llegan a los enemigos', () => {
    const world = battle([at(1, 'aullador', 10), at(2, 'poste', 11)]);
    run(world, 1);
    expect(rageFactor(of(world, 'poste', 2))).toBe(1);
  });

  it('no se suman: vale la mayor', () => {
    const world = battle([
      at(1, 'aullador', 10),
      at(1, 'aullador', 11),
      at(1, 'jefe', 10, 11),
      at(1, 'poste', 11, 11),
    ]);
    run(world, 30);
    expect(rageFactor(of(world, 'poste'))).toBe(1.4);
  });

  it('se van al alejarse o al morir quien la da, y no salen si está aturdido', () => {
    const world = battle([at(1, 'aullador', 10), at(1, 'poste', 11)]);
    run(world, 15);
    expect(rageFactor(of(world, 'poste'))).toBe(1.2);
    of(world, 'poste').x = 25;
    run(world, 25);
    expect(rageFactor(of(world, 'poste'))).toBe(1);
    const stunned = battle([at(1, 'aullador', 10), at(1, 'poste', 11)]);
    addEffect(of(stunned, 'aullador'), 'stun', 2);
    run(stunned, 20);
    expect(rageFactor(of(stunned, 'poste'))).toBe(1);
  });

  it('la de escudos los recarga aunque les acaben de pegar, y solo a quien tiene', () => {
    const world = battle([at(1, 'dron', 10), at(1, 'poste', 11)], 'sevix');
    const post = of(world, 'poste');
    post.shieldLost = 20;
    post.hurtAt = world.tick;
    run(world, 21);
    // 8 por segundo: en un segundo, 8 (y la vuelta del primer tick).
    expect(post.shieldLost).toBeCloseTo(8);
    const none = battle([at(1, 'dron', 10), at(1, 'poste', 11)]);
    of(none, 'poste').shieldLost = 20;
    run(none, 21);
    expect(of(none, 'poste').shieldLost).toBe(20);
  });

  it('dos que recargan escudos no van el doble de deprisa', () => {
    const world = battle([at(1, 'dron', 10), at(1, 'dron', 12), at(1, 'poste', 11)], 'sevix');
    of(world, 'poste').shieldLost = 20;
    of(world, 'poste').hurtAt = 0;
    run(world, 1);
    expect(of(world, 'poste').shieldLost).toBeCloseTo(16);
  });

  it('parado y sin nadie que recargar cerca, el Dron va hasta el escudo gastado que ve', () => {
    const world = battle([at(1, 'dron', 5), at(1, 'poste', 12)], 'sevix');
    of(world, 'poste').shieldLost = 20;
    of(world, 'poste').hurtAt = 1000;
    run(world, 200);
    expect(of(world, 'dron').x).toBeGreaterThan(8);
    expect(of(world, 'poste').shieldLost).toBe(0);
  });
});

describe('desesperación y último aliento', () => {
  const firstBlow = (damage: number) => {
    const world = battle([at(1, 'flagelante', 10), at(2, 'poste', 10.8)]);
    of(world, 'flagelante').damage = damage;
    const post = of(world, 'poste', 2);
    for (let t = 0; t < 60 && post.damage === 0; t++) step(world, RULES);
    return post.damage;
  };

  it('pega más cuanta menos vida le queda', () => {
    expect(firstBlow(0)).toBeCloseTo(10);
    expect(firstBlow(50)).toBeCloseTo(15);
    expect(firstBlow(99)).toBeCloseTo(19.9);
  });

  it('al morir, cura a los suyos y a sus aliados de alrededor', () => {
    const world = battle([
      at(1, 'flagelante', 10),
      at(1, 'poste', 12),
      at(3, 'poste', 10, 12),
      at(2, 'soldado', 10.7),
      at(1, 'soldado', 20),
    ]);
    for (const u of world.units) u.damage = 40;
    of(world, 'flagelante').damage = 99;
    run(world, 40);
    expect(world.units.some((u) => u.kind === 'flagelante')).toBe(false);
    expect(of(world, 'poste').damage).toBe(25);
    expect(of(world, 'poste', 3).damage).toBe(25);
    expect(of(world, 'soldado').damage).toBe(40);
  });
});

describe('fuego en el suelo', () => {
  const FIRE = { radius: 1, seconds: 2, damage: 6 };

  it('quema a los enemigos que están encima, y se apaga', () => {
    const world = battle([
      at(1, 'poste', 10),
      at(2, 'poste', 10.5),
      at(2, 'aldeano', 14),
      at(2, 'poste', 9.6),
    ]);
    const boat = world.units[3]!;
    boat.kind = 'barco';
    lightFire(world, 1, { x: 10, y: 10 }, FIRE);
    run(world, 60);
    // 6 por segundo durante 2 segundos; ni a los suyos, ni lejos, ni a los barcos.
    expect(of(world, 'poste', 2).damage).toBeCloseTo(12);
    expect(of(world, 'poste').damage).toBe(0);
    expect(of(world, 'aldeano', 2).damage).toBe(0);
    expect(boat.damage).toBe(0);
    expect(world.fires).toEqual([]);
  });

  it('dos fuegos no se suman, y en el mismo sitio se aviva el que había', () => {
    const world = battle([at(2, 'poste', 10)]);
    lightFire(world, 1, { x: 10, y: 10 }, FIRE);
    lightFire(world, 1, { x: 10.2, y: 10 }, FIRE);
    expect(world.fires).toHaveLength(1);
    lightFire(world, 1, { x: 10.8, y: 10 }, FIRE);
    expect(world.fires).toHaveLength(2);
    run(world, BURN_EVERY);
    expect(of(world, 'poste', 2).damage).toBeCloseTo(3);
  });

  it('lo deja quien golpea, y puede matar', () => {
    const world = battle([at(1, 'brasas', 10), at(2, 'poste', 10.8)]);
    const post = of(world, 'poste', 2);
    for (let t = 0; t < 60 && world.fires.length === 0; t++) step(world, RULES);
    expect(world.fires).toHaveLength(1);
    expect(post.damage).toBeGreaterThanOrEqual(10);
    world.units = world.units.filter((u) => u.owner === 2);
    post.damage = 99;
    run(world, BURN_EVERY);
    expect(world.units).toEqual([]);
  });

  it('se guarda con la partida', () => {
    const world = battle([at(2, 'poste', 10)]);
    lightFire(world, 1, { x: 10, y: 10 }, FIRE);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(world))));
    run(world, 30);
    run(loaded, 30);
    expect(hashWorld(loaded)).toBe(hashWorld(world));
    expect(of(loaded, 'poste', 2).damage).toBeGreaterThan(0);
  });
});

describe('disparo que atraviesa', () => {
  it('se lo llevan los enemigos que pille en línea recta, hasta donde llega', () => {
    const world = battle([
      at(1, 'tripode', 10),
      at(2, 'poste', 13),
      at(2, 'poste', 15),
      at(2, 'poste', 14, 11.5),
      at(2, 'poste', 18),
      at(2, 'poste', 6),
      at(1, 'poste', 12),
    ]);
    const hurt = () => world.units.map((u) => u.damage);
    for (let t = 0; t < 60 && hurt().every((d) => d === 0); t++) step(world, RULES);
    // El primero, entero; el de detrás, la mitad; a un lado, lejos, a la espalda o suyo, nada.
    expect(hurt()).toEqual([0, 20, 10, 0, 0, 0, 0]);
  });
});

describe('embestida', () => {
  it('el golpe especial de un golpe en área también empuja a los de alrededor', () => {
    const world = battle([
      at(1, 'rompehuesos', 10),
      at(2, 'poste', 10.8),
      at(2, 'poste', 11.2, 10.9),
      at(2, 'poste', 14),
    ]);
    const [, first, second, far] = world.units as [Unit, Unit, Unit, Unit];
    for (let t = 0; t < 60 && first.damage === 0; t++) step(world, RULES);
    expect(first.damage).toBe(10);
    expect(second.damage).toBe(5);
    expect(first.x).toBeGreaterThan(11.6);
    expect(second.x).toBeGreaterThan(11.8);
    expect(far.x).toBe(14);
  });
});
