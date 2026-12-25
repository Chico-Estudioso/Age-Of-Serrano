import { SIM_TICKS_PER_SECOND } from './constants';
import { workNeeded } from './construction';
import { lightFire } from './fires';
import { HIDDEN, isVisibleTo, visibilityAt } from './fog';
import { cancelPath, orderMove, stopUnit } from './movement';
import { navGrid, passableTile } from './nav';
import { hasLineOfSight } from './path';
import { approach, distance, distanceToFootprint, REACH } from './reach';
import { friendly, hostile, hostileIn, sideTable } from './sides';
import type { AttackRules, Rules, StrikeRules } from './rules';
import {
  buildingFootprint,
  footprintCenter,
  type Footprint,
  removeBuilding,
  restoreSettlement,
} from './structures';
import { addEffect, canAttack, isHidden } from './status';
import {
  armorBonus,
  attackMultiplier,
  buildingArrows,
  buildingAttackMultiplier,
  buildingHpBonus,
} from './techs';
import { buildingHpFactor, harvestSouls, packFactor, takeDamage } from './traits';
import { noteEvent } from './triggers';
import { veteranHpFactor } from './veterancy';
import { clampToMap } from './terrain';
import type { AttackTask, Building, Point, Unit, World } from './world';

/** Cada cuántos ticks mira una unidad si tiene enemigos a la vista (repartidas entre ticks). */
const SCAN_EVERY = 10;
/** Si el objetivo se aleja más que esto del destino del atacante, este corrige su camino. */
const FOLLOW = 1;
/** Intentos de alcanzar al objetivo antes de dejarlo. */
const MAX_CHASES = 8;
/** Holgura del alcance mientras golpea: los empujones no le hacen perseguir por nada. */
const RANGE_SLACK = 0.3;
/** Lo que avanza cada paso de un empujón (casillas): no salta por encima de lo que no se pisa. */
const PUSH_STEP = 0.1;
/** Alcance a partir del cual un ataque es a distancia (puede disparar a otro dominio). */
const RANGED = 2;
/** Vida con la que empiezan unos cimientos (fracción de la del edificio); crece al construir. */
export const SITE_HP = 0.1;

/** ¿Ataca a distancia este tipo de unidad (dispara en lugar de golpear)? */
export function isRanged(rules: Rules, kind: string): boolean {
  return (rules.units[kind]?.attack?.range ?? 0) >= RANGED;
}

/** Vida máxima de una unidad (0 si no se le puede atacar). */
export function unitMaxHp(rules: Rules, unit: Unit): number {
  return (rules.units[unit.kind]?.hp ?? 0) * veteranHpFactor(rules, unit);
}

/**
 * Vida máxima de un edificio; la de unos cimientos crece según se construyen.
 * Con `world`, también la de la raza de su dueño (Constructores).
 */
export function buildingMaxHp(rules: Rules, building: Building, world?: World): number {
  const hp =
    (rules.buildings?.[building.kind]?.hp ?? 0) *
    (world
      ? buildingHpFactor(world, rules, building.owner) * buildingHpBonus(world, rules, building)
      : 1);
  if (building.built) return hp;
  const needed = workNeeded(rules, building.kind);
  const done = needed > 0 ? Math.min(1, building.work / needed) : 1;
  return hp * (SITE_HP + (1 - SITE_HP) * done);
}

/** Lo más que para la armadura de un tipo de daño, con las mejoras. */
export const MAX_ARMOR = 0.95;

/**
 * Daño de un golpe: el de cada tipo, menos lo que para la armadura de ese tipo
 * (más `armorBonus`, de las mejoras del golpeado o menos si está sin armadura;
 * entre 0 y MAX_ARMOR), multiplicado
 * por el mayor bonus del ataque contra las clases del objetivo y por `multiply`
 * (las mejoras del atacante).
 */
export function damageAgainst(
  attack: AttackRules,
  armor: Readonly<Record<string, number>> | undefined,
  classes: readonly string[] | undefined,
  multiply = 1,
  armorBonus = 0,
): number {
  let total = 0;
  for (const [type, amount] of Object.entries(attack.damage)) {
    const stops = Math.max(0, Math.min(MAX_ARMOR, (armor?.[type] ?? 0) + armorBonus));
    total += amount * (1 - stops);
  }
  let multiplier = 1;
  for (const c of classes ?? []) multiplier = Math.max(multiplier, attack.bonus?.[c] ?? 1);
  return total * multiplier * multiply;
}

