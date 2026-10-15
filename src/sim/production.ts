import { SIM_TICKS_PER_SECOND } from './constants';
import { canAfford, earn, populationCap, populationUsed, spend } from './economy';
import { navGrid, passableTile } from './nav';
import type { Rules } from './rules';
import { buildingFootprint, footprintCenter } from './structures';
import { type Building, spawnUnit, type World } from './world';

/** Unidades que caben en la cola de un edificio. */
export const MAX_QUEUE = 5;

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
  if (!rules.buildings?.[building.kind]?.trains?.includes(kind)) return 'aquí no se entrena';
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

/** Quita una unidad de la cola y devuelve lo que costó. */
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
  for (const [resource, amount] of Object.entries(rules.units[kind]?.cost ?? {})) {
    earn(owner, resource, amount);
  }
}

/** ¿Hay plazas de población para la primera unidad de la cola? */
export function hasRoomFor(world: World, rules: Rules, building: Building): boolean {
  const kind = building.queue[0];
  if (kind === undefined) return false;
  const needed = rules.units[kind]?.population ?? 1;
  return (
    populationUsed(world, rules, building.owner) + needed <=
    populationCap(world, rules, building.owner)
  );
}

/**
 * Avanza el entrenamiento de la primera unidad de cada cola; solo avanza si hay
 * población para ella ("necesitas más casas"). Al terminar, sale por la casilla
 * libre más cercana al frente del edificio.
 */
export function updateProduction(world: World, rules: Rules): void {
  for (const building of world.buildings) {
    const kind = building.queue[0];
    if (kind === undefined || !building.built) continue;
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
    spawnUnit(world, rules, { owner: building.owner, kind, x: exit.x, y: exit.y });
    building.queue.shift();
    building.progress = 0;
  }
}

/** Casilla libre junto al edificio más cercana a su frente (abajo en pantalla), o null. */
function exitPoint(
  world: World,
  rules: Rules,
  building: Building,
  domain: 'land' | 'water',
): { x: number; y: number } | null {
  const f = buildingFootprint(rules, building);
  const grid = navGrid(world, rules, domain);
  const front = footprintCenter(f);
  front.x += f.w / 2;
  front.y += f.h / 2;
  let best: { x: number; y: number } | null = null;
  let bestDistance = Infinity;
  for (let j = f.y - 1; j <= f.y + f.h; j++) {
    for (let i = f.x - 1; i <= f.x + f.w; i++) {
      const inside = i >= f.x && i < f.x + f.w && j >= f.y && j < f.y + f.h;
      if (inside || !passableTile(grid, i, j)) continue;
      const dx = i + 0.5 - front.x;
      const dy = j + 0.5 - front.y;
      const d = dx * dx + dy * dy;
      if (d < bestDistance) {
        bestDistance = d;
        best = { x: i + 0.5, y: j + 0.5 };
      }
    }
  }
  return best;
}
