import { SIM_TICKS_PER_SECOND } from './constants';
import type { AbilityRules, Rules, TraitEffect } from './rules';
import { reachedAge, traitBoosts } from './techs';
import type { Unit, World } from './world';

/**
 * Características de las razas (`rules.races`): lo que hacen a todo lo de un
 * jugador de esa raza, cada una desde su edad.
 */

/**
 * Los efectos de las características que ya tiene un jugador (por su raza y su
 * edad), con lo que les suman sus tecnologías de raza.
 */
export function traitEffects(world: World, rules: Rules, owner: number): TraitEffect[] {
  const race = world.players.find((p) => p.id === owner)?.race;
  const traits = rules.races?.find((r) => r.id === race)?.traits ?? [];
  const out: TraitEffect[] = [];
  for (const trait of traits) {
    if (reachedAge(world, rules, owner, trait.age)) out.push(...trait.effects);
  }
  if (out.length === 0) return out;
  const boosts = traitBoosts(world, rules, owner);
  return boosts.length === 0 ? out : out.map((effect) => boosted(effect, boosts));
}

/** Un efecto con sus números multiplicados por las mejoras de su tipo. */
function boosted(
  effect: TraitEffect,
  boosts: readonly { trait: TraitEffect['type']; multiply: Readonly<Record<string, number>> }[],
): TraitEffect {
  let out: Record<string, unknown> | null = null;
  for (const boost of boosts) {
    if (boost.trait !== effect.type) continue;
    out ??= { ...effect };
    for (const [key, factor] of Object.entries(boost.multiply)) {
      const value = out[key];
      if (typeof value === 'number') out[key] = value * factor;
    }
  }
  return (out as TraitEffect | null) ?? effect;
}

/** Su primer efecto de ese tipo, o undefined. */
function traitOf<T extends TraitEffect['type']>(
  world: World,
  rules: Rules,
  owner: number,
  type: T,
): Extract<TraitEffect, { type: T }> | undefined {
  return traitEffects(world, rules, owner).find(
    (e): e is Extract<TraitEffect, { type: T }> => e.type === type,
  );
}

/** Lo que le cuesta a un jugador una tecnología o un avance de edad (con su raza). */
export function researchCost(
  world: World,
  rules: Rules,
  owner: number,
  tech: string,
): Readonly<Record<string, number>> {
  const cost = rules.techs?.[tech]?.cost ?? {};
  const research = traitOf(world, rules, owner, 'research');
  if (!research) return cost;
  return Object.fromEntries(
    Object.entries(cost).map(([resource, amount]) => [
      resource,
      Math.round(amount * research.cost),
    ]),
  );
}

/** Segundos que le tarda a un jugador una tecnología o un avance de edad (con su raza). */
export function researchTime(world: World, rules: Rules, owner: number, tech: string): number {
  const time = rules.techs?.[tech]?.researchTime ?? 0;
  const research = traitOf(world, rules, owner, 'research');
  return research ? time * research.time : time;
}

/** Lo que le cuesta a un jugador un edificio (con su raza: las murallas de los Constructores). */
export function buildingCost(
  world: World,
  rules: Rules,
  owner: number,
  kind: string,
): Readonly<Record<string, number>> {
  const cost = rules.buildings?.[kind]?.cost ?? {};
  const cheaper = traitEffects(world, rules, owner).find(
    (e): e is Extract<TraitEffect, { type: 'buildCost' }> =>
      e.type === 'buildCost' && e.buildings.includes(kind),
  );
  if (!cheaper) return cost;
  return Object.fromEntries(
    Object.entries(cost).map(([resource, amount]) => [
      resource,
      Math.round(amount * cheaper.multiply),
    ]),
  );
}

/** Lo que se multiplica el golpe de una unidad por las suyas de alrededor (la manada). */
export function packFactor(world: World, rules: Rules, unit: Unit): number {
  const pack = traitOf(world, rules, unit.owner, 'pack');
  if (!pack) return 1;
  let near = 0;
  const r2 = pack.radius * pack.radius;
  for (const other of world.units) {
    if (other === unit || other.owner !== unit.owner || !rules.units[other.kind]?.hp) continue;
    const dx = other.x - unit.x;
    const dy = other.y - unit.y;
    if (dx * dx + dy * dy <= r2) near++;
  }
  return 1 + Math.min(pack.max, near * pack.per);
}

