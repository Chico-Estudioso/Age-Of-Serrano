import { SIM_TICKS_PER_SECOND } from './constants';
import { earn } from './economy';
import { cancelPath, orderMove, stopUnit } from './movement';
import { navGrid, zoneAt } from './nav';
import type { Rules } from './rules';
import {
  buildingFootprint,
  type Footprint,
  footprintCenter,
  nodeFootprint,
  removeNode,
} from './structures';
import type { Building, GatherTask, Point, ResourceNode, Unit, World } from './world';

/** Distancia (casillas) desde el borde de un nodo o edificio a la que se recoge o se deja. */
export const REACH = 0.9;
/** Si un empujón lo aleja más que esto mientras recoge, vuelve a acercarse. */
const DRIFT = 0.4;
/** Radio (casillas) en el que busca otro nodo igual cuando se agota el suyo. */
const SEARCH_RADIUS = 8;
/** Intentos de llegar a un sitio antes de dejar el trabajo. */
const MAX_RETRIES = 3;
/** Lo que penaliza ir a una casilla junto al nodo que ya ha elegido otro (casillas de rodeo). */
const CROWD_PENALTY = 3;

/** Distancia de un punto al rectángulo de unas casillas (0 si está dentro). */
export function distanceToFootprint(p: Point, f: Footprint): number {
  const dx = Math.max(f.x - p.x, 0, p.x - (f.x + f.w));
  const dy = Math.max(f.y - p.y, 0, p.y - (f.y + f.h));
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Orden de recoger de un nodo. Los que saben recoger ese recurso van a por él
 * (si llevaban otro recurso, lo tiran, como en Age of Empires); los demás van
 * hasta el nodo sin más.
 */
export function orderGather(
  world: World,
  rules: Rules,
  units: readonly Unit[],
  nodeId: number,
): void {
  const node = world.nodes.find((n) => n.id === nodeId);
  const type = node ? rules.nodes?.[node.kind] : undefined;
  if (!node || !type) return;
  const center = footprintCenter(nodeFootprint(rules, node));
  const others: Unit[] = [];
  for (const unit of units) {
    const gatherer = rules.units[unit.kind]?.gatherer;
    if (!gatherer?.rates[type.resource]) {
      others.push(unit);
      continue;
    }
    if (unit.carry && unit.carry.resource !== type.resource) unit.carry = null;
    const task: GatherTask = {
      node: node.id,
      kind: node.kind,
      resource: type.resource,
      x: center.x,
      y: center.y,
      phase: 'toNode',
      spot: -1,
      dropSite: 0,
      progress: 0,
      retries: 0,
    };
    unit.task = task;
    if (unit.carry && unit.carry.amount >= gatherer.capacity) startDrop(world, rules, unit, task);
    else approachNode(world, rules, unit, task, node);
  }
  if (others.length > 0) {
    for (const unit of others) unit.task = null;
    orderMove(world, rules, others, center);
  }
}

/** Avanza el trabajo de las unidades que recogen: ir, recoger, llevar y volver. */
export function updateGathering(world: World, rules: Rules): void {
  if (!world.units.some((u) => u.task)) return;
  const nodes = new Map(world.nodes.map((n) => [n.id, n]));
  const buildings = new Map(world.buildings.map((b) => [b.id, b]));
  for (const unit of world.units) {
    const task = unit.task;
    if (!task) continue;
    const gatherer = rules.units[unit.kind]?.gatherer;
    if (!gatherer) {
      unit.task = null;
      continue;
    }

    if (task.phase === 'toNode') {
      const node = nodes.get(task.node);
      if (!node) {
        lookForMore(world, rules, unit, task, nodes);
        continue;
      }
      if (distanceToFootprint(unit, nodeFootprint(rules, node)) <= REACH) {
        cancelPath(world, unit);
        stopUnit(unit);
        task.phase = 'gathering';
        task.retries = 0;
      } else if (!unit.target) {
        // Ya no va a ningún sitio y no ha llegado: otro intento o lo deja.
        if (++task.retries > MAX_RETRIES) unit.task = null;
        else approachNode(world, rules, unit, task, node);
      }
      continue;
    }

    if (task.phase === 'gathering') {
      const node = nodes.get(task.node);
      if (!node) {
        afterNode(world, rules, unit, task, nodes);
        continue;
      }
      if (distanceToFootprint(unit, nodeFootprint(rules, node)) > REACH + DRIFT) {
        task.phase = 'toNode';
        approachNode(world, rules, unit, task, node);
        continue;
      }
      const carry =
        unit.carry?.resource === task.resource
          ? unit.carry
          : (unit.carry = { resource: task.resource, amount: 0 });
      task.progress += (gatherer.rates[task.resource] ?? 0) / SIM_TICKS_PER_SECOND;
      while (task.progress >= 1 && carry.amount < gatherer.capacity && node.amount > 0) {
        task.progress -= 1;
        carry.amount += 1;
        node.amount -= 1;
      }
      if (node.amount <= 0) {
        removeNode(world, node.id);
        nodes.delete(node.id);
      }
      if (carry.amount >= gatherer.capacity) startDrop(world, rules, unit, task);
      else if (node.amount <= 0) afterNode(world, rules, unit, task, nodes);
      continue;
    }

    // Llevándolo a dejar.
    const site = buildings.get(task.dropSite);
    if (!site || site.owner !== unit.owner) {
      startDrop(world, rules, unit, task);
      continue;
    }
    const f = buildingFootprint(rules, site);
    if (distanceToFootprint(unit, f) <= REACH) {
      const player = world.players.find((p) => p.id === unit.owner);
      if (player && unit.carry) earn(player, unit.carry.resource, unit.carry.amount);
      unit.carry = null;
      cancelPath(world, unit);
      stopUnit(unit);
      const node = nodes.get(task.node);
      if (node) {
        task.phase = 'toNode';
        task.retries = 0;
        approachNode(world, rules, unit, task, node);
      } else {
        lookForMore(world, rules, unit, task, nodes);
      }
    } else if (!unit.target) {
      if (++task.retries > MAX_RETRIES) unit.task = null;
      else moveNextTo(world, rules, unit, f);
    }
  }
}

/** Se acabó el nodo: si lleva algo, a dejarlo; si no, a por otro igual cerca. */
function afterNode(
  world: World,
  rules: Rules,
  unit: Unit,
  task: GatherTask,
  nodes: Map<number, ResourceNode>,
): void {
  if (unit.carry && unit.carry.amount > 0) startDrop(world, rules, unit, task);
  else lookForMore(world, rules, unit, task, nodes);
}

/** Busca otro nodo del mismo tipo cerca del que se agotó; si no hay, deja el trabajo. */
function lookForMore(
  world: World,
  rules: Rules,
  unit: Unit,
  task: GatherTask,
  nodes: Map<number, ResourceNode>,
): void {
  let best: ResourceNode | null = null;
  let bestDistance = Infinity;
  for (const node of nodes.values()) {
    if (node.kind !== task.kind || node.amount <= 0) continue;
    const center = footprintCenter(nodeFootprint(rules, node));
    if (distance(center.x, center.y, task.x, task.y) > SEARCH_RADIUS) continue;
    const d = distance(center.x, center.y, unit.x, unit.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = node;
    }
  }
  if (!best) {
    cancelPath(world, unit);
    stopUnit(unit);
    unit.task = null;
    return;
  }
  const center = footprintCenter(nodeFootprint(rules, best));
  task.node = best.id;
  task.x = center.x;
  task.y = center.y;
  task.phase = 'toNode';
  task.retries = 0;
  approachNode(world, rules, unit, task, best);
}

/** Va a dejar lo que lleva al edificio propio más cercano que lo admite; si no hay, se queda quieto. */
function startDrop(world: World, rules: Rules, unit: Unit, task: GatherTask): void {
  task.progress = 0;
  let best: Building | null = null;
  let bestDistance = Infinity;
  for (const building of world.buildings) {
    if (building.owner !== unit.owner) continue;
    if (!rules.buildings?.[building.kind]?.dropSite.includes(task.resource)) continue;
    const d = distanceToFootprint(unit, buildingFootprint(rules, building));
    if (d < bestDistance) {
      bestDistance = d;
      best = building;
    }
  }
  if (!best) {
    cancelPath(world, unit);
    stopUnit(unit);
    unit.task = null;
    return;
  }
  task.phase = 'toDrop';
  task.dropSite = best.id;
  task.retries = 0;
  moveNextTo(world, rules, unit, buildingFootprint(rules, best));
}

/** Manda la unidad a una casilla libre junto al nodo, repartiéndose con las que ya van. */
function approachNode(
  world: World,
  rules: Rules,
  unit: Unit,
  task: GatherTask,
  node: ResourceNode,
): void {
  const f = nodeFootprint(rules, node);
  if (distanceToFootprint(unit, f) <= REACH) {
    task.spot = -1;
    return;
  }
  const claims = new Map<number, number>();
  for (const other of world.units) {
    const t = other.task;
    if (other === unit || !t || t.node !== node.id || t.spot < 0 || t.phase === 'toDrop') continue;
    claims.set(t.spot, (claims.get(t.spot) ?? 0) + 1);
  }
  task.spot = bestSpot(world, rules, unit, f, (spot) => CROWD_PENALTY * (claims.get(spot) ?? 0));
  goTo(world, rules, unit, task.spot, f);
}

/** Manda la unidad a la casilla libre más cercana junto a esas casillas. */
function moveNextTo(world: World, rules: Rules, unit: Unit, f: Footprint): void {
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
  const grid = navGrid(world, rules, domain);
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
function distance(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
