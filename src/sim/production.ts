import { SIM_TICKS_PER_SECOND } from './constants';
import { canAfford, earn, populationCap, populationUsed, spend } from './economy';
import { orderGather } from './gathering';
import { orderMove } from './movement';
import { navGrid, passableTile } from './nav';
import type { Rules } from './rules';
import { buildingFootprint, footprintCenter } from './structures';
import { hasTech, isResearching, missingRequirements, reachedAge } from './techs';
import { clampToMap } from './terrain';
import { researchCost, researchTime } from './traits';
import { type Building, type RallyPoint, spawnUnit, type Unit, type World } from './world';

/** Unidades y tecnologías que caben en la cola de un edificio. */
export const MAX_QUEUE = 5;

/** Lo que le cuesta a un jugador algo de la cola: una unidad o una tecnología (con su raza). */
function queuedCost(
  world: World,
  rules: Rules,
  owner: number,
  id: string,
): Readonly<Record<string, number>> {
  return rules.units[id]?.cost ?? researchCost(world, rules, owner, id);
}

/** ¿Entrena un jugador de esa raza ese tipo de unidad? (los que no son de ninguna, todos) */
export function raceTrains(rules: Rules, race: string, kind: string): boolean {
  const unitRace = rules.units[kind]?.race;
  return !unitRace || unitRace === race;
}

/** Lo que entrena un edificio, en el orden de su botonera: lo de su raza (o la de su dueño) que no le vete la misión. */
export function trainable(world: World, rules: Rules, building: Building): string[] {
  const owner = world.players.find((p) => p.id === building.owner);
  const race = building.race ?? owner?.race ?? '';
  return (rules.buildings?.[building.kind]?.trains ?? [])
    .filter((k) => raceTrains(rules, race, k) && !owner?.bans?.includes(k))
    .map((k) => {
      // Con un personaje del respeto elegido, en su lugar (si existe).
      const swap = owner?.swaps?.[k];
      return swap && rules.units[swap] ? swap : k;
    });
}

/** ¿Tiene ya ese héroe? (en el mapa o en la cola de algún edificio) */
export function hasHero(world: World, player: number, kind: string): boolean {
  return (
    world.units.some((u) => u.owner === player && u.kind === kind) ||
    world.buildings.some((b) => b.owner === player && b.queue.includes(kind))
  );
}

/** ¿Por qué no se puede poner esa unidad en la cola? (en español), o null si se puede. */
export function trainProblem(
  world: World,
  rules: Rules,
  player: number,
  building: Building,
  kind: string,
): string | null {
  if (building.owner !== player) return 'el edificio no es tuyo';
  if (!building.built) return 'aún está en construcción';
  if (!trainable(world, rules, building).includes(kind)) return 'aquí no se entrena';
  if (!reachedAge(world, rules, player, rules.units[kind]?.age)) return 'hace falta otra edad';
  if (rules.units[kind]?.hero && hasHero(world, player, kind)) return 'ya lo tienes';
  if (building.queue.length >= MAX_QUEUE) return 'la cola está llena';
  const owner = world.players.find((p) => p.id === player);
  if (!owner || !canAfford(owner, rules.units[kind]?.cost ?? {})) return 'faltan recursos';
  return null;
}

/** Cobra la unidad y la pone al final de la cola del edificio, si se puede. */
export function queueTraining(
  world: World,
  rules: Rules,
  player: number,
  buildingId: number,
  kind: string,
): void {
  const building = world.buildings.find((b) => b.id === buildingId);
  if (!building || trainProblem(world, rules, player, building, kind)) return;
  const owner = world.players.find((p) => p.id === player)!;
  spend(owner, rules.units[kind]?.cost ?? {});
  building.queue.push(kind);
}

/** ¿Por qué no se puede investigar esa tecnología ahí? (en español), o null si se puede. */
export function researchProblem(
  world: World,
  rules: Rules,
  player: number,
  building: Building,
  tech: string,
): string | null {
  if (building.owner !== player) return 'el edificio no es tuyo';
  if (!building.built) return 'aún está en construcción';
  const type = rules.techs?.[tech];
  if (!type || type.building !== building.kind) return 'aquí no se investiga';
  if (type.race && world.players.find((p) => p.id === player)?.race !== type.race) {
    return 'es de otra raza';
  }
  if (hasTech(world, player, tech)) return 'ya está investigada';
  if (!reachedAge(world, rules, player, type.age)) return 'hace falta otra edad';
  if (isResearching(world, player, tech)) return 'ya se está investigando';
  if (missingRequirements(world, rules, player, tech).length > 0) return 'antes hace falta otra';
  if (building.queue.length >= MAX_QUEUE) return 'la cola está llena';
  const owner = world.players.find((p) => p.id === player);
  if (!owner || !canAfford(owner, researchCost(world, rules, player, tech))) {
    return 'faltan recursos';
  }
  return null;
}

/** Cobra la tecnología y la pone al final de la cola del edificio, si se puede. */
export function queueResearch(
  world: World,
  rules: Rules,
  player: number,
  buildingId: number,
  tech: string,
): void {
  const building = world.buildings.find((b) => b.id === buildingId);
  if (!building || researchProblem(world, rules, player, building, tech)) return;
  const owner = world.players.find((p) => p.id === player)!;
  spend(owner, researchCost(world, rules, player, tech));
  building.queue.push(tech);
}

