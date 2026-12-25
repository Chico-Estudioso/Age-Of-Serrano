import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../src/data/catalog';
import { mapToWorldOptions, parseMap } from '../src/data/map-format';
import prueba from '../src/data/maps/prueba.json';
import valle from '../src/data/maps/valle.json';
import { aiBuildingRole, aiCommands, type Difficulty, techBuildingsOnly } from '../src/sim/ai';
import { raceTrains } from '../src/sim/production';
import { hashWorld } from '../src/sim/snapshot';
import { flatMap } from '../src/sim/terrain';
import { type Command, createWorld, step, type UnitSpawn, type World } from '../src/sim/world';

const rules = rulesFrom(CATALOG);
const MINUTE = 20 * 60;

function game(
  map: unknown,
  ai: Record<number, Difficulty>,
  races: Record<number, string> = {},
): World {
  const options = mapToWorldOptions(parseMap(map), 7);
  options.players = options.players.map((p) => ({
    ...p,
    ai: ai[p.id] ?? null,
    race: races[p.id] ?? p.race,
  }));
  return createWorld(options, rules);
}

function play(world: World, ticks: number): void {
  for (let t = 0; t < ticks; t++) step(world, rules);
}

/** Juega hasta que pase algo, y falla si en esos ticks no ha pasado. */
function playUntil(world: World, ticks: number, done: () => boolean): void {
  for (let t = 0; t < ticks && !done(); t++) step(world, rules);
  expect(done()).toBe(true);
}

const count = (world: World, player: number, kind: string) =>
  world.units.filter((u) => u.owner === player && u.kind === kind).length;

describe('IA', () => {
  it('desarrolla su economía: aldeanos, recoger, casas, un cuartel y almacenes', () => {
    const world = game(prueba, { 2: 'normal' });
    play(world, 8 * MINUTE);
    expect(count(world, 2, 'aldeano')).toBeGreaterThanOrEqual(12);
    const buildings = world.buildings.filter((b) => b.owner === 2).map((b) => b.kind);
    expect(buildings).toContain('casa');
    expect(buildings).toContain('cuartel');
    // Un almacén para lo que recoge lejos.
    expect(buildings).toContain('almacen');
    const gathering = world.units.filter((u) => u.owner === 2 && u.task?.type === 'gather');
    expect(new Set(gathering.map((u) => (u.task as { resource: string }).resource)).size).toBe(3);
    // El jugador 1 no hace nada: sigue como empezó.
    expect(count(world, 1, 'aldeano')).toBe(3);
    // Y un granero para investigar en él, cuando le sobra madera (no ahorra para él).
    playUntil(world, 8 * MINUTE, () =>
      world.buildings.some((b) => b.owner === 2 && b.kind === 'granero'),
    );
  });

  it('en normal ataca al jugador que no se defiende, con las tropas de su raza', () => {
    const world = game(prueba, { 2: 'normal' }, { 2: 'lohloboh' });
    // Ataca en cuanto junta su ejército: según cómo le vaya, entre el minuto 9 y el 16.
    playUntil(
      world,
      17 * MINUTE,
      () =>
        world.units.some((u) => u.owner === 1 && u.damage > 0) ||
        world.buildings.some((b) => b.owner === 1 && b.damage > 0) ||
        count(world, 1, 'soldado') < 5,
    );
    // Lo que entrena es de su raza (los 5 soldados del mapa no cuentan: son de antes).
    const trained = world.units.filter(
      (u) => u.owner === 2 && rules.units[u.kind]?.race && u.kind !== 'soldado',
    );
    expect(trained.length).toBeGreaterThan(0);
    expect(trained.every((u) => rules.units[u.kind]?.race === 'lohloboh')).toBe(true);
  });

  it('cuanto más difícil, más aldeanos a la misma hora', () => {
    const villagers = (difficulty: Difficulty) => {
      const world = game(prueba, { 2: difficulty });
      play(world, 8 * MINUTE);
      return count(world, 2, 'aldeano');
    };
    expect(villagers('dificil')).toBeGreaterThan(villagers('facil'));
  });

  it('IA contra IA en Valle: determinista, y la difícil acaba haciendo daño a la fácil', () => {
    // Mira cada minuto: tras un ataque, la fácil reconstruye y se recupera.
    let damaged = false;
    const run = () => {
      const world = game(valle, { 1: 'facil', 2: 'dificil' });
      let most = 0;
      for (let minute = 0; minute < 15; minute++) {
        play(world, MINUTE);
        const units = world.units.filter((u) => u.owner === 1).length;
        most = Math.max(most, units);
        if (world.buildings.some((b) => b.owner === 1 && b.damage > 0) || units < most - 5) {
          damaged = true;
        }
      }
      return world;
    };
    const a = run();
    expect(hashWorld(a)).toBe(hashWorld(run()));
    expect(damaged).toBe(true);
  }, 120_000);
});

