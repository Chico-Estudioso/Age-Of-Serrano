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

/**
 * Dos ejércitos de lo mismo que cuestan igual, frente a frente y en marcha el uno hacia
 * el otro: quién queda en pie. Se juega con cada uno en cada lado; si no gana el mismo
 * las dos veces, nadie.
 */
function battle(a: string, b: string, budget = 1200): string | null {
  const race = (kind: string) => CATALOG.units[kind]?.race ?? 'sergones';
  const count = (kind: string) => {
    const each = Object.values(CATALOG.units[kind]?.cost ?? {}).reduce((sum, n) => sum + n, 0);
    return Math.max(1, Math.round(budget / each));
  };
  const winner = (left: string, right: string): string | null => {
    const side = (owner: number, kind: string, x: number, back: number) =>
      Array.from({ length: count(kind) }, (_, k) => ({
        owner,
        kind,
        x: x + back * 0.9 * Math.floor(k / 8),
        y: 16.5 + 0.9 * (k % 8),
      }));
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(42, 40),
        players: [
          { id: 1, name: 'A', team: 'azul', race: race(left) },
          { id: 2, name: 'B', team: 'rojo', race: race(right) },
        ],
        units: [...side(1, left, 15.5, -1), ...side(2, right, 26.5, 1)],
        fog: false,
      },
      rules,
    );
    const of = (player: number) => world.units.filter((u) => u.owner === player).map((u) => u.id);
    const march = (x1: number, x2: number) =>
      step(world, rules, [
        { type: 'attackMove', player: 1, units: of(1), x: x1, y: 19.5 },
        { type: 'attackMove', player: 2, units: of(2), x: x2, y: 19.5 },
      ]);
    march(26.5, 15.5);
    for (let t = 1; t < 20 * 120 && of(1).length && of(2).length; t++) {
      // Los que se quedan sin nadie a la vista vuelven al centro.
      if (t % 200 === 0) march(21, 21);
      else step(world, rules);
    }
    return of(2).length === 0 ? left : of(1).length === 0 ? right : null;
  };
  const first = winner(a, b);
  return first === winner(b, a) ? first : null;
}

describe('las tropas por era, a igual coste: cada una tiene lo suyo y quien le gane', () => {
  it.each([
    // Qué tropa, a quién gana y quién le gana.
    ['escudero', 'pistolero', 'can'],
    ['bombardero', 'can', 'ocno'],
    ['rompehuesos', 'soldado', 'lancero'],
    ['flagelante', 'punta-asteroidal', 'orbital'],
    ['portador-de-brasas', 'soldado', 'pistolero'],
    ['tripode', 'soldado', 'jinete'],
  ])('%s gana a %s y pierde contra %s', (troop, beats, losesTo) => {
    expect(battle(troop, beats)).toBe(troop);
    expect(battle(troop, losesTo)).toBe(losesTo);
  });
});
