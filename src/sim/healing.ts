import { SIM_TICKS_PER_SECOND } from './constants';
import { scanTurn, unitMaxHp } from './combat';
import { orderMove } from './movement';
import { distance } from './reach';
import type { HealRules, Rules } from './rules';
import { friendly } from './sides';
import { canAttack } from './status';
import type { Unit, World } from './world';

/**
 * La clave de `Unit.cooldowns` con lo que le falta para volver a curar (el render la
 * mira). No puede coincidir con el id de una habilidad (la de curar de los héroes es `curar`).
 */
export const HEAL_COOLDOWN = 'sanar:recarga';

/**
 * Los que curan (los sanadores del templo): cada `reload` segundos le devuelven
 * `amount` de vida al más herido de los suyos (o de sus aliados) que tengan a
 * `range` casillas, también mientras andan. Ni a sí mismos, ni a los edificios ni
 * al asedio. Parados y sin orden, van hasta el herido más cercano que vean.
 * Aturdidos, huyendo o escondidos, no curan.
 */
export function updateHealing(world: World, rules: Rules): void {
  for (const healer of world.units) {
    const type = rules.units[healer.kind];
    const heal = type?.heal;
    if (!heal || healer.owner === 0 || !canAttack(healer)) continue;
    if ((healer.cooldowns[HEAL_COOLDOWN] ?? 0) > 0) continue;
    const near = mostHurt(world, rules, healer, heal);
    if (near) {
      near.damage = Math.max(0, near.damage - heal.amount);
      healer.cooldowns[HEAL_COOLDOWN] = Math.max(1, Math.round(heal.reload * SIM_TICKS_PER_SECOND));
      continue;
    }
    if (healer.task || healer.target || !scanTurn(world, healer)) continue;
    const far = nearestHurt(world, rules, healer, type.sight);
    if (far) orderMove(world, rules, [healer], { x: far.x, y: far.y });
  }
}

/** ¿Lo puede curar? Uno de los suyos o de sus aliados, de tierra, herido, con vida y que no sea asedio. */
export function canHeal(world: World, rules: Rules, healer: Unit, unit: Unit): boolean {
  if (unit === healer || unit.damage <= 0 || !friendly(world, healer.owner, unit.owner))
    return false;
  const type = rules.units[unit.kind];
  if (!type?.hp || type.domain !== 'land' || type.classes?.includes('asedio')) return false;
  return unit.damage < unitMaxHp(rules, unit);
}

/** El más herido (lo que le falta) a su alcance; a igualdad, el primero de la lista. */
function mostHurt(world: World, rules: Rules, healer: Unit, heal: HealRules): Unit | null {
  let best: Unit | null = null;
  for (const unit of world.units) {
    if (!canHeal(world, rules, healer, unit)) continue;
    const reach = heal.range + (rules.units[unit.kind]?.radius ?? 0);
    if (distance(healer.x, healer.y, unit.x, unit.y) > reach) continue;
    if (!best || unit.damage > best.damage) best = unit;
  }
  return best;
}

/** El herido más cercano que ve. */
function nearestHurt(world: World, rules: Rules, healer: Unit, sight: number): Unit | null {
  let best: Unit | null = null;
  let bestDistance = Infinity;
  for (const unit of world.units) {
    if (!canHeal(world, rules, healer, unit)) continue;
    const d = distance(healer.x, healer.y, unit.x, unit.y);
    if (d <= sight && d < bestDistance) {
      best = unit;
      bestDistance = d;
    }
  }
  return best;
}
