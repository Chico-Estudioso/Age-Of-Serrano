import { SIM_TICKS_PER_SECOND } from './constants';
import { createFog, type FogState, updateFog } from './fog';
import { type RngState, seedRng } from './rng';
import type { Rules } from './rules';
import { isPassable, type MapState } from './terrain';

export type { MapState } from './terrain';

export interface Point {
  x: number;
  y: number;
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
  /** Niebla de guerra; null si el mapa la tiene desactivada. */
  fog: FogState | null;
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
  /** Niebla de guerra (activada por defecto). */
  fog?: boolean;
}

export function createWorld(options: WorldOptions, rules: Rules): World {
  const world: World = {
    tick: 0,
    rng: seedRng(options.seed),
    map: { ...options.map, terrain: [...options.map.terrain], heights: [...options.map.heights] },
    players: options.players.map((p) => ({ ...p })),
    units: [],
    nextId: 1,
    fog: null,
  };
  if (options.fog !== false) world.fog = createFog(world);
  for (const spawn of options.units ?? []) spawnUnit(world, rules, spawn);
  updateFog(world, rules);
  return world;
}

export function spawnUnit(world: World, rules: Rules, spawn: UnitSpawn): Unit {
  const type = rules.units[spawn.kind];
  if (!type) throw new Error(`Tipo de unidad desconocido: ${spawn.kind}`);
  if (!world.players.some((p) => p.id === spawn.owner)) {
    throw new Error(`Jugador desconocido: ${spawn.owner}`);
  }
  const x = clampX(world, spawn.x);
  const y = clampY(world, spawn.y);
  if (!isPassable(world.map, rules, type.domain, x, y)) {
    throw new Error(`No se puede colocar ${spawn.kind} en (${x}, ${y}): terreno no transitable`);
  }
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
    const arrived = dist <= stride;
    const nx = arrived ? unit.target.x : unit.x + (dx / dist) * stride;
    const ny = arrived ? unit.target.y : unit.y + (dy / dist) * stride;
    // Sin pathfinding todavía (Fase 2): ante terreno no transitable, se detiene.
    if (!isPassable(world.map, rules, type.domain, nx, ny)) {
      unit.target = null;
      continue;
    }
    unit.x = nx;
    unit.y = ny;
    if (arrived) unit.target = null;
  }
  updateFog(world, rules);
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
        unit.target = { x: clampX(world, command.x), y: clampY(world, command.y) };
      } else {
        unit.target = null;
      }
    }
  }
}

/** Las coordenadas válidas van de 0 a justo antes del borde (la última casilla es width - 1). */
const EDGE = 1e-3;

function clampX(world: World, x: number): number {
  return clamp(x, 0, world.map.width - EDGE);
}

function clampY(world: World, y: number): number {
  return clamp(y, 0, world.map.height - EDGE);
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
