import { type NavGrid, passableTile, zoneAt } from './nav';

export interface PathPoint {
  x: number;
  y: number;
}

export interface PathResult {
  /** Puntos de paso en orden; el último es `goal`. */
  points: PathPoint[];
  /** Destino alcanzable que se ha usado (el pedido o el más cercano a él). */
  goal: PathPoint;
  /** Casillas que ha expandido el A* (medida del coste de la búsqueda). */
  expanded: number;
}

/** Distancia mínima a los bordes de la casilla cuando el destino se ajusta a la orilla. */
const GOAL_MARGIN = 0.05;

/**
 * Camino de `from` a `to` en la rejilla. Si `to` no es alcanzable (agua, roca,
 * otra isla), el destino pasa a ser el punto alcanzable más cercano. Devuelve
 * null si `from` no está en una casilla transitable.
 *
 * A* por casillas con 8 vecinos (en diagonal solo si las dos casillas laterales
 * son transitables), y después se estira la cuerda: se quitan los puntos
 * intermedios que se ven en línea recta.
 */
export function findPath(grid: NavGrid, from: PathPoint, to: PathPoint): PathResult | null {
  const zone = zoneAt(grid, from.x, from.y);
  if (zone === 0) return null;
  const goal = reachableGoal(grid, zone, to);
  if (hasLineOfSight(grid, from.x, from.y, goal.x, goal.y)) {
    return { points: [goal], goal, expanded: 0 };
  }

  const w = grid.width;
  const start = Math.floor(from.x) + Math.floor(from.y) * w;
  const end = Math.floor(goal.x) + Math.floor(goal.y) * w;
  const search = aStar(grid, start, end);
  if (!search) return null;

  // Centros de las casillas donde el camino cambia de dirección (en los tramos rectos
  // no hace falta mirar más), sin la de salida y con el destino exacto al final.
  const tiles = search.tiles;
  const centers: PathPoint[] = [];
  for (let k = 1; k < tiles.length - 1; k++) {
    const n = tiles[k]!;
    if (n - tiles[k - 1]! === tiles[k + 1]! - n) continue;
    centers.push({ x: (n % w) + 0.5, y: Math.floor(n / w) + 0.5 });
  }
  centers.push(goal);
  return { points: pullString(grid, from, centers), goal, expanded: search.expanded };
}

/**
 * ¿Se puede ir en línea recta de (x0, y0) a (x1, y1) sin pisar casillas no
 * transitables? Recorre todas las casillas que toca el segmento; si pasa justo
 * por una esquina, exige que las dos casillas laterales sean transitables.
 */
export function hasLineOfSight(
  grid: NavGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): boolean {
  let i = Math.floor(x0);
  let j = Math.floor(y0);
  const iEnd = Math.floor(x1);
  const jEnd = Math.floor(y1);
  if (!passableTile(grid, i, j)) return false;

  const dx = x1 - x0;
  const dy = y1 - y0;
  const stepI = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepJ = dy > 0 ? 1 : dy < 0 ? -1 : 0;
  const deltaX = stepI !== 0 ? Math.abs(1 / dx) : Infinity;
  const deltaY = stepJ !== 0 ? Math.abs(1 / dy) : Infinity;
  let maxX = stepI > 0 ? (i + 1 - x0) / dx : stepI < 0 ? (i - x0) / dx : Infinity;
  let maxY = stepJ > 0 ? (j + 1 - y0) / dy : stepJ < 0 ? (j - y0) / dy : Infinity;

  let remaining = Math.abs(iEnd - i) + Math.abs(jEnd - j);
  while (remaining > 0) {
    const needI = i !== iEnd;
    const needJ = j !== jEnd;
    if (needI && needJ && maxX === maxY) {
      // Justo por la esquina: no se cuela en diagonal entre dos casillas bloqueadas.
      if (!passableTile(grid, i + stepI, j) || !passableTile(grid, i, j + stepJ)) return false;
      i += stepI;
      j += stepJ;
      maxX += deltaX;
      maxY += deltaY;
      remaining -= 2;
    } else if (needI && (!needJ || maxX < maxY)) {
      i += stepI;
      maxX += deltaX;
      remaining--;
    } else {
      j += stepJ;
      maxY += deltaY;
      remaining--;
    }
    if (!passableTile(grid, i, j)) return false;
  }
  return true;
}

