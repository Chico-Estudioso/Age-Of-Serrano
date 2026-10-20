import { describe, expect, it } from 'vitest';
import { isDefeated, outcomeFor } from './outcome';
import type { Rules } from './rules';
import { flatMap } from './terrain';
import { createWorld, type World } from './world';

const RULES: Rules = {
  units: {
    soldado: { id: 'soldado', speed: 1, sight: 4, radius: 0.3, domain: 'land', hp: 50 },
    cabra: { id: 'cabra', speed: 1, sight: 2, radius: 0.25, domain: 'land', population: 0 },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  buildings: {
    casa: { id: 'casa', size: [2, 2], sight: 2, population: 5, dropSite: [], hp: 100 },
  },
};

function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(20, 20),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [{ owner: 2, kind: 'casa', x: 10, y: 10 }],
      units: [
        { owner: 1, kind: 'soldado', x: 2.5, y: 2.5 },
        { owner: 2, kind: 'cabra', x: 15.5, y: 15.5 },
      ],
      fog: false,
    },
    RULES,
  );
}

describe('victoria y derrota', () => {
  it('se sigue jugando mientras a los dos les quede algo', () => {
    const world = newWorld();
    expect(isDefeated(world, RULES, 2)).toBe(false);
    expect(outcomeFor(world, RULES, 1)).toBeNull();
  });

  it('sin edificios ni unidades que se puedan atacar se pierde (el ganado no cuenta)', () => {
    const world = newWorld();
    world.buildings = [];
    expect(isDefeated(world, RULES, 2)).toBe(true);
    expect(outcomeFor(world, RULES, 1)).toBe('victoria');
    expect(outcomeFor(world, RULES, 2)).toBe('derrota');
  });

  it('quien se queda sin nada pierde aunque el otro también esté tocado', () => {
    const world = newWorld();
    world.units = world.units.filter((u) => u.owner !== 1);
    expect(outcomeFor(world, RULES, 1)).toBe('derrota');
    expect(outcomeFor(world, RULES, 2)).toBe('victoria');
  });
});
