import { SIM_TICKS_PER_SECOND } from './constants';
import { orderMove } from './movement';
import { navGrid, passableTile } from './nav';
import { nextFloat } from './rng';
import type { Rules } from './rules';
import { clampToMap } from './terrain';
import type { Unit, World } from './world';

/** Probabilidad por tick de que un animal salvaje parado eche a andar (de media, cada 6 s). */
const WANDER_CHANCE = 1 / (6 * SIM_TICKS_PER_SECOND);
/** Lo más lejos (casillas, en cada eje) que va de una vez al dar vueltas. */
const WANDER_STEP = 2;
/** Distancia (casillas) a la que el ganado se hace del jugador que se le acerca. */
export const HERD_RADIUS = 2;
/** Cada cuántos ticks se mira de quién es el ganado. */
const HERD_EVERY = 10;

/**
 * Animales y mascotas: el ganado engorda; los salvajes y las mascotas que no
 * son de nadie dan vueltas; y el ganado pasa a ser del jugador que tenga
 * unidades cerca (si su dueño no tiene ninguna cerca, se lo puede quedar otro,
 * como en Age of Mythology).
 */
export function updateAnimals(world: World, rules: Rules): void {
  const herdNow = world.tick % HERD_EVERY === 0;
  for (const unit of world.units) {
    const type = rules.units[unit.kind];
    if (type?.pet && unit.owner === 0 && !unit.target) wander(world, rules, unit);
    const animal = type?.animal;
    if (!animal) continue;
    if (animal.fattenPerMinute) {
      const max = animal.maxFood ?? Infinity;
      if (unit.food < max) {
        unit.food = Math.min(max, unit.food + animal.fattenPerMinute / (60 * SIM_TICKS_PER_SECOND));
      }
    }
    if (animal.wanders && unit.owner === 0 && !unit.target) wander(world, rules, unit);
    if (animal.herdable && herdNow) herd(world, rules, unit);
  }
}

function wander(world: World, rules: Rules, unit: Unit): void {
  if (nextFloat(world.rng) >= WANDER_CHANCE) return;
  const x = clampToMap(unit.x + (nextFloat(world.rng) * 2 - 1) * WANDER_STEP, world.map.width);
  const y = clampToMap(unit.y + (nextFloat(world.rng) * 2 - 1) * WANDER_STEP, world.map.height);
  const domain = rules.units[unit.kind]?.domain ?? 'land';
  if (!passableTile(navGrid(world, rules, domain), Math.floor(x), Math.floor(y))) return;
  orderMove(world, rules, [unit], { x, y });
}

function herd(world: World, rules: Rules, goat: Unit): void {
  let keeper = false;
  let newcomer = 0;
  for (const other of world.units) {
    if (other.owner === 0 || rules.units[other.kind]?.animal) continue;
    const dx = other.x - goat.x;
    const dy = other.y - goat.y;
    if (dx * dx + dy * dy > HERD_RADIUS * HERD_RADIUS) continue;
    if (other.owner === goat.owner) keeper = true;
    else if (newcomer === 0) newcomer = other.owner;
  }
  if (!keeper && newcomer !== 0) goat.owner = newcomer;
}
