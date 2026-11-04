import { SIM_TICKS_PER_SECOND } from './constants';
import { FORMATION_GAP, formationSlots, marchDirection } from './formation';
import { type NavGrid, navGrid, ownGrid, passableTile, zoneAt } from './nav';
import {
  findPath,
  hasLineOfSight,
  type PathPoint,
  type PathResult,
  pullString,
  reachableGoal,
} from './path';
import type { Domain, Rules } from './rules';
import { canMove } from './status';
import { unitSpeed } from './techs';
import type { Point, Unit, World } from './world';

/** Coste máximo de búsqueda de caminos por tick (casillas expandidas); el resto espera al siguiente. */
export const PATH_BUDGET_PER_TICK = 4000;
/** Coste fijo de cada búsqueda de camino (comprobar la línea recta, estirar la cuerda…). */
const PATH_REQUEST_COST = 32;
/** Coste de que una unidad aproveche el camino de su grupo (unas pocas líneas rectas). */
const PATH_SHARE_COST = 16;
/** Fracción de su paso por debajo de la cual una unidad cuenta como atascada. */
const STALL_FRACTION = 0.3;
/** Ticks atascada antes de rendirse o recalcular el camino (medio segundo). */
const STALL_TICKS = 10;
/** Si se atasca a menos de esta distancia del destino, da la orden por cumplida. */
const ARRIVE_SLACK = 1;
/**
 * Ya en el último tramo y a menos de esto del destino, también cuenta como atasco
 * aunque se mueva: varias que van al mismo punto se empujan sin llegar nunca.
 */
const ARRIVE_NEAR = 0.4;
/** Recálculos de camino permitidos por orden antes de rendirse. */
const MAX_RETRIES = 4;

/**
 * Orden de mover a varias unidades. Tierra y agua no comparten camino: se hace
 * un grupo por dominio. Cada grupo pide un único camino, guiado por la unidad
 * más cercana a su centro, hacia el punto alcanzable más cercano al pedido; la
 * formación se reparte al atender la petición, cuando ya se sabe por dónde llega.
 */
export function orderMove(
  world: World,
  rules: Rules,
  units: readonly Unit[],
  target: Point,
  together = false,
): void {
  const byDomain = new Map<Domain, Unit[]>();
  for (const unit of units) {
    const domain = rules.units[unit.kind]?.domain;
    if (!domain) continue;
    const group = byDomain.get(domain);
    if (group) group.push(unit);
    else byDomain.set(domain, [unit]);
  }
  for (const [domain, group] of byDomain) {
    const grid = navGrid(world, rules, domain, group[0]!.owner);
    const leader = nearestTo(group, centroid(group));
    const zone = zoneAt(grid, leader.x, leader.y);
    const center = zone !== 0 ? reachableGoal(grid, zone, target) : { ...target };
    // Un grupo que va junto, a la velocidad del más lento (sin contar el paso de antes).
    for (const unit of group) unit.pace = 0;
    const pace =
      together && group.length > 1 ? Math.min(...group.map((u) => unitSpeed(world, rules, u))) : 0;
    for (const unit of group) {
      unit.pace = pace;
      cancelPath(world, unit);
      unit.target = { ...center };
      unit.path = [];
      unit.stall = 0;
      unit.retries = 0;
    }
    world.pathQueue.push({
      units: [leader.id, ...group.filter((u) => u !== leader).map((u) => u.id)],
      x: center.x,
      y: center.y,
      formed: group.length === 1,
    });
  }
}

export function stopUnit(unit: Unit): void {
  unit.target = null;
  unit.pace = 0;
  unit.path = [];
  unit.stall = 0;
}

/** Saca a la unidad de cualquier petición de camino pendiente. */
export function cancelPath(world: World, unit: Unit): void {
  for (const request of world.pathQueue) {
    const index = request.units.indexOf(unit.id);
    if (index >= 0) request.units.splice(index, 1);
  }
}