/**
 * El punto alcanzable desde la zona `zone` más cercano a `p`: el propio `p` si
 * su casilla es de esa zona; si no, el punto más cercano de la casilla más
 * cercana que sí lo sea (buscando por anillos alrededor de `p`).
 */
export function reachableGoal(grid: NavGrid, zone: number, p: PathPoint): PathPoint {
  const x = clamp(p.x, 0, grid.width - 1e-3);
  const y = clamp(p.y, 0, grid.height - 1e-3);
  const ci = Math.floor(x);
  const cj = Math.floor(y);
  if (grid.zone[ci + cj * grid.width] === zone) return { x, y };

  let best = -1;
  let bestD = Infinity;
  const maxR = Math.max(grid.width, grid.height);
  // Una casilla del anillo r está al menos a r - 1 de p: se para cuando ya no puede mejorar.
  for (let r = 1; r <= maxR && (r - 1) * (r - 1) < bestD; r++) {
    for (let k = -r; k <= r; k++) {
      consider(ci + k, cj - r);
      consider(ci + k, cj + r);
    }
    for (let k = -r + 1; k <= r - 1; k++) {
      consider(ci - r, cj + k);
      consider(ci + r, cj + k);
    }
  }
  if (best < 0) return { x, y };
  const bi = best % grid.width;
  const bj = (best - bi) / grid.width;
  return {
    x: clamp(x, bi + GOAL_MARGIN, bi + 1 - GOAL_MARGIN),
    y: clamp(y, bj + GOAL_MARGIN, bj + 1 - GOAL_MARGIN),
  };

  function consider(i: number, j: number): void {
    if (i < 0 || j < 0 || i >= grid.width || j >= grid.height) return;
    const n = i + j * grid.width;
    if (grid.zone[n] !== zone) return;
    const ex = x < i ? i - x : x > i + 1 ? x - i - 1 : 0;
    const ey = y < j ? j - y : y > j + 1 ? y - j - 1 : 0;
    const d = ex * ex + ey * ey;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
}

/**
 * Se queda con los puntos imprescindibles: desde cada punto, salta al más lejano
 * que se vea. Cada punto de `points` debe verse desde el anterior (y el primero desde `from`).
 */
export function pullString(
  grid: NavGrid,
  from: PathPoint,
  points: readonly PathPoint[],
): PathPoint[] {
  const out: PathPoint[] = [];
  let anchor = from;
  let k = 0;
  while (k < points.length) {
    let far = k;
    while (far + 1 < points.length) {
      const next = points[far + 1]!;
      if (!hasLineOfSight(grid, anchor.x, anchor.y, next.x, next.y)) break;
      far++;
    }
    anchor = points[far]!;
    out.push(anchor);
    k = far + 1;
  }
  return out;
}

// Costes enteros (10 recto, 14 en diagonal): sumas exactas y comparaciones baratas.
const COST_STRAIGHT = 10;
const COST_DIAGONAL = 14;
/**
 * Clave de la cola: f * KEY_SHIFT + (KEY_SHIFT - 1 - g). Ordena por f y, a
 * igualdad, por mayor g (lo más avanzado hacia el destino). Cabe exacta en un
 * double: f y g no pasan de 14 * 256 * 256 < KEY_SHIFT = 2^21.
 */
const KEY_SHIFT = 0x200000;

// Memoria de trabajo del A*, reutilizada entre búsquedas (no es estado de la partida).
let capacity = 0;
let gScore = new Int32Array(0);
let parent = new Int32Array(0);
let seenStamp = new Uint32Array(0);
let closedStamp = new Uint32Array(0);
let stamp = 0;
let heapKey = new Float64Array(0);
let heapNode = new Int32Array(0);
let heapSize = 0;
// Destino de la búsqueda en curso (en la rejilla con borde).
let endI = 0;
let endJ = 0;

function aStar(
  grid: NavGrid,
  start: number,
  end: number,
): { tiles: number[]; expanded: number } | null {
  const w = grid.width;
  const W = w + 2;
  const size = W * (grid.height + 2);
  if (size > capacity) {
    capacity = size;
    gScore = new Int32Array(size);
    parent = new Int32Array(size);
    seenStamp = new Uint32Array(size);
    closedStamp = new Uint32Array(size);
    stamp = 0;
  }
  if (stamp >= 0xfffffffe) {
    seenStamp.fill(0);
    closedStamp.fill(0);
    stamp = 0;
  }
  stamp++;
  heapSize = 0;

  const si = (start % w) + 1;
  const sj = (start - (start % w)) / w + 1;
  endI = (end % w) + 1;
  endJ = (end - (end % w)) / w + 1;
  const s = si + sj * W;
  const e = endI + endJ * W;
  const open = grid.framed;

  gScore[s] = 0;
  parent[s] = -1;
  seenStamp[s] = stamp;
  push(s, heuristic(si, sj) * KEY_SHIFT + (KEY_SHIFT - 1));
  let expanded = 0;

  while (heapSize > 0) {
    const n = pop();
    if (closedStamp[n] === stamp) continue;
    closedStamp[n] = stamp;
    expanded++;
    if (n === e) {
      const tiles: number[] = [];
      for (let t = n; t !== -1; t = parent[t]!) {
        const ti = t % W;
        tiles.push(ti - 1 + ((t - ti) / W - 1) * w);
      }
      tiles.reverse();
      return { tiles, expanded };
    }
    const i = n % W;
    const j = (n - i) / W;
    const straight = gScore[n]! + COST_STRAIGHT;
    const diagonal = gScore[n]! + COST_DIAGONAL;
    const right = open[n + 1] === 1;
    const left = open[n - 1] === 1;
    const down = open[n + W] === 1;
    const up = open[n - W] === 1;
    if (right) relax(n, n + 1, i + 1, j, straight);
    if (left) relax(n, n - 1, i - 1, j, straight);
    if (down) relax(n, n + W, i, j + 1, straight);
    if (up) relax(n, n - W, i, j - 1, straight);
    // En diagonal solo si las dos casillas laterales están libres (no corta esquinas).
    if (right && down && open[n + W + 1] === 1) relax(n, n + W + 1, i + 1, j + 1, diagonal);
    if (left && down && open[n + W - 1] === 1) relax(n, n + W - 1, i - 1, j + 1, diagonal);
    if (right && up && open[n - W + 1] === 1) relax(n, n - W + 1, i + 1, j - 1, diagonal);
    if (left && up && open[n - W - 1] === 1) relax(n, n - W - 1, i - 1, j - 1, diagonal);
  }
  return null;
}

function relax(from: number, m: number, i: number, j: number, g: number): void {
  if (closedStamp[m] === stamp) return;
  if (seenStamp[m] === stamp && g >= gScore[m]!) return;
  seenStamp[m] = stamp;
  gScore[m] = g;
  parent[m] = from;
  push(m, (g + heuristic(i, j)) * KEY_SHIFT + (KEY_SHIFT - 1 - g));
}

/** Distancia octil hasta el destino con los mismos costes enteros. */
function heuristic(i: number, j: number): number {
  const dx = i > endI ? i - endI : endI - i;
  const dy = j > endJ ? j - endJ : endJ - j;
  return dx > dy
    ? COST_STRAIGHT * dx + (COST_DIAGONAL - COST_STRAIGHT) * dy
    : COST_STRAIGHT * dy + (COST_DIAGONAL - COST_STRAIGHT) * dx;
}

function push(node: number, key: number): void {
  if (heapSize === heapNode.length) {
    const grown = Math.max(1024, heapNode.length * 2);
    const keys = new Float64Array(grown);
    keys.set(heapKey);
    heapKey = keys;
    const nodes = new Int32Array(grown);
    nodes.set(heapNode);
    heapNode = nodes;
  }
  let k = heapSize++;
  while (k > 0) {
    const up = (k - 1) >> 1;
    if (heapKey[up]! <= key) break;
    heapKey[k] = heapKey[up]!;
    heapNode[k] = heapNode[up]!;
    k = up;
  }
  heapKey[k] = key;
  heapNode[k] = node;
}

function pop(): number {
  const top = heapNode[0]!;
  const size = --heapSize;
  if (size > 0) {
    const key = heapKey[size]!;
    const node = heapNode[size]!;
    let k = 0;
    for (;;) {
      let c = 2 * k + 1;
      if (c >= size) break;
      if (c + 1 < size && heapKey[c + 1]! < heapKey[c]!) c++;
      if (heapKey[c]! >= key) break;
      heapKey[k] = heapKey[c]!;
      heapNode[k] = heapNode[c]!;
      k = c;
    }
    heapKey[k] = key;
    heapNode[k] = node;
  }
  return top;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
