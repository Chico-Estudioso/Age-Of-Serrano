import { describe, expect, it } from 'vitest';
import { SIM_TICKS_PER_SECOND } from './constants';
import { EXPLORED, HIDDEN, isVisibleTo, VISIBLE, visibilityAt } from './fog';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { flatMap } from './terrain';
import { createWorld, step, type World } from './world';

const RULES: Rules = {
  units: { explorador: { id: 'explorador', speed: 2, sight: 3, radius: 0.3, domain: 'land' } },
  terrains: { h: { id: 'hierba', land: true, water: false } },
};

function newWorld(fog = true): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: 'explorador', x: 5.5, y: 5.5 },
        { owner: 2, kind: 'explorador', x: 25.5, y: 25.5 },
      ],
      fog,
    },
    RULES,
  );
}

describe('niebla de guerra', () => {
  it('cada jugador ve un círculo alrededor de sus unidades desde el principio', () => {
    const world = newWorld();
    expect(visibilityAt(world, 1, 5, 5)).toBe(VISIBLE);
    expect(visibilityAt(world, 1, 8, 5)).toBe(VISIBLE);
    expect(visibilityAt(world, 1, 9, 5)).toBe(HIDDEN);
    expect(visibilityAt(world, 1, 25, 25)).toBe(HIDDEN);
    expect(visibilityAt(world, 2, 25, 25)).toBe(VISIBLE);
  });

  it('al moverse, lo que deja atrás queda explorado', () => {
    const world = newWorld();
    step(world, RULES, [{ type: 'move', player: 1, units: [1], x: 15.5, y: 5.5 }]);
    for (let k = 0; k < SIM_TICKS_PER_SECOND * 6; k++) step(world, RULES);
    expect(visibilityAt(world, 1, 3, 5)).toBe(EXPLORED);
    expect(visibilityAt(world, 1, 15, 5)).toBe(VISIBLE);
    expect(visibilityAt(world, 1, 10, 15)).toBe(HIDDEN);
  });

  it('el rival no ve a mis unidades si no están en su visión', () => {
    const world = newWorld();
    const mine = world.units[0]!;
    expect(isVisibleTo(world, 2, mine.x, mine.y)).toBe(false);
    expect(isVisibleTo(world, 1, mine.x, mine.y)).toBe(true);
  });

  it('fuera del mapa todo está oculto', () => {
    expect(visibilityAt(newWorld(), 1, -1, 5)).toBe(HIDDEN);
    expect(visibilityAt(newWorld(), 1, 5, 30)).toBe(HIDDEN);
  });

  it('sin niebla todo es visible', () => {
    const world = newWorld(false);
    expect(world.fog).toBeNull();
    expect(visibilityAt(world, 1, 25, 25)).toBe(VISIBLE);
  });

  it('la niebla se guarda y se recupera con la partida', () => {
    const world = newWorld();
    step(world, RULES, [{ type: 'move', player: 1, units: [1], x: 20.5, y: 10.5 }]);
    for (let k = 0; k < 40; k++) step(world, RULES);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(world))));
    for (let k = 0; k < 40; k++) {
      step(world, RULES);
      step(loaded, RULES);
    }
    expect(hashWorld(loaded)).toBe(hashWorld(world));
    expect(visibilityAt(loaded, 1, 3, 5)).toBe(EXPLORED);
  });
});
