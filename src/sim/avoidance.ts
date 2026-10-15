import { type NavGrid, navGrid, passableTile } from './nav';
import type { Domain, Rules } from './rules';
import { clampToMap } from './terrain';
import type { World } from './world';

/** Parte del solape entre dos unidades que se corrige en cada tick. */
const PUSH_FACTOR = 0.5;
/** Empujón máximo por tick (casillas). */
const MAX_PUSH = 0.06;
/** Solape que se tolera sin empujar, para que el grupo se quede quieto. */
const PUSH_SLOP = 0.02;
/** Al chocar, las unidades se apartan hacia un lado para cruzarse (proporción del empujón). */
const SIDESTEP = 0.3;
/** Direcciones fijas para separar dos unidades en el mismo punto exacto. */
const NUDGES: readonly (readonly [number, number])[] = [
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
];

// Memoria de trabajo de la separación (no es estado de la partida).
let cellHead = new Int32Array(0);
let nextInCell = new Int32Array(0);
let pushX = new Float64Array(0);
let pushY = new Float64Array(0);

/**
 * Evitación: las unidades del mismo dominio que se solapan se empujan para
 * separarse. Una unidad parada cede ante una en marcha; dos en marcha se
 * apartan hacia un lado para cruzarse. Los empujes se calculan con las
 * posiciones de antes y se aplican todos a la vez, así no importa el orden.
 */
export function separateUnits(world: World, rules: Rules): void {
  const units = world.units;
  const n = units.length;
  if (n < 2) return;
  const { width, height } = world.map;
  const cells = width * height;
  if (cellHead.length < cells) cellHead = new Int32Array(cells);
  if (nextInCell.length < n) {
    nextInCell = new Int32Array(n);
    pushX = new Float64Array(n);
    pushY = new Float64Array(n);
  }
  cellHead.fill(-1, 0, cells);
  let maxRadius = 0;
  for (let k = 0; k < n; k++) {
    const unit = units[k]!;
    const cell = Math.floor(unit.x) + Math.floor(unit.y) * width;
    nextInCell[k] = cellHead[cell]!;
    cellHead[cell] = k;
    pushX[k] = 0;
    pushY[k] = 0;
    const radius = rules.units[unit.kind]?.radius ?? 0;
    if (radius > maxRadius) maxRadius = radius;
  }
  const reach = Math.max(1, Math.ceil(2 * maxRadius));

  for (let k = 0; k < n; k++) {
    const a = units[k]!;
    const typeA = rules.units[a.kind];
    if (!typeA) continue;
    const ci = Math.floor(a.x);
    const cj = Math.floor(a.y);
    for (let j = Math.max(0, cj - reach); j <= Math.min(height - 1, cj + reach); j++) {
      for (let i = Math.max(0, ci - reach); i <= Math.min(width - 1, ci + reach); i++) {
        for (let m = cellHead[i + j * width]!; m !== -1; m = nextInCell[m]!) {
          if (m <= k) continue;
          const b = units[m]!;
          const typeB = rules.units[b.kind];
          if (!typeB || typeB.domain !== typeA.domain) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = typeA.radius + typeB.radius;
          const d2 = dx * dx + dy * dy;
          if (d2 >= minDist * minDist) continue;
          const d = Math.sqrt(d2);
          const overlap = minDist - d;
          if (overlap < PUSH_SLOP) continue;
          let nx: number;
          let ny: number;
          if (d > 1e-9) {
            nx = dx / d;
            ny = dy / d;
          } else {
            [nx, ny] = NUDGES[(a.id + b.id) % NUDGES.length]!;
          }
          const aMoving = a.target !== null;
          const bMoving = b.target !== null;
          const shareA = aMoving === bMoving ? 0.5 : aMoving ? 0.2 : 0.8;
          const amount = overlap * PUSH_FACTOR;
          pushX[k] = pushX[k]! - nx * amount * shareA;
          pushY[k] = pushY[k]! - ny * amount * shareA;
          pushX[m] = pushX[m]! + nx * amount * (1 - shareA);
          pushY[m] = pushY[m]! + ny * amount * (1 - shareA);
          // Apartarse hacia un lado: sin esto, de frente se bloquean o una empuja a la otra
          // por delante todo el camino. Gira la pareja; la que está parada es la que se aparta.
          if (aMoving || bMoving) {
            const side = amount * SIDESTEP;
            const sideA = aMoving && bMoving ? side : aMoving ? 0 : 2 * side;
            const sideB = aMoving && bMoving ? side : bMoving ? 0 : 2 * side;
            pushX[k] = pushX[k]! - ny * sideA;
            pushY[k] = pushY[k]! + nx * sideA;
            pushX[m] = pushX[m]! + ny * sideB;
            pushY[m] = pushY[m]! - nx * sideB;
          }
        }
      }
    }
  }

  const grids: Partial<Record<Domain, NavGrid>> = {};
  const free = (grid: NavGrid, x: number, y: number): boolean =>
    passableTile(grid, Math.floor(x), Math.floor(y));
  for (let k = 0; k < n; k++) {
    let px = pushX[k]!;
    let py = pushY[k]!;
    if (px === 0 && py === 0) continue;
    const unit = units[k]!;
    const type = rules.units[unit.kind];
    if (!type) continue;
    const grid = (grids[type.domain] ??= navGrid(world, rules, type.domain));
    const len = Math.sqrt(px * px + py * py);
    if (len > MAX_PUSH) {
      px = (px / len) * MAX_PUSH;
      py = (py / len) * MAX_PUSH;
    }
    const nx = clampToMap(unit.x + px, width);
    const ny = clampToMap(unit.y + py, height);
    // Nunca empuja hacia una casilla no transitable: prueba entero, solo en x o solo en y.
    if (free(grid, nx, ny)) {
      unit.x = nx;
      unit.y = ny;
    } else if (free(grid, nx, unit.y)) {
      unit.x = nx;
    } else if (free(grid, unit.x, ny)) {
      unit.y = ny;
    }
  }
}
