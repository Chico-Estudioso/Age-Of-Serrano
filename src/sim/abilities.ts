import { SIM_TICKS_PER_SECOND } from './constants';
import { buildingMaxHp, removeDestroyed, unitMaxHp } from './combat';
import { cancelPath, orderMove, stopUnit } from './movement';
import { distance, distanceToFootprint } from './reach';
import { friendly, hostile } from './sides';
import type { AbilityRules, Rules } from './rules';
import { addEffect, isStunned } from './status';
import { buildingFootprint } from './structures';
import { takeDamage, unitAbilities } from './traits';
import { clampToMap } from './terrain';
import type { Command, Unit, World } from './world';

/**
 * Habilidades activas: se usan con un botón, llegan a quien diga su objetivo
 * (ella misma, alrededor, un aliado, un enemigo o un punto) y luego tardan en
 * volver a estar listas.
 */

type AbilityCommand = Extract<Command, { type: 'ability' }>;

/** Casillas que se aleja una unidad que huye. */
const FLEE_DISTANCE = 5;

/** La habilidad `id` de esa unidad (suya o de su raza), o undefined si no la tiene. */
export function abilityOf(
  world: World,
  rules: Rules,
  unit: Unit,
  id: string,
): AbilityRules | undefined {
  return unitAbilities(world, rules, unit).find((a) => a.id === id);
}

/** Segundos que le faltan a una habilidad para estar lista (0 si lo está). */
export function abilityWait(unit: Unit, id: string): number {
  return (unit.cooldowns[id] ?? 0) / SIM_TICKS_PER_SECOND;
}

/**
 * ¿Por qué no se puede usar la habilidad? (en español), o null si se puede. Mira
 * que la unidad sea del jugador y pueda actuar, que la habilidad esté lista y
 * que el objetivo sirva y esté a su alcance.
 */
export function abilityProblem(world: World, rules: Rules, command: AbilityCommand): string | null {
  const unit = world.units.find((u) => u.id === command.unit);
  if (!unit || unit.owner !== command.player) return 'no es tuya';
  const ability = abilityOf(world, rules, unit, command.ability);
  if (!ability) return 'no tiene esa habilidad';
  if (isStunned(unit) || unit.effects.some((e) => e.type === 'hidden')) return 'ahora no puede';
  if ((unit.cooldowns[ability.id] ?? 0) > 0) return 'aún no está lista';
  const range = ability.range ?? 0;
  switch (ability.target) {
    case 'self':
    case 'around':
      return null;
    case 'ally':
    case 'enemy': {
      const other = world.units.find((u) => u.id === command.target);
      if (!other || !unitMaxHp(rules, other)) return 'hay que elegir a quién';
      const ally = friendly(world, other.owner, unit.owner);
      if (ability.target === 'ally' ? !ally : !hostile(world, unit.owner, other.owner)) {
        return ability.target === 'ally'
          ? 'tiene que ser de los tuyos'
          : 'tiene que ser un enemigo';
      }
      if (ability.target === 'enemy' && other.effects.some((e) => e.type === 'hidden')) {
        return 'hay que elegir a quién';
      }
      return distance(unit.x, unit.y, other.x, other.y) > range ? 'está demasiado lejos' : null;
    }
    case 'point': {
      if (command.x === undefined || command.y === undefined) return 'hay que elegir dónde';
      return distance(unit.x, unit.y, command.x, command.y) > range ? 'está demasiado lejos' : null;
    }
    case 'enemyBuilding': {
      const near = world.buildings.some(
        (b) =>
          hostile(world, unit.owner, b.owner) &&
          b.damage < buildingMaxHp(rules, b, world) &&
          distanceToFootprint(unit, buildingFootprint(rules, b)) <= range,
      );
      return near ? null : 'no hay ningún edificio enemigo cerca';
    }
  }
}