/** Vuelve a pedir camino desde donde está; tras varios intentos, se rinde. */
function retryPath(world: World, unit: Unit): void {
  cancelPath(world, unit);
  unit.retries++;
  unit.path = [];
  unit.stall = 0;
  if (unit.retries > MAX_RETRIES || !unit.target) {
    stopUnit(unit);
    return;
  }
  world.pathQueue.push({ units: [unit.id], x: unit.target.x, y: unit.target.y, formed: true });
}

/**
 * Atiende la cola de caminos por orden de llegada hasta agotar el presupuesto
 * del tick. Si un grupo no cabe entero, el resto sigue en cabeza de la cola.
 */
export function planPaths(world: World, rules: Rules): void {
  if (world.pathQueue.length === 0) return;
  const byId = new Map(world.units.map((u) => [u.id, u]));
  let spent = 0;
  while (world.pathQueue.length > 0 && spent < PATH_BUDGET_PER_TICK) {
    const request = world.pathQueue[0]!;
    const units: Unit[] = [];
    for (const id of request.units) {
      const unit = byId.get(id);
      if (unit?.target && rules.units[unit.kind]) units.push(unit);
    }
    const leader = units[0];
    if (!leader) {
      world.pathQueue.shift();
      continue;
    }
    const grid = navGrid(world, rules, rules.units[leader.kind]!.domain, leader.owner);
    const center = { x: request.x, y: request.y };
    const shared = findPath(grid, leader, center);
    spent += PATH_REQUEST_COST + (shared?.expanded ?? 0);
    if (!request.formed) {
      formUp(grid, rules, units, center, leader, shared);
      request.formed = true;
    }

    // Caminos hasta el centro ya calculados en esta petición: los siguientes los reutilizan.
    const routes: PathResult[] = shared ? [shared] : [];
    let done = 0;
    for (const unit of units) {
      if (done > 0 && spent >= PATH_BUDGET_PER_TICK) break;
      const result = routeFor(grid, unit, unit.target!, center, routes);
      spent += result.expanded > 0 ? PATH_REQUEST_COST + result.expanded : PATH_SHARE_COST;
      if (result.points.length === 0) stopUnit(unit);
      else {
        unit.target = result.goal;
        unit.path = result.points;
      }
      done++;
    }
    if (done === units.length) world.pathQueue.shift();
    else request.units = units.slice(done).map((u) => u.id);
  }
}

/**
 * Reparte los huecos de la formación. Mira hacia donde llega el camino del
 * grupo (su último tramo): delante, las de cuerpo a cuerpo; detrás, las de a
 * distancia y, al final, las que no pelean. Dentro de cada tipo, las primeras
 * filas son para las unidades a las que menos camino les queda: así ninguna
 * tiene que atravesar a las de su tipo que ya llegaron.
 */
function formUp(
  grid: NavGrid,
  rules: Rules,
  units: readonly Unit[],
  center: Point,
  leader: Unit,
  shared: PathResult | null,
): void {
  let maxRadius = 0;
  for (const unit of units) maxRadius = Math.max(maxRadius, rules.units[unit.kind]?.radius ?? 0);

  let forward: Point;
  const remaining = new Map<number, number>();
  if (shared) {
    const points = shared.points;
    forward = marchDirection(points.length >= 2 ? points[points.length - 2]! : leader, shared.goal);
    // Camino que queda desde cada punto de paso hasta el final.
    const tail: number[] = new Array<number>(points.length).fill(0);
    for (let k = points.length - 2; k >= 0; k--) {
      tail[k] = tail[k + 1]! + distance(points[k]!, points[k + 1]!);
    }
    const leaderTotal = distance(leader, points[0]!) + tail[0]!;
    for (const unit of units) {
      const entry = visibleEntry(grid, unit, points);
      remaining.set(
        unit.id,
        entry >= 0
          ? distance(unit, points[entry]!) + tail[entry]!
          : distance(unit, leader) + leaderTotal,
      );
    }
  } else {
    forward = marchDirection(centroid(units), center);
    for (const unit of units) {
      remaining.set(unit.id, -(unit.x * forward.x + unit.y * forward.y));
    }
  }

  // Orden estable: a igualdad, se respeta el orden de la petición.
  const byArrival = [...units].sort(
    (a, b) =>
      formationRank(rules, a) - formationRank(rules, b) ||
      remaining.get(a.id)! - remaining.get(b.id)!,
  );
  const slots = formationSlots(byArrival, center, 2 * maxRadius + FORMATION_GAP, forward);
  for (const unit of units) {
    const slot = slots.get(unit.id) ?? center;
    // Un hueco en el agua o tras un obstáculo haría dar un rodeo: mejor al centro.
    const usable =
      passableTile(grid, Math.floor(slot.x), Math.floor(slot.y)) &&
      hasLineOfSight(grid, center.x, center.y, slot.x, slot.y);
    unit.target = usable ? slot : { ...center };
  }
}

