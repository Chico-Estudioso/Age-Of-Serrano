import type { Difficulty } from '../../src/sim/ai';
import type { MatchResult, PlayerStats } from './match';

/** Un grupo de partidas del mismo tipo (espejo en Valle, difícil contra normal…). */
export interface MatchGroup {
  title: string;
  results: readonly MatchResult[];
}

const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  facil: 'fácil',
  normal: 'normal',
  dificil: 'difícil',
};

/** Informe en Markdown de las partidas: resumen por grupo, unidades, edades y cada partida. */
export function balanceReport(
  groups: readonly MatchGroup[],
  names: Record<string, string>,
): string {
  const all = groups.flatMap((g) => g.results);
  const out: string[] = [
    '# Informe de equilibrio (IA contra IA)',
    '',
    'Generado por `npm run balance` (`tools/balance/`): no editar a mano. Las conclusiones y los cambios están en `docs/BALANCE.md`.',
    '',
    '## Resumen',
    '',
    '| Grupo | Partidas | Gana el jugador 1 | Gana el jugador 2 | Sin ganador | Duración media (min) |',
    '|---|---|---|---|---|---|',
  ];
  for (const g of groups) {
    const wins = (id: number | null) => g.results.filter((r) => r.winner === id).length;
    out.push(
      `| ${g.title} | ${g.results.length} | ${wins(1)} | ${wins(2)} | ${wins(null)} | ${fmt(mean(g.results.map((r) => r.minutes)))} |`,
    );
  }

  out.push('', '## Por dificultad', '');
  out.push(
    'Victorias de cada dificultad contra cada otra (las partidas sin ganador no cuentan).',
    '',
  );
  out.push('| Dificultad | Contra | Partidas | Victorias | Derrotas |', '|---|---|---|---|---|');
  const pairs = new Map<string, { games: number; wins: number; losses: number }>();
  for (const r of all) {
    const [a, b] = Object.entries(r.players);
    if (!a || !b) continue;
    for (const [me, them] of [
      [a, b],
      [b, a],
    ] as const) {
      const key = `${me[1].difficulty}|${them[1].difficulty}`;
      if (me[1].difficulty === them[1].difficulty) continue;
      const row = pairs.get(key) ?? { games: 0, wins: 0, losses: 0 };
      row.games++;
      if (r.winner === Number(me[0])) row.wins++;
      if (r.winner === Number(them[0])) row.losses++;
      pairs.set(key, row);
    }
  }
  for (const [key, row] of [...pairs].sort()) {
    const [me, them] = key.split('|') as [Difficulty, Difficulty];
    out.push(
      `| ${DIFFICULTY_NAMES[me]} | ${DIFFICULTY_NAMES[them]} | ${row.games} | ${row.wins} | ${row.losses} |`,
    );
  }

  out.push('', '## Por raza', '');
  out.push(
    'Victorias de cada raza contra cada otra, en las partidas entre razas distintas (las partidas sin ganador no cuentan).',
    '',
  );
  out.push('| Raza | Contra | Partidas | Victorias | Derrotas |', '|---|---|---|---|---|');
  const races = new Map<string, { games: number; wins: number; losses: number }>();
  for (const r of all) {
    const [a, b] = Object.entries(r.players);
    if (!a || !b || a[1].race === b[1].race) continue;
    for (const [me, them] of [
      [a, b],
      [b, a],
    ] as const) {
      const key = `${me[1].race}|${them[1].race}`;
      const row = races.get(key) ?? { games: 0, wins: 0, losses: 0 };
      row.games++;
      if (r.winner === Number(me[0])) row.wins++;
      if (r.winner === Number(them[0])) row.losses++;
      races.set(key, row);
    }
  }
  for (const [key, row] of [...races].sort()) {
    const [me, them] = key.split('|') as [string, string];
    out.push(
      `| ${names[me] ?? me} | ${names[them] ?? them} | ${row.games} | ${row.wins} | ${row.losses} |`,
    );
  }

  out.push(...raceDetail(all, names));

  out.push('', '## Unidades', '');
  out.push(
    'Entrenadas y perdidas en todas las partidas, por tipo. "Pérdidas por entrenada" cerca de 1 es que casi todas acaban muertas.',
    '',
  );
  out.push('| Unidad | Entrenadas | Perdidas | Pérdidas por entrenada |', '|---|---|---|---|');
  const trained: Record<string, number> = {};
  const lost: Record<string, number> = {};
  for (const r of all) {
    for (const p of Object.values(r.players)) {
      for (const [kind, n] of Object.entries(p.trained)) trained[kind] = (trained[kind] ?? 0) + n;
      for (const [kind, n] of Object.entries(p.lost)) lost[kind] = (lost[kind] ?? 0) + n;
    }
  }
  const kinds = [...new Set([...Object.keys(trained), ...Object.keys(lost)])].sort(
    (a, b) => (trained[b] ?? 0) - (trained[a] ?? 0),
  );
  for (const kind of kinds) {
    const t = trained[kind] ?? 0;
    const l = lost[kind] ?? 0;
    out.push(`| ${names[kind] ?? kind} | ${t} | ${l} | ${t > 0 ? fmt(l / t) : '–'} |`);
  }

  out.push('', '## Edades', '');
  out.push(
    'Minuto medio en que cada dificultad llega a cada edad (y en cuántas partidas llega).',
    '',
  );
  const ageIds = [
    ...new Set(all.flatMap((r) => Object.values(r.players).flatMap((p) => Object.keys(p.ages)))),
  ];
  out.push(
    `| Dificultad | ${ageIds.map((a) => names[a] ?? a).join(' | ')} |`,
    `|---|${ageIds.map(() => '---|').join('')}`,
  );
  for (const difficulty of ['facil', 'normal', 'dificil'] as const) {
    const stats = all.flatMap((r) =>
      Object.values(r.players).filter((p) => p.difficulty === difficulty),
    );
    if (stats.length === 0) continue;
    const cells = ageIds.map((age) => {
      const minutes = stats.flatMap((p) => (p.ages[age] === undefined ? [] : [p.ages[age]]));
      return minutes.length > 0 ? `${fmt(mean(minutes))} (${minutes.length})` : '–';
    });
    out.push(`| ${DIFFICULTY_NAMES[difficulty]} | ${cells.join(' | ')} |`);
  }

  out.push('', '## Recursos sin gastar', '');
  out.push(
    'Media de lo que cada dificultad tiene guardado a lo largo de la partida: mucho de algo es que lo recoge de más o no sabe en qué gastarlo.',
    '',
  );
  const resources = [
    ...new Set(
      all.flatMap((r) => Object.values(r.players).flatMap((p) => Object.keys(p.meanStock))),
    ),
  ];
  out.push(
    `| Dificultad | ${resources.map((k) => names[k] ?? k).join(' | ')} |`,
    `|---|${resources.map(() => '---|').join('')}`,
  );
  for (const difficulty of ['facil', 'normal', 'dificil'] as const) {
    const stats = all.flatMap((r) =>
      Object.values(r.players).filter((p) => p.difficulty === difficulty),
    );
    if (stats.length === 0) continue;
    const cells = resources.map((k) => fmt(mean(stats.map((p) => p.meanStock[k] ?? 0))));
    out.push(`| ${DIFFICULTY_NAMES[difficulty]} | ${cells.join(' | ')} |`);
  }

  out.push('', '## Partidas', '');
  out.push(
    '| Partida | Ganador | Minutos | Aldeanos máx. (1 / 2) | Militares máx. (1 / 2) | Edificios al final (1 / 2) |',
    '|---|---|---|---|---|---|',
  );
  for (const r of all) {
    const p1 = r.players[1];
    const p2 = r.players[2];
    const pair = (f: (p: NonNullable<typeof p1>) => number) =>
      p1 && p2 ? `${f(p1)} / ${f(p2)}` : '–';
    out.push(
      `| ${r.label} | ${r.winner === null ? 'nadie' : `jugador ${r.winner}`} | ${fmt(r.minutes)} | ${pair((p) => p.peakVillagers)} | ${pair((p) => p.peakArmy)} | ${pair((p) => p.finalBuildings)} |`,
    );
  }
  return `${out.join('\n')}\n`;
}

