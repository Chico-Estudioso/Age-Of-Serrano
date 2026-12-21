import { mapToWorldOptions, parseMap } from '../../src/data/map-format';
import type { Difficulty } from '../../src/sim/ai';
import { SIM_TICKS_PER_SECOND } from '../../src/sim/constants';
import { outcomeFor } from '../../src/sim/outcome';
import type { Rules } from '../../src/sim/rules';
import { createWorld, step, type World } from '../../src/sim/world';

/** Una partida IA contra IA: el mapa, quién juega con qué dificultad y cuánto como mucho. */
export interface MatchSetup {
  /** Para el informe: qué se enfrenta y dónde. */
  label: string;
  /** El mapa sin validar (uno fijo o uno del generador). */
  map: unknown;
  /** Dificultad de cada jugador del mapa, por id. */
  ai: Readonly<Record<number, Difficulty>>;
  /** Raza de cada jugador, por id; sin ella, la que diga el mapa. */
  races?: Readonly<Record<number, string>>;
  /** Semilla del azar de la partida. */
  seed: number;
  /** Minutos de juego como mucho: si nadie ha ganado, empate. */
  maxMinutes: number;
}

/** Lo que hizo cada jugador en una partida. */
export interface PlayerStats {
  difficulty: Difficulty | null;
  race: string;
  /** Unidades entrenadas por tipo (las del principio no cuentan). */
  trained: Record<string, number>;
  /** Unidades que ha perdido, por tipo. */
  lost: Record<string, number>;
  buildingsLost: number;
  /** Militares y aldeanos que ha perdido (incluidos los del principio). */
  armyLost: number;
  villagersLost: number;
  /** Tecnologías investigadas al acabar (sin las edades). */
  techs: number;
  /** Minuto en que llegó a cada edad (sin la primera). */
  ages: Record<string, number>;
  /** Recursos sin gastar, de media a lo largo de la partida (mirados cada segundo). */
  meanStock: Record<string, number>;
  /** Lo más que tuvo a la vez. */
  peakVillagers: number;
  peakArmy: number;
  /** Lo que le quedaba al acabar. */
  finalVillagers: number;
  finalArmy: number;
  finalBuildings: number;
}

export interface MatchResult {
  label: string;
  /** Quién ganó, o null si se acabó el tiempo sin ganador. */
  winner: number | null;
  /** Minutos de juego que duró. */
  minutes: number;
  players: Record<number, PlayerStats>;
}

/** Cada cuántos ticks se mira la partida (un segundo). */
const LOOK = SIM_TICKS_PER_SECOND;

/** Militar: ataca y no recoge (como lo ve la IA). */
export function isArmy(rules: Rules, kind: string): boolean {
  const t = rules.units[kind];
  return Boolean(t?.attack && !t.gatherer);
}

function isVillager(rules: Rules, kind: string): boolean {
  return Boolean(rules.units[kind]?.gatherer && rules.units[kind]?.domain === 'land');
}

/** Juega una partida IA contra IA sin pantalla y cuenta lo que pasa en ella. */
export function playMatch(setup: MatchSetup, rules: Rules): MatchResult {
  const options = mapToWorldOptions(parseMap(setup.map), setup.seed);
  options.players = options.players.map((p) => ({
    ...p,
    ai: setup.ai[p.id] ?? null,
    race: setup.races?.[p.id] ?? p.race,
  }));
  const world = createWorld(options, rules);
  const ids = world.players.map((p) => p.id);
  const players: Record<number, PlayerStats> = {};
  for (const p of world.players) {
    players[p.id] = {
      difficulty: p.ai,
      race: p.race,
      trained: {},
      lost: {},
      buildingsLost: 0,
      armyLost: 0,
      villagersLost: 0,
      techs: 0,
      ages: {},
      meanStock: {},
      peakVillagers: 0,
      peakArmy: 0,
      finalVillagers: 0,
      finalArmy: 0,
      finalBuildings: 0,
    };
  }
  const ageIds = new Set((rules.ages ?? []).map((a) => a.id));
  let units = new Map(world.units.map((u) => [u.id, u]));
  let buildings = new Map(world.buildings.map((b) => [b.id, b]));
  const limit = setup.maxMinutes * 60 * SIM_TICKS_PER_SECOND;
  let winner: number | null = null;
  let looks = 0;

  for (let tick = 1; tick <= limit && winner === null; tick++) {
    step(world, rules);
    if (tick % LOOK !== 0) continue;
    const minute = tick / (60 * SIM_TICKS_PER_SECOND);
    const nowUnits = new Map(world.units.map((u) => [u.id, u]));
    for (const [id, u] of nowUnits) {
      const stats = players[u.owner];
      if (!units.has(id) && stats) add(stats.trained, u.kind);
    }
    for (const [id, u] of units) {
      const stats = players[u.owner];
      if (nowUnits.has(id) || !stats || !rules.units[u.kind]?.hp) continue;
      add(stats.lost, u.kind);
      if (isVillager(rules, u.kind)) stats.villagersLost++;
      else if (isArmy(rules, u.kind)) stats.armyLost++;
    }
    const nowBuildings = new Map(world.buildings.map((b) => [b.id, b]));
    for (const [id, b] of buildings) {
      const stats = players[b.owner];
      if (!nowBuildings.has(id) && stats) stats.buildingsLost++;
    }
    units = nowUnits;
    buildings = nowBuildings;
    looks++;
    for (const p of world.players) {
      const stats = players[p.id]!;
      for (const [resource, amount] of Object.entries(p.resources)) {
        stats.meanStock[resource] = (stats.meanStock[resource] ?? 0) + amount;
      }
      for (const tech of p.techs) {
        if (ageIds.has(tech) && stats.ages[tech] === undefined) stats.ages[tech] = round(minute);
      }
      const { villagers, army } = census(world, rules, p.id);
      stats.peakVillagers = Math.max(stats.peakVillagers, villagers);
      stats.peakArmy = Math.max(stats.peakArmy, army);
    }
    for (const id of ids) {
      if (outcomeFor(world, rules, id) === 'victoria') winner = id;
    }
  }

  for (const p of world.players) {
    const stats = players[p.id]!;
    for (const resource of Object.keys(stats.meanStock)) {
      stats.meanStock[resource] = Math.round(stats.meanStock[resource]! / Math.max(1, looks));
    }
    const { villagers, army } = census(world, rules, p.id);
    stats.finalVillagers = villagers;
    stats.finalArmy = army;
    stats.finalBuildings = world.buildings.filter((b) => b.owner === p.id).length;
    stats.techs = p.techs.filter((tech) => !ageIds.has(tech)).length;
  }
  return {
    label: setup.label,
    winner,
    minutes: round(world.tick / (60 * SIM_TICKS_PER_SECOND)),
    players,
  };
}

function census(world: World, rules: Rules, owner: number): { villagers: number; army: number } {
  let villagers = 0;
  let army = 0;
  for (const u of world.units) {
    if (u.owner !== owner) continue;
    if (isVillager(rules, u.kind)) villagers++;
    else if (isArmy(rules, u.kind)) army++;
  }
  return { villagers, army };
}

function add(counts: Record<string, number>, kind: string): void {
  counts[kind] = (counts[kind] ?? 0) + 1;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
