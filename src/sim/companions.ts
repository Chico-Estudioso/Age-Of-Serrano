import { cancelPath, orderMove } from './movement';
import { navGrid, passableTile } from './nav';
import { distance } from './reach';
import type { Rules } from './rules';
import { clampToMap } from './terrain';
import type { Unit, World } from './world';

/**
 * Mascotas de los héroes (Milo con Durotan): salen con su héroe, lo siguen
 * cuando se aleja y, si su dueño se queda sin él, se van.
 */

/** Cada cuántos ticks mira cada mascota si se ha quedado lejos. */
const FOLLOW_EVERY = 10;
/** Más lejos que esto, va hacia su héroe. */
const FAR = 2.5;
/** Hasta dónde se le acerca. */
const NEAR = 1.2;

/** Sitios junto a una unidad donde puede salir su mascota, del más cercano al más lejano. */
const AROUND = [
  [0.8, 0.8],
  [-0.8, 0.8],
  [0.8, -0.8],
  [-0.8, -0.8],
  [1.5, 0],
  [-1.5, 0],
  [0, 1.5],
  [0, -1.5],
] as const;

/** Dónde puede salir la mascota de esa unidad (cerca y pisable), o null si no hay sitio. */
export function companionSpot(
  world: World,
  rules: Rules,
  unit: Unit,
  kind: string,
): { x: number; y: number } | null {
  const domain = rules.units[kind]?.domain;
  if (!domain) return null;
  const grid = navGrid(world, rules, domain, unit.owner);
  for (const [dx, dy] of AROUND) {
    const x = clampToMap(unit.x + dx, world.map.width);
    const y = clampToMap(unit.y + dy, world.map.height);
    if (passableTile(grid, Math.floor(x), Math.floor(y))) return { x, y };
  }
  return null;
}

export function updateCompanions(world: World, rules: Rules): void {
  let gone = false;
  for (const pet of world.units) {
    const follows = rules.units[pet.kind]?.follows;
    if (!follows) continue;
    const leader = world.units.find((u) => u.owner === pet.owner && u.kind === follows);
    if (!leader) {
      gone = true;
      continue;
    }
    if ((world.tick + pet.id) % FOLLOW_EVERY !== 0) continue;
    const d = distance(pet.x, pet.y, leader.x, leader.y);
    // Ya va hacia donde está (o estaba hace poco) su héroe.
    const heading = pet.target && distance(pet.target.x, pet.target.y, leader.x, leader.y) < FAR;
    if (d <= FAR || heading) continue;
    const k = NEAR / d;
    orderMove(world, rules, [pet], {
      x: clampToMap(leader.x + (pet.x - leader.x) * k, world.map.width),
      y: clampToMap(leader.y + (pet.y - leader.y) * k, world.map.height),
    });
  }
  if (gone) {
    const orphans = world.units.filter((pet) => {
      const follows = rules.units[pet.kind]?.follows;
      return follows && !world.units.some((u) => u.owner === pet.owner && u.kind === follows);
    });
    for (const pet of orphans) cancelPath(world, pet);
    world.units = world.units.filter((u) => !orphans.includes(u));
  }
}