/** Lo que se multiplica la vida de los edificios de un jugador (con su raza). */
export function buildingHpFactor(world: World, rules: Rules, owner: number): number {
  return traitOf(world, rules, owner, 'buildingHp')?.multiply ?? 1;
}

/** El escudo entero de una unidad (0 si su raza no tiene). */
export function shieldMax(world: World, rules: Rules, unit: Unit): number {
  const shield = traitOf(world, rules, unit.owner, 'shield');
  return shield ? (rules.units[unit.kind]?.hp ?? 0) * shield.fraction : 0;
}

/**
 * Le hace daño a una unidad: primero se lo lleva el escudo, si tiene, y el resto
 * la vida. Apunta cuándo le han pegado. Devuelve el daño entero.
 */
export function takeDamage(world: World, rules: Rules, unit: Unit, amount: number): number {
  const shield = shieldMax(world, rules, unit) - unit.shieldLost;
  const absorbed = Math.min(Math.max(0, shield), amount);
  unit.shieldLost += absorbed;
  unit.damage += amount - absorbed;
  unit.hurtAt = world.tick;
  return amount;
}

/**
 * Cada tick: los escudos se recargan y las unidades de las razas que se
 * regeneran recuperan vida, si no les han pegado hace un rato.
 */
export function updateTraits(world: World, rules: Rules): void {
  if (!rules.races?.some((r) => r.traits.length > 0)) return;
  const byOwner = new Map<number, TraitEffect[]>();
  for (const unit of world.units) {
    let effects = byOwner.get(unit.owner);
    if (!effects) {
      effects = traitEffects(world, rules, unit.owner);
      byOwner.set(unit.owner, effects);
    }
    if (effects.length === 0) continue;
    const quiet = (world.tick - unit.hurtAt) / SIM_TICKS_PER_SECOND;
    const hp = rules.units[unit.kind]?.hp ?? 0;
    for (const effect of effects) {
      if (effect.type === 'shield' && unit.shieldLost > 0 && quiet >= effect.delay) {
        const perTick = (hp * effect.fraction) / (effect.recharge * SIM_TICKS_PER_SECOND);
        unit.shieldLost = Math.max(0, unit.shieldLost - perTick);
      }
      if (effect.type === 'regen' && unit.damage > 0 && hp > 0 && quiet >= effect.delay) {
        unit.damage = Math.max(0, unit.damage - effect.amount / SIM_TICKS_PER_SECOND);
      }
    }
  }
}

/** Las habilidades de una unidad: las suyas y las que le da su raza. */
export function unitAbilities(world: World, rules: Rules, unit: Unit): readonly AbilityRules[] {
  const own = rules.units[unit.kind]?.abilities ?? [];
  const extra = traitEffects(world, rules, unit.owner).flatMap((e) =>
    e.type === 'ability' && e.units.includes(unit.kind) ? [e.ability] : [],
  );
  return extra.length > 0 ? [...own, ...extra] : own;
}

/**
 * Cosecha de almas: por cada unidad que muere, los jugadores con esa
 * característica que tengan una unidad cerca (y no sean su dueño) ganan lo suyo.
 */
export function harvestSouls(world: World, rules: Rules, dead: readonly Unit[]): void {
  for (const player of world.players) {
    const souls = traitOf(world, rules, player.id, 'souls');
    if (!souls) continue;
    const r2 = souls.radius * souls.radius;
    for (const victim of dead) {
      if (victim.owner === player.id || victim.owner === 0) continue;
      const near = world.units.some((u) => {
        if (u.owner !== player.id) return false;
        const dx = u.x - victim.x;
        const dy = u.y - victim.y;
        return dx * dx + dy * dy <= r2;
      });
      if (near) {
        player.resources[souls.resource] = (player.resources[souls.resource] ?? 0) + souls.amount;
      }
    }
  }
}

/** Trabajo por tick con que se construyen solos los cimientos de un jugador (0 si no). */
export function selfBuildRate(world: World, rules: Rules, owner: number): number {
  return traitOf(world, rules, owner, 'selfBuild')?.rate ?? 0;
}