/** Fila de la formación de cada tipo: 0 delante (cuerpo a cuerpo), 1 a distancia, 2 sin ataque. */
function formationRank(rules: Rules, unit: Unit): number {
  const attack = rules.units[unit.kind]?.attack;
  if (!attack) return 2;
  return attack.range >= RANGED_REACH ? 1 : 0;
}

/** Desde este alcance (casillas), una unidad va detrás en la formación. */
const RANGED_REACH = 2;

/** Caminos del grupo que se prueban antes de buscar uno nuevo. */
const MAX_ROUTES_TRIED = 6;

/**
 * Camino de una unidad aprovechando los de su grupo: entra en uno por el punto
 * más avanzado que ve en línea recta y al final se desvía a su hueco. Si no ve
 * ninguno (está tras un obstáculo, o lejos), busca su camino hasta el centro y
 * lo deja para las siguientes. Si es de otra zona, busca directamente el suyo.
 */
function routeFor(
  grid: NavGrid,
  unit: Unit,
  goal: Point,
  center: Point,
  routes: PathResult[],
): PathResult {
  const zone = zoneAt(grid, unit.x, unit.y);
  if (zone === 0) return { points: [], goal, expanded: 0 };
  const end = reachableGoal(grid, zone, goal);
  if (
    zone !== zoneAt(grid, center.x, center.y) ||
    !hasLineOfSight(grid, center.x, center.y, end.x, end.y)
  ) {
    return findPath(grid, unit, end) ?? { points: [], goal: end, expanded: 0 };
  }
  // La del guía primero y después las más recientes, que suelen ser las de unidades vecinas.
  const tried =
    routes.length <= MAX_ROUTES_TRIED
      ? routes
      : [routes[0]!, ...routes.slice(routes.length - MAX_ROUTES_TRIED + 1)];
  for (let k = 0; k < tried.length; k++) {
    const route = tried[k === 0 ? 0 : tried.length - k]!;
    const entry = visibleEntry(grid, unit, route.points);
    if (entry < 0) continue;
    return { points: finish(grid, unit, route.points.slice(entry), end), goal: end, expanded: 0 };
  }
  const own = findPath(grid, unit, center);
  if (!own) return { points: [], goal: end, expanded: 0 };
  routes.push(own);
  return { points: finish(grid, unit, own.points, end), goal: end, expanded: own.expanded };
}

/** Une un tramo de camino que acaba en el centro con el hueco de la unidad y lo estira. */
function finish(grid: NavGrid, unit: Unit, route: PathPoint[], end: Point): PathPoint[] {
  const last = route[route.length - 1]!;
  const points = last.x === end.x && last.y === end.y ? route : [...route, end];
  return pullString(grid, unit, points);
}

/** Índice del punto más avanzado del camino que la unidad ve en línea recta; -1 si ninguno. */
function visibleEntry(grid: NavGrid, unit: Unit, points: readonly PathPoint[]): number {
  for (let k = points.length - 1; k >= 0; k--) {
    const p = points[k]!;
    if (hasLineOfSight(grid, unit.x, unit.y, p.x, p.y)) return k;
  }
  return -1;
}

