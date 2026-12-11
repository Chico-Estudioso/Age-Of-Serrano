import { SIM_TICKS_PER_SECOND } from './constants';
import { isDefeated } from './outcome';
import type { Rules } from './rules';
import { type CompareOp, compare } from './triggers';
import type { World } from './world';

/** Zona rectangular del mapa con nombre (casillas enteras desde x, y). */
export interface Region {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ObjectiveBase {
  id: string;
  /** Lo que lee el jugador. */
  text: string;
  /** Secundario: no hace falta para ganar. */
  optional: boolean;
  /** Escondido hasta que un trigger lo enseña: mientras, ni se ve ni cuenta. */
  hidden: boolean;
}

/** Lo que hay que conseguir en una misión. Cumplido una vez, queda cumplido. */
export type Objective = ObjectiveBase &
  (
    | /** Derrotar a un jugador: que no le queden edificios ni unidades. */
      { type: 'conquer'; player: number }
      /** Que a un jugador no le quede nada de un tipo (edificio o unidad). */
    | { type: 'destroy'; player: number; kind: string }
    /** Tener al menos `count` edificios acabados de un tipo. */
    | { type: 'build'; kind: string; count: number }
    /** Tener al menos `count` unidades de un tipo (entrenarlas, por ejemplo). */
    | { type: 'units'; kind: string; count: number }
    /** Tener guardado al menos `amount` de un recurso. */
    | { type: 'gather'; resource: string; amount: number }
    /** Llevar una unidad (de un tipo, o cualquiera) a una región. */
    | { type: 'reach'; region: string; kind: string | null }
    /** Aguantar hasta el minuto `minutes`. */
    | { type: 'survive'; minutes: number }
    /** Que una variable de los triggers llegue a un valor (un reloj, un contador…). */
    | { type: 'variable'; name: string; op: CompareOp; value: number }
  );

/** Además de quedarse sin nada, cuándo se pierde una misión. */
export type DefeatCondition =
  /** Se acaba el tiempo sin haber cumplido los objetivos. */
  | { type: 'timeLimit'; minutes: number }
  /** Se pierde todo lo de un tipo (el centro urbano, un héroe…). */
  | { type: 'lose'; kind: string };

/** La misión de la partida: para quién son los objetivos y cuáles se han cumplido. */
export interface MissionState {
  /** El jugador que juega la misión. */
  player: number;
  objectives: Objective[];
  defeat: DefeatCondition[];
  regions: Region[];
  /** Ids de los objetivos cumplidos, en el orden en que se cumplieron. */
  done: string[];
}

/** Cada cuántos ticks se miran los objetivos (un segundo). */
const LOOK = SIM_TICKS_PER_SECOND;

/** Mira los objetivos (una vez por segundo) y apunta los que se acaban de cumplir. */
export function updateMission(world: World, rules: Rules): void {
  const mission = world.mission;
  if (!mission || world.tick % LOOK !== 0) return;
  for (const objective of mission.objectives) {
    // Los escondidos no cuentan hasta que un trigger los enseña.
    if (objective.hidden || mission.done.includes(objective.id)) continue;
    if (achieved(world, rules, mission, objective)) mission.done.push(objective.id);
  }
}

function achieved(world: World, rules: Rules, mission: MissionState, o: Objective): boolean {
  const player = mission.player;
  switch (o.type) {
    case 'conquer':
      return isDefeated(world, rules, o.player);
    case 'destroy':
      return countOwned(world, o.player, o.kind) === 0;
    case 'build':
      return (
        world.buildings.filter((b) => b.owner === player && b.kind === o.kind && b.built).length >=
        o.count
      );
    case 'units':
      return world.units.filter((u) => u.owner === player && u.kind === o.kind).length >= o.count;
    case 'gather':
      return (world.players.find((p) => p.id === player)?.resources[o.resource] ?? 0) >= o.amount;
    case 'reach': {
      const r = mission.regions.find((region) => region.id === o.region);
      if (!r) return false;
      return world.units.some(
        (u) =>
          u.owner === player &&
          (o.kind === null || u.kind === o.kind) &&
          u.x >= r.x &&
          u.x < r.x + r.width &&
          u.y >= r.y &&
          u.y < r.y + r.height,
      );
    }
    case 'survive':
      return world.tick >= minuteTicks(o.minutes);
    case 'variable':
      return compare(world.script?.variables[o.name] ?? 0, o.op, o.value);
  }
}

/** Edificios y unidades de un tipo que tiene un jugador (los cimientos también cuentan). */
function countOwned(world: World, player: number, kind: string): number {
  return (
    world.buildings.filter((b) => b.owner === player && b.kind === kind).length +
    world.units.filter((u) => u.owner === player && u.kind === kind).length
  );
}

/** Ticks que dura un número de minutos de juego. */
function minuteTicks(m: number): number {
  return Math.round(m * 60 * SIM_TICKS_PER_SECOND);
}