describe('IA: héroes y habilidades', () => {
  it('en difícil entrena héroes de su raza, de uno en uno', () => {
    const world = game(prueba, { 2: 'dificil' }, { 2: 'sevix' });
    play(world, 14 * MINUTE);
    const heroes = world.units.filter((u) => u.owner === 2 && rules.units[u.kind]?.hero);
    expect(heroes.length).toBeGreaterThan(0);
    expect(heroes.every((u) => rules.units[u.kind]?.race === 'sevix')).toBe(true);
    expect(new Set(heroes.map((u) => u.kind)).size).toBe(heroes.length);
  }, 60_000);

  it('investiga tecnologías (no solo las edades), también en fácil', () => {
    const techs = (difficulty: Difficulty) => {
      // Las de la herrería, después de levantarla y de avanzar a la Etapa Serrana (la
      // normal guarda antes para la edad: su primera tecnología llega hacia el minuto 21).
      const world = game(prueba, { 2: difficulty });
      play(world, 22 * MINUTE);
      const ages = new Set(CATALOG.ages.map((a) => a.id));
      return world.players[1]!.techs.filter((t) => !ages.has(t));
    };
    expect(techs('normal').length).toBeGreaterThan(0);
    expect(techs('facil').length).toBeGreaterThan(0);
  }, 60_000);

  it('en fácil no entrena héroes', () => {
    const world = game(prueba, { 2: 'facil' });
    play(world, 12 * MINUTE);
    expect(world.units.some((u) => u.owner === 2 && rules.units[u.kind]?.hero)).toBe(false);
  });

  /** La IA (normal, de `race`) es el jugador 2; sus unidades, las primeras. */
  function fight(race: string, units: UnitSpawn[], techs: string[] = []): World {
    return createWorld(
      {
        seed: 1,
        map: flatMap(30, 30),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          { id: 2, name: 'IA', team: 'rojo', race, ai: 'normal', techs },
        ],
        units,
        fog: false,
      },
      rules,
    );
  }

  /** Pone el reloj en un tick en que piensa la IA del jugador 2 (la normal, cada 30 ticks). */
  function thinkTick(world: World): void {
    world.tick = (30 - (world.players[1]!.aiPhase! % 30)) % 30;
  }

  /** Las habilidades que manda la IA la próxima vez que piensa. */
  function abilities(world: World): Command[] {
    thinkTick(world);
    return aiCommands(world, rules).filter((c) => c.type === 'ability');
  }

  const ai = (kind: string, x: number, y = 10.5): UnitSpawn => ({ owner: 2, kind, x, y });
  const enemy = (x: number, y = 10.5): UnitSpawn => ({ owner: 1, kind: 'soldado', x, y });

  /** Lo que entrena la IA (normal, Sergones, en la Nueva Era y con recursos) si ve a `enemies`. */
  function trainedAgainst(enemyKind: string | null): string[] {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(30, 30),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          {
            id: 2,
            name: 'IA',
            team: 'rojo',
            race: 'sergones',
            ai: 'normal',
            techs: ['nueva-era'],
            resources: { comida: 2000, madera: 2000, oro: 2000 },
          },
        ],
        units: [
          ...Array.from({ length: 8 }, (_, k) => ai('aldeano', 4.5 + k, 12.5)),
          ...(enemyKind
            ? [3, 4, 5].map((k) => ({ owner: 1, kind: enemyKind, x: 12.5 + k, y: 20.5 }))
            : []),
        ],
        buildings: [
          { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
          { owner: 2, kind: 'cuartel', x: 12, y: 4 },
          { owner: 2, kind: 'establo', x: 16, y: 4 },
          { owner: 2, kind: 'campo-de-tiro', x: 20, y: 4 },
        ],
        fog: false,
      },
      rules,
    );
    thinkTick(world);
    return aiCommands(world, rules).flatMap((c) =>
      c.type === 'train' && rules.units[c.unit]?.attack && !rules.units[c.unit]?.gatherer
        ? [c.unit]
        : [],
    );
  }

  it('en normal entrena lo que gana a las tropas enemigas que ve (la tabla de contadores)', () => {
    // Cada edificio, lo suyo; primero pide el que tiene lo que gana al enemigo.
    expect(trainedAgainst('jinete')).toEqual(['lancero', 'jinete', 'pistolero']);
    expect(trainedAgainst('pistolero')).toEqual(['jinete', 'pistolero', 'soldado']);
    expect(trainedAgainst('lancero')[0]).toBe('soldado');
    // Sin enemigos a la vista, en el orden de los edificios (y el primero de cada uno).
    expect(trainedAgainst(null)).toEqual(['soldado', 'jinete', 'pistolero']);
  });

  /**
   * Los edificios militares que manda construir la IA (Sergones, con recursos y
   * `villagers` aldeanos): los que entrenan tropa y la herrería.
   */
  function trainersBuilt(
    buildings: string[],
    techs: string[] = ['nueva-era'],
    difficulty: Difficulty = 'normal',
    villagers = 8,
  ): string[] {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(40, 40),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          {
            id: 2,
            name: 'IA',
            team: 'rojo',
            race: 'sergones',
            ai: difficulty,
            techs,
            resources: { comida: 2000, madera: 2000, oro: 2000 },
          },
        ],
        units: Array.from({ length: villagers }, (_, k) =>
          ai('aldeano', 4.5 + (k % 10), 12.5 + Math.floor(k / 10)),
        ),
        buildings: [
          { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
          { owner: 2, kind: 'casa', x: 30, y: 4 },
          { owner: 2, kind: 'casa', x: 33, y: 4 },
          ...buildings.map((kind, k) => ({ owner: 2, kind, x: 4 + 4 * k, y: 20 })),
        ],
        fog: false,
      },
      rules,
    );
    const period = difficulty === 'dificil' ? 20 : difficulty === 'normal' ? 30 : 60;
    world.tick = (period - (world.players[1]!.aiPhase! % period)) % period;
    const trainers = [
      'cuartel',
      'campo-de-tiro',
      'establo',
      'herreria',
      'mercado',
      'taller-de-asedio',
      'templo',
    ];
    return aiCommands(world, rules).flatMap((c) =>
      c.type === 'build' && trainers.includes(c.kind) ? [c.kind] : [],
    );
  }

  it('levanta el cuartel y, desde la Nueva Era, un campo de tiro y un establo, de uno en uno', () => {
    expect(trainersBuilt([], [])).toEqual(['cuartel']);
    // En el Pasado Profundo aún no se pueden construir: nada más.
    expect(trainersBuilt(['cuartel'], [])).toEqual([]);
    expect(trainersBuilt(['cuartel'])).toEqual(['campo-de-tiro']);
    expect(trainersBuilt(['cuartel', 'campo-de-tiro'])).toEqual(['establo']);
    // Uno de cada: en normal, ya tiene todos.
    expect(trainersBuilt(['cuartel', 'campo-de-tiro', 'establo'])).toEqual([]);
    // En difícil, con uno de cada, más cuarteles (hasta tres).
    const all = ['cuartel', 'campo-de-tiro', 'establo'];
    expect(trainersBuilt(['cuartel'], ['nueva-era'], 'dificil')).toEqual(['campo-de-tiro']);
    expect(trainersBuilt(all, ['nueva-era'], 'dificil')).toEqual(['cuartel']);
    expect(trainersBuilt([...all, 'cuartel', 'cuartel'], ['nueva-era'], 'dificil')).toEqual([]);
  });

  it('con sus aldeanos de la edad y un cuartel, levanta una herrería para investigar, también en fácil', () => {
    // Normal investiga con 14 aldeanos.
    expect(trainersBuilt(['cuartel'], ['nueva-era'], 'normal', 13)).toEqual(['campo-de-tiro']);
    expect(trainersBuilt(['cuartel'], ['nueva-era'], 'normal', 14)).toEqual([
      'campo-de-tiro',
      'herreria',
    ]);
    // Con la herrería, el mercado.
    expect(trainersBuilt(['cuartel', 'herreria'], ['nueva-era'], 'normal', 14)).toEqual([
      'campo-de-tiro',
      'mercado',
    ]);
    // Con el mercado, el templo (desde la Nueva Era).
    expect(trainersBuilt(['cuartel', 'herreria', 'mercado'], ['nueva-era'], 'normal', 14)).toEqual([
      'campo-de-tiro',
      'templo',
    ]);
    expect(
      trainersBuilt(['cuartel', 'herreria', 'mercado', 'templo'], ['nueva-era'], 'normal', 14),
    ).toEqual(['campo-de-tiro']);
    // Sin la Nueva Era aún no se puede; la fácil, con sus 10 aldeanos de la edad.
    expect(trainersBuilt(['cuartel'], [], 'normal', 14)).toEqual([]);
    expect(trainersBuilt(['cuartel'], ['nueva-era'], 'facil', 9)).toEqual(['campo-de-tiro']);
    expect(trainersBuilt(['cuartel'], ['nueva-era'], 'facil', 10)).toEqual([
      'campo-de-tiro',
      'herreria',
    ]);
  });

  it('no investiga mejoras de edificios que no tiene: las murallas de piedra, solo con murallas', () => {
    /** Lo que investiga la IA normal (Etapa Serrana, con recursos y las del centro urbano de antes). */
    const researched = (buildings: string[]) => {
      const world = createWorld(
        {
          seed: 1,
          map: flatMap(40, 40),
          players: [
            { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
            {
              id: 2,
              name: 'IA',
              team: 'rojo',
              race: 'sergones',
              ai: 'normal',
              techs: [
                'nueva-era',
                'etapa-serrana',
                'carretilla',
                'carro-de-mano',
                'mamposteria',
                'escuela-de-oficios',
                'canteria-serrana',
              ],
              resources: { comida: 2000, madera: 2000, oro: 2000 },
            },
          ],
          units: Array.from({ length: 14 }, (_, k) =>
            ai('aldeano', 4.5 + (k % 10), 12.5 + Math.floor(k / 10)),
          ),
          buildings: [
            { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
            ...buildings.map((kind, k) => ({ owner: 2, kind, x: 4 + 4 * k, y: 20 })),
          ],
          fog: false,
        },
        rules,
      );
      world.tick = (30 - (world.players[1]!.aiPhase! % 30)) % 30;
      return aiCommands(world, rules).flatMap((c) => (c.type === 'research' ? [c.tech] : []));
    };
    expect(researched([])).toEqual([]);
    expect(researched(['muralla'])).toEqual(['murallas-de-piedra']);
    // Solo cuentan las que mejoran edificios concretos; la mampostería, a todos.
    expect(techBuildingsOnly(CATALOG.techs['murallas-de-piedra']!)).toEqual(['muralla', 'puerta']);
    expect(techBuildingsOnly(CATALOG.techs['torres-reforzadas']!)).toEqual(['torre', 'torre']);
    expect(techBuildingsOnly(CATALOG.techs.mamposteria!)).toBeNull();
    expect(techBuildingsOnly(CATALOG.techs['infanteria-de-elite']!)).toBeNull();
  });

  it('en la Etapa Serrana, después de la herrería y el mercado, levanta un taller de asedio', () => {
    const serrana = ['nueva-era', 'etapa-serrana'];
    const before = ['cuartel', 'campo-de-tiro', 'establo', 'herreria', 'mercado'];
    expect(trainersBuilt(before, serrana, 'normal', 14)).toEqual(['taller-de-asedio']);
    // Después, el templo.
    expect(trainersBuilt([...before, 'taller-de-asedio'], serrana, 'normal', 14)).toEqual([
      'templo',
    ]);
    const all = [...before, 'taller-de-asedio', 'templo'];
    expect(trainersBuilt(all, serrana, 'normal', 14)).toEqual([]);
    // Antes no: ni sin la edad (en la Nueva Era ya va el templo) ni sin la herrería (que va primero).
    expect(trainersBuilt(before, ['nueva-era'], 'normal', 14)).toEqual(['templo']);
    expect(trainersBuilt(['cuartel', 'campo-de-tiro', 'establo'], serrana, 'normal', 14)).toEqual([
      'herreria',
    ]);
  });

  /** Lo que entrena la IA (Sergones, en la Etapa Serrana, con recursos) en su taller de asedio. */
  function siegeTrained(difficulty: Difficulty, siege: string[]): string[] {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(30, 30),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          {
            id: 2,
            name: 'IA',
            team: 'rojo',
            race: 'sergones',
            ai: difficulty,
            techs: ['nueva-era', 'etapa-serrana'],
            resources: { comida: 5000, madera: 5000, oro: 5000 },
          },
        ],
        units: [
          ...Array.from({ length: 8 }, (_, k) => ai('aldeano', 4.5 + k, 12.5)),
          ...siege.map((kind, k) => ai(kind, 4.5 + k, 16.5)),
        ],
        buildings: [
          { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
          { owner: 2, kind: 'taller-de-asedio', x: 12, y: 4 },
        ],
        fog: false,
      },
      rules,
    );
    const period = difficulty === 'dificil' ? 20 : difficulty === 'normal' ? 30 : 60;
    world.tick = (period - (world.players[1]!.aiPhase! % period)) % period;
    return aiCommands(world, rules).flatMap((c) =>
      c.type === 'train' && c.unit !== 'aldeano' ? [c.unit] : [],
    );
  }

  it('entrena armas de asedio hasta su tope: dos en normal, cuatro en difícil', () => {
    expect(siegeTrained('normal', [])).toHaveLength(1);
    expect(siegeTrained('normal', ['ariete'])).toHaveLength(1);
    expect(siegeTrained('normal', ['ariete', 'catapulta'])).toEqual([]);
    expect(siegeTrained('dificil', ['ariete', 'catapulta'])).toHaveLength(1);
    expect(siegeTrained('dificil', ['ariete', 'catapulta', 'ariete', 'catapulta'])).toEqual([]);
  });

  it('la fácil no levanta templo', () => {
    const before = ['cuartel', 'campo-de-tiro', 'establo', 'herreria', 'mercado'];
    expect(trainersBuilt(before, ['nueva-era'], 'facil', 10)).toEqual([]);
  });

  /** Lo que entrena la IA (de esa raza, en la Nueva Era, con recursos) en su templo, con esos militares. */
  function healersTrained(
    difficulty: Difficulty,
    soldiers: number,
    healers: number,
    race = 'sergones',
  ): string[] {
    const healer = rules.buildings!.templo!.trains!.find((u) => raceTrains(rules, race, u))!;
    const soldier = rules.buildings!.cuartel!.trains!.find(
      (u) => raceTrains(rules, race, u) && rules.units[u]?.attack,
    )!;
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(30, 30),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          {
            id: 2,
            name: 'IA',
            team: 'rojo',
            race,
            ai: difficulty,
            techs: ['nueva-era'],
            resources: { comida: 5000, madera: 5000, oro: 5000 },
          },
        ],
        units: [
          ...Array.from({ length: 8 }, (_, k) => ai('aldeano', 4.5 + k, 12.5)),
          ...Array.from({ length: soldiers }, (_, k) =>
            ai(soldier, 4.5 + (k % 10), 14.5 + Math.floor(k / 10)),
          ),
          ...Array.from({ length: healers }, (_, k) => ai(healer, 4.5 + k, 17.5)),
        ],
        buildings: [
          { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
          { owner: 2, kind: 'templo', x: 12, y: 4 },
        ],
        fog: false,
      },
      rules,
    );
    const period = difficulty === 'dificil' ? 20 : 30;
    world.tick = (period - (world.players[1]!.aiPhase! % period)) % period;
    return aiCommands(world, rules).flatMap((c) =>
      c.type === 'train' && rules.units[c.unit]?.heal ? [c.unit] : [],
    );
  }

  it('entrena un sanador de su raza por cada cinco militares, hasta dos en normal y cuatro en difícil', () => {
    expect(healersTrained('normal', 4, 0)).toEqual([]);
    expect(healersTrained('normal', 5, 0)).toEqual(['sanitas']);
    expect(healersTrained('normal', 10, 1)).toEqual(['sanitas']);
    expect(healersTrained('normal', 20, 2)).toEqual([]);
    expect(healersTrained('dificil', 20, 2)).toEqual(['sanitas']);
    expect(healersTrained('dificil', 30, 4)).toEqual([]);
    expect(healersTrained('normal', 5, 0, 'lohloboh')).toEqual(['unguentista']);
    expect(healersTrained('normal', 5, 0, 'querberos')).toEqual(['matasanos']);
    expect(healersTrained('normal', 5, 0, 'sevix')).toEqual(['nebuloso']);
  });

  /** Lo que entrena la IA en su templo con `creatures` criaturas ya hechas. */
  function creaturesTrained(
    difficulty: Difficulty,
    creatures: number,
    race = 'sergones',
    ages = ['nueva-era', 'etapa-serrana'],
  ): string[] {
    const creature = rules.buildings!.templo!.trains!.find(
      (u) => raceTrains(rules, race, u) && rules.units[u]?.attack,
    )!;
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(30, 30),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          {
            id: 2,
            name: 'IA',
            team: 'rojo',
            race,
            ai: difficulty,
            techs: ages,
            resources: { comida: 5000, madera: 5000, oro: 5000 },
          },
        ],
        units: [
          ...Array.from({ length: 8 }, (_, k) => ai('aldeano', 4.5 + k, 12.5)),
          ...Array.from({ length: creatures }, (_, k) => ai(creature, 4.5 + 2 * k, 17.5)),
        ],
        buildings: [
          { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
          { owner: 2, kind: 'templo', x: 12, y: 4 },
        ],
        fog: false,
      },
      rules,
    );
    const period = difficulty === 'dificil' ? 20 : 30;
    world.tick = (period - (world.players[1]!.aiPhase! % period)) % period;
    return aiCommands(world, rules).flatMap((c) =>
      c.type === 'train' && rules.units[c.unit]?.classes?.includes('criatura') ? [c.unit] : [],
    );
  }

  it('entrena la criatura de su raza en el templo desde la Etapa Serrana, hasta dos en normal y cuatro en difícil', () => {
    expect(creaturesTrained('normal', 0)).toEqual(['quejo']);
    expect(creaturesTrained('normal', 1)).toEqual(['quejo']);
    expect(creaturesTrained('normal', 2)).toEqual([]);
    expect(creaturesTrained('dificil', 2)).toEqual(['quejo']);
    expect(creaturesTrained('dificil', 4)).toEqual([]);
    expect(creaturesTrained('facil', 0)).toEqual([]);
    expect(creaturesTrained('normal', 0, 'sergones', ['nueva-era'])).toEqual([]);
    expect(creaturesTrained('normal', 0, 'lohloboh')).toEqual(['cerberin']);
    expect(creaturesTrained('normal', 0, 'querberos')).toEqual(['sevillista']);
    expect(creaturesTrained('normal', 0, 'sevix')).toEqual(['antropomorfo']);
    // El templo sigue siendo el de los sanadores, no un cuartel más.
    expect(aiBuildingRole(rules, 'templo', 'sergones')).toBe('sanadores');
  });

  it('entrena la tropa de élite de su raza en la fortaleza si llega al Futuro Arcano', () => {
    const elitesTrained = (race: string, ages: string[]): string[] => {
      const world = createWorld(
        {
          seed: 1,
          map: flatMap(30, 30),
          players: [
            { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
            {
              id: 2,
              name: 'IA',
              team: 'rojo',
              race,
              ai: 'normal',
              techs: ages,
              resources: { comida: 5000, madera: 5000, oro: 5000 },
            },
          ],
          units: Array.from({ length: 8 }, (_, k) => ai('aldeano', 4.5 + k, 12.5)),
          buildings: [
            { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
            { owner: 2, kind: 'fortaleza', x: 12, y: 4 },
          ],
          fog: false,
        },
        rules,
      );
      world.tick = (30 - (world.players[1]!.aiPhase! % 30)) % 30;
      return aiCommands(world, rules).flatMap((c) =>
        c.type === 'train' && c.building === world.buildings[1]!.id ? [c.unit] : [],
      );
    };
    const all = ['nueva-era', 'etapa-serrana', 'futuro-arcano'];
    expect(elitesTrained('sergones', all)).toEqual(['buen-bull']);
    expect(elitesTrained('lohloboh', all)).toEqual(['carcelero-de-bestias']);
    expect(elitesTrained('querberos', all)).toEqual(['poseido']);
    expect(elitesTrained('sevix', all)).toEqual(['phosmiko']);
    expect(elitesTrained('sergones', ['nueva-era', 'etapa-serrana'])).toEqual([]);
    // La fortaleza sigue siendo una defensa, no un cuartel más.
    expect(aiBuildingRole(rules, 'fortaleza', 'sergones')).toBe('defensa');
  });

  /** Lo que entrena en el cuartel una IA rica en la Etapa Serrana, con esa tropa y ese enemigo a la vista. */
  const barracksTrain = (
    race: string,
    own: { kind: string; count: number }[],
    enemies: string[] = [],
    difficulty: 'facil' | 'normal' | 'dificil' = 'normal',
    resources: Record<string, number> = { comida: 5000, madera: 5000, oro: 5000 },
  ): string[] => {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(40, 40),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          {
            id: 2,
            name: 'IA',
            team: 'rojo',
            race,
            ai: difficulty,
            techs: ['nueva-era', 'etapa-serrana'],
            resources,
          },
        ],
        units: [
          ...Array.from({ length: 8 }, (_, k) => ai('aldeano', 4.5 + k, 12.5)),
          ...own.flatMap(({ kind, count }, row) =>
            Array.from({ length: count }, (_, k) => ai(kind, 4.5 + k, 16.5 + 2 * row)),
          ),
          ...enemies.map((kind, k) => ({ owner: 1, kind, x: 30.5 + k, y: 30.5 })),
        ],
        buildings: [
          { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
          { owner: 2, kind: 'cuartel', x: 12, y: 4 },
          ...Array.from({ length: 5 }, (_, k) => ({ owner: 2, kind: 'casa', x: 20 + 3 * k, y: 4 })),
        ],
        fog: false,
      },
      rules,
    );
    const period = { facil: 60, normal: 30, dificil: 20 }[difficulty];
    world.tick = (period - (world.players[1]!.aiPhase! % period)) % period;
    return aiCommands(world, rules).flatMap((c) =>
      c.type === 'train' && c.building === world.buildings[1]!.id ? [c.unit] : [],
    );
  };

  it('las tropas de apoyo (Aullador, Dron de escudo), pocas y por delante: una por cada 8 militares y con tope', () => {
    const wolves = (count: number) => [
      { kind: 'can', count },
      { kind: 'colmillo-alto', count },
    ];
    expect(barracksTrain('lohloboh', wolves(3))).not.toContain('aullador');
    // Va por delante de la demás tropa.
    expect(barracksTrain('lohloboh', wolves(4))[0]).toBe('aullador');
    // La segunda, con 16.
    const one = { kind: 'aullador', count: 1 };
    expect(barracksTrain('lohloboh', [...wolves(7), one])).not.toContain('aullador');
    expect(barracksTrain('lohloboh', [...wolves(8), one])).toContain('aullador');
    // Con mucha tropa, hasta dos en normal; la fácil, ninguna.
    expect(barracksTrain('lohloboh', [...wolves(9), { kind: 'aullador', count: 2 }])).not.toContain(
      'aullador',
    );
    expect(barracksTrain('lohloboh', wolves(4), [], 'facil')).not.toContain('aullador');
    // El Dron no pelea, y aun así lo entrena.
    const aliens = [
      { kind: 'sixseven', count: 4 },
      { kind: 'punta-asteroidal', count: 4 },
    ];
    expect(barracksTrain('sevix', aliens)).toContain('dron-de-escudo');
    // Si no le llega (cuesta 40 de oro), guarda el oro en vez de gastarlo en más tropa.
    const poor = { comida: 100, madera: 0, oro: 30 };
    expect(barracksTrain('sevix', aliens, [], 'normal', poor)).toEqual([]);
    const enough = [...aliens, { kind: 'dron-de-escudo', count: 1 }];
    expect(barracksTrain('sevix', enough, [], 'normal', poor)).toEqual(['sixseven']);
  });

  it('contra quien dispara, el Escudero: su armadura puede más que el bonus contra la infantería', () => {
    const own = [
      { kind: 'soldado', count: 3 },
      { kind: 'lancero', count: 3 },
      { kind: 'escudero', count: 3 },
    ];
    expect(barracksTrain('sergones', own, ['pistolero', 'pistolero', 'pistolero'])).toContain(
      'escudero',
    );
    expect(barracksTrain('sergones', own, ['jinete', 'jinete', 'jinete'])).toContain('lancero');
  });

  it('el Dron de escudo va detrás del ejército que sale, como los sanadores', () => {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(60, 60),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          { id: 2, name: 'IA', team: 'rojo', race: 'sevix', ai: 'normal' },
        ],
        units: [
          ai('aldeano', 6.5, 12.5),
          ai('dron-de-escudo', 8.5, 12.5),
          ai('sixseven', 45.5, 45.5),
          { owner: 1, kind: 'soldado', x: 55.5, y: 55.5 },
        ],
        buildings: [{ owner: 2, kind: 'centro-urbano', x: 4, y: 4 }],
        fog: false,
      },
      rules,
    );
    world.tick = (30 - (world.players[1]!.aiPhase! % 30)) % 30;
    const drone = world.units[1]!;
    expect(aiCommands(world, rules)).toContainEqual({
      type: 'move',
      player: 2,
      units: [drone.id],
      x: 45.5,
      y: 45.5,
    });
  });

  it('guarda para la criatura: con poco oro no se lo gasta en tropa barata', () => {
    /** Los militares que entrena con 400 de comida y 100 de oro, con templo o sin él. */
    const trained = (temple: boolean, creatures = 0): string[] => {
      const world = createWorld(
        {
          seed: 1,
          map: flatMap(30, 30),
          players: [
            { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
            {
              id: 2,
              name: 'IA',
              team: 'rojo',
              race: 'sergones',
              ai: 'normal',
              techs: ['nueva-era', 'etapa-serrana'],
              resources: { comida: 400, madera: 0, oro: 100 },
            },
          ],
          units: [
            ...Array.from({ length: 8 }, (_, k) => ai('aldeano', 4.5 + k, 12.5)),
            ...Array.from({ length: creatures }, (_, k) => ai('quejo', 4.5 + 2 * k, 17.5)),
          ],
          buildings: [
            { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
            { owner: 2, kind: 'cuartel', x: 20, y: 4 },
            ...(temple ? [{ owner: 2, kind: 'templo', x: 12, y: 4 }] : []),
          ],
          fog: false,
        },
        rules,
      );
      world.tick = (30 - (world.players[1]!.aiPhase! % 30)) % 30;
      return aiCommands(world, rules).flatMap((c) =>
        c.type === 'train' && c.unit !== 'aldeano' ? [c.unit] : [],
      );
    };
    expect(trained(false)).toEqual(['soldado']);
    // Con templo, el oro es para el Quejo (150 de comida y 150 de oro).
    expect(trained(true)).toEqual([]);
    // Con sus dos criaturas ya hechas, vuelve a gastar en tropa.
    expect(trained(true, 2)).toEqual(['soldado']);
  });

  it('los sanadores van detrás del ejército que ha salido de casa y, si vuelve, vuelven', () => {
    const world = fight('sergones', [
      { owner: 2, kind: 'aldeano', x: 4.5, y: 4.5 },
      ai('soldado', 26.5, 26.5),
      ai('sanitas', 5.5, 5.5),
      ai('sanitas', 25.5, 26.5),
    ]);
    thinkTick(world);
    const moves = aiCommands(world, rules).filter((c) => c.type === 'move');
    // El de casa va hacia el soldado; el que ya está a su lado, no se mueve.
    expect(moves).toEqual([
      { type: 'move', player: 2, units: [world.units[2]!.id], x: 26.5, y: 26.5 },
    ]);
    // Sin nadie fuera, el que está lejos vuelve a casa.
    world.units[1]!.x = 5.5;
    world.units[1]!.y = 6.5;
    const back = aiCommands(world, rules).filter((c) => c.type === 'move');
    expect(back.map((c) => (c.type === 'move' ? c.units : []))).toEqual([[world.units[3]!.id]]);
  });

  it('el ariete no sale a defender contra la tropa; los demás, sí', () => {
    const world = fight('sergones', [
      ai('ariete', 5.5),
      ai('soldado', 6.5),
      { owner: 2, kind: 'aldeano', x: 4.5, y: 4.5 },
      enemy(9.5),
    ]);
    thinkTick(world);
    const moves = aiCommands(world, rules).filter((c) => c.type === 'attackMove');
    const sent = moves.flatMap((c) => (c.type === 'attackMove' ? c.units : []));
    expect(sent).toContain(world.units[1]!.id);
    expect(sent).not.toContain(world.units[0]!.id);
  });

  /**
   * Lo que cambia la IA (Lohloboh, en la Nueva Era, con 16 aldeanos: ahorra para la
   * Etapa Serrana, 800 de comida y 200 de oro) en su mercado con esos recursos.
   */
  function trades(
    resources: Record<string, number>,
    difficulty: Difficulty = 'normal',
    market: Record<string, number> = {},
    techs = ['nueva-era'],
  ): string[] {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(40, 40),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'sergones' },
          {
            id: 2,
            name: 'IA',
            team: 'rojo',
            race: 'lohloboh',
            ai: difficulty,
            techs,
            resources,
          },
        ],
        units: [
          ...Array.from({ length: 16 }, (_, k) =>
            ai('aldeano', 4.5 + (k % 10), 12.5 + Math.floor(k / 10)),
          ),
          // Su héroe, para que no ahorre para él.
          ai('titoh', 20.5, 12.5),
        ],
        buildings: [
          { owner: 2, kind: 'centro-urbano', x: 4, y: 4 },
          ...['casa', 'casa', 'casa', 'cuartel', 'campo-de-tiro', 'establo', 'herreria'].map(
            (kind, k) => ({ owner: 2, kind, x: 4 + 4 * (k % 8), y: 20 + 4 * Math.floor(k / 8) }),
          ),
          { owner: 2, kind: 'mercado', x: 30, y: 30 },
        ],
        fog: false,
      },
      rules,
    );
    world.market = market;
    const period = difficulty === 'dificil' ? 20 : difficulty === 'normal' ? 30 : 60;
    world.tick = (period - (world.players[1]!.aiPhase! % period)) % period;
    return aiCommands(world, rules).flatMap((c) =>
      c.type === 'trade' ? [`${c.sell ? 'vende' : 'compra'} ${c.resource}`] : [],
    );
  }

  it('usa el mercado para lo que le falta: vende lo que le sobra o compra con el oro', () => {
    // Le falta oro para la edad y le sobra madera: la vende.
    expect(trades({ comida: 900, madera: 1000, oro: 0 })).toEqual(['vende madera']);
    // Le falta comida y le sobra oro: la compra.
    expect(trades({ comida: 0, madera: 0, oro: 1000 })).toEqual(['compra comida']);
    // Sin lo bastante de sobra, o a mal precio, no cambia.
    expect(trades({ comida: 900, madera: 300, oro: 0 })).toEqual([]);
    expect(trades({ comida: 0, madera: 0, oro: 600 })).toEqual([]);
    expect(trades({ comida: 900, madera: 1000, oro: 0 }, 'normal', { madera: 50 })).toEqual([]);
    expect(trades({ comida: 0, madera: 0, oro: 1000 }, 'normal', { comida: 160 })).toEqual([]);
    // Con todo lo que necesita, nada.
    expect(trades({ comida: 2000, madera: 2000, oro: 2000 })).toEqual([]);
    // En su última edad no ahorra: cambia si se queda sin algo y le sobra mucho de otra cosa.
    const last = ['nueva-era', 'etapa-serrana'];
    expect(trades({ comida: 800, madera: 2000, oro: 100 }, 'normal', {}, last)).toEqual([
      'vende madera',
    ]);
    expect(trades({ comida: 800, madera: 1500, oro: 100 }, 'normal', {}, last)).toEqual([]);
    expect(trades({ comida: 100, madera: 800, oro: 2000 }, 'normal', {}, last)).toEqual([
      'compra comida',
    ]);
    expect(trades({ comida: 300, madera: 800, oro: 2000 }, 'normal', {}, last)).toEqual([]);
    // La fácil también usa el mercado.
    expect(trades({ comida: 900, madera: 1000, oro: 0 }, 'facil')).toEqual(['vende comida']);
  });

  it('usa las habilidades contra los enemigos de cerca, y no si no hay', () => {
    // El silbido de Silvidos, alrededor; el vinagre, al enemigo más cercano a su alcance.
    const world = fight('querberos', [
      ai('silvidos-del-campanario', 10.5),
      ai('vinagre', 10.5, 13.5),
      enemy(11.5),
      enemy(12),
    ]);
    expect(abilities(world)).toEqual([
      { type: 'ability', player: 2, unit: 1, ability: 'silbido' },
      { type: 'ability', player: 2, unit: 2, ability: 'escupir-vinagre', target: 3 },
    ]);
    const quiet = fight('querberos', [ai('silvidos-del-campanario', 10.5), enemy(25.5)]);
    expect(abilities(quiet)).toEqual([]);
  });

  it('un jugador sin IA usa las habilidades de los suyos solo si se le pide, y nada más', () => {
    const scripted = (casts?: boolean) => {
      const world = fight('querberos', [ai('carterista-transformado', 10.5), enemy(11.5)]);
      world.players[1]!.ai = null;
      if (casts) world.players[1]!.casts = true;
      thinkTick(world);
      return { world, orders: aiCommands(world, rules) };
    };
    expect(scripted().orders).toEqual([]);
    const { world, orders } = scripted(true);
    // Primero la descarga, que aturde; en el turno siguiente, el zarpazo.
    expect(orders).toEqual([
      { type: 'ability', player: 2, unit: 1, ability: 'descarga', target: 2 },
    ]);
    const [traitor, soldier] = world.units;
    traitor!.damage = 100;
    step(world, rules, orders);
    expect(soldier!.effects.map((e) => e.type)).toContain('stun');
    traitor!.cooldowns = { descarga: 100 };
    const [before, hurt] = [traitor!.damage, soldier!.damage];
    thinkTick(world);
    const next = aiCommands(world, rules);
    expect(next).toEqual([{ type: 'ability', player: 2, unit: 1, ability: 'zarpazo' }]);
    step(world, rules, next);
    // Los 30 del zarpazo, y se cura la mitad.
    expect(soldier!.damage).toBeGreaterThanOrEqual(hurt + 30);
    expect(traitor!.damage).toBeLessThanOrEqual(before - 15);
    // Y en la partida, aunque ningún jugador lleve IA.
    const { world: alone } = scripted(true);
    play(alone, 40);
    expect(alone.units[0]!.cooldowns.descarga).toBeGreaterThan(0);
  });

  it('cura al más herido, pero no da vida si le falta a él', () => {
    const world = fight('lohloboh', [ai('rolca', 10.5), ai('can', 11.5), ai('can', 10.5, 11.5)]);
    world.units[1]!.damage = 20;
    world.units[2]!.damage = 40;
    expect(abilities(world)).toEqual([
      { type: 'ability', player: 2, unit: 1, ability: 'pizza', target: 3 },
    ]);
    // Si nadie está herido, nada.
    world.units[1]!.damage = 0;
    world.units[2]!.damage = 0;
    expect(abilities(world)).toEqual([]);
    const tired = fight('sergones', [ai('trofollo', 10.5), ai('soldado', 11.5)]);
    tired.units[1]!.damage = 50;
    expect(abilities(tired)).toHaveLength(1);
    tired.units[0]!.damage = 400;
    expect(abilities(tired)).toEqual([]);
  });

  it('con furia o con prisa, solo cuando pelea', () => {
    const calm = fight('lohloboh', [ai('titoh', 10.5)]);
    expect(abilities(calm)).toEqual([]);
    const angry = fight('lohloboh', [ai('titoh', 10.5), enemy(14.5)]);
    expect(abilities(angry)).toEqual([
      { type: 'ability', player: 2, unit: 1, ability: 'furia-roja' },
    ]);
  });

  it('un aldeano de los Querberos se sacrifica si los de alrededor lo necesitan de verdad', () => {
    // Dos aldeanos junto a dos sangrientos heridos.
    const troops = (damage: number) => {
      const world = fight(
        'querberos',
        [
          ai('aldeano', 10.5),
          ai('aldeano', 10.5, 9.5),
          ai('sangriento', 11.5),
          ai('sangriento', 10.5, 11.5),
        ],
        ['nueva-era', 'etapa-serrana'],
      );
      world.units[2]!.damage = damage;
      world.units[3]!.damage = damage;
      return abilities(world);
    };
    expect(troops(30)).toEqual([]);
    // Solo uno de los dos aldeanos: el otro no se sacrifica por los mismos heridos.
    expect(troops(80)).toEqual([{ type: 'ability', player: 2, unit: 1, ability: 'sacrificio' }]);
  });
});