/**
 * Orden de atacar a una unidad o un edificio enemigo que el jugador ve (un
 * edificio basta con haberlo descubierto). Las que saben atacar van a por él;
 * las demás van hasta allí sin más.
 */
export function orderAttack(
  world: World,
  rules: Rules,
  player: number,
  units: readonly Unit[],
  targetId: number,
): void {
  const unitTarget = world.units.find((u) => u.id === targetId);
  const building = unitTarget ? undefined : world.buildings.find((b) => b.id === targetId);
  const target = unitTarget ?? building;
  if (!target || !hostile(world, player, target.owner)) return;
  if (unitTarget && (!unitMaxHp(rules, unitTarget) || !visibleUnit(world, player, unitTarget))) {
    return;
  }
  if (
    building &&
    (!rules.buildings?.[building.kind]?.hp || !discovered(world, rules, player, building))
  ) {
    return;
  }
  const others: Unit[] = [];
  for (const unit of units) {
    const attack = rules.units[unit.kind]?.attack;
    // El ariete no ataca tropas: mandado contra una, solo va hasta ella.
    if (attack && !(unitTarget && attack.buildingsOnly)) {
      startAttack(world, rules, unit, targetId, null);
    } else others.push(unit);
  }
  if (others.length > 0) {
    for (const unit of others) unit.task = null;
    orderMove(world, rules, others, centerOf(rules, target));
  }
}

/** Orden de ir a un punto atacando por el camino; las que no atacan solo van. */
export function orderAttackMove(
  world: World,
  rules: Rules,
  units: readonly Unit[],
  point: Point,
): void {
  for (const unit of units) {
    unit.task = rules.units[unit.kind]?.attack
      ? {
          type: 'attack',
          target: 0,
          x: point.x,
          y: point.y,
          phase: 'marching',
          cooldown: 0,
          spot: -1,
          retries: 0,
          resume: { ...point },
        }
      : null;
  }
  orderMove(world, rules, units, point, true);
}

/**
 * Combate de cada tick: los que atacan persiguen y golpean; los que marchan o
 * están parados buscan enemigos a la vista. Al final se quita lo destruido.
 * Los golpes de un tick son a la vez: quien muere en él aún da el suyo, así que
 * el orden de la lista no decide quién gana un duelo.
 */
export function updateCombat(world: World, rules: Rules): void {
  const towers = world.buildings.some((b) => b.built && rules.buildings?.[b.kind]?.attack);
  if (!towers && !world.units.some((u) => rules.units[u.kind]?.attack)) return;
  const units = new Map(world.units.map((u) => [u.id, u]));
  const buildings = new Map(world.buildings.map((b) => [b.id, b]));
  const ctx: Context = { world, rules, sides: sideTable(world), units, buildings, killed: false };
  for (const unit of world.units) {
    const type = rules.units[unit.kind];
    // Aturdida, huyendo o escondida, ni persigue ni pega ni busca enemigos.
    if (!type?.attack || unit.owner === 0 || !canAttack(unit)) continue;
    const task = unit.task;
    if (task?.type === 'attack') {
      fight(ctx, unit, task, type.attack);
      continue;
    }
    // Parada y sin trabajo: ataca a lo que vea (los aldeanos solo si se les manda).
    if (task || unit.target || type.gatherer || !scanTurn(world, unit)) continue;
    const enemy = nearestEnemy(ctx, unit, type.sight, false);
    if (enemy) startAttack(world, rules, unit, enemy, null);
  }
  if (towers) {
    for (const building of world.buildings) {
      const attack = rules.buildings?.[building.kind]?.attack;
      if (attack && building.built) shoot(ctx, building, attack);
    }
  }
  if (ctx.killed) removeDestroyed(world, rules);
}

/**
 * Un edificio que dispara (la torre), acabado: sigue con quien tiene a tiro o,
 * si se le ha ido, busca la tropa enemiga más cercana a su alcance. Al encontrar
 * una nueva, la recarga sigue por donde iba (o, si estaba sin disparar, va a
 * media recarga: lo que tarda en apuntar).
 */
