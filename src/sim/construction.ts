import { SIM_TICKS_PER_SECOND } from './constants';
import { canAfford, spend } from './economy';
import { HIDDEN, visibilityAt } from './fog';
import { farmTaken, orderGather, SEARCH_RADIUS } from './gathering';
import { cancelPath, orderMove, stopUnit } from './movement';
import { approach, distance, distanceToFootprint, DRIFT, MAX_RETRIES, REACH } from './reach';
import type { Rules } from './rules';
import { reachedAge } from './techs';
import {
  buildingFootprint,
  type Footprint,
  footprintCenter,
  nodeFootprint,
  placeBuilding,
  placementOf,
  placementProblem,
  removeNode,
  settlementAt,
  settlementsUnder,
} from './structures';
import { tileAt } from './terrain';
import type { Building, BuildTask, ResourceNode, Unit, World } from './world';
import { noteEvent } from './triggers';
import { buildingCost, selfBuildRate } from './traits';

/** Trabajo que necesita un edificio, en ticks de un aldeano. */
export function workNeeded(rules: Rules, kind: string): number {
  return Math.max(1, Math.round((rules.buildings?.[kind]?.buildTime ?? 0) * SIM_TICKS_PER_SECOND));
}

/** ¿Sabe la unidad construir (algo, o ese edificio)? */
export function canBuild(rules: Rules, unitKind: string, buildingKind?: string): boolean {
  const builds = rules.units[unitKind]?.builds ?? [];
  return buildingKind === undefined ? builds.length > 0 : builds.includes(buildingKind);
}

/**
 * ¿Por qué no puede `player` poner los cimientos de `kind` con su esquina en
 * (x, y)? (en español), o null si puede. Tiene que caber en terreno edificable
 * que haya explorado, sin pisar nada ni a nadie, y poder pagarlo.
 */
export function buildProblem(
  world: World,
  rules: Rules,
  player: number,
  kind: string,
  x: number,
  y: number,
): string | null {
  const type = rules.buildings?.[kind];
  if (!type?.buildTime) return 'no se puede construir';
  const owner = world.players.find((p) => p.id === player);
  if (!owner) return 'jugador desconocido';
  if (!reachedAge(world, rules, player, type.age)) return 'hace falta otra edad';
  const f = buildingFootprint(rules, { kind, x, y });
  const where = placementOf(rules, kind);
  const problem = placementProblem(world, rules, f, undefined, where);
  if (problem) return problem;
  // El centro urbano, solo encima de un asentamiento abandonado; lo demás, sin taparlos.
  if (type.settlement && !settlementAt(world, rules, f)) {
    return 'solo encima de un asentamiento abandonado';
  }
  if (!type.settlement && settlementsUnder(world, rules, f).length > 0) {
    return 'tapa un asentamiento abandonado';
  }
  for (let j = f.y; j < f.y + f.h; j++) {
    for (let i = f.x; i < f.x + f.w; i++) {
      if (visibilityAt(world, player, i, j) === HIDDEN) return 'sin explorar';
      // En el agua (el muelle) vale cualquier agua navegable; en tierra, lo que se puede construir.
      if (where === 'land' && rules.terrains[tileAt(world.map, i, j)]?.buildable === false) {
        return 'no se puede construir en este terreno';
      }
    }
  }
  for (const unit of world.units) {
    if (distanceToFootprint(unit, f) < (rules.units[unit.kind]?.radius ?? 0)) {
      return 'hay unidades en medio';
    }
  }
  if (!canAfford(owner, buildingCost(world, rules, player, kind))) return 'faltan recursos';
  return null;
}

/**
 * Pone los cimientos (cobrándolos) y manda a construirlos a las unidades que
 * saben. Si ninguna sabe o no se puede, no hace nada.
 */
export function orderBuild(
  world: World,
  rules: Rules,
  player: number,
  units: readonly Unit[],
  kind: string,
  x: number,
  y: number,
): void {
  const builders = units.filter((u) => canBuild(rules, u.kind, kind));
  if (builders.length === 0 || buildProblem(world, rules, player, kind, x, y)) return;
  const owner = world.players.find((p) => p.id === player)!;
  spend(owner, buildingCost(world, rules, player, kind));
  const building = placeBuilding(world, rules, { owner: player, kind, x, y });
  building.built = false;
  // El asentamiento queda ocupado: vuelve si los cimientos o el edificio caen.
  const settlement = rules.buildings?.[kind]?.settlement
    ? settlementAt(world, rules, buildingFootprint(rules, building))
    : null;
  if (settlement) removeNode(world, settlement.id);
  orderConstruct(world, rules, builders, building.id);
}

/**
 * Orden de construir unos cimientos propios: los que saben construir van a
 * ayudar; los demás van hasta ellos sin más.
 */
export function orderConstruct(
  world: World,
  rules: Rules,
  units: readonly Unit[],
  buildingId: number,
): void {
  const building = world.buildings.find((b) => b.id === buildingId);
  if (!building || building.built) return;
  const f = buildingFootprint(rules, building);
  const center = footprintCenter(f);
  const others: Unit[] = [];
  for (const unit of units) {
    if (unit.owner !== building.owner || !canBuild(rules, unit.kind)) {
      others.push(unit);
      continue;
    }
    const task: BuildTask = {
      type: 'build',
      building: building.id,
      x: center.x,
      y: center.y,
      phase: 'toSite',
      spot: -1,
      retries: 0,
    };
    unit.task = task;
    approachSite(world, rules, unit, task, f);
  }
  if (others.length > 0) {
    for (const unit of others) unit.task = null;
    orderMove(world, rules, others, center);
  }
}