/**
 * Cerca de un punto de paso intermedio, si ya ve el siguiente, lo da por pasado:
 * así un grupo no se embudece en el mismo punto exacto de cada esquina.
 */
const WAYPOINT_RADIUS = 0.75;

/** Cada unidad con camino avanza su paso, enlazando puntos de paso sin perder velocidad. */
export function moveUnits(world: World, rules: Rules): void {
  const dt = 1 / SIM_TICKS_PER_SECOND;
  const grids = new Map<number, NavGrid>();
  for (const unit of world.units) {
    if (!unit.target || unit.path.length === 0 || !canMove(unit)) continue;
    const type = rules.units[unit.kind];
    if (!type) continue;
    let x = unit.x;
    let y = unit.y;
    const grid = ownGrid(grids, world, rules, type.domain, unit.owner);
    let reached = 0;
    while (reached < unit.path.length - 1) {
      const wp = unit.path[reached]!;
      const next = unit.path[reached + 1]!;
      const dx = wp.x - x;
      const dy = wp.y - y;
      if (dx * dx + dy * dy > WAYPOINT_RADIUS * WAYPOINT_RADIUS) break;
      if (!hasLineOfSight(grid, x, y, next.x, next.y)) break;
      reached++;
    }
    let left = unitSpeed(world, rules, unit) * dt;
    while (left > 0 && reached < unit.path.length) {
      const wp = unit.path[reached]!;
      const dx = wp.x - x;
      const dy = wp.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= left) {
        x = wp.x;
        y = wp.y;
        left -= dist;
        reached++;
      } else {
        x += (dx / dist) * left;
        y += (dy / dist) * left;
        left = 0;
      }
    }
    // Un empujón la ha sacado de su camino y el tramo recto ya no vale: recalcula.
    if (!passableTile(grid, Math.floor(x), Math.floor(y))) {
      retryPath(world, unit);
      continue;
    }
    unit.x = x;
    unit.y = y;
    if (reached > 0) {
      unit.path.splice(0, reached);
      // Avanza por su camino: los atascos anteriores ya no cuentan para rendirse.
      unit.retries = 0;
    }
    if (unit.path.length === 0) stopUnit(unit);
  }
}

/**
 * Una unidad que casi no avanza durante medio segundo: si está cerca del
 * destino (otras ya ocupan el sitio), lo da por bueno; si no, recalcula.
 */
export function detectStalls(world: World, rules: Rules): void {
  const dt = 1 / SIM_TICKS_PER_SECOND;
  for (const unit of world.units) {
    if (!unit.target || unit.path.length === 0) continue;
    const type = rules.units[unit.kind];
    if (!type) continue;
    const mx = unit.x - unit.px;
    const my = unit.y - unit.py;
    const expected = unitSpeed(world, rules, unit) * dt * STALL_FRACTION;
    const tx = unit.target.x - unit.x;
    const ty = unit.target.y - unit.y;
    const near = unit.path.length === 1 && tx * tx + ty * ty <= ARRIVE_NEAR * ARRIVE_NEAR;
    unit.stall = near || mx * mx + my * my < expected * expected ? unit.stall + 1 : 0;
    if (unit.stall < STALL_TICKS) continue;
    if (tx * tx + ty * ty <= ARRIVE_SLACK * ARRIVE_SLACK) stopUnit(unit);
    else retryPath(world, unit);
  }
}

function centroid(units: readonly Point[]): Point {
  let x = 0;
  let y = 0;
  for (const u of units) {
    x += u.x;
    y += u.y;
  }
  return { x: x / units.length, y: y / units.length };
}

function nearestTo<T extends Point>(units: readonly T[], p: Point): T {
  let best = units[0]!;
  let bestD = Infinity;
  for (const u of units) {
    const dx = u.x - p.x;
    const dy = u.y - p.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = u;
    }
  }
  return best;
}

function distance(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