function shoot(ctx: Context, building: Building, attack: AttackRules): void {
  const { world, rules } = ctx;
  const f = buildingFootprint(rules, building);
  let shot = building.shot;
  if (shot && shot.cooldown > 0) shot.cooldown--;
  let target = shot ? towerTarget(ctx, building, f, shot.target, attack) : undefined;
  if (!shot || !target) {
    const id = scanTurn(world, building) ? nearestInRange(ctx, building, f, attack) : 0;
    target = id ? ctx.units.get(id) : undefined;
    if (!target) {
      // Sin nadie a tiro: acaba de recargar y, ya recargado, deja de apuntar.
      if (shot && shot.cooldown > 0) shot.target = 0;
      else building.shot = null;
      return;
    }
    const aim = Math.ceil((attack.reload * SIM_TICKS_PER_SECOND) / 2);
    shot = { target: target.id, x: target.x, y: target.y, cooldown: shot?.cooldown ?? aim };
    building.shot = shot;
  }
  shot.x = target.x;
  shot.y = target.y;
  if (shot.cooldown > 0) return;
  shot.cooldown = Math.max(1, Math.round(attack.reload * SIM_TICKS_PER_SECOND));
  // Una andanada: la primera flecha a su objetivo y las demás a los otros enemigos
  // a tiro, de más cerca a más lejos; las que sobren, también a su objetivo.
  const arrows = buildingArrows(world, rules, building);
  const others =
    arrows > 1
      ? enemiesInRange(ctx, building, f, attack)
          .filter((u) => u !== target)
          .slice(0, arrows - 1)
      : [];
  const targets = [target, ...others];
  while (targets.length < arrows) targets.push(target);
  for (const t of targets) arrowHit(ctx, building, t, attack);
  // Adónde van las demás (solo para dibujarlas).
  if (arrows > 1) shot.volley = targets.slice(1).map((t) => ({ x: t.x, y: t.y }));
  else delete shot.volley;
}

/** Una flecha de un edificio: el daño y, si estaba parada y sabe pelear, que vaya a por él. */
function arrowHit(ctx: Context, building: Building, target: Unit, attack: AttackRules): void {
  const { world, rules } = ctx;
  if (isDeadUnit(rules, target)) return;
  const type = rules.units[target.kind];
  const dealt = damageAgainst(
    attack,
    type?.armor,
    type?.classes,
    buildingAttackMultiplier(world, rules, building),
    armorBonus(world, rules, target),
  );
  takeDamage(world, rules, target, dealt);
  if (isDeadUnit(rules, target)) {
    ctx.killed = true;
    return;
  }
  // Si estaba parada y sabe pelear, va a por la torre (los barcos, si disparan).
  const reachable = isRanged(rules, target.kind) || type?.domain === 'land';
  if (type?.attack && !type.gatherer && !target.task && !target.target && reachable) {
    if (canAttack(target)) startAttack(world, rules, target, building.id, null);
  }
}

/** La unidad `id`, si sigue viva, a la vista, enemiga y a tiro de la torre (con holgura). */
function towerTarget(
  ctx: Context,
  building: Building,
  f: Footprint,
  id: number,
  attack: AttackRules,
): Unit | undefined {
  const unit = id ? ctx.units.get(id) : undefined;
  if (!unit || !isEnemy(ctx, building.owner, unit.owner) || !unitMaxHp(ctx.rules, unit)) return;
  if (isDeadUnit(ctx.rules, unit) || isHidden(unit)) return;
  return towerReach(ctx.rules, f, unit) <= attack.range + RANGE_SLACK ? unit : undefined;
}

/** La tropa enemiga más cercana a tiro de la torre (de su borde al de la tropa); 0 si ninguna. */
function nearestInRange(ctx: Context, building: Building, f: Footprint, attack: AttackRules) {
  const { rules } = ctx;
  let best = 0;
  let bestD = attack.range;
  for (const other of ctx.world.units) {
    if (!isEnemy(ctx, building.owner, other.owner) || !unitMaxHp(rules, other)) continue;
    if (isDeadUnit(rules, other) || isHidden(other)) continue;
    const d = towerReach(rules, f, other);
    if (d < bestD || (d === bestD && best === 0)) {
      bestD = d;
      best = other.id;
    }
  }
  return best;
}

/** Toda la tropa enemiga a tiro del edificio, de la más cercana a la más lejana (y por id). */
function enemiesInRange(
  ctx: Context,
  building: Building,
  f: Footprint,
  attack: AttackRules,
): Unit[] {
  const { rules } = ctx;
  const found: { unit: Unit; d: number }[] = [];
  for (const other of ctx.world.units) {
    if (!isEnemy(ctx, building.owner, other.owner) || !unitMaxHp(rules, other)) continue;
    if (isDeadUnit(rules, other) || isHidden(other)) continue;
    const d = towerReach(rules, f, other);
    if (d <= attack.range) found.push({ unit: other, d });
  }
  return found.sort((a, b) => a.d - b.d || a.unit.id - b.unit.id).map((e) => e.unit);
}

