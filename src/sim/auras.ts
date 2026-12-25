import { SIM_TICKS_PER_SECOND } from './constants';
import { orderMove } from './movement';
import { distance } from './reach';
import type { Rules } from './rules';
import { friendly } from './sides';
import { addEffect, canAttack } from './status';
import { shieldMax } from './traits';
import type { Unit, World } from './world';

/** Cada cuántos ticks se reparte lo de las auras. */
const AURA_EVERY = 10;
/** Lo que dura lo que da un aura (segundos): algo más de una vuelta, para que no parpadee. */
const AURA_LASTS = 1;

/**
 * Las auras (`rules.units[…].aura`): lo que una tropa les da a las de su bando que
 * tiene cerca mientras no esté aturdida, huyendo ni escondida. Ni a sí misma, ni a
 * los barcos, ni a los que no pelean. Dos auras iguales no se suman: vale la mayor.
 * Las que recargan escudos, paradas y sin orden, van hasta el escudo gastado más
 * cercano que vean, como los que curan.
 */
export function updateAuras(world: World, rules: Rules): void {
  if (world.tick % AURA_EVERY !== 0) return;
  // Lo que se recarga cada escudo en esta vuelta: el aura mayor de las que le llegan.
  const recharge = new Map<Unit, number>();
  for (const source of world.units) {
    const type = rules.units[source.kind];
    const aura = type?.aura;
    if (!aura || source.owner === 0 || !canAttack(source)) continue;
    let useful = false;
    for (const unit of world.units) {
      if (!reaches(world, rules, source, unit)) continue;
      const reach = aura.radius + (rules.units[unit.kind]?.radius ?? 0);
      if (distance(source.x, source.y, unit.x, unit.y) > reach) continue;
      if (aura.attack) addEffect(unit, 'rage', AURA_LASTS, aura.attack);
      if (aura.speed) addEffect(unit, 'haste', AURA_LASTS, aura.speed);
      if (aura.shield && lacksShield(world, rules, unit)) {
        recharge.set(unit, Math.max(recharge.get(unit) ?? 0, aura.shield));
        useful = true;
      }
    }
    if (useful || !aura.shield || source.task || source.target) continue;
    const far = nearestToRecharge(world, rules, source, type.sight);
    if (far) orderMove(world, rules, [source], { x: far.x, y: far.y });
  }
  for (const [unit, perSecond] of recharge) {
    const amount = (perSecond * AURA_EVERY) / SIM_TICKS_PER_SECOND;
    unit.shieldLost = Math.max(0, unit.shieldLost - amount);
  }
}

/** ¿Le puede llegar el aura (de cerca)? Otra de su bando, de tierra y que pelee. */
function reaches(world: World, rules: Rules, source: Unit, unit: Unit): boolean {
  if (unit === source || !friendly(world, source.owner, unit.owner)) return false;
  const type = rules.units[unit.kind];
  return Boolean(type?.hp && type.domain === 'land' && !type.gatherer);
}

/** ¿Tiene escudo, y gastado? */
function lacksShield(world: World, rules: Rules, unit: Unit): boolean {
  return unit.shieldLost > 0 && shieldMax(world, rules, unit) > 0;
}

/** La de su bando con el escudo gastado más cercana que ve. */
function nearestToRecharge(world: World, rules: Rules, source: Unit, sight: number): Unit | null {
  let best: Unit | null = null;
  let bestDistance = Infinity;
  for (const unit of world.units) {
    if (!reaches(world, rules, source, unit) || !lacksShield(world, rules, unit)) continue;
    const d = distance(source.x, source.y, unit.x, unit.y);
    if (d <= sight && d < bestDistance) {
      best = unit;
      bestDistance = d;
    }
  }
  return best;
}
