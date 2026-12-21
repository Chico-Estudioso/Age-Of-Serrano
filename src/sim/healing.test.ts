import { describe, expect, it } from 'vitest';
import { SIM_TICKS_PER_SECOND } from './constants';
import { canHeal, HEAL_COOLDOWN } from './healing';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { addEffect } from './status';
import { flatMap } from './terrain';
import { createWorld, step, type Unit, type UnitSpawn, type World } from './world';

const RULES: Rules = {
  units: {
    sanador: {
      id: 'sanador',
      speed: 1,
      sight: 6,
      radius: 0.3,
      domain: 'land',
      hp: 35,
      classes: ['infanteria'],
      heal: { amount: 3, reload: 1.5, range: 3 },
    },
    espada: {
      id: 'espada',
      speed: 1,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      hp: 50,
      classes: ['infanteria'],
      attack: { damage: { corte: 10 }, range: 0.25, reload: 1 },
    },
    ariete: {
      id: 'ariete',
      speed: 0.5,
      sight: 4,
      radius: 0.5,
      domain: 'land',
      hp: 200,
      classes: ['asedio'],
    },
    barca: { id: 'barca', speed: 1, sight: 4, radius: 0.5, domain: 'water', hp: 80 },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
};

const RELOAD_TICKS = 1.5 * SIM_TICKS_PER_SECOND;

function newWorld(units: UnitSpawn[], allies = false): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
        { id: 3, name: 'Amigo', team: 'verde', ...(allies ? { side: 1 } : {}) },
      ],
      units,
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number): void {
  for (let t = 0; t < ticks; t++) step(world, RULES);
}

const byKind = (world: World, owner: number, kind: string): Unit =>
  world.units.find((u) => u.owner === owner && u.kind === kind)!;

describe('sanadores', () => {
  it('cura 3 de vida cada segundo y medio al herido que tiene al lado, sin pasarse de la vida máxima', () => {
    const world = newWorld([
      { owner: 1, kind: 'sanador', x: 10.5, y: 10.5 },
      { owner: 1, kind: 'espada', x: 12.5, y: 10.5 },
    ]);
    const espada = byKind(world, 1, 'espada');
    espada.damage = 10;
    run(world, 1);
    expect(espada.damage).toBe(7);
    // La recarga ya ha bajado un tick al final de este.
    expect(byKind(world, 1, 'sanador').cooldowns[HEAL_COOLDOWN]).toBe(RELOAD_TICKS - 1);
    run(world, RELOAD_TICKS - 1);
    expect(espada.damage).toBe(7);
    run(world, 1);
    expect(espada.damage).toBe(4);
    run(world, RELOAD_TICKS * 3);
    expect(espada.damage).toBe(0);
  });

  it('cura primero al más herido de los que tiene a su alcance', () => {
    const world = newWorld([
      { owner: 1, kind: 'sanador', x: 10.5, y: 10.5 },
      { owner: 1, kind: 'espada', x: 12.5, y: 10.5 },
      { owner: 1, kind: 'espada', x: 8.5, y: 10.5 },
    ]);
    const [, poco, mucho] = world.units;
    poco!.damage = 5;
    mucho!.damage = 20;
    run(world, 1);
    expect(mucho!.damage).toBe(17);
    expect(poco!.damage).toBe(5);
  });

  it('cura a sus aliados, pero ni a sí mismo, ni al enemigo, ni al asedio, ni a los barcos', () => {
    const world = newWorld(
      [
        { owner: 1, kind: 'sanador', x: 10.5, y: 10.5 },
        { owner: 2, kind: 'espada', x: 12.5, y: 10.5 },
        { owner: 1, kind: 'ariete', x: 10.5, y: 12.5 },
        { owner: 3, kind: 'espada', x: 10.5, y: 8.5 },
      ],
      true,
    );
    const [sanador, enemigo, ariete, aliado] = world.units;
    for (const u of world.units) u.damage = 10;
    // Un barco no se puede poner en un mapa sin agua: basta con preguntar si lo curaría.
    const barca: Unit = { ...ariete!, id: 99, kind: 'barca', x: 8.5, y: 10.5 };
    expect(canHeal(world, RULES, sanador!, sanador!)).toBe(false);
    expect(canHeal(world, RULES, sanador!, enemigo!)).toBe(false);
    expect(canHeal(world, RULES, sanador!, ariete!)).toBe(false);
    expect(canHeal(world, RULES, sanador!, barca)).toBe(false);
    expect(canHeal(world, RULES, sanador!, aliado!)).toBe(true);
    run(world, 1);
    expect(aliado!.damage).toBe(7);
    expect([sanador, enemigo, ariete].map((u) => u!.damage)).toEqual([10, 10, 10]);
  });

  it('a los de otro bando no los cura', () => {
    const world = newWorld([
      { owner: 1, kind: 'sanador', x: 10.5, y: 10.5 },
      { owner: 3, kind: 'espada', x: 12.5, y: 10.5 },
    ]);
    const otro = byKind(world, 3, 'espada');
    otro.damage = 10;
    run(world, 1);
    expect(otro.damage).toBe(10);
  });

  it('parado, va hasta el herido más cercano que ve y lo cura', () => {
    const world = newWorld([
      { owner: 1, kind: 'sanador', x: 10.5, y: 10.5 },
      { owner: 1, kind: 'espada', x: 15.5, y: 10.5 },
    ]);
    const sanador = byKind(world, 1, 'sanador');
    const espada = byKind(world, 1, 'espada');
    espada.damage = 10;
    run(world, 5 * SIM_TICKS_PER_SECOND);
    expect(sanador.x).toBeGreaterThan(11.5);
    expect(espada.damage).toBeLessThan(10);
  });

  it('al herido que no ve no va a buscarlo', () => {
    const world = newWorld([
      { owner: 1, kind: 'sanador', x: 5.5, y: 10.5 },
      { owner: 1, kind: 'espada', x: 20.5, y: 10.5 },
    ]);
    byKind(world, 1, 'espada').damage = 10;
    run(world, 3 * SIM_TICKS_PER_SECOND);
    expect(byKind(world, 1, 'sanador').x).toBe(5.5);
  });

  it('aturdido no cura', () => {
    const world = newWorld([
      { owner: 1, kind: 'sanador', x: 10.5, y: 10.5 },
      { owner: 1, kind: 'espada', x: 12.5, y: 10.5 },
    ]);
    const espada = byKind(world, 1, 'espada');
    espada.damage = 10;
    addEffect(byKind(world, 1, 'sanador'), 'stun', 2);
    run(world, SIM_TICKS_PER_SECOND);
    expect(espada.damage).toBe(10);
    run(world, 2 * SIM_TICKS_PER_SECOND);
    expect(espada.damage).toBeLessThan(10);
  });

  it('la recarga se guarda y se recupera con la partida', () => {
    const world = newWorld([
      { owner: 1, kind: 'sanador', x: 10.5, y: 10.5 },
      { owner: 1, kind: 'espada', x: 12.5, y: 10.5 },
    ]);
    byKind(world, 1, 'espada').damage = 20;
    run(world, 7);
    const copy = restoreWorld(serializeWorld(world));
    run(world, 40);
    run(copy, 40);
    expect(hashWorld(copy)).toBe(hashWorld(world));
    expect(byKind(copy, 1, 'espada').damage).toBe(byKind(world, 1, 'espada').damage);
  });
});