/** Lo que hay del borde del edificio al de la unidad. */
function towerReach(rules: Rules, f: Footprint, unit: Unit): number {
  return distanceToFootprint(unit, f) - (rules.units[unit.kind]?.radius ?? 0);
}

interface Context {
  world: World;
  rules: Rules;
  /** El bando de cada dueño (src/sim/sides.ts). */
  sides: Int32Array;
  units: Map<number, Unit>;
  buildings: Map<number, Building>;
  /** Algo ha quedado destruido en este tick. */
  killed: boolean;
}

function fight(ctx: Context, unit: Unit, task: AttackTask, attack: AttackRules): void {
  const { world, rules } = ctx;
  if (task.phase === 'marching') {
    if (scanTurn(world, unit)) {
      const enemy = nearestEnemy(ctx, unit, rules.units[unit.kind]!.sight, true);
      if (enemy) {
        chase(ctx, unit, task, enemy);
        return;
      }
    }
    // Ha llegado (o no puede seguir): ya no marcha; parada, sigue atenta.
    if (!unit.target) unit.task = null;
    return;
  }
  const target = liveTarget(ctx, task.target);
  // El ariete no golpea tropas (venga de donde venga la orden).
  if (!target || (attack.buildingsOnly && !('queue' in target))) {
    nextTarget(ctx, unit, task);
    return;
  }
  const center = centerOf(rules, target);
  task.x = center.x;
  task.y = center.y;
  if (tooClose(rules, unit, target, attack)) {
    backOff(ctx, unit, task, target, attack);
    return;
  }
  if (task.phase === 'toTarget') {
    if (inRange(rules, unit, target, attack, 0)) {
      cancelPath(world, unit);
      stopUnit(unit);
      task.phase = 'attacking';
      task.retries = 0;
      // El primer golpe, a mitad de la recarga: lo que tarda en levantar el arma.
      task.cooldown = Math.ceil((attack.reload * SIM_TICKS_PER_SECOND) / 2);
    } else {
      follow(ctx, unit, task, target);
    }
    return;
  }
  if (!inRange(rules, unit, target, attack, RANGE_SLACK)) {
    task.phase = 'toTarget';
    follow(ctx, unit, task, target);
    return;
  }
  task.cooldown--;
  if (task.cooldown > 0) return;
  task.cooldown = Math.max(1, Math.round(attack.reload * SIM_TICKS_PER_SECOND));
  hit(ctx, unit, target, attack);
}

/**
 * Golpea: suma el daño (con el golpe especial, si le toca, el área y el robo de
 * vida) y, si el golpeado estaba parado y sabe pelear, se defiende.
 */
function hit(ctx: Context, unit: Unit, target: Unit | Building, attack: AttackRules): void {
  const { world, rules } = ctx;
  let multiply = attackMultiplier(world, rules, unit) * packFactor(world, rules, unit);
  unit.hits++;
  const strike = attack.strike && unit.hits % attack.strike.every === 0 ? attack.strike : null;
  if (strike?.multiply) multiply *= strike.multiply;
  if (attack.desperation) {
    const lost = Math.min(1, unit.damage / Math.max(1, unitMaxHp(rules, unit)));
    multiply *= 1 + attack.desperation * lost;
  }
  let dealt: number;
  if ('queue' in target) {
    const type = rules.buildings?.[target.kind];
    dealt = damageAgainst(attack, type?.armor, type?.classes, multiply);
    target.damage += dealt;
    if (target.damage >= buildingMaxHp(rules, target, world)) ctx.killed = true;
  } else {
    dealt = harm(ctx, unit, target, attack, multiply);
    if (strike) shake(world, rules, unit, target, strike);
  }
  if (attack.splash) {
    const { radius, fraction } = attack.splash;
    const center = centerOf(rules, target);
    for (const other of world.units) {
      if (other === target || !isEnemy(ctx, unit.owner, other.owner) || !unitMaxHp(rules, other))
        continue;
      if (isDeadUnit(rules, other) || distance(other.x, other.y, center.x, center.y) > radius)
        continue;
      dealt += harm(ctx, unit, other, attack, multiply * fraction);
      if (strike) shake(world, rules, unit, other, strike);
    }
  }
  if (attack.pierce) dealt += pierce(ctx, unit, target, attack, attack.pierce, multiply);
  if (attack.fire) lightFire(world, unit.owner, centerOf(rules, target), attack.fire);
  if (attack.lifesteal) unit.damage = Math.max(0, unit.damage - dealt * attack.lifesteal);
  if ('queue' in target || isDeadUnit(rules, target)) return;
  const type = rules.units[target.kind];
  // Se defiende si puede alcanzarlo: cuerpo a cuerpo no se llega a un barco desde tierra.
  const reachable = isRanged(rules, target.kind) || type?.domain === rules.units[unit.kind]?.domain;
  const fights = type?.attack && !type.attack.buildingsOnly && !type.gatherer;
  if (fights && !target.task && !target.target && reachable) {
    startAttack(world, rules, target, unit.id, null);
  }
}