/** Lo que hace cada raza en las partidas entre razas distintas, de media por partida. */
function raceDetail(all: readonly MatchResult[], names: Record<string, string>): string[] {
  const rows = new Map<string, { me: PlayerStats; them: PlayerStats; won: boolean }[]>();
  for (const r of all) {
    const [a, b] = Object.entries(r.players);
    if (!a || !b || a[1].race === b[1].race) continue;
    for (const [me, them] of [
      [a, b],
      [b, a],
    ] as const) {
      const list = rows.get(me[1].race) ?? [];
      list.push({ me: me[1], them: them[1], won: r.winner === Number(me[0]) });
      rows.set(me[1].race, list);
    }
  }
  if (rows.size === 0) return [];
  const races = [...rows.keys()].sort();
  const name = (id: string) => names[id] ?? id;
  const avg = (list: readonly number[]) => fmt(mean(list));
  const out = [
    '',
    '## Cada raza',
    '',
    'Lo que hace cada raza en las partidas entre razas distintas, de media por partida. Sirve para buscar por qué una gana o pierde.',
    '',
  ];
  const ageIds = [
    ...new Set(all.flatMap((r) => Object.values(r.players).flatMap((p) => Object.keys(p.ages)))),
  ];
  const resources = [
    ...new Set(
      all.flatMap((r) => Object.values(r.players).flatMap((p) => Object.keys(p.meanStock))),
    ),
  ];
  out.push(
    `| Raza | Partidas | Victorias | ${ageIds.map((a) => `${name(a)} (min)`).join(' | ')} | Tecnologías | Aldeanos máx. | Militares máx. | ${resources.map((k) => `${name(k)} sin gastar`).join(' | ')} |`,
    `|---|---|---|${ageIds.map(() => '---|').join('')}---|---|---|${resources.map(() => '---|').join('')}`,
  );
  for (const race of races) {
    const list = rows.get(race)!;
    const me = list.map((x) => x.me);
    const ages = ageIds.map((age) => {
      const minutes = me.flatMap((p) => (p.ages[age] === undefined ? [] : [p.ages[age]]));
      return minutes.length > 0 ? `${fmt(mean(minutes))} (${minutes.length})` : '–';
    });
    out.push(
      `| ${name(race)} | ${list.length} | ${list.filter((x) => x.won).length} | ${ages.join(' | ')} | ${avg(me.map((p) => p.techs))} | ${avg(me.map((p) => p.peakVillagers))} | ${avg(me.map((p) => p.peakArmy))} | ${resources.map((k) => avg(me.map((p) => p.meanStock[k] ?? 0))).join(' | ')} |`,
    );
  }

  out.push(
    '',
    'Bajas: lo que pierde cada raza y lo que le hace perder al rival (incluidas las tropas del principio).',
    '',
    '| Raza | Militares perdidos | Militares que mata | Mata por cada uno perdido | Aldeanos perdidos | Aldeanos que mata | Edificios perdidos | Edificios que derriba |',
    '|---|---|---|---|---|---|---|---|',
  );
  for (const race of races) {
    const list = rows.get(race)!;
    const lost = mean(list.map((x) => x.me.armyLost));
    const killed = mean(list.map((x) => x.them.armyLost));
    out.push(
      `| ${name(race)} | ${fmt(lost)} | ${fmt(killed)} | ${lost > 0 ? fmt(killed / lost) : '–'} | ${avg(list.map((x) => x.me.villagersLost))} | ${avg(list.map((x) => x.them.villagersLost))} | ${avg(list.map((x) => x.me.buildingsLost))} | ${avg(list.map((x) => x.them.buildingsLost))} |`,
    );
  }

  out.push(
    '',
    'Unidades de cada raza: entrenadas y perdidas por partida.',
    '',
    '| Raza | Unidad | Entrenadas | Perdidas |',
    '|---|---|---|---|',
  );
  for (const race of races) {
    const list = rows.get(race)!;
    const trained: Record<string, number> = {};
    const lost: Record<string, number> = {};
    for (const { me } of list) {
      for (const [kind, n] of Object.entries(me.trained)) trained[kind] = (trained[kind] ?? 0) + n;
      for (const [kind, n] of Object.entries(me.lost)) lost[kind] = (lost[kind] ?? 0) + n;
    }
    const kinds = [...new Set([...Object.keys(trained), ...Object.keys(lost)])].sort(
      (a, b) => (trained[b] ?? 0) - (trained[a] ?? 0) || a.localeCompare(b),
    );
    for (const kind of kinds) {
      out.push(
        `| ${name(race)} | ${name(kind)} | ${fmt((trained[kind] ?? 0) / list.length)} | ${fmt((lost[kind] ?? 0) / list.length)} |`,
      );
    }
  }
  return out;
}

function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;
}

function fmt(value: number): string {
  return value.toFixed(1).replace('.', ',');
}
