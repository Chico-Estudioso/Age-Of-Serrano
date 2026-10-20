import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../src/data/catalog';
import { flatMap } from '../src/sim/terrain';
import { createWorld, step } from '../src/sim/world';

const rules = rulesFrom(CATALOG);

/** Uno contra uno en campo abierto, separados `gap` casillas: ¿quién queda en pie? */
function duel(a: string, b: string, gap: number): { winner: string | null; life: number } {
  const world = createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'A', team: 'azul' },
        { id: 2, name: 'B', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: a, x: 10.5, y: 10.5 },
        { owner: 2, kind: b, x: 10.5 + gap, y: 10.5 },
      ],
      fog: false,
    },
    rules,
  );
  // Que empiecen los dos a la vez, como si se encontraran.
  step(world, rules, [
    { type: 'attack', player: 1, units: [1], target: 2 },
    { type: 'attack', player: 2, units: [2], target: 1 },
  ]);
  for (let t = 0; t < 20 * 120 && world.units.length > 1; t++) step(world, rules);
  const survivor = world.units.length === 1 ? world.units[0]! : null;
  const hp = survivor ? (rules.units[survivor.kind]?.hp ?? 1) : 1;
  return {
    winner: survivor?.kind ?? null,
    life: survivor ? (hp - survivor.damage) / hp : 0,
  };
}

describe('contadores con los datos del juego (valores provisionales)', () => {
  it('el lancero gana al jinete', () => {
    expect(duel('lancero', 'jinete', 2).winner).toBe('lancero');
  });

  it('el jinete gana al arquero, y de sobra', () => {
    const { winner, life } = duel('jinete', 'arquero', 6);
    expect(winner).toBe('jinete');
    expect(life).toBeGreaterThan(0.5);
  });

  it('el arquero gana al soldado si dispara desde lejos', () => {
    expect(duel('arquero', 'soldado', 6).winner).toBe('arquero');
  });

  it('el soldado gana al lancero (la infantería de espada es la de todo uso)', () => {
    expect(duel('soldado', 'lancero', 2).winner).toBe('soldado');
  });
});
