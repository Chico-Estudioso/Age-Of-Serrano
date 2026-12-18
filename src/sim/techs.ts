import type { Rules, TechEffect } from './rules';
import { armorLoss, rageFactor, speedFactor } from './status';
import type { Building, Unit, World } from './world';
import { veteranAttackFactor } from './veterancy';

/**
 * Lo que cambian las tecnologías investigadas de cada jugador. Las reglas no se
 * tocan: los valores de cada jugador salen de multiplicar o sumar los efectos de
 * lo que ha investigado a los de las reglas.
 */

/**
 * Efectos de lo que ha investigado un jugador y de las mejoras de su aldea (el
 * dueño 0, la naturaleza, no tiene).
 */
function effectsOf(world: World, rules: Rules, owner: number): TechEffect[] {
  if (owner === 0) return [];
  const player = world.players.find((p) => p.id === owner);
  if (!player || (player.techs.length === 0 && !player.bonuses?.length)) return [];
  const out: TechEffect[] = [];
  for (const id of player.techs) out.push(...(rules.techs?.[id]?.effects ?? []));
  // Las de la aldea, al final: su material (diamante) va por encima de los de las tecnologías.
  out.push(...(player.bonuses ?? []));
  return out;
}

/** Las mejoras de la característica de su raza que tiene un jugador (las tecnologías de raza). */
export function traitBoosts(
  world: World,
  rules: Rules,
  owner: number,
): Extract<TechEffect, { type: 'trait' }>[] {
  return effectsOf(world, rules, owner).filter(
    (e): e is Extract<TechEffect, { type: 'trait' }> => e.type === 'trait',
  );
}

function appliesTo(effect: { units?: readonly string[] }, kind: string): boolean {
  return !effect.units || effect.units.includes(kind);
}

/** Lo que recoge por segundo una unidad de un nodo de ese recurso (0 si no sabe). */
export function gatherRate(world: World, rules: Rules, unit: Unit, resource: string): number {
  let rate = rules.units[unit.kind]?.gatherer?.rates[resource] ?? 0;
  if (rate === 0) return 0;
  for (const effect of effectsOf(world, rules, unit.owner)) {
    if (
      effect.type === 'gatherRate' &&
      effect.resource === resource &&
      appliesTo(effect, unit.kind)
    ) {
      rate *= effect.multiply;
    }
  }
  return rate;
}

/** Lo que puede llevar encima una unidad como mucho (0 si no recoge). */
export function carryCapacity(world: World, rules: Rules, unit: Unit): number {
  let capacity = rules.units[unit.kind]?.gatherer?.capacity ?? 0;
  if (capacity === 0) return 0;
  for (const effect of effectsOf(world, rules, unit.owner)) {
    if (effect.type === 'carryCapacity' && appliesTo(effect, unit.kind)) capacity += effect.add;
  }
  return capacity;
}

/** Lo que da por segundo una granja a su granjero. */
export function farmRate(world: World, rules: Rules, farm: Building): number {
  let rate = rules.buildings?.[farm.kind]?.farm?.rate ?? 0;
  for (const effect of effectsOf(world, rules, farm.owner)) {
    if (effect.type === 'farmRate') rate *= effect.multiply;
  }
  return rate;
}

/** Casillas por segundo al andar (con lo que la frene, como el aceite). */
export function unitSpeed(world: World, rules: Rules, unit: Unit): number {
  let speed = (rules.units[unit.kind]?.speed ?? 0) * speedFactor(unit);
  for (const effect of effectsOf(world, rules, unit.owner)) {
    if (effect.type === 'speed' && appliesTo(effect, unit.kind)) speed *= effect.multiply;
  }
  // En grupo, no más deprisa que el más lento.
  return unit.pace > 0 ? Math.min(speed, unit.pace) : speed;
}

/** Lo que se multiplica el daño de cada golpe de una unidad (mejoras y furia). */
export function attackMultiplier(world: World, rules: Rules, unit: Unit): number {
  let multiply = rageFactor(unit) * veteranAttackFactor(rules, unit);
  for (const effect of effectsOf(world, rules, unit.owner)) {
    if (effect.type === 'attack' && appliesTo(effect, unit.kind)) multiply *= effect.multiply;
  }
  return multiply;
}