/**
 * Le hace a una unidad el daño de un golpe de `attacker`; devuelve cuánto (y
 * apunta si muere). Si la mata, es una baja más para la veteranía de `attacker`.
 */
function harm(
  ctx: Context,
  attacker: Unit,
  victim: Unit,
  attack: AttackRules,
  multiply: number,
): number {
  const { world, rules } = ctx;
  const alive = !isDeadUnit(rules, victim);
  const type = rules.units[victim.kind];
  const dealt = damageAgainst(
    attack,
    type?.armor,
    type?.classes,
    multiply,
    armorBonus(world, rules, victim),
  );
  takeDamage(world, rules, victim, dealt);
  if (isDeadUnit(rules, victim)) {
    ctx.killed = true;
    if (alive) attacker.kills++;
  }
  return dealt;
}

/** Lo que hace un golpe especial, además del daño: empujar y aturdir. */
function shake(world: World, rules: Rules, from: Unit, target: Unit, strike: StrikeRules): void {
  if (strike.push) push(world, rules, from, target, strike.push);
  if (strike.stun) addEffect(target, 'stun', strike.stun);
}

/**
 * El golpe atraviesa: también se lo llevan los enemigos que pille la línea recta que
 * sale de `unit`, pasa por el objetivo y llega a `length` casillas. Devuelve el daño.
 */
function pierce(
  ctx: Context,
  unit: Unit,
  target: Unit | Building,
  attack: AttackRules,
  { length, width, fraction }: NonNullable<AttackRules['pierce']>,
  multiply: number,
): number {
  const { world, rules } = ctx;
  const to = centerOf(rules, target);
  const dx = to.x - unit.x;
  const dy = to.y - unit.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d === 0) return 0;
  let dealt = 0;
  for (const other of world.units) {
    if (other === target || !isEnemy(ctx, unit.owner, other.owner) || !unitMaxHp(rules, other))
      continue;
    if (isDeadUnit(rules, other) || isHidden(other)) continue;
    const ox = other.x - unit.x;
    const oy = other.y - unit.y;
    // Lo que avanza por el rayo y lo que se aparta de él.
    const along = (ox * dx + oy * dy) / d;
    const aside = Math.abs(ox * dy - oy * dx) / d;
    if (along < 0 || along > length || aside > width / 2 + (rules.units[other.kind]?.radius ?? 0))
      continue;
    dealt += harm(ctx, unit, other, attack, multiply * fraction);
  }
  return dealt;
}

/**
 * Empuja al golpeado `tiles` casillas, alejándolo de quien le pega, hasta donde
 * pueda pisar (no atraviesa agua profunda, rocas ni edificios).
 */
function push(world: World, rules: Rules, from: Unit, target: Unit, tiles: number): void {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const domain = rules.units[target.kind]?.domain;
  if (length === 0 || !domain) return;
  const grid = navGrid(world, rules, domain, target.owner);
  for (let moved = 0; moved < tiles;) {
    const step = Math.min(PUSH_STEP, tiles - moved);
    const x = clampToMap(target.x + (dx / length) * step, world.map.width);
    const y = clampToMap(target.y + (dy / length) * step, world.map.height);
    if (!passableTile(grid, Math.floor(x), Math.floor(y))) return;
    target.x = x;
    target.y = y;
    moved += step;
  }
}