/** Usa la habilidad si se puede (si no, no pasa nada). */
export function useAbility(world: World, rules: Rules, command: AbilityCommand): void {
  if (abilityProblem(world, rules, command)) return;
  const unit = world.units.find((u) => u.id === command.unit)!;
  const ability = abilityOf(world, rules, unit, command.ability)!;
  const targets = reached(world, rules, unit, ability, command);
  for (const target of targets) {
    for (const effect of ability.effects) apply(world, rules, unit, target, effect);
  }
  unit.cooldowns[ability.id] = Math.max(1, Math.round(ability.cooldown * SIM_TICKS_PER_SECOND));
  // El sacrificio: quien la usa muere después de lo demás.
  const sacrifice = ability.effects.some((e) => e.type === 'sacrifice');
  if (sacrifice) unit.damage = Math.max(unit.damage, unitMaxHp(rules, unit));
  // Lo que ha matado se quita ya, como en el combate.
  const dead = (t: Unit) => unitMaxHp(rules, t) > 0 && t.damage >= unitMaxHp(rules, t);
  if (sacrifice || targets.some(dead)) removeDestroyed(world, rules);
}

/** Las unidades a las que llega, en el orden de la lista del mundo (determinista). */
function reached(
  world: World,
  rules: Rules,
  unit: Unit,
  ability: AbilityRules,
  command: AbilityCommand,
): Unit[] {
  if (ability.target === 'self' || ability.target === 'enemyBuilding') return [unit];
  if (ability.target === 'ally' || ability.target === 'enemy') {
    return world.units.filter((u) => u.id === command.target);
  }
  const center =
    ability.target === 'point'
      ? {
          x: clampToMap(command.x!, world.map.width),
          y: clampToMap(command.y!, world.map.height),
        }
      : unit;
  const radius = ability.radius ?? 0;
  const enemies = ability.affects === 'enemies';
  return world.units.filter((u) => {
    if (!unitMaxHp(rules, u) || u.effects.some((e) => e.type === 'hidden' && enemies)) return false;
    if (enemies ? !hostile(world, unit.owner, u.owner) : !friendly(world, unit.owner, u.owner)) {
      return false;
    }
    return distance(u.x, u.y, center.x, center.y) <= radius;
  });
}

function apply(
  world: World,
  rules: Rules,
  unit: Unit,
  target: Unit,
  effect: AbilityRules['effects'][number],
): void {
  switch (effect.type) {
    case 'heal':
      target.damage = Math.max(0, target.damage - effect.amount);
      return;
    case 'transfer': {
      // Lo que le hace falta al otro y lo que puede dar sin quedarse a 0.
      if (target === unit) return;
      const spare = Math.max(0, unitMaxHp(rules, unit) - 1 - unit.damage);
      const given = Math.min(effect.amount, target.damage, spare);
      target.damage -= given;
      unit.damage += given;
      return;
    }
    case 'damage': {
      const left = Math.max(0, unitMaxHp(rules, target) - target.damage);
      const dealt = Math.min(effect.amount, left);
      takeDamage(world, rules, target, effect.amount);
      if (effect.lifesteal) unit.damage = Math.max(0, unit.damage - dealt * effect.lifesteal);
      return;
    }
    case 'sacrifice':
      return;
    case 'status':
      addEffect(target, effect.status, effect.seconds, effect.amount ?? 0);
      if (effect.status === 'flee' && target !== unit) flee(world, rules, target, unit);
      if (effect.status === 'hidden') {
        target.task = null;
        cancelPath(world, target);
        stopUnit(target);
      }
      return;
  }
}

/** Deja lo que hace y corre FLEE_DISTANCE casillas, alejándose de `from`. */
function flee(world: World, rules: Rules, unit: Unit, from: Unit): void {
  const dx = unit.x - from.x;
  const dy = unit.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  unit.task = null;
  orderMove(world, rules, [unit], {
    x: clampToMap(unit.x + (dx / length) * FLEE_DISTANCE, world.map.width),
    y: clampToMap(unit.y + (dy / length) * FLEE_DISTANCE, world.map.height),
  });
}