/** Flechas de cada andanada de un edificio que dispara (las suyas y las de las mejoras). */
export function buildingArrows(world: World, rules: Rules, building: Building): number {
  let arrows = rules.buildings?.[building.kind]?.attack?.arrows ?? 1;
  for (const effect of effectsOf(world, rules, building.owner)) {
    if (effect.type === 'arrows' && effect.buildings.includes(building.kind)) arrows += effect.add;
  }
  return arrows;
}

/** Lo que se multiplica el daño de cada flecha de un edificio que dispara, con las mejoras. */
export function buildingAttackMultiplier(world: World, rules: Rules, building: Building): number {
  let multiply = 1;
  for (const effect of effectsOf(world, rules, building.owner)) {
    if (effect.type === 'buildingAttack' && effect.buildings.includes(building.kind)) {
      multiply *= effect.multiply;
    }
  }
  return multiply;
}

/** Lo que se multiplica la vida de un edificio con las mejoras. */
export function buildingHpBonus(world: World, rules: Rules, building: Building): number {
  let multiply = 1;
  for (const effect of effectsOf(world, rules, building.owner)) {
    if (
      effect.type === 'buildingHp' &&
      (!effect.buildings || effect.buildings.includes(building.kind))
    ) {
      multiply *= effect.multiply;
    }
  }
  return multiply;
}

/** Lo que se suma a la armadura de una unidad contra cada tipo de daño (resta sin armadura). */
export function armorBonus(world: World, rules: Rules, unit: Unit): number {
  let add = 0;
  for (const effect of effectsOf(world, rules, unit.owner)) {
    if (effect.type === 'armor' && appliesTo(effect, unit.kind)) add += effect.add;
  }
  return add - armorLoss(unit);
}

/**
 * Material del equipo de las unidades de ese tipo de un jugador (bronce,
 * plata…): el de la última tecnología investigada que lo cambia, o null si
 * llevan el de siempre. Solo es para dibujarlas.
 */
export function equipmentOf(
  world: World,
  rules: Rules,
  owner: number,
  kind: string,
): string | null {
  let material: string | null = null;
  for (const effect of effectsOf(world, rules, owner)) {
    if (effect.type === 'equipment' && appliesTo(effect, kind)) material = effect.material;
  }
  return material;
}

/** ¿Tiene ya investigada esa tecnología? */
export function hasTech(world: World, owner: number, tech: string): boolean {
  return world.players.find((p) => p.id === owner)?.techs.includes(tech) ?? false;
}

/** ¿Está esa tecnología en la cola de algún edificio del jugador? */
export function isResearching(world: World, owner: number, tech: string): boolean {
  return world.buildings.some((b) => b.owner === owner && b.queue.includes(tech));
}

/** Tecnologías previas que le faltan al jugador para investigar esa (ids). */
export function missingRequirements(
  world: World,
  rules: Rules,
  owner: number,
  tech: string,
): string[] {
  return (rules.techs?.[tech]?.requires ?? []).filter((id) => !hasTech(world, owner, id));
}

/** ¿Ha llegado el jugador a esa edad? (a la primera, y si no se pide ninguna, siempre) */
export function reachedAge(world: World, rules: Rules, owner: number, age?: string): boolean {
  if (!age || rules.ages?.[0]?.id === age) return true;
  return hasTech(world, owner, age);
}

/** Edad en la que está el jugador (id), o undefined si no hay edades. */
export function currentAge(world: World, rules: Rules, owner: number): string | undefined {
  const ages = rules.ages ?? [];
  let current = ages[0]?.id;
  for (const age of ages.slice(1)) if (hasTech(world, owner, age.id)) current = age.id;
  return current;
}

/** Siguiente edad del jugador (id), o undefined si ya está en la última. */
export function nextAge(world: World, rules: Rules, owner: number): string | undefined {
  const ages = rules.ages ?? [];
  const index = ages.findIndex((a) => a.id === currentAge(world, rules, owner));
  return ages[index + 1]?.id;
}