/** Va (o sigue yendo) hacia el objetivo; si no hay forma de llegar, lo deja. */
function follow(ctx: Context, unit: Unit, task: AttackTask, target: Unit | Building): void {
  const { world, rules } = ctx;
  if ('queue' in target) {
    if (unit.target) return;
    if (++task.retries > MAX_CHASES) {
      nextTarget(ctx, unit, task);
      return;
    }
    const claims = new Map<number, number>();
    for (const other of world.units) {
      const t = other.task;
      if (other === unit || t?.type !== 'attack' || t.target !== target.id || t.spot < 0) continue;
      claims.set(t.spot, (claims.get(t.spot) ?? 0) + 1);
    }
    task.spot = approach(world, rules, unit, buildingFootprint(rules, target), claims);
    if (task.spot < 0 && !unit.target) orderMove(world, rules, [unit], centerOf(rules, target));
    return;
  }
  if (!unit.target) {
    if (++task.retries > MAX_CHASES) {
      nextTarget(ctx, unit, task);
      return;
    }
    goToward(world, rules, unit, { x: target.x, y: target.y });
    return;
  }
  // El objetivo se mueve: corrige su camino si se le ha ido lejos.
  if (distance(unit.target.x, unit.target.y, target.x, target.y) > FOLLOW) {
    goToward(world, rules, unit, { x: target.x, y: target.y });
  }
}

/**
 * Va hacia un punto: en línea recta si no hay nada en medio, sin pedir camino
 * (perseguir a alguien que se mueve lo pediría una y otra vez); si no, con camino.
 */
function goToward(world: World, rules: Rules, unit: Unit, point: Point): void {
  const domain = rules.units[unit.kind]?.domain ?? 'land';
  if (
    !hasLineOfSight(navGrid(world, rules, domain, unit.owner), unit.x, unit.y, point.x, point.y)
  ) {
    orderMove(world, rules, [unit], point);
    return;
  }
  cancelPath(world, unit);
  unit.target = { ...point };
  unit.path = [{ ...point }];
  unit.stall = 0;
  unit.retries = 0;
}

/**
 * Se acabó el objetivo (o no hay forma de llegar): a por el enemigo más cercano
 * a la vista; si no queda ninguno, sigue marchando o se queda donde está.
 */
function nextTarget(ctx: Context, unit: Unit, task: AttackTask): void {
  const { world, rules } = ctx;
  const sight = rules.units[unit.kind]?.sight ?? 0;
  const enemy = nearestEnemy(ctx, unit, sight, task.resume !== null);
  if (enemy && enemy !== task.target) {
    chase(ctx, unit, task, enemy);
    return;
  }
  cancelPath(world, unit);
  stopUnit(unit);
  if (task.resume) {
    task.target = 0;
    task.phase = 'marching';
    task.spot = -1;
    task.retries = 0;
    // Cada una a un sitio algo distinto alrededor del punto: no se amontonan al llegar.
    const dx = ((unit.id % 3) - 1) * 0.8;
    const dy = ((Math.floor(unit.id / 3) % 3) - 1) * 0.8;
    orderMove(world, rules, [unit], {
      x: clampToMap(task.resume.x + dx, world.map.width),
      y: clampToMap(task.resume.y + dy, world.map.height),
    });
  } else {
    unit.task = null;
  }
}

/** Cambia de objetivo sin dejar de atacar (ni olvidar adónde marchaba). */
function chase(ctx: Context, unit: Unit, task: AttackTask, targetId: number): void {
  const target = liveTarget(ctx, targetId);
  if (!target) return;
  const center = centerOf(ctx.rules, target);
  cancelPath(ctx.world, unit);
  stopUnit(unit);
  task.target = targetId;
  task.x = center.x;
  task.y = center.y;
  task.phase = 'toTarget';
  task.spot = -1;
  task.retries = 0;
}

function startAttack(
  world: World,
  rules: Rules,
  unit: Unit,
  targetId: number,
  resume: Point | null,
): void {
  const target =
    world.units.find((u) => u.id === targetId) ?? world.buildings.find((b) => b.id === targetId);
  if (!target) return;
  const center = centerOf(rules, target);
  cancelPath(world, unit);
  stopUnit(unit);
  unit.task = {
    type: 'attack',
    target: targetId,
    x: center.x,
    y: center.y,
    phase: 'toTarget',
    cooldown: 0,
    spot: -1,
    retries: 0,
    resume,
  };
}

