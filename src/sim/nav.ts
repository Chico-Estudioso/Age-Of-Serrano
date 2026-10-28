import type { Domain, Rules } from './rules';
import { sideOf } from './sides';
import { blockedTiles, buildingFootprint } from './structures';
import { tileAt, type MapState } from './terrain';
import type { World } from './world';

/**
 * Rejilla de navegación de un dominio (tierra o agua), derivada del mapa, los
 * edificios y nodos, y las reglas. No forma parte del estado de la partida: se
 * recalcula cuando hace falta.
 */
export interface NavGrid {
  width: number;
  height: number;
  /** 1 si la casilla (i, j), en el índice i + j * width, es transitable. */
  passable: Uint8Array;
  /**
   * Lo mismo con un borde de casillas bloqueadas alrededor, en el índice
   * (i + 1) + (j + 1) * (width + 2): el A* no tiene que comprobar los límites.
   */
  framed: Uint8Array;
  /**
   * Zona conexa de cada casilla (0 = no transitable). Dos casillas con la misma
   * zona están unidas por algún camino; si no, no hace falta buscarlo.
   */
  zone: Int32Array;
}

interface CacheEntry {
  rows: readonly string[];
  terrains: Rules['terrains'];
  obstacles: number;
  /** Por dominio, o por dominio y bando (`land:2`) si ese bando tiene puertas. */
  grids: Map<string, NavGrid>;
  /** Casillas de las puertas de cada bando (por las que pasan sus unidades). */
  gates: Map<number, number[]> | null;
}

const cache = new WeakMap<MapState, CacheEntry>();

/**
 * Rejilla de navegación de la partida para un dominio, cacheada mientras no
 * cambien el terreno ni los edificios y nodos. Con `owner`, las puertas de su
 * bando se pueden cruzar (las de sus aliados también; las de los demás, no).
 */
export function navGrid(world: World, rules: Rules, domain: Domain, owner = 0): NavGrid {
  const map = world.map;
  let entry = cache.get(map);
  if (
    !entry ||
    entry.terrains !== rules.terrains ||
    entry.obstacles !== world.obstacleRevision ||
    !sameRows(entry.rows, map.terrain)
  ) {
    entry = {
      rows: [...map.terrain],
      terrains: rules.terrains,
      obstacles: world.obstacleRevision,
      grids: new Map(),
      gates: gateTiles(world, rules),
    };
    cache.set(map, entry);
  }
  const side = owner > 0 ? sideOf(world, owner) : 0;
  const open = side > 0 ? entry.gates?.get(side) : undefined;
  const key = open ? `${domain}:${side}` : domain;
  let grid = entry.grids.get(key);
  if (!grid) {
    let blocked: ArrayLike<number> | null =
      world.buildings.length + world.nodes.length > 0 ? blockedTiles(world, rules) : null;
    if (blocked && open) {
      const copy = Int32Array.from(blocked);
      for (const n of open) copy[n] = 0;
      blocked = copy;
    }
    grid = buildNavGrid(map, rules, domain, blocked);
    entry.grids.set(key, grid);
  }
  return grid;
}

/**
 * La rejilla de un dominio para las unidades de un dueño, guardada en `grids`
 * durante un recorrido por todas las unidades (para no buscarla en cada una).
 */
export function ownGrid(
  grids: Map<number, NavGrid>,
  world: World,
  rules: Rules,
  domain: Domain,
  owner: number,
): NavGrid {
  const key = owner * 2 + (domain === 'land' ? 0 : 1);
  let grid = grids.get(key);
  if (!grid) {
    grid = navGrid(world, rules, domain, owner);
    grids.set(key, grid);
  }
  return grid;
}

/** Las casillas de las puertas de cada bando, o null si no hay ninguna. */
function gateTiles(world: World, rules: Rules): Map<number, number[]> | null {
  let gates: Map<number, number[]> | null = null;
  const { width, height } = world.map;
  for (const b of world.buildings) {
    if (!rules.buildings?.[b.kind]?.gate) continue;
    gates ??= new Map();
    const side = sideOf(world, b.owner);
    const tiles = gates.get(side) ?? [];
    const f = buildingFootprint(rules, b);
    for (let j = f.y; j < f.y + f.h; j++) {
      for (let i = f.x; i < f.x + f.w; i++) {
        if (i >= 0 && j >= 0 && i < width && j < height) tiles.push(i + j * width);
      }
    }
    gates.set(side, tiles);
  }
  return gates;
}

/** Rejilla de un mapa; `blocked` marca (distinto de 0) las casillas ocupadas por edificios o nodos. */
export function buildNavGrid(
  map: MapState,
  rules: Rules,
  domain: Domain,
  blocked: ArrayLike<number> | null = null,
): NavGrid {
  const { width, height } = map;
  const passable = new Uint8Array(width * height);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const n = i + j * width;
      const terrain = rules.terrains[tileAt(map, i, j)];
      const ok = terrain ? (domain === 'land' ? terrain.land : terrain.water) : false;
      passable[n] = ok && !blocked?.[n] ? 1 : 0;
    }
  }
  const framed = new Uint8Array((width + 2) * (height + 2));
  for (let j = 0; j < height; j++) {
    framed.set(passable.subarray(j * width, (j + 1) * width), (j + 1) * (width + 2) + 1);
  }
  return { width, height, passable, framed, zone: labelZones(width, height, passable) };
}

/** ¿Es transitable la casilla (i, j)? Fuera del mapa, no. */
export function passableTile(grid: NavGrid, i: number, j: number): boolean {
  if (i < 0 || j < 0 || i >= grid.width || j >= grid.height) return false;
  return grid.passable[i + j * grid.width] === 1;
}

/** Zona de la casilla que contiene el punto (x, y); 0 si no es transitable o está fuera. */
export function zoneAt(grid: NavGrid, x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  if (i < 0 || j < 0 || i >= grid.width || j >= grid.height) return 0;
  return grid.zone[i + j * grid.width] ?? 0;
}

/**
 * Zonas por relleno con vecindad de 4. Basta con 4 porque el movimiento en
 * diagonal solo se permite si las dos casillas laterales son transitables.
 */
function labelZones(width: number, height: number, passable: Uint8Array): Int32Array {
  const zone = new Int32Array(width * height);
  const stack = new Int32Array(width * height);
  let next = 0;
  for (let start = 0; start < zone.length; start++) {
    if (passable[start] !== 1 || zone[start] !== 0) continue;
    next++;
    zone[start] = next;
    let top = 0;
    stack[top++] = start;
    while (top > 0) {
      const n = stack[--top]!;
      const i = n % width;
      const j = (n - i) / width;
      if (i > 0) top = visit(n - 1, top);
      if (i < width - 1) top = visit(n + 1, top);
      if (j > 0) top = visit(n - width, top);
      if (j < height - 1) top = visit(n + width, top);
    }
  }
  return zone;

  function visit(n: number, top: number): number {
    if (passable[n] !== 1 || zone[n] !== 0) return top;
    zone[n] = next;
    stack[top] = n;
    return top + 1;
  }
}

function sameRows(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false;
  return true;
}
