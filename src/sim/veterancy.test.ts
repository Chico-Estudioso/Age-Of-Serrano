import { describe, expect, it } from 'vitest';
import { unitMaxHp } from './combat';
import type { Rules } from './rules';
import { restoreWorld, serializeWorld, type WorldSnapshot } from './snapshot';
import { attackMultiplier } from './techs';
import { flatMap } from './terrain';
import { veteranAttackFactor, veteranHpFactor, veteranRank } from './veterancy';
import { createWorld, step, type UnitSpawn, type World } from './world';

const RULES: Rules = {
  units: {
    espada: {
      id: 'espada',
      speed: 1,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      hp: 100,
      attack: { damage: { corte: 10 }, range: 0.25, reload: 1 },
    },
    aldeano: {
      id: 'aldeano',
      speed: 1,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      hp: 20,
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false, buildable: true } },
  veterancy: { kills: [3, 7, 12], hp: 0.1, attack: 0.1 },
};

function newWorld(units: UnitSpawn[]): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(20, 20),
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

describe('veteranía', () => {
  it('el rango sube al pasar cada umbral de bajas, hasta el último', () => {
    const ranks = [0, 2, 3, 6, 7, 11, 12, 40].map((kills) => veteranRank(RULES, { kills }));
    expect(ranks).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(veteranRank({ ...RULES, veterancy: undefined }, { kills: 50 })).toBe(0);
  });

  it('cada rango da un 10 % más de vida y de ataque', () => {
    expect(veteranHpFactor(RULES, { kills: 0 })).toBe(1);
    expect(veteranHpFactor(RULES, { kills: 7 })).toBeCloseTo(1.2);
    expect(veteranAttackFactor(RULES, { kills: 12 })).toBeCloseTo(1.3);
    const world = newWorld([{ owner: 1, kind: 'espada', x: 5.5, y: 5.5 }]);
    const veteran = world.units[0]!;
    veteran.kills = 3;
    expect(unitMaxHp(RULES, veteran)).toBeCloseTo(110);
    expect(attackMultiplier(world, RULES, veteran)).toBeCloseTo(1.1);
  });

  it('quien da el golpe que mata se apunta la baja; un golpe a un muerto no cuenta', () => {
    const world = newWorld([
      { owner: 1, kind: 'espada', x: 5.5, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 5.9, y: 5.5 },
      { owner: 2, kind: 'aldeano', x: 5.5, y: 5.9 },
    ]);
    const swordsman = world.units[0]!;
    step(world, RULES, [{ type: 'attack', player: 1, units: [swordsman.id], target: 2 }]);
    for (let t = 0; t < 20 * 20; t++) step(world, RULES);
    // Mata al primero y, solo, sigue con el de al lado.
    expect(world.units.filter((u) => u.kind === 'aldeano')).toHaveLength(0);
    expect(swordsman.kills).toBe(2);
  });

  it('las bajas se guardan con la partida y las de antes empiezan en 0', () => {
    const world = newWorld([{ owner: 1, kind: 'espada', x: 5.5, y: 5.5 }]);
    world.units[0]!.kills = 5;
    const snapshot = serializeWorld(world);
    expect(
      restoreWorld(JSON.parse(JSON.stringify(snapshot)) as WorldSnapshot).units[0]!.kills,
    ).toBe(5);
    const old = JSON.parse(JSON.stringify(snapshot)) as WorldSnapshot;
    old.version = 22;
    delete (old.world.units[0] as unknown as Record<string, unknown>).kills;
    expect(restoreWorld(old).units[0]!.kills).toBe(0);
  });
});
