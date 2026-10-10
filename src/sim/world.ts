import { SIM_TICKS_PER_SECOND } from './constants';
import { type RngState, seedRng } from './rng';
import type { Rules } from './rules';

export interface Point {
  x: number;
  y: number;
}

/** Mapa de la simulación. Coordenadas continuas: la casilla (i, j) ocupa [i, i+1) x [j, j+1). */
export interface MapState {
  width: number;
  height: number;
}

export interface Player {
  id: number;
  name: string;
  /** Id del color de equipo (src/data/teams.json). */
  team: string;
}

export interface Unit {
  id: number;
  owner: number;
  kind: string;
  x: number;
  y: number;
  /** Posición en el tick anterior: el render interpola entre ambas. */
  px: number;
  py: number;
  target: Point | null;
}

export interface World {
  tick: number;
  rng: RngState;
  map: MapState;
  players: Player[];
  units: Unit[];
  nextId: number;
}

export type Command =
  | { type: 'move'; player: number; units: number[]; x: number; y: number }
  | { type: 'stop'; player: number; units: number[] };

export interface UnitSpawn {
  owner: number;
  kind: string;
  x: number;
  y: number;
}

export interface WorldOptions {
  seed: number;
  map: MapState;
  players: Player[];
  units?: UnitSpawn[];
}

export function createWorld(options: WorldOptions, rules: Rules): World {
  const world: World = {
    tick: 0,
    rng: seedRng(options.seed),
    map: { ...options.map },
    players: options.players.map((p) => ({ ...p })),
    units: [],
    nextId: 1,
  };
  for (const spawn of options.units ?? []) spawnUnit(world, rules, spawn);
  return world;
}

export function spawnUnit(world: World, rules: Rules, spawn: UnitSpawn): Unit {
  if (!rules.units[spawn.kind]) throw new Error(`Tipo de unidad desconocido: ${spawn.kind}`);
  if (!world.players.some((p) => p.id === spawn.owner)) {
    throw new Error(`Jugador desconocido: ${spawn.owner}`);
  }
  const x = clamp(spawn.x, 0, world.map.width);
  const y = clamp(spawn.y, 0, world.map.height);
  const unit: Unit = {
    id: world.nextId++,
    owner: spawn.owner,
    kind: spawn.kind,
    x,
    y,
    px: x,
    py: y,
    target: null,
  };
  world.units.push(unit);
  return unit;
}

/** Avanza la simulación un tick (1 / SIM_TICKS_PER_SECOND segundos). */
export function step(world: World, rules: Rules, commands: readonly Command[] = []): void {
  if (commands.length > 0) applyCommands(world, commands);

  const dt = 1 / SIM_TICKS_PER_SECOND;
  for (const unit of world.units) {
    unit.px = unit.x;
    unit.py = unit.y;
    if (!unit.target) continue;
    const type = rules.units[unit.kind];
    if (!type) continue;
    const dx = unit.target.x - unit.x;
    const dy = unit.target.y - unit.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const stride = type.speed * dt;
    if (dist <= stride) {
      unit.x = unit.target.x;
      unit.y = unit.target.y;
      unit.target = null;
    } else {
      unit.x += (dx / dist) * stride;
      unit.y += (dy / dist) * stride;
    }
  }
  world.tick++;
}

function applyCommands(world: World, commands: readonly Command[]): void {
  const byId = new Map(world.units.map((u) => [u.id, u]));
  for (const command of commands) {
    for (const id of command.units) {
      const unit = byId.get(id);
      // Solo se obedecen órdenes del dueño de la unidad.
      if (!unit || unit.owner !== command.player) continue;
      if (command.type === 'move') {
        unit.target = {
          x: clamp(command.x, 0, world.map.width),
          y: clamp(command.y, 0, world.map.height),
        };
      } else {
        unit.target = null;
      }
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