/**
 * El enemigo más cercano en ese radio: primero unidades y, con `buildings`, si no
 * hay ninguna, edificios. Los de cuerpo a cuerpo no buscan lo que está en otro
 * dominio (un soldado no alcanza un barco). 0 si no hay ninguno.
 */
function nearestEnemy(ctx: Context, unit: Unit, radius: number, buildings: boolean): number {
  const { world, rules } = ctx;
  const type = rules.units[unit.kind];
  const attack = type?.attack;
  const ranged = (attack?.range ?? 0) >= RANGED;
  // El ariete solo busca edificios; la catapulta, lo que no tiene demasiado cerca.
  const onlyBuildings = Boolean(attack?.buildingsOnly);
  let best = 0;
  let bestD = radius * radius;
  for (const other of onlyBuildings ? [] : world.units) {
    if (!isEnemy(ctx, unit.owner, other.owner)) continue;
    const otherType = rules.units[other.kind];
    if (!otherType?.hp || isDeadUnit(rules, other) || isHidden(other)) continue;
    if (!ranged && otherType.domain !== type?.domain) continue;
    if (attack && tooClose(rules, unit, other, attack)) continue;
    const dx = other.x - unit.x;
    const dy = other.y - unit.y;
    const d = dx * dx + dy * dy;
    if (d < bestD || (d === bestD && best === 0)) {
      bestD = d;
      best = other.id;
    }
  }
  if (best !== 0 || !(buildings || onlyBuildings)) return best;
  let bestB = radius;
  for (const b of world.buildings) {
    if (!isEnemy(ctx, unit.owner, b.owner) || !rules.buildings?.[b.kind]?.hp) continue;
    if (b.damage >= buildingMaxHp(rules, b, world)) continue;
    if (attack && tooClose(rules, unit, b, attack)) continue;
    const d = distanceToFootprint(unit, buildingFootprint(rules, b));
    if (d < bestB || (d === bestB && best === 0)) {
      bestB = d;
      best = b.id;
    }
  }
  return best;
}

/** Distancia de borde a borde: entre dos unidades, o de una unidad al borde de un edificio. */
function gap(rules: Rules, unit: Unit, target: Unit | Building): number {
  const radius = rules.units[unit.kind]?.radius ?? 0;
  if ('queue' in target) {
    return distanceToFootprint(unit, buildingFootprint(rules, target)) - radius;
  }
  const other = rules.units[target.kind]?.radius ?? 0;
  return distance(unit.x, unit.y, target.x, target.y) - radius - other;
}

/** ¿Lo tiene más cerca de su alcance mínimo (la catapulta no tira a lo que tiene encima)? */
function tooClose(rules: Rules, unit: Unit, target: Unit | Building, attack: AttackRules): boolean {
  return attack.minRange !== undefined && gap(rules, unit, target) < attack.minRange;
}

/**
 * Lo tiene demasiado cerca: si a la vista hay otro enemigo al que sí puede tirar,
 * cambia a él; si no, se aparta hasta poder tirarle (una casilla más allá de su
 * alcance mínimo, alejándose en línea recta).
 */
function backOff(
  ctx: Context,
  unit: Unit,
  task: AttackTask,
  target: Unit | Building,
  attack: AttackRules,
): void {
  const { world, rules } = ctx;
  const other = nearestEnemy(ctx, unit, rules.units[unit.kind]?.sight ?? 0, task.resume !== null);
  if (other && other !== task.target) {
    chase(ctx, unit, task, other);
    return;
  }
  task.phase = 'toTarget';
  if (unit.target) return;
  const center = centerOf(rules, target);
  let dx = unit.x - center.x;
  let dy = unit.y - center.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  if (length < 1e-6) {
    dx = 0;
    dy = 1;
  } else {
    dx /= length;
    dy /= length;
  }
  const step = (attack.minRange ?? 0) - gap(rules, unit, target) + 1;
  goToward(world, rules, unit, {
    x: clampToMap(unit.x + dx * step, world.map.width),
    y: clampToMap(unit.y + dy * step, world.map.height),
  });
}

/** ¿Llega a golpear? Contra unidades, de borde a borde; contra edificios, como al trabajar en ellos. */
function inRange(
  rules: Rules,
  unit: Unit,
  target: Unit | Building,
  attack: AttackRules,
  slack: number,
): boolean {
  const radius = rules.units[unit.kind]?.radius ?? 0;
  if ('queue' in target) {
    const d = distanceToFootprint(unit, buildingFootprint(rules, target));
    return d <= Math.max(attack.range + radius, REACH) + slack;
  }
  const other = rules.units[target.kind]?.radius ?? 0;
  return distance(unit.x, unit.y, target.x, target.y) - radius - other <= attack.range + slack;
}

