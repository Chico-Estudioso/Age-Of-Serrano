import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { CATALOG, rulesFrom } from '../../src/data/catalog';
import { generateMap } from '../../src/data/map-generator';
import valle from '../../src/data/maps/valle.json';
import type { Difficulty } from '../../src/sim/ai';
import { catalogSizes } from '../../src/game/skirmish';
import { type MatchResult, type MatchSetup, playMatch } from './match';
import { balanceReport, type MatchGroup } from './report';
import { TURNS, turnedMap } from './turned';

/**
 * Simulaciones de equilibrio: partidas IA contra IA sin pantalla. Se lanzan con
 * `npm run balance` (no van con `npm test`: tardan unos minutos) y escriben el
 * informe en docs/balance/informe.md. `BALANCE_GAMES` cambia cuántas partidas
 * de cada grupo (por defecto 6) y `BALANCE_MINUTES` cuánto dura cada una como
 * mucho (por defecto 60). Las partidas entre razas son `BALANCE_RACE_GAMES` por
 * pareja (por defecto 6, la mitad con cada raza en cada lado). Con `BALANCE_ONLY`,
 * solo los grupos cuyo título lo contenga (por ejemplo, `BALANCE_ONLY=Razas`).
 */
const rules = rulesFrom(CATALOG);
const GAMES = Number(process.env.BALANCE_GAMES ?? 6);
const MINUTES = Number(process.env.BALANCE_MINUTES ?? 60);
const OUT = process.env.BALANCE_OUT ?? 'docs/balance/informe.md';
const RACE_GAMES = Number(process.env.BALANCE_RACE_GAMES ?? 6);
const ONLY = process.env.BALANCE_ONLY ?? '';

const names: Record<string, string> = Object.fromEntries([
  ...Object.values(CATALOG.units).map((u) => [u.id, u.name]),
  ...CATALOG.ages.map((a) => [a.id, a.name]),
  ...CATALOG.resources.map((r) => [r.id, r.name]),
  ...CATALOG.races.map((r) => [r.id, r.name]),
]);

function randomMap(size: number, seed: number): unknown {
  return generateMap(
    { size, seed, name: `Aleatorio ${size} (semilla ${seed})` },
    catalogSizes(CATALOG),
  );
}

/** Partidas de una dificultad contra otra, la mitad con cada una en cada lado. */
function versus(a: Difficulty, b: Difficulty, count: number): MatchSetup[] {
  return Array.from({ length: count }, (_, k) => {
    const swap = k % 2 === 1;
    const one = swap ? b : a;
    const two = swap ? a : b;
    return {
      label: `Valle, ${one} contra ${two} (semilla ${k + 1})`,
      map: valle,
      ai: { 1: one, 2: two },
      seed: k + 1,
      maxMinutes: MINUTES,
    };
  });
}

/**
 * Cada pareja de razas en Valle, normal contra normal. Cada semilla se juega dos veces, con
 * las razas cambiadas de lado, y cada semilla en un giro del mapa (`turnedMap`).
 */
function racePairs(count: number): MatchSetup[] {
  const maps = Array.from({ length: TURNS }, (_, turn) => turnedMap(valle, rules, turn));
  const ids = CATALOG.races.map((r) => r.id);
  const pairs = ids.flatMap((a, k) => ids.slice(k + 1).map((b): [string, string] => [a, b]));
  return pairs.flatMap(([a, b]) =>
    Array.from({ length: count }, (_, k) => {
      const swap = k % 2 === 1;
      const one = swap ? b : a;
      const two = swap ? a : b;
      const seed = Math.floor(k / 2) + 1;
      const turn = (seed - 1) % TURNS;
      return {
        label: `Valle${turn ? ` girado (${turn})` : ''}, ${names[one]} contra ${names[two]} (semilla ${seed})`,
        map: maps[turn],
        ai: { 1: 'normal', 2: 'normal' },
        races: { 1: one, 2: two },
        seed,
        maxMinutes: MINUTES,
      };
    }),
  );
}

const GROUPS: { title: string; setups: MatchSetup[] }[] = [
  {
    title: 'Espejo normal en Valle',
    setups: Array.from({ length: GAMES }, (_, k) => ({
      label: `Valle, normal contra normal (semilla ${k + 1})`,
      map: valle,
      ai: { 1: 'normal', 2: 'normal' },
      seed: k + 1,
      maxMinutes: MINUTES,
    })),
  },
  {
    title: 'Espejo normal en mapas aleatorios',
    setups: Array.from({ length: GAMES }, (_, k) => {
      const size = k % 2 === 0 ? 96 : 64;
      return {
        label: `Aleatorio ${size} (semilla ${k + 1}), normal contra normal`,
        map: randomMap(size, k + 1),
        ai: { 1: 'normal', 2: 'normal' },
        seed: k + 1,
        maxMinutes: MINUTES,
      };
    }),
  },
  { title: 'Difícil contra normal', setups: versus('dificil', 'normal', GAMES) },
  { title: 'Normal contra fácil', setups: versus('normal', 'facil', GAMES) },
  {
    title: 'Difícil contra fácil',
    setups: versus('dificil', 'facil', Math.max(2, GAMES / 2)),
  },
  { title: 'Razas en Valle (normal contra normal)', setups: racePairs(RACE_GAMES) },
];

it(
  'partidas IA contra IA para el informe de equilibrio',
  () => {
    const chosen = GROUPS.filter((group) => group.title.includes(ONLY));
    const groups: MatchGroup[] = chosen.map((group) => {
      const results: MatchResult[] = group.setups.map((setup) => {
        const started = performance.now();
        const result = playMatch(setup, rules);
        const seconds = ((performance.now() - started) / 1000).toFixed(1);
        console.log(
          `${setup.label}: ${result.winner === null ? 'sin ganador' : `gana ${result.winner}`} en ${result.minutes} min (${seconds} s)`,
        );
        return result;
      });
      return { title: group.title, results };
    });
    writeFileSync(OUT, balanceReport(groups, names));
    console.log(`Informe en ${OUT}`);
  },
  60 * 60 * 1000,
);