describe('IA: asentamientos abandonados', () => {
  /**
   * La IA (jugador 1, en su última edad salvo que diga `techs`, con 2000 de cada
   * recurso salvo que digan `food` y `gold`, y 16 aldeanos sin nada que recoger) en el minuto
   * 12, con un asentamiento en `site`; el rival, al otro lado. Con niebla: el
   * asentamiento no se ve al principio. Devuelve dónde tiene centros urbanos tras
   * unos minutos.
   */
  function towns(
    difficulty: Difficulty,
    site: { x: number; y: number },
    { techs = ['nueva-era', 'etapa-serrana'], food = 2000, gold = 2000 } = {},
  ): number[][] {
    const world = createWorld(
      {
        seed: 3,
        map: flatMap(56, 56),
        players: [
          {
            id: 1,
            name: 'IA',
            team: 'azul',
            ai: difficulty,
            techs,
            resources: { comida: food, madera: 2000, oro: gold },
          },
          { id: 2, name: 'Rival', team: 'rojo' },
        ],
        buildings: [
          { owner: 1, kind: 'centro-urbano', x: 4, y: 4 },
          { owner: 2, kind: 'centro-urbano', x: 50, y: 50 },
        ],
        nodes: [{ kind: 'asentamiento', ...site }],
        units: Array.from({ length: 16 }, (_, k) => ({
          owner: 1,
          kind: 'aldeano',
          x: 9.5 + (k % 4),
          y: 9.5 + Math.floor(k / 4),
        })),
      },
      rules,
    );
    world.tick = 12 * MINUTE;
    play(world, 3 * MINUTE);
    return world.buildings
      .filter((b) => b.owner === 1 && b.kind === 'centro-urbano')
      .map((b) => [b.x, b.y]);
  }

  it('en normal va al asentamiento libre (aunque no lo haya visto) y levanta otro centro urbano', () => {
    expect(towns('normal', { x: 26, y: 4 })).toEqual([
      [4, 4],
      [26, 4],
    ]);
  });

  it('en fácil no; antes de su última edad, tampoco; y nunca cerca del enemigo', () => {
    expect(towns('facil', { x: 26, y: 4 })).toEqual([[4, 4]]);
    // Sin comida (ni oro de sobra para comprarla en el mercado) no puede pasar a la Etapa
    // Serrana, aunque le llega para el centro urbano.
    expect(towns('normal', { x: 26, y: 4 }, { techs: ['nueva-era'], food: 0, gold: 400 })).toEqual([
      [4, 4],
    ]);
    expect(towns('dificil', { x: 44, y: 30 })).toEqual([[4, 4]]);
  });
});

