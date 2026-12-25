import type { Rules } from './rules';
import { isPassable } from './terrain';
import type { Building, Point, ResourceNode, World } from './world';

/** Casillas que ocupa algo: esquina (x, y) de la casilla de menor índice, ancho y alto. */
export interface Footprint {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BuildingSpawn {
  owner: number;
  kind: string;
  /** Casilla de la esquina superior (la de menor x e y). */
  x: number;
  y: number;
  /** La raza de la que entrena, si no es la de su dueño. */
  race?: string;
  /** La raza de quien lo levantó, si no es la de su dueño (solo cambia el dibujo). */
  look?: string;
}

export interface NodeSpawn {
  kind: string;
  /** Casilla de la esquina superior (la de menor x e y). */
  x: number;
  y: number;
  /** Cantidad inicial; si no se da, la del tipo de nodo. */
  amount?: number;
}

export function buildingFootprint(
  rules: Rules,
  building: Pick<Building, 'kind' | 'x' | 'y'>,
): Footprint {
  const size = rules.buildings?.[building.kind]?.size ?? [1, 1];
  return { x: building.x, y: building.y, w: size[0], h: size[1] };
}

export function nodeFootprint(
  rules: Rules,
  node: Pick<ResourceNode, 'kind' | 'x' | 'y'>,
): Footprint {
  const size = rules.nodes?.[node.kind]?.size ?? [1, 1];
  return { x: node.x, y: node.y, w: size[0], h: size[1] };
}

export function footprintCenter(f: Footprint): Point {
  return { x: f.x + f.w / 2, y: f.y + f.h / 2 };
}

interface CacheEntry {
  revision: number;
  owners: Int32Array;
  /** Como `owners`, sin lo que se puede pisar (granjas): lo que usa la navegación. */
  blocked: Int32Array;
}

const cache = new WeakMap<World['map'], CacheEntry>();

/**
 * Qué ocupa cada casilla: el id del edificio o nodo que cierra el paso (0 si
 * está libre), en el índice i + j * width. Se recalcula solo cuando cambia
 * `obstacleRevision`.
 */
export function occupancy(world: World, rules: Rules): Int32Array {
  return occupancyEntry(world, rules).owners;
}

/** Como `occupancy`, pero sin los edificios que se pueden pisar: lo que cierra el paso. */
export function blockedTiles(world: World, rules: Rules): Int32Array {
  return occupancyEntry(world, rules).blocked;
}

function occupancyEntry(world: World, rules: Rules): CacheEntry {
  const entry = cache.get(world.map);
  if (entry && entry.revision === world.obstacleRevision) return entry;
  const { width, height } = world.map;
  const owners = new Int32Array(width * height);
  let walkable = false;
  for (const b of world.buildings) {
    mark(owners, width, height, buildingFootprint(rules, b), b.id);
    if (rules.buildings?.[b.kind]?.blocking === false) walkable = true;
  }
  for (const n of world.nodes) {
    if (rules.nodes?.[n.kind]?.blocking === false) continue;
    mark(owners, width, height, nodeFootprint(rules, n), n.id);
  }
  let blocked = owners;
  if (walkable) {
    blocked = Int32Array.from(owners);
    for (const b of world.buildings) {
      if (rules.buildings?.[b.kind]?.blocking === false) {
        mark(blocked, width, height, buildingFootprint(rules, b), 0);
      }
    }
  }
  const fresh = { revision: world.obstacleRevision, owners, blocked };
  cache.set(world.map, fresh);
  return fresh;
}

function mark(owners: Int32Array, width: number, height: number, f: Footprint, id: number): void {
  for (let j = Math.max(0, f.y); j < Math.min(height, f.y + f.h); j++) {
    for (let i = Math.max(0, f.x); i < Math.min(width, f.x + f.w); i++) owners[i + j * width] = id;
  }
}

/** Edificio o nodo que ocupa la casilla (i, j), o null. */
export function structureAt(
  world: World,
  rules: Rules,
  i: number,
  j: number,
): Building | ResourceNode | null {
  const { width, height } = world.map;
  if (i < 0 || j < 0 || i >= width || j >= height) return null;
  const id = occupancy(world, rules)[i + j * width] ?? 0;
  if (id === 0) return null;
  return world.buildings.find((b) => b.id === id) ?? world.nodes.find((n) => n.id === id) ?? null;
}

/**
 * Dónde se pone algo: en tierra (casi todo), en el agua (los peces) o en el agua
 * junto a la orilla (el muelle: se construye desde tierra y los barcos llegan a él).
 */
export type Placement = 'land' | 'water' | 'shore';

/** Dónde va un edificio o un nodo según sus reglas. */
export function placementOf(rules: Rules, kind: string): Placement {
  if (rules.buildings?.[kind]?.dock) return 'shore';
  if (rules.nodes?.[kind]?.water) return 'water';
  return 'land';
}

/**
 * Por qué no se puede poner algo en esas casillas (en español), o null si se
 * puede: tiene que caber en el mapa, en tierra (o en el agua, según `where`) y
 * sin pisar otro edificio o nodo.
 */
export function placementProblem(
  world: World,
  rules: Rules,
  f: Footprint,
  owners: Int32Array = occupancy(world, rules),
  where: Placement = 'land',
): string | null {
  const { width, height } = world.map;
  if (f.x < 0 || f.y < 0 || f.x + f.w > width || f.y + f.h > height) return 'se sale del mapa';
  const domain = where === 'land' ? 'land' : 'water';
  for (let j = f.y; j < f.y + f.h; j++) {
    for (let i = f.x; i < f.x + f.w; i++) {
      if (!isPassable(world.map, rules, domain, i + 0.5, j + 0.5)) {
        return domain === 'land' ? 'no está en tierra' : 'no está en el agua';
      }
      if (owners[i + j * width] !== 0) return 'pisa otro edificio o nodo';
    }
  }
  if (where === 'shore' && !touchesLand(world, rules, f, owners))
    return 'no está junto a la orilla';
  return null;
}

/** ¿Hay alguna casilla de tierra libre pegada al borde (de lado, no en diagonal)? */
function touchesLand(world: World, rules: Rules, f: Footprint, owners: Int32Array): boolean {
  const { width } = world.map;
  const free = (i: number, j: number) =>
    isPassable(world.map, rules, 'land', i + 0.5, j + 0.5) && owners[i + j * width] === 0;
  for (let i = f.x; i < f.x + f.w; i++) {
    if (free(i, f.y - 1) || free(i, f.y + f.h)) return true;
  }
  for (let j = f.y; j < f.y + f.h; j++) {
    if (free(f.x - 1, j) || free(f.x + f.w, j)) return true;
  }
  return false;
}

/**
 * La raza de cuyo estilo es un edificio: la de quien lo levantó. Uno que cambia de
 * dueño sigue siendo como era (las casas de Gonzard, aunque las tomen los Sevix).
 */
export function buildingLook(world: World, building: Building): string {
  return (
    building.look ?? building.race ?? world.players.find((p) => p.id === building.owner)?.race ?? ''
  );
}

/** Pone un edificio en el mapa. `owners` sirve para colocar muchos seguidos sin recalcular. */
export function placeBuilding(
  world: World,
  rules: Rules,
  spawn: BuildingSpawn,
  owners?: Int32Array,
): Building {
  if (!rules.buildings?.[spawn.kind])
    throw new Error(`Tipo de edificio desconocido: ${spawn.kind}`);
  if (!world.players.some((p) => p.id === spawn.owner)) {
    throw new Error(`Jugador desconocido: ${spawn.owner}`);
  }
  const f = buildingFootprint(rules, spawn);
  const grid = owners ?? occupancy(world, rules);
  const problem = placementProblem(world, rules, f, grid, placementOf(rules, spawn.kind));
  if (problem) throw new Error(`No se puede poner ${spawn.kind} en (${f.x}, ${f.y}): ${problem}`);
  const building: Building = {
    id: world.nextId++,
    owner: spawn.owner,
    kind: spawn.kind,
    x: f.x,
    y: f.y,
    queue: [],
    progress: 0,
    built: true,
    work: 0,
    rally: null,
    damage: 0,
    shot: null,
    ...(spawn.race ? { race: spawn.race } : {}),
    ...(spawn.look ? { look: spawn.look } : {}),
  };
  world.buildings.push(building);
  mark(grid, world.map.width, world.map.height, f, building.id);
  world.obstacleRevision++;
  return building;
}

/** Pone un nodo de recurso en el mapa. `owners` sirve para colocar muchos seguidos sin recalcular. */
export function placeNode(
  world: World,
  rules: Rules,
  spawn: NodeSpawn,
  owners?: Int32Array,
): ResourceNode {
  const type = rules.nodes?.[spawn.kind];
  if (!type) throw new Error(`Tipo de nodo desconocido: ${spawn.kind}`);
  const f = nodeFootprint(rules, spawn);
  const grid = owners ?? occupancy(world, rules);
  const problem = placementProblem(world, rules, f, grid, placementOf(rules, spawn.kind));
  if (problem) throw new Error(`No se puede poner ${spawn.kind} en (${f.x}, ${f.y}): ${problem}`);
  const node: ResourceNode = {
    id: world.nextId++,
    kind: spawn.kind,
    x: f.x,
    y: f.y,
    amount: spawn.amount ?? type.amount,
  };
  world.nodes.push(node);
  if (type.blocking !== false) mark(grid, world.map.width, world.map.height, f, node.id);
  world.obstacleRevision++;
  return node;
}

/** Quita un edificio del mapa (destruido): sus casillas quedan libres. */
export function removeBuilding(world: World, id: number): void {
  const index = world.buildings.findIndex((b) => b.id === id);
  if (index < 0) return;
  world.buildings.splice(index, 1);
  world.obstacleRevision++;
}

/** Quita un nodo del mapa (agotado): sus casillas quedan libres. */
export function removeNode(world: World, id: number): void {
  const index = world.nodes.findIndex((n) => n.id === id);
  if (index < 0) return;
  world.nodes.splice(index, 1);
  world.obstacleRevision++;
}

/** ¿Se pisan esas casillas? */
function overlaps(a: Footprint, b: Footprint): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Los asentamientos abandonados (nodos con `settlement`) que pisan esas casillas. */
export function settlementsUnder(world: World, rules: Rules, f: Footprint): ResourceNode[] {
  return world.nodes.filter(
    (n) => rules.nodes?.[n.kind]?.settlement && overlaps(nodeFootprint(rules, n), f),
  );
}

/** El asentamiento abandonado que ocupa justo esas casillas, o null. */
export function settlementAt(world: World, rules: Rules, f: Footprint): ResourceNode | null {
  return (
    settlementsUnder(world, rules, f).find((n) => {
      const g = nodeFootprint(rules, n);
      return g.x === f.x && g.y === f.y && g.w === f.w && g.h === f.h;
    }) ?? null
  );
}

/**
 * Deja un asentamiento abandonado en esas casillas, si las reglas tienen uno y
 * cabe (al caer un centro urbano: el sitio vuelve a quedar libre).
 */
export function restoreSettlement(world: World, rules: Rules, f: Footprint): void {
  const kind = Object.values(rules.nodes ?? {}).find((n) => n.settlement);
  if (!kind || settlementAt(world, rules, f)) return;
  const size = kind.size;
  const spot = {
    x: f.x + Math.floor((f.w - size[0]) / 2),
    y: f.y + Math.floor((f.h - size[1]) / 2),
  };
  if (placementProblem(world, rules, { ...spot, w: size[0], h: size[1] })) return;
  placeNode(world, rules, { kind: kind.id, ...spot });
}

/**
 * Para crear un mundo: ¿queda ese asentamiento debajo de alguno de esos edificios?
 * (un centro urbano puesto en el mapa encima de uno: ya está ocupado).
 */
export function settlementSpawnsUnder(
  rules: Rules,
  buildings: readonly BuildingSpawn[],
): (spawn: NodeSpawn) => boolean {
  const feet = buildings.map((b) => buildingFootprint(rules, b));
  return (spawn) =>
    Boolean(rules.nodes?.[spawn.kind]?.settlement) &&
    feet.some((f) => overlaps(f, nodeFootprint(rules, spawn)));
}
