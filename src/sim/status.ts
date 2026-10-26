import { SIM_TICKS_PER_SECOND } from './constants';
import type { Rules } from './rules';
import type { Unit, UnitEffect, World } from './world';

/**
 * Estados que le duran un rato a una unidad (ver UnitEffect), la vida que
 * recuperan solas las que se regeneran y lo que les falta a sus habilidades
 * para estar listas.
 */

/**
 * Le pone un estado durante unos segundos. Si ya lo tenía, se queda con lo que
 * más dure, y con lo más fuerte: en `slow`, lo más lento; en los demás, lo mayor.
 */
export function addEffect(unit: Unit, type: UnitEffect['type'], seconds: number, amount = 0): void {
  const ticks = Math.max(1, Math.round(seconds * SIM_TICKS_PER_SECOND));
  const current = unit.effects.find((e) => e.type === type);
  if (!current) {
    unit.effects.push({ type, ticks, amount });
    return;
  }
  current.ticks = Math.max(current.ticks, ticks);
  current.amount =
    type === 'slow' ? Math.min(current.amount, amount) : Math.max(current.amount, amount);
}

/** ¿Está aturdida? (ni se mueve ni ataca) */
export function isStunned(unit: Unit): boolean {
  return unit.effects.some((e) => e.type === 'stun');
}

/** ¿Está escondida? (ni se mueve ni ataca, y nadie la puede atacar) */
export function isHidden(unit: Unit): boolean {
  return unit.effects.some((e) => e.type === 'hidden');
}

/** ¿Puede andar? (ni aturdida ni escondida) */
export function canMove(unit: Unit): boolean {
  return !unit.effects.some((e) => e.type === 'stun' || e.type === 'hidden');
}

/** ¿Puede atacar? (ni aturdida, ni huyendo, ni escondida) */
export function canAttack(unit: Unit): boolean {
  return !unit.effects.some((e) => e.type === 'stun' || e.type === 'flee' || e.type === 'hidden');
}

/** Lo que se multiplica su velocidad por los estados (lenta, con prisa); 1 sin ninguno. */
export function speedFactor(unit: Unit): number {
  let factor = 1;
  for (const e of unit.effects) if (e.type === 'slow' || e.type === 'haste') factor *= e.amount;
  return factor;
}

/** Lo que se multiplica su golpe por los estados (con furia); 1 sin ninguno. */
export function rageFactor(unit: Unit): number {
  let factor = 1;
  for (const e of unit.effects) if (e.type === 'rage') factor *= e.amount;
  return factor;
}

/** Lo que para de menos de cada tipo de daño (sin armadura); 0 sin ninguno. */
export function armorLoss(unit: Unit): number {
  let loss = 0;
  for (const e of unit.effects) if (e.type === 'armorDown') loss += e.amount;
  return loss;
}

/**
 * Cada tick: los estados se gastan, las habilidades se van poniendo a punto y
 * las que se regeneran recuperan vida.
 */
export function updateStatus(world: World, rules: Rules): void {
  for (const unit of world.units) {
    if (unit.effects.length > 0) {
      for (const e of unit.effects) e.ticks--;
      unit.effects = unit.effects.filter((e) => e.ticks > 0);
    }
    for (const id in unit.cooldowns) {
      if (--unit.cooldowns[id]! <= 0) delete unit.cooldowns[id];
    }
    const regen = rules.units[unit.kind]?.regen ?? 0;
    if (regen > 0 && unit.damage > 0) {
      unit.damage = Math.max(0, unit.damage - regen / SIM_TICKS_PER_SECOND);
    }
  }
}
