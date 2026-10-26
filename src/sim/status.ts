import { SIM_TICKS_PER_SECOND } from './constants';
import type { Rules } from './rules';
import type { Unit, UnitEffect, World } from './world';

/**
 * Estados que le duran un rato a una unidad (aturdida, lenta) y la vida que
 * recuperan solas las que se regeneran.
 */

/**
 * Le pone un estado durante unos segundos. Si ya lo tenía, se queda con lo que
 * más dure, y en `slow`, con lo más lento.
 */
export function addEffect(unit: Unit, type: UnitEffect['type'], seconds: number, amount = 0): void {
  const ticks = Math.max(1, Math.round(seconds * SIM_TICKS_PER_SECOND));
  const current = unit.effects.find((e) => e.type === type);
  if (!current) {
    unit.effects.push({ type, ticks, amount });
    return;
  }
  current.ticks = Math.max(current.ticks, ticks);
  if (type === 'slow') current.amount = Math.min(current.amount, amount);
}

/** ¿Está aturdida? (ni se mueve ni ataca) */
export function isStunned(unit: Unit): boolean {
  return unit.effects.some((e) => e.type === 'stun');
}

/** Lo que se multiplica su velocidad por los estados (1 si ninguno la frena). */
export function speedFactor(unit: Unit): number {
  let factor = 1;
  for (const e of unit.effects) if (e.type === 'slow') factor *= e.amount;
  return factor;
}

/** Cada tick: los estados se gastan y las que se regeneran recuperan vida. */
export function updateStatus(world: World, rules: Rules): void {
  for (const unit of world.units) {
    if (unit.effects.length > 0) {
      for (const e of unit.effects) e.ticks--;
      unit.effects = unit.effects.filter((e) => e.ticks > 0);
    }
    const regen = rules.units[unit.kind]?.regen ?? 0;
    if (regen > 0 && unit.damage > 0) {
      unit.damage = Math.max(0, unit.damage - regen / SIM_TICKS_PER_SECOND);
    }
  }
}