/** Quita una unidad o una tecnología de la cola y devuelve lo que costó. */
export function cancelTraining(
  world: World,
  rules: Rules,
  player: number,
  buildingId: number,
  index: number,
): void {
  const building = world.buildings.find((b) => b.id === buildingId);
  if (!building || building.owner !== player) return;
  const kind = building.queue[index];
  if (kind === undefined) return;
  building.queue.splice(index, 1);
  if (index === 0) building.progress = 0;
  const owner = world.players.find((p) => p.id === player);
  if (!owner) return;
  for (const [resource, amount] of Object.entries(queuedCost(world, rules, player, kind))) {
    earn(owner, resource, amount);
  }
}

/**
 * Pone el punto de reunión de un edificio propio que entrena. Si se marcó un
 * recurso que ya no existe, queda solo el sitio.
 */
export function setRally(
  world: World,
  rules: Rules,
  player: number,
  buildingId: number,
  point: RallyPoint,
): void {
  const building = world.buildings.find((b) => b.id === buildingId);
  if (!building || building.owner !== player) return;
  if (!rules.buildings?.[building.kind]?.trains?.length) return;
  building.rally = {
    x: clampToMap(point.x, world.map.width),
    y: clampToMap(point.y, world.map.height),
    node: world.nodes.some((n) => n.id === point.node) ? point.node : 0,
  };
}

/** La unidad recién entrenada va al punto de reunión: a recoger si es un recurso, si no, hasta él. */
function sendToRally(world: World, rules: Rules, unit: Unit, rally: RallyPoint): void {
  if (rally.node !== 0 && world.nodes.some((n) => n.id === rally.node)) {
    orderGather(world, rules, [unit], rally.node);
  } else {
    orderMove(world, rules, [unit], { x: rally.x, y: rally.y });
  }
}

/**
 * ¿Hay plazas de población para lo primero de la cola? (una tecnología no ocupa;
 * las que salen de varias en varias, cada una la suya)
 */
export function hasRoomFor(world: World, rules: Rules, building: Building): boolean {
  const kind = building.queue[0];
  if (kind === undefined) return false;
  if (rules.techs?.[kind]) return true;
  const type = rules.units[kind];
  const needed = (type?.population ?? 1) * (type?.spawnCount ?? 1);
  return (
    populationUsed(world, rules, building.owner) + needed <=
    populationCap(world, rules, building.owner)
  );
}

/**
 * Avanza lo primero de cada cola. Una unidad solo avanza si hay población para
 * ella ("necesitas más casas") y al terminar sale por la casilla libre más cercana
 * al frente del edificio; una tecnología, al terminar, pasa a ser del jugador.
 */
export function updateProduction(world: World, rules: Rules): void {
  for (const building of world.buildings) {
    const kind = building.queue[0];
    if (kind === undefined || !building.built) continue;
    const tech = rules.techs?.[kind];
    if (tech) {
      building.progress += 1 / SIM_TICKS_PER_SECOND;
      if (building.progress + 1e-9 < researchTime(world, rules, building.owner, kind)) continue;
      const owner = world.players.find((p) => p.id === building.owner);
      if (owner && !owner.techs.includes(kind)) owner.techs.push(kind);
      building.queue.shift();
      building.progress = 0;
      continue;
    }
    const type = rules.units[kind];
    if (!type?.trainTime) {
      building.queue.shift();
      building.progress = 0;
      continue;
    }
    if (!hasRoomFor(world, rules, building)) continue;
    building.progress += 1 / SIM_TICKS_PER_SECOND;
    if (building.progress + 1e-9 < type.trainTime) continue;
    const exit = exitPoint(world, rules, building, type.domain);
    if (!exit) continue;
    // Algunas salen de varias en varias (Cerbero, tres): en el mismo sitio, la
    // evitación las separa.
    for (let k = 0; k < (type.spawnCount ?? 1); k++) {
      const unit = spawnUnit(world, rules, { owner: building.owner, kind, x: exit.x, y: exit.y });
      if (building.rally) sendToRally(world, rules, unit, building.rally);
    }
    building.queue.shift();
    building.progress = 0;
  }
}

/**
 * Casilla libre junto al edificio más cercana a su frente, o null. El frente de una
 * persona es la esquina de abajo en pantalla, donde el edificio no tapa la unidad; el
 * de la IA, la que mira al centro del mapa. Si fuera siempre la misma esquina, en un
 * mapa simétrico un lado sacaría su tropa y sus aldeanos hacia el centro y el otro
 * hacia el borde, con más camino a todo.
 */
function exitPoint(
  world: World,
  rules: Rules,
  building: Building,
  domain: 'land' | 'water',
): { x: number; y: number } | null {
  const f = buildingFootprint(rules, building);
  const grid = navGrid(world, rules, domain, building.owner);
  const center = footprintCenter(f);
  const ai = Boolean(world.players.find((p) => p.id === building.owner)?.ai);
  const toX = ai && center.x > world.map.width / 2 ? -1 : 1;
  const toY = ai && center.y > world.map.height / 2 ? -1 : 1;
  let best: { x: number; y: number } | null = null;
  let bestDistance = Infinity;
  // Se recorre desde la esquina contraria al frente: así los empates (hay tres casillas
  // a la misma distancia) también se resuelven igual en los dos lados.
  for (let b = -1; b <= f.h; b++) {
    for (let a = -1; a <= f.w; a++) {
      if (a >= 0 && a < f.w && b >= 0 && b < f.h) continue;
      const i = toX > 0 ? f.x + a : f.x + f.w - 1 - a;
      const j = toY > 0 ? f.y + b : f.y + f.h - 1 - b;
      if (!passableTile(grid, i, j)) continue;
      const dx = a + 0.5 - f.w;
      const dy = b + 0.5 - f.h;
      const d = dx * dx + dy * dy;
      if (d < bestDistance) {
        bestDistance = d;
        best = { x: i + 0.5, y: j + 0.5 };
      }
    }
  }
  return best;
}