/** Quita las unidades muertas y los edificios destruidos. */
export function removeDestroyed(world: World, rules: Rules): void {
  const dead = world.units.filter((u) => isDeadUnit(rules, u));
  if (dead.length > 0) {
    harvestSouls(world, rules, dead);
    for (const unit of dead) lastBreath(world, rules, unit);
  }
  for (let k = world.units.length - 1; k >= 0; k--) {
    const unit = world.units[k]!;
    if (!isDeadUnit(rules, unit)) continue;
    cancelPath(world, unit);
    world.units.splice(k, 1);
    noteEvent(world, { type: 'death', owner: unit.owner, kind: unit.kind });
  }
  const ruined = world.buildings.filter(
    (b) => rules.buildings?.[b.kind]?.hp && b.damage >= buildingMaxHp(rules, b, world),
  );
  for (const b of ruined) {
    removeBuilding(world, b.id);
    // Un centro urbano que cae deja su asentamiento libre otra vez.
    if (rules.buildings?.[b.kind]?.settlement) {
      restoreSettlement(world, rules, buildingFootprint(rules, b));
    }
  }
}

/** El que cura al morir: devuelve vida a los de su bando que tenga alrededor y sigan vivos. */
function lastBreath(world: World, rules: Rules, victim: Unit): void {
  const gift = rules.units[victim.kind]?.lastBreath;
  if (!gift || victim.owner === 0) return;
  for (const unit of world.units) {
    if (unit.damage <= 0 || isDeadUnit(rules, unit)) continue;
    if (!friendly(world, victim.owner, unit.owner)) continue;
    if (distance(unit.x, unit.y, victim.x, victim.y) > gift.radius) continue;
    unit.damage = Math.max(0, unit.damage - gift.heal);
  }
}

function liveTarget(ctx: Context, id: number): Unit | Building | undefined {
  const unit = ctx.units.get(id);
  // A una escondida no se le puede pegar: quien la perseguía busca otra cosa.
  if (unit) return isDeadUnit(ctx.rules, unit) || isHidden(unit) ? undefined : unit;
  const building = ctx.buildings.get(id);
  if (!building || building.damage >= buildingMaxHp(ctx.rules, building, ctx.world)) {
    return undefined;
  }
  return building;
}

function isDeadUnit(rules: Rules, unit: Unit): boolean {
  const hp = unitMaxHp(rules, unit);
  return hp > 0 && unit.damage >= hp;
}

/** De otro bando; el dueño 0 es la naturaleza: los animales no son enemigos de nadie. */
function isEnemy(ctx: Context, owner: number, other: number): boolean {
  return hostileIn(ctx.sides, owner, other);
}

/** Le toca mirar a su alrededor en este tick (cada unidad en un tick distinto). */
/**
 * Le toca mirar en un tick de cada SCAN_EVERY, en una fase que sale de su id
 * mezclado: con el id tal cual, la unidad creada justo después (la del segundo
 * jugador, si los dos entrenan en el mismo tick) miraría siempre un tick antes
 * y empezaría siempre a pegar primero.
 */
export function scanTurn(world: World, thing: { readonly id: number }): boolean {
  return (world.tick + (Math.imul(thing.id, 0x9e3779b1) >>> 16)) % SCAN_EVERY === 0;
}

function centerOf(rules: Rules, target: Unit | Building): Point {
  return 'queue' in target
    ? footprintCenter(buildingFootprint(rules, target))
    : { x: target.x, y: target.y };
}

function visibleUnit(world: World, player: number, unit: Unit): boolean {
  return !world.fog || isVisibleTo(world, player, unit.x, unit.y);
}

/** ¿Ha visto alguna vez el jugador alguna casilla del edificio? */
function discovered(world: World, rules: Rules, player: number, building: Building): boolean {
  if (!world.fog) return true;
  const f = buildingFootprint(rules, building);
  for (let j = f.y; j < f.y + f.h; j++) {
    for (let i = f.x; i < f.x + f.w; i++) {
      if (visibilityAt(world, player, i, j) !== HIDDEN) return true;
    }
  }
  return false;
}
