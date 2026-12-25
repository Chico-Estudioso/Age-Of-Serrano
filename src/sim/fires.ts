import { SIM_TICKS_PER_SECOND } from './constants';
import { removeDestroyed, unitMaxHp } from './combat';
import { distance } from './reach';
import type { FireRules, Rules } from './rules';
import { hostileIn, sideTable } from './sides';
import { isHidden } from './status';
import { takeDamage } from './traits';
import type { Point, World } from './world';

/** Cada cuántos ticks quema el fuego del suelo (todos a la vez). */
export const BURN_EVERY = 10;

/**
 * Deja fuego en el suelo. Si ya había uno suyo casi en el mismo sitio, se aviva en
 * lugar de poner otro: pegar muchos a la vez al mismo no llena el suelo de fuegos.
 */
export function lightFire(world: World, owner: number, at: Point, fire: FireRules): void {
  const ticks = Math.max(1, Math.round(fire.seconds * SIM_TICKS_PER_SECOND));
  const same = world.fires.find(
    (f) =>
      f.owner === owner &&
      f.damage === fire.damage &&
      distance(f.x, f.y, at.x, at.y) <= fire.radius / 2,
  );
  if (same) {
    same.ticks = Math.max(same.ticks, ticks);
    return;
  }
  world.fires.push({ x: at.x, y: at.y, owner, radius: fire.radius, damage: fire.damage, ticks });
}

/**
 * El fuego del suelo quema a los enemigos de quien lo dejó que estén encima (ni a
 * los barcos, ni a los edificios) y se va apagando. La armadura no lo para, y dos
 * fuegos no se suman: quema el que más.
 */
export function updateFires(world: World, rules: Rules): void {
  if (world.fires.length === 0) return;
  if (world.tick % BURN_EVERY === 0) {
    const sides = sideTable(world);
    let killed = false;
    for (const unit of world.units) {
      const hp = unitMaxHp(rules, unit);
      if (!hp || rules.units[unit.kind]?.domain !== 'land' || isHidden(unit)) continue;
      let burn = 0;
      for (const fire of world.fires) {
        if (fire.damage <= burn || !hostileIn(sides, fire.owner, unit.owner)) continue;
        if (distance(fire.x, fire.y, unit.x, unit.y) <= fire.radius) burn = fire.damage;
      }
      if (burn === 0) continue;
      takeDamage(world, rules, unit, (burn * BURN_EVERY) / SIM_TICKS_PER_SECOND);
      if (unit.damage >= hp) killed = true;
    }
    if (killed) removeDestroyed(world, rules);
  }
  for (const fire of world.fires) fire.ticks--;
  world.fires = world.fires.filter((f) => f.ticks > 0);
}