describe('IA: usa todo lo que hay', () => {
  /**
   * Lo que la IA deja fuera a propósito, con su porqué. Un edificio nuevo que no esté
   * aquí tiene que tener un papel para la IA (si no, este test lo dice).
   */
  const NOT_FOR_AI: Readonly<Record<string, string>> = {
    muralla: 'no amuralla su base',
    puerta: 'no amuralla su base',
    muelle: 'no juega en el agua',
  };
  const villager = Object.values(rules.units).find(
    (u) => u.gatherer && u.builds?.length && u.domain === 'land',
  )!;

  it('cada edificio que levanta el aldeano de cada raza tiene un papel para la IA', () => {
    const missing = CATALOG.races.flatMap((race) =>
      (villager.builds ?? [])
        .filter((kind) => !NOT_FOR_AI[kind] && aiBuildingRole(rules, kind, race.id) === null)
        .map((kind) => `${race.name}: ${kind}`),
    );
    expect(missing).toEqual([]);
    // Y los de la lista siguen sin papel: si se lo dan, sobran ahí.
    for (const kind of Object.keys(NOT_FOR_AI)) {
      expect(aiBuildingRole(rules, kind, 'sergones'), kind).toBeNull();
    }
  });

  const landArmy = (type: { attack?: unknown; gatherer?: unknown; domain: string }) =>
    Boolean(type.attack && !type.gatherer && type.domain === 'land');

  it('entrena todo lo que sale de sus edificios: tropa de tierra, sanadores, criaturas, aldeanos y héroes', () => {
    const unused: string[] = [];
    for (const race of CATALOG.races) {
      for (const kind of villager.builds ?? []) {
        const role = aiBuildingRole(rules, kind, race.id);
        if (role === null) continue;
        for (const unit of rules.buildings?.[kind]?.trains ?? []) {
          const type = rules.units[unit];
          if (!type || !raceTrains(rules, race.id, unit)) continue;
          const used =
            role === 'centro'
              ? type === villager || Boolean(type.hero)
              : role === 'sanadores'
                ? Boolean(type.heal) || landArmy(type)
                : // Las de apoyo que no pelean (el Dron de escudo) también las entrena.
                  landArmy(type) || Boolean(type.aura);
          if (!used) unused.push(`${race.name}: ${unit} (${kind})`);
        }
      }
    }
    expect(unused).toEqual([]);
  });

  it('cada tecnología se investiga en un edificio que la IA levanta', () => {
    const ages = new Set(CATALOG.ages.map((a) => a.id));
    const orphan = Object.values(rules.techs ?? {})
      .filter((t) => !ages.has(t.id))
      .flatMap((t) =>
        CATALOG.races
          .filter((race) => !t.race || t.race === race.id)
          .filter((race) => aiBuildingRole(rules, t.building, race.id) === null)
          .map((race) => `${race.name}: ${t.id} (${t.building})`),
      );
    expect(orphan).toEqual([]);
  });
});
