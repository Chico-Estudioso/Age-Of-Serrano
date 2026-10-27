import { orderMove } from './movement';
import { navGrid, zoneAt } from './nav';
import type { Rules } from './rules';
import { type Footprint, footprintCenter } from './structures';
import type { Point, Unit, World } from './world';

/** Distancia (casillas) desde el borde de un nodo o edificio a la que se trabaja en él. */
export const REACH = 0.9;
/** Si un empujón lo aleja más que esto mientras trabaja, vuelve a acercarse. */
export const DRIFT = 0.4;
/** Intentos de llegar a un sitio antes de dejar el trabajo. */
export const MAX_RETRIES = 3;
/** Lo que penaliza ir a una casilla junto al sitio que ya ha elegido otro (casillas de rodeo). */
export const CROWD_PENALTY = 3;

/** Distancia de un punto al rectángulo de unas casillas (0 si está dentro). */
export function distanceToFootprint(p: Point, f: Footprint): number {
  const dx = Math.max(f.x - p.x, 0, p.x - (f.x + f.w));
  const dy = Math.max(f.y - p.y, 0, p.y - (f.y + f.h));
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Manda la unidad a una casilla libre junto a `f`, repartiéndose con las demás:
 * `claims` dice cuántas han elegido ya cada casilla. Devuelve la elegida (-1 si
 * ya está al lado o no hay ninguna).
 */
export function approach(
  world: World,
  rules: Rules,
  unit: Unit,
  f: Footprint,
  claims: ReadonlyMap<number, number>,
): number {
  if (distanceToFootprint(unit, f) <= REACH) return -1;
  const spot = bestSpot(world, rules, unit, f, (s) => CROWD_PENALTY * (claims.get(s) ?? 0));
  goTo(world, rules, unit, spot, f);
  return spot;
}

/** Manda la unidad a la casilla libre más cercana junto a esas casillas. */
export function moveNextTo(world: World, rules: Rules, unit: Unit, f: Footprint): void {
  if (distanceToFootprint(unit, f) <= REACH) return;
  goTo(
    world,
    rules,
    unit,
    bestSpot(world, rules, unit, f, () => 0),
    f,
  );
}

function goTo(world: World, rules: Rules, unit: Unit, spot: number, f: Footprint): void {
  const width = world.map.width;
  const target =
    spot >= 0 ? { x: (spot % width) + 0.5, y: Math.floor(spot / width) + 0.5 } : footprintCenter(f);
  orderMove(world, rules, [unit], target);
}

/**
 * La casilla del anillo que rodea `f` (diagonales incluidas) más barata de
 * alcanzar: transitable, en la misma zona que la unidad, cerca y poco
 * concurrida. -1 si no hay ninguna.
 */
function bestSpot(
  world: World,
  rules: Rules,
  unit: Unit,
  f: Footprint,
  penalty: (spot: number) => number,
): number {
  const domain = rules.units[unit.kind]?.domain ?? 'land';
  const grid = navGrid(world, rules, domain, unit.owner);
  const zone = zoneAt(grid, unit.x, unit.y);
  let best = -1;
  let bestCost = Infinity;
  for (let j = f.y - 1; j <= f.y + f.h; j++) {
    for (let i = f.x - 1; i <= f.x + f.w; i++) {
      const inside = i >= f.x && i < f.x + f.w && j >= f.y && j < f.y + f.h;
      if (inside || i < 0 || j < 0 || i >= grid.width || j >= grid.height) continue;
      const spot = i + j * grid.width;
      if (zone === 0 || grid.zone[spot] !== zone) continue;
      const cost = distance(i + 0.5, j + 0.5, unit.x, unit.y) + penalty(spot);
      if (cost < bestCost) {
        bestCost = cost;
        best = spot;
      }
    }
  }
  return best;
}

/** Distancia entre dos puntos (raíz cuadrada exacta: igual en todos los navegadores). */
export function distance(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