/** Avanza el trabajo de los que construyen: ir a los cimientos y construir hasta acabar. */
export function updateConstruction(world: World, rules: Rules): void {
  buildThemselves(world, rules);
  if (!world.units.some((u) => u.task?.type === 'build')) return;
  const buildings = new Map(world.buildings.map((b) => [b.id, b]));
  for (const unit of world.units) {
    const task = unit.task;
    if (task?.type !== 'build') continue;
    const building = buildings.get(task.building);
    if (!building || building.owner !== unit.owner) {
      unit.task = null;
      continue;
    }
    if (building.built) {
      finish(world, rules, unit, building);
      continue;
    }
    const f = buildingFootprint(rules, building);
    const d = distanceToFootprint(unit, f);
    if (task.phase === 'toSite') {
      if (d <= REACH) {
        cancelPath(world, unit);
        stopUnit(unit);
        task.phase = 'building';
        task.retries = 0;
      } else if (!unit.target) {
        // Ya no va a ningún sitio y no ha llegado: otro intento o lo deja.
        if (++task.retries > MAX_RETRIES) unit.task = null;
        else approachSite(world, rules, unit, task, f);
      }
      continue;
    }
    if (d > REACH + DRIFT) {
      task.phase = 'toSite';
      approachSite(world, rules, unit, task, f);
      continue;
    }
    building.work += 1;
    if (building.work >= workNeeded(rules, building.kind)) {
      building.built = true;
      noteEvent(world, { type: 'built', owner: building.owner, kind: building.kind });
      finish(world, rules, unit, building);
    }
  }
}

/** Los cimientos de las razas que construyen solas (Teletransporte) avanzan sin aldeanos. */
function buildThemselves(world: World, rules: Rules): void {
  for (const building of world.buildings) {
    if (building.built) continue;
    const rate = selfBuildRate(world, rules, building.owner);
    if (rate === 0) continue;
    building.work += rate;
    if (building.work >= workNeeded(rules, building.kind)) {
      building.built = true;
      noteEvent(world, { type: 'built', owner: building.owner, kind: building.kind });
    }
  }
}

/** Casillas a las que busca el siguiente tramo de muralla quien acaba uno. */
const LINE_RADIUS = 3;

/** El tramo sin acabar de su dueño más cercano a `done` (a LINE_RADIUS casillas o menos). */
function nextSection(world: World, rules: Rules, unit: Unit, done: Building): Building | null {
  const from = footprintCenter(buildingFootprint(rules, done));
  let best: Building | null = null;
  let bestDistance = Infinity;
  for (const b of world.buildings) {
    if (b.built || b.owner !== unit.owner || !rules.buildings?.[b.kind]?.line) continue;
    const c = footprintCenter(buildingFootprint(rules, b));
    const d = distance(c.x, c.y, from.x, from.y);
    if (d <= LINE_RADIUS && d < bestDistance) {
      bestDistance = d;
      best = b;
    }
  }
  return best;
}

/**
 * Edificio acabado: el aldeano deja de construir. Si es una granja, se pone a
 * cultivarla (si nadie lo hace); si es un sitio donde dejar recursos (almacén,
 * granero), a recoger lo que haya cerca, como en Age of Empires.
 */
function finish(world: World, rules: Rules, unit: Unit, building: Building): void {
  unit.task = null;
  cancelPath(world, unit);
  stopUnit(unit);
  // Un tramo de muralla: sigue con el siguiente que quede por hacer cerca.
  if (rules.buildings?.[building.kind]?.line) {
    const next = nextSection(world, rules, unit, building);
    if (next) orderConstruct(world, rules, [unit], next.id);
    return;
  }
  // Una granja: el primero que acaba se queda a cultivarla.
  if (rules.buildings?.[building.kind]?.farm) {
    if (!farmTaken(world, building.id)) orderGather(world, rules, [unit], building.id);
    return;
  }
  const accepts = rules.buildings?.[building.kind]?.dropSite ?? [];
  const rates = rules.units[unit.kind]?.gatherer?.rates ?? {};
  const resources = accepts.filter((r) => (rates[r] ?? 0) > 0);
  if (resources.length === 0) return;
  const center = footprintCenter(buildingFootprint(rules, building));
  let best: ResourceNode | null = null;
  let bestDistance = Infinity;
  for (const node of world.nodes) {
    const type = rules.nodes?.[node.kind];
    if (!type || node.amount <= 0 || !resources.includes(type.resource)) continue;
    const c = footprintCenter(nodeFootprint(rules, node));
    const d = distance(c.x, c.y, center.x, center.y);
    if (d <= SEARCH_RADIUS && d < bestDistance) {
      bestDistance = d;
      best = node;
    }
  }
  if (best) orderGather(world, rules, [unit], best.id);
}

/** Va a una casilla libre junto a los cimientos, repartiéndose con los demás que construyen. */
function approachSite(world: World, rules: Rules, unit: Unit, task: BuildTask, f: Footprint): void {
  const claims = new Map<number, number>();
  for (const other of world.units) {
    const t = other.task;
    if (other === unit || t?.type !== 'build' || t.building !== task.building || t.spot < 0) {
      continue;
    }
    claims.set(t.spot, (claims.get(t.spot) ?? 0) + 1);
  }
  task.spot = approach(world, rules, unit, f, claims);
}
