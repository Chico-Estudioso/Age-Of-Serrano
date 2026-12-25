import { abilityProblem } from './abilities';
import { unitMaxHp } from './combat';
import { buildProblem } from './construction';
import { canAfford, populationCap, populationUsed } from './economy';
import { farmTaken } from './gathering';
import { isDefeated } from './outcome';
import { buyPrice, sellPrice, tradeProblem } from './market';
import { MAX_QUEUE, raceTrains, researchProblem, trainable, trainProblem } from './production';
import { distance, distanceToFootprint } from './reach';
import { isVisibleTo } from './fog';
import type {
  AbilityRules,
  AttackRules,
  BuildingRules,
  Rules,
  TechRules,
  UnitRules,
} from './rules';
import { hostile } from './sides';
import { isHidden } from './status';
import {
  buildingFootprint,
  type Footprint,
  footprintCenter,
  nodeFootprint,
  occupancy,
} from './structures';
import { currentAge, nextAge, reachedAge } from './techs';
import { researchCost, unitAbilities } from './traits';
import type { Building, Command, Player, Point, ResourceNode, Unit, World } from './world';

/**
 * IA básica: juega como un jugador más, con las mismas órdenes y sin hacer
 * trampas con los recursos. Es determinista (está en la simulación) y casi no
 * guarda nada: cada vez que piensa, decide mirando la partida.
 *
 * Todo sale de los datos, sin nombres de unidades: el "aldeano" es la unidad que
 * recoge y construye, el "centro" el edificio que lo entrena, la "casa" el que da
 * población, el "cuartel" el que entrena militares y la "granja" la que tiene `farm`.
 * Los héroes son los que tienen `hero`, y sus habilidades las usa mirando sus efectos.
 */

export type Difficulty = 'facil' | 'normal' | 'dificil';

export const DIFFICULTIES: readonly Difficulty[] = ['facil', 'normal', 'dificil'];

interface Settings {
  /** Ticks entre decisión y decisión. */
  period: number;
  /** Aldeanos que quiere tener. */
  villagers: number;
  /** Militares en casa con los que sale a atacar. */
  attackArmy: number;
  /** No ataca antes de este tick. */
  firstAttack: number;
  /** Hasta qué edad avanza (0 es la primera) y con cuántos aldeanos pasa a cada una. */
  maxAge: number;
  ageVillagers: number;
  /** Cuarteles que construye como mucho. */
  barracks: number;
  /** Militares que tiene como mucho. */
  armyCap: number;
  /** Armas de asedio que tiene como mucho (de esos militares); sin ellas, ni taller. */
  siege: number;
  /** Héroes que entrena como mucho: uno por cada edad a la que ha avanzado, hasta este. */
  heroes: number;
  /** Sanadores que tiene como mucho (uno por cada `HEALER_EVERY` militares); sin ellos, ni templo. */
  healers: number;
  /** Tropas de apoyo que tiene como mucho (una por cada `SUPPORT_EVERY` militares). */
  supports: number;
  /** Criaturas del templo que tiene como mucho (de esos militares; son caras). */
  creatures: number;
  /** ¿Entrena lo que gana a las tropas enemigas que ve (la tabla de contadores)? */
  counters: boolean;
  /** Centros urbanos de más que levanta en asentamientos abandonados, y desde qué tick. */
  towns: number;
  expandAt: number;
}

const MINUTE = 20 * 60;

const SETTINGS: Readonly<Record<Difficulty, Settings>> = {
  facil: {
    period: 60,
    villagers: 10,
    attackArmy: 5,
    firstAttack: 10 * MINUTE,
    maxAge: 1,
    ageVillagers: 10,
    barracks: 1,
    armyCap: 10,
    siege: 0,
    heroes: 0,
    healers: 0,
    supports: 0,
    creatures: 0,
    counters: false,
    towns: 0,
    expandAt: Infinity,
  },
  normal: {
    period: 30,
    villagers: 26,
    attackArmy: 9,
    firstAttack: 7 * MINUTE,
    maxAge: 2,
    ageVillagers: 14,
    barracks: 1,
    armyCap: 24,
    siege: 2,
    heroes: 1,
    healers: 2,
    supports: 2,
    creatures: 2,
    counters: true,
    towns: 1,
    expandAt: 12 * MINUTE,
  },
  dificil: {
    period: 20,
    villagers: 36,
    attackArmy: 20,
    firstAttack: 5 * MINUTE,
    maxAge: 2,
    ageVillagers: 16,
    barracks: 3,
    armyCap: 60,
    siege: 4,
    heroes: 2,
    healers: 4,
    supports: 3,
    creatures: 4,
    counters: true,
    towns: 1,
    expandAt: 10 * MINUTE,
  },
};

/** Reparto de los aldeanos entre recursos (lo que falte va al primero). */
const SHARES: readonly [string, number][] = [
  ['comida', 0.5],
  ['madera', 0.3],
  ['oro', 0.2],
];
/** Hasta dónde busca recursos desde su centro (casillas). */
const GATHER_RADIUS = 22;
/** Enemigos a esta distancia de su centro: defiende. */
const DEFEND_RADIUS = 14;
/** Militares "en casa": a esta distancia de su centro. */
const HOME_RADIUS = 16;
/** Plazas libres por debajo de las que construye otra casa. */
const HOUSING_MARGIN = 4;
/** Hasta dónde busca sitio para un edificio alrededor de su centro (casillas). */
const SPOT_RANGE = 14;
/** Una unidad está peleando si tiene enemigos a esta distancia (casillas). */
const FIGHT_RADIUS = 6;
/** Parte de la vida que le tiene que faltar a un aliado para curarlo. */
const HURT = 0.25;
/** Vida que tienen que necesitar los de alrededor para que un aldeano se sacrifique. */
const SACRIFICE_WORTH = 150;
/** Un sanador por cada tantos militares. */
const HEALER_EVERY = 5;
/** Una tropa de apoyo por cada tantos militares: su aura no se suma, con pocas basta. */
const SUPPORT_EVERY = 8;
/** Parte de un golpe que tiene que parar la armadura para no temerlo, aunque lleve bonus. */
const SHRUGS_OFF = 0.6;
/** Un sanador más lejos que esto (casillas) del militar al que sigue se le acerca. */
const ESCORT_GAP = 3;

/** Cada cuánto usa sus habilidades un jugador sin IA que las usa solo: como esta dificultad. */
const CASTS_AS: Difficulty = 'normal';

/** Las órdenes de los jugadores de la IA en este tick (cada uno piensa cada cierto tiempo). */
export function aiCommands(world: World, rules: Rules): Command[] {
  const out: Command[] = [];
  for (const player of world.players) {
    if (!(player.ai || player.casts) || isDefeated(world, rules, player.id)) continue;
    const settings = SETTINGS[player.ai ?? CASTS_AS];
    // Cada jugador piensa en su fase, que sale de la semilla (en las partidas
    // guardadas antes, de su id): no todos a la vez ni siempre en el mismo orden.
    const phase = player.aiPhase ?? player.id * 7;
    if ((world.tick + phase) % settings.period !== 0) continue;
    const plan = planFor(world, rules, player, settings);
    useAbilities(plan);
    if (player.ai) think(plan);
    out.push(...plan.out);
  }
  return out;
}

interface Plan {
  world: World;
  rules: Rules;
  player: Player;
  settings: Settings;
  out: Command[];
  units: Unit[];
  buildings: Building[];
  villagers: Unit[];
  /** Aldeanos ya ocupados en este turno (con una orden nueva). */
  busy: Set<number>;
  /** Aliados a los que ya cura un sacrificio ordenado en este turno. */
  healed: Set<number>;
  center: Building | undefined;
  home: Point;
  /** Los centros de sus centros urbanos construidos (recoge cerca de cualquiera). */
  homes: Point[];
  villagerKind: string | undefined;
  /**
   * Lo que guarda para avanzar de edad, por recurso: no gasta en aldeanos ni en
   * militares si se quedaría por debajo.
   */
  reserve: Readonly<Record<string, number>>;
  /** Ahorra para otro centro urbano: las granjas esperan a tenerlo. */
  expanding: boolean;
}

/** Lo que necesita saber para pensar este turno. */
function planFor(world: World, rules: Rules, player: Player, settings: Settings): Plan {
  const units = world.units.filter((u) => u.owner === player.id);
  const buildings = world.buildings.filter((b) => b.owner === player.id);
  const isVillager = (kind: string) => {
    const t = rules.units[kind];
    return Boolean(t?.gatherer && t.builds?.length && t.domain === 'land');
  };
  const villagers = units.filter((u) => isVillager(u.kind));
  const center =
    buildings.find((b) => b.built && trains(world, rules, b).some(isVillager)) ??
    buildings.find((b) => trains(world, rules, b).some(isVillager));
  const villagerKind = center ? trains(world, rules, center).find(isVillager) : villagers[0]?.kind;
  const home = center
    ? footprintCenter(buildingFootprint(rules, center))
    : (units[0] ?? { x: world.map.width / 2, y: world.map.height / 2 });
  return {
    world,
    rules,
    player,
    settings,
    out: [],
    units,
    buildings,
    villagers,
    busy: new Set(),
    healed: new Set(),
    center,
    home: { x: home.x, y: home.y },
    homes: buildings
      .filter((b) => b.built && trains(world, rules, b).some(isVillager))
      .map((b) => footprintCenter(buildingFootprint(rules, b))),
    villagerKind,
    reserve: {},
    expanding: false,
  };
}

function think(plan: Plan): void {
  defend(plan);
  attack(plan);
  trainHeroes(plan);
  advanceAge(plan);
  trainVillagers(plan);
  trainSupports(plan);
  expand(plan);
  build(plan);
  research(plan);
  saveForCreature(plan);
  trade(plan);
  trainArmy(plan);
  trainHealers(plan);
  escort(plan);
  gather(plan);
}

/** Unidades que entrena un edificio para su dueño (las de su raza). */
function trains(world: World, rules: Rules, building: Building): readonly string[] {
  return trainable(world, rules, building);
}

function isMilitary(rules: Rules, kind: string): boolean {
  const t = rules.units[kind];
  return Boolean(t?.attack && !t.gatherer);
}

/** Los que curan (los sanadores del templo): no pelean, van con el ejército. */
function isHealer(rules: Rules, kind: string): boolean {
  return Boolean(rules.units[kind]?.heal);
}

/**
 * Las de apoyo: las que mejoran a los de al lado (el Aullador) o les recargan los
 * escudos (el Dron de escudo). Van con tope, como los sanadores.
 */
function isSupport(rules: Rules, kind: string): boolean {
  return Boolean(rules.units[kind]?.aura);
}

/**
 * Las criaturas del templo: militares que salen de donde salen los sanadores. Son
 * caras y ocupan mucho, así que van con tope, como el asedio.
 */
function isCreature(rules: Rules, kind: string): boolean {
  return (
    isMilitary(rules, kind) &&
    Object.values(rules.buildings ?? {}).some(
      (b) => b.trains?.includes(kind) && b.trains.some((u) => isHealer(rules, u)),
    )
  );
}

/**
 * Las tropas de élite: militares que salen de un edificio que dispara (la fortaleza).
 * La fortaleza sigue siendo una defensa para la IA; entrena en ella si llega a su edad.
 */
function isElite(rules: Rules, kind: string): boolean {
  return (
    isMilitary(rules, kind) &&
    Object.values(rules.buildings ?? {}).some((b) => b.trains?.includes(kind) && b.attack)
  );
}

/** ¿Entrena sanadores de esa raza (el templo)? */
function healerTrainer(rules: Rules, building: string, race: string): boolean {
  return (rules.buildings?.[building]?.trains ?? []).some(
    (u) => isHealer(rules, u) && raceTrains(rules, race, u),
  );
}

/** ¿Solo sirve para investigar (la herrería): no entrena, no recoge, no aloja? */
function researchOnly(rules: Rules, building: string): boolean {
  const type = rules.buildings?.[building];
  // Los que disparan (la fortaleza) son defensas, no laboratorios: no van aquí.
  return (
    Boolean(type) &&
    !type?.trains?.length &&
    !type?.dropSite?.length &&
    !type?.population &&
    !type?.attack &&
    Object.values(rules.techs ?? {}).some((t) => t.building === building)
  );
}

/**
 * ¿Entrena tropa de tierra de esa raza (el cuartel, el campo de tiro, el establo)?
 * El muelle entrena barcos de guerra; el centro urbano, héroes; el templo, criaturas,
 * y la fortaleza, tropas de élite: no valen.
 */
function armyTrainer(rules: Rules, building: string, race: string): boolean {
  return (rules.buildings?.[building]?.trains ?? []).some(
    (u) =>
      landTroop(rules, u, race) &&
      !isSiege(rules, u) &&
      !isCreature(rules, u) &&
      !isElite(rules, u),
  );
}

/** El que entrena armas de asedio (el taller): va después de los demás, como la herrería. */
function siegeTrainer(rules: Rules, building: string, race: string): boolean {
  return (rules.buildings?.[building]?.trains ?? []).some(
    (u) => landTroop(rules, u, race) && isSiege(rules, u),
  );
}

function landTroop(rules: Rules, unit: string, race: string): boolean {
  return (
    isMilitary(rules, unit) &&
    !rules.units[unit]?.hero &&
    rules.units[unit]?.domain === 'land' &&
    raceTrains(rules, race, unit)
  );
}

/** Armas de asedio: las que solo atacan edificios o no pueden disparar de cerca. */
function isSiege(rules: Rules, unit: string): boolean {
  const attack = rules.units[unit]?.attack;
  return attack !== undefined && (attack.buildingsOnly === true || attack.minRange !== undefined);
}

function isIdle(unit: Unit): boolean {
  return unit.task === null && unit.target === null;
}

/** Enemigos (unidades que se pueden atacar) cerca de su centro: todo el ejército de casa a por ellos. */
function defend(plan: Plan): void {
  const { world, rules, player, home } = plan;
  let threat: Unit | undefined;
  let best = DEFEND_RADIUS;
  for (const u of world.units) {
    if (!hostile(world, player.id, u.owner) || !rules.units[u.kind]?.hp) continue;
    const d = distance(u.x, u.y, home.x, home.y);
    if (d < best) {
      best = d;
      threat = u;
    }
  }
  if (!threat) return;
  // Los que solo atacan edificios (el ariete) no sirven contra tropa.
  const army = plan.units.filter(
    (u) =>
      isMilitary(plan.rules, u.kind) &&
      !plan.rules.units[u.kind]?.attack?.buildingsOnly &&
      u.task?.type !== 'attack' &&
      distance(u.x, u.y, home.x, home.y) < HOME_RADIUS * 1.5,
  );
  if (army.length === 0) return;
  plan.out.push({
    type: 'attackMove',
    player: player.id,
    units: army.map((u) => u.id),
    x: threat.x,
    y: threat.y,
  });
  for (const u of army) plan.busy.add(u.id);
}

/** Con bastante ejército parado en casa, a por el centro del enemigo más cercano. */
function attack(plan: Plan): void {
  const { world, rules, player, settings, home } = plan;
  if (world.tick < settings.firstAttack) return;
  // Los que se quedaron parados lejos de casa (tras ganar una pelea) siguen hacia lo siguiente.
  const stranded = plan.units.filter(
    (u) =>
      isMilitary(rules, u.kind) &&
      !plan.busy.has(u.id) &&
      isIdle(u) &&
      distance(u.x, u.y, home.x, home.y) >= HOME_RADIUS,
  );
  if (stranded.length > 0) {
    const lead = stranded[0]!;
    const next = enemyTarget(world, rules, player.id, lead);
    if (next) {
      plan.out.push({
        type: 'attackMove',
        player: player.id,
        units: stranded.map((u) => u.id),
        x: next.x,
        y: next.y,
      });
      for (const u of stranded) plan.busy.add(u.id);
    }
  }
  const ready = plan.units.filter(
    (u) =>
      isMilitary(rules, u.kind) &&
      !plan.busy.has(u.id) &&
      isIdle(u) &&
      distance(u.x, u.y, home.x, home.y) < HOME_RADIUS,
  );
  if (ready.length < settings.attackArmy) return;
  const target = enemyTarget(world, rules, player.id, home);
  if (!target) return;
  plan.out.push({
    type: 'attackMove',
    player: player.id,
    units: ready.map((u) => u.id),
    x: target.x,
    y: target.y,
  });
  for (const u of ready) plan.busy.add(u.id);
}

/** Adónde atacar: el edificio enemigo más cercano (mejor uno que entrene) o, si no hay, la unidad. */
function enemyTarget(world: World, rules: Rules, player: number, from: Point): Point | null {
  let best: Point | null = null;
  let bestScore = Infinity;
  for (const b of world.buildings) {
    if (!hostile(world, player, b.owner)) continue;
    const c = footprintCenter(buildingFootprint(rules, b));
    // Los que entrenan (el centro, los cuarteles) antes que las casas.
    const score =
      distance(c.x, c.y, from.x, from.y) - (trains(world, rules, b).length > 0 ? 20 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  if (best) return best;
  for (const u of world.units) {
    if (!hostile(world, player, u.owner) || !rules.units[u.kind]?.hp) continue;
    const d = distance(u.x, u.y, from.x, from.y);
    if (d < bestScore) {
      bestScore = d;
      best = { x: u.x, y: u.y };
    }
  }
  return best;
}

/**
 * Avanza de edad en su centro cuando le toca. Si aún no puede pagarlo, ahorra:
 * deja de gastar en aldeanos y militares hasta tenerlo.
 */
function advanceAge(plan: Plan): void {
  const { world, rules, player, settings, center } = plan;
  if (!center?.built) return;
  const ages = rules.ages ?? [];
  const index = ages.findIndex((a) => a.id === currentAge(world, rules, player.id));
  if (index < 0 || index >= settings.maxAge) return;
  if (plan.villagers.length < settings.ageVillagers + 2 * index) return;
  const next = nextAge(world, rules, player.id);
  if (!next || center.queue.includes(next)) return;
  const problem = researchProblem(world, rules, player.id, center, next);
  if (problem === null) {
    plan.out.push({ type: 'research', player: player.id, building: center.id, tech: next });
  } else if (problem === 'faltan recursos') {
    save(plan, rules.techs?.[next]?.cost ?? {});
  }
}

/** ¿Puede pagarlo sin tocar lo que guarda para la edad? */
function affordable(plan: Plan, cost: Readonly<Record<string, number>> | undefined): boolean {
  const stock = plan.player.resources;
  return Object.entries(cost ?? {}).every(
    ([resource, amount]) => (stock[resource] ?? 0) - amount >= (plan.reserve[resource] ?? 0),
  );
}

/** Aldeanos hasta los que quiere, de uno en uno o dos en la cola. */
function trainVillagers(plan: Plan): void {
  const { world, rules, player, settings, center, villagerKind } = plan;
  if (!center || !villagerKind || !affordable(plan, rules.units[villagerKind]?.cost)) return;
  const queued = center.queue.filter((k) => k === villagerKind).length;
  if (plan.villagers.length + queued >= settings.villagers || center.queue.length >= 2) return;
  if (trainProblem(world, rules, player.id, center, villagerKind)) return;
  plan.out.push({ type: 'train', player: player.id, building: center.id, unit: villagerKind });
}

/** Casas cuando se queda sin sitio, cuarteles y granjas cuando no queda comida cerca. */
function build(plan: Plan): void {
  const { world, rules, player, settings } = plan;
  const kinds = rules.buildings ?? {};
  const villagerType = plan.villagerKind ? rules.units[plan.villagerKind] : undefined;
  const buildable = (villagerType?.builds ?? []).filter((k) => kinds[k]);
  const pending = (kind: string) => plan.buildings.some((b) => b.kind === kind && !b.built);

  // Casas: si quedan pocas plazas y aún no se ha llegado al máximo.
  const house = cheapest(
    buildable.filter((k) => (kinds[k]?.population ?? 0) > 0 && !kinds[k]?.trains?.length),
    rules,
  );
  const cap = populationCap(world, rules, player.id);
  const used = populationUsed(world, rules, player.id);
  const max = rules.economy?.maxPopulation ?? Infinity;
  if (house && cap - used < HOUSING_MARGIN && cap < max && !pending(house)) {
    placeOrSave(plan, house, 1);
  }

  // Granjas: cuando no queda comida que recoger cerca, una por cada aldeano que quiere en la comida.
  // Si ahorra para otro centro urbano, esperan: si no, se llevarían su madera. Van antes
  // que los edificios militares: sin comida no hay ni aldeanos ni tropa.
  const farm = buildable.find((k) => kinds[k]?.farm);
  const farmResource = farm ? kinds[farm]?.farm?.resource : undefined;
  if (farm && farmResource && !pending(farm) && !foodNearby(plan)) {
    const farms = plan.buildings.filter((b) => b.kind === farm).length;
    const share = wantedShares(plan).find(([r]) => r === farmResource)?.[1] ?? 0;
    if (farms < Math.round(share * plan.villagers.length) && !plan.expanding) {
      placeOrSave(plan, farm, 1);
    }
  }

  dropSites(plan, buildable);

  // Edificios que entrenan tropa, con la economía en marcha y de uno en uno: el
  // primero (el cuartel) hasta `barracks`; los demás (campo de tiro, establo), uno
  // de cada desde su edad. Por rondas: el cuartel, luego uno de cada, luego más cuarteles.
  // Si no le llega, ahorra para él (como para las edades), con lo que le quede después
  // de las casas y las granjas: si no, la madera se le va en tropa y no lo levanta nunca.
  const saved = plan.reserve;
  const trainers = buildable.filter((k) => armyTrainer(rules, k, player.race));
  if (plan.villagers.length >= 8 && !trainers.some(pending)) {
    const next = trainers
      .map((kind, k) => ({
        kind,
        built: plan.buildings.filter((b) => b.kind === kind).length,
        max: k === 0 ? settings.barracks : 1,
      }))
      .filter((t) => t.built < t.max && reachedAge(world, rules, player.id, kinds[t.kind]?.age))
      .sort((a, b) => a.built - b.built)[0];
    if (next) placeOrSave(plan, next.kind, 2);
  }

  // Los que solo investigan (la herrería), el mercado, el taller de asedio, el templo y
  // los que disparan (una torre y una fortaleza: con más, nadie derriba al otro): uno de cada,
  // de uno en uno y desde su edad, cuando ya tiene los aldeanos con los que investiga
  // y donde entrenar. Si ya ahorra para uno de los de antes, espera.
  if (
    plan.reserve === saved &&
    plan.villagers.length >= settings.ageVillagers &&
    trainers.some((k) => plan.buildings.some((b) => b.kind === k))
  ) {
    const missing = (k: string) =>
      reachedAge(world, rules, player.id, kinds[k]?.age) &&
      !plan.buildings.some((b) => b.kind === k);
    const next =
      buildable.find((k) => researchOnly(rules, k) && missing(k)) ??
      buildable.find((k) => kinds[k]?.market && missing(k)) ??
      buildable.find(
        (k) => settings.siege > 0 && siegeTrainer(rules, k, player.race) && missing(k),
      ) ??
      buildable.find(
        (k) => settings.healers > 0 && healerTrainer(rules, k, player.race) && missing(k),
      ) ??
      buildable.find((k) => aiBuildingRole(rules, k, player.race) === 'defensa' && missing(k));
    if (next) placeOrSave(plan, next, 2);
  }
}

/** Lejos de esto (casillas) de donde dejarlo, le compensa un almacén al lado. */
const DROP_FAR = 8;
/** Almacenes (de cada tipo) como mucho. */
const MAX_DROP_SITES = 4;
/** Aldeanos recogiendo lejos en el mismo sitio para que le compense. */
const DROP_WORKERS = 2;
/** Lo que tiene que quedar por recoger allí para que le compense. */
const DROP_WORTH = 400;

/**
 * Almacenes y graneros (los que solo sirven para dejar lo recogido, y para sus
 * tecnologías): uno al lado de donde haya al menos dos aldeanos recogiendo lejos de
 * donde dejarlo y, con sus aldeanos de la edad, uno de cada aunque no le haga falta,
 * si ya puede investigar algo en él. Solo si puede pagarlo sin tocar lo que guarda:
 * no ahorra para ellos (las granjas, las casas y la edad van antes).
 */
function dropSites(plan: Plan, buildable: readonly string[]): void {
  const { world, rules, player } = plan;
  const kinds = rules.buildings ?? {};
  for (const kind of buildable) {
    if (aiBuildingRole(rules, kind, player.race) !== 'almacen') continue;
    const mine = plan.buildings.filter((b) => b.kind === kind);
    if (mine.some((b) => !b.built) || mine.length >= MAX_DROP_SITES) continue;
    if (!affordable(plan, kinds[kind]?.cost)) continue;
    const accepts = new Set(kinds[kind]?.dropSite ?? []);
    const drops = plan.buildings.filter((b) =>
      (kinds[b.kind]?.dropSite ?? []).some((r) => accepts.has(r)),
    );
    const far = (p: Point) =>
      drops.every((b) => distanceToFootprint(p, buildingFootprint(rules, b)) >= DROP_FAR);
    const spots: Point[] = [];
    for (const u of plan.villagers) {
      const t = u.task;
      if (t?.type === 'gather' && accepts.has(t.resource) && far(t)) spots.push({ x: t.x, y: t.y });
    }
    // Donde más aldeanos recogen lejos, si allí queda bastante (unas bayas casi
    // acabadas no lo valen).
    const left = (p: Point) =>
      world.nodes.reduce((sum, n) => {
        const type = rules.nodes?.[n.kind];
        if (!type || !accepts.has(type.resource)) return sum;
        return distanceToFootprint(p, nodeFootprint(rules, n)) <= 5 ? sum + n.amount : sum;
      }, 0);
    let best: Point | null = null;
    let most = DROP_WORKERS - 1;
    for (const s of spots) {
      const near = spots.filter((o) => distance(o.x, o.y, s.x, s.y) <= 4).length;
      if (near > most && left(s) >= DROP_WORTH) {
        most = near;
        best = s;
      }
    }
    if (!best && mine.length === 0 && researchHere(plan, kind)) best = plan.home;
    if (best) {
      placeAndBuild(plan, kind, 1, best === plan.home ? undefined : best);
      return;
    }
  }
}

/** ¿Tiene ya los aldeanos de la edad y alguna tecnología que investigar en ese edificio? */
function researchHere(plan: Plan, kind: string): boolean {
  const { world, rules, player, settings } = plan;
  if (plan.villagers.length < settings.ageVillagers) return false;
  return Object.values(rules.techs ?? {}).some(
    (t) =>
      t.building === kind &&
      !player.techs.includes(t.id) &&
      reachedAge(world, rules, player.id, t.age) &&
      (!t.race || t.race === player.race),
  );
}

/** Para qué usa la IA un edificio que puede levantar su aldeano (null: no lo usa). */
export type AiBuildingRole =
  | 'centro'
  | 'casa'
  | 'granja'
  | 'almacen'
  | 'tropa'
  | 'asedio'
  | 'sanadores'
  | 'investigar'
  | 'mercado'
  | 'defensa';

/**
 * El papel que tiene para la IA cada edificio, sacado de los datos (sin nombres): lo
 * que tenga un papel lo levanta y lo usa sin tocar nada más. Los que no (las murallas,
 * el muelle) se quedan fuera, y un test lo dice para cada edificio nuevo.
 */
export function aiBuildingRole(rules: Rules, kind: string, race: string): AiBuildingRole | null {
  const type = rules.buildings?.[kind];
  if (!type) return null;
  if (type.settlement) return 'centro';
  if (type.farm) return 'granja';
  if (armyTrainer(rules, kind, race)) return 'tropa';
  if (siegeTrainer(rules, kind, race)) return 'asedio';
  if (healerTrainer(rules, kind, race)) return 'sanadores';
  if (type.attack) return 'defensa';
  if (type.market) return 'mercado';
  if (type.trains?.length) return null;
  if ((type.population ?? 0) > 0) return 'casa';
  if (type.dropSite?.length) return 'almacen';
  if (researchOnly(rules, kind)) return 'investigar';
  return null;
}

function costTotal(type: BuildingRules | undefined): number {
  return Object.values(type?.cost ?? {}).reduce((sum, v) => sum + v, 0);
}

/**
 * Más centros urbanos (en normal y difícil): con todas sus edades, sus aldeanos y
 * desde `expandAt`, aldeanos al asentamiento abandonado libre más cercano a casa (que no
 * quede más cerca de un enemigo). Si aún no lo ha visto, van allí primero; si no
 * puede pagarlo, ahorra para él y, mientras, no hace más granjas.
 */
function expand(plan: Plan): void {
  const { world, rules, player, settings, center } = plan;
  const kind = center?.kind;
  const type = kind ? rules.buildings?.[kind] : undefined;
  if (!kind || !type?.settlement || settings.towns <= 0) return;
  if (world.tick < settings.expandAt || plan.villagers.length < settings.ageVillagers) return;
  if (!reachedAge(world, rules, player.id, type.age)) return;
  if (!rules.units[plan.villagerKind ?? '']?.builds?.includes(kind)) return;
  const towns = plan.buildings.filter((b) => b.kind === kind);
  if (towns.length >= 1 + settings.towns || towns.some((b) => !b.built)) return;
  // Primero, todas sus edades: si ahorrara para las dos cosas, las razas con
  // edades baratas (el Oficio de los Sergones) llegarían mucho antes.
  const ages = rules.ages ?? [];
  const ageIndex = ages.findIndex((a) => a.id === currentAge(world, rules, player.id));
  if (ageIndex < Math.min(settings.maxAge, ages.length - 1)) return;
  const site = freeSettlement(plan);
  if (!site) return;
  if (!affordable(plan, type.cost)) {
    save(plan, type.cost ?? {});
    plan.expanding = true;
    return;
  }
  const problem = buildProblem(world, rules, player.id, kind, site.x, site.y);
  if (problem !== null && problem !== 'sin explorar') return;
  // Al lado del asentamiento, del lado de casa: encima no dejarían construir.
  const f = nodeFootprint(rules, site);
  const beside = {
    x: Math.min(Math.max(plan.home.x, f.x - 1), f.x + f.w + 1),
    y: Math.min(Math.max(plan.home.y, f.y - 1), f.y + f.h + 1),
  };
  // Los que ya van de camino llegarán: no manda a más.
  const onTheWay = plan.villagers.some(
    (u) => u.target !== null && distance(u.target.x, u.target.y, beside.x, beside.y) < 1,
  );
  if (problem !== null && onTheWay) return;
  const builders = pickWorkers(plan, beside, 3);
  if (builders.length === 0) return;
  plan.out.push(
    problem === null
      ? { type: 'build', player: player.id, units: builders, kind, x: site.x, y: site.y }
      : { type: 'move', player: player.id, units: builders, x: beside.x, y: beside.y },
  );
  for (const id of builders) plan.busy.add(id);
}

/** El asentamiento abandonado libre más cercano a casa que no esté más cerca de un enemigo. */
function freeSettlement(plan: Plan): ResourceNode | null {
  const { world, rules, player, home } = plan;
  const enemies = world.buildings
    .filter((b) => hostile(world, player.id, b.owner))
    .map((b) => footprintCenter(buildingFootprint(rules, b)));
  let best: ResourceNode | null = null;
  let bestD = Infinity;
  for (const n of world.nodes) {
    if (!rules.nodes?.[n.kind]?.settlement) continue;
    const c = footprintCenter(nodeFootprint(rules, n));
    const d = distance(c.x, c.y, home.x, home.y);
    if (d >= bestD || enemies.some((e) => distance(c.x, c.y, e.x, e.y) <= d)) continue;
    bestD = d;
    best = n;
  }
  return best;
}

/**
 * Lo construye si puede pagarlo; si no, lo guarda (como la edad) para que los
 * militares no se lleven lo que hace falta para casas y granjas.
 */
function placeOrSave(plan: Plan, kind: string, count: number): void {
  const cost = plan.rules.buildings?.[kind]?.cost ?? {};
  if (canAfford(plan.player, cost)) placeAndBuild(plan, kind, count);
  else save(plan, cost);
}

/** Guarda para algo: no gasta en aldeanos ni en militares si se quedaría por debajo. */
function save(plan: Plan, cost: Readonly<Record<string, number>>): void {
  const reserve = { ...plan.reserve };
  for (const [resource, amount] of Object.entries(cost)) {
    reserve[resource] = (reserve[resource] ?? 0) + amount;
  }
  plan.reserve = reserve;
}

function cheapest(kinds: string[], rules: Rules): string | undefined {
  return [...kinds].sort(
    (a, b) => costTotal(rules.buildings?.[a]) - costTotal(rules.buildings?.[b]),
  )[0];
}

/** ¿Queda algún nodo de comida (bayas, carne) cerca de su centro? */
function foodNearby(plan: Plan): boolean {
  const { world, rules, home } = plan;
  return world.nodes.some((n) => {
    const type = rules.nodes?.[n.kind];
    if (type?.resource !== 'comida' || type.water) return false;
    return distanceToFootprint(home, nodeFootprint(rules, n)) < GATHER_RADIUS * 0.6;
  });
}

/**
 * Busca sitio cerca de su centro (o de `around`) y manda a construirlo a `count`
 * aldeanos. Los que disparan, por delante: hacia el centro del mapa y no pegados.
 */
function placeAndBuild(plan: Plan, kind: string, count: number, around?: Point): void {
  const { world, rules, player } = plan;
  const owner = world.players.find((p) => p.id === player.id);
  if (!owner || !canAfford(owner, rules.buildings?.[kind]?.cost ?? {})) return;
  const spot = findSpot(plan, kind, around, false);
  if (!spot) return;
  const builders = pickWorkers(plan, { x: spot.x + 1, y: spot.y + 1 }, count);
  if (builders.length === 0) return;
  plan.out.push({ type: 'build', player: player.id, units: builders, kind, x: spot.x, y: spot.y });
  for (const id of builders) plan.busy.add(id);
}

/** Desde qué anillo alrededor del centro se construye; los que disparan, más lejos. */
const NEAREST_RING = 3;
const FRONT_RING = 5;
/** Alrededor de otro sitio (un almacén junto al bosque), desde este anillo. */
const AROUND_RING = 2;

/**
 * Casilla (esquina superior) donde se puede construir, en anillos alrededor de su
 * centro (o de `around`), dejando una casilla libre alrededor para que no tape
 * caminos. Con `front`, primero lo que queda por delante, hacia el centro del mapa.
 */
function findSpot(plan: Plan, kind: string, around?: Point, front = false): Point | null {
  const { world, rules, player } = plan;
  const home = around ?? plan.home;
  const nearest = around ? AROUND_RING : front ? FRONT_RING : NEAREST_RING;
  const [w, h] = rules.buildings?.[kind]?.size ?? [1, 1];
  const owners = occupancy(world, rules);
  const { width, height } = world.map;
  // Hacia el centro del mapa (donde suele estar el rival). Todo se mide respecto a esa
  // dirección, así que los dos lados de un mapa simétrico construyen igual; recorrer la
  // rejilla en orden fijo ponía unos edificios detrás del centro urbano y otros delante.
  const ax = width / 2 - home.x;
  const ay = height / 2 - home.y;
  const spots: { x: number; y: number; ring: number; ahead: number; side: number }[] = [];
  const x0 = Math.floor(home.x) - SPOT_RANGE - w;
  const y0 = Math.floor(home.y) - SPOT_RANGE - h;
  for (let y = y0; y <= y0 + 2 * (SPOT_RANGE + h); y++) {
    for (let x = x0; x <= x0 + 2 * (SPOT_RANGE + w); x++) {
      const dx = x + w / 2 - home.x;
      const dy = y + h / 2 - home.y;
      const ring = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)));
      if (ring < nearest || ring > SPOT_RANGE) continue;
      spots.push({ x, y, ring, ahead: dx * ax + dy * ay, side: dx * ay - dy * ax });
    }
  }
  // Lo más cerca primero; a igual distancia, detrás del centro urbano antes que delante
  // (o, con `front`, delante antes que detrás).
  const order = front ? -1 : 1;
  spots.sort((a, b) => a.ring - b.ring || order * (a.ahead - b.ahead) || a.side - b.side);
  for (const { x, y } of spots) {
    if (!ringFree(owners, width, height, x, y, w, h)) continue;
    if (buildProblem(world, rules, player.id, kind, x, y)) continue;
    return { x, y };
  }
  return null;
}

function ringFree(
  owners: Int32Array,
  width: number,
  height: number,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  if (x < 1 || y < 1 || x + w + 1 > width || y + h + 1 > height) return false;
  for (let j = y - 1; j <= y + h; j++) {
    for (let i = x - 1; i <= x + w; i++) if (owners[i + j * width] !== 0) return false;
  }
  return true;
}

/**
 * Aldeanos para un encargo, los más cercanos: primero los parados y, si no hay,
 * los que recogen madera u oro (la comida no se toca).
 */
function pickWorkers(plan: Plan, near: Point, count: number): number[] {
  const free = plan.villagers.filter((u) => !plan.busy.has(u.id));
  const idle = free.filter(isIdle);
  const gatherers = free.filter((u) => u.task?.type === 'gather' && u.task.resource !== 'comida');
  const byDistance = (list: Unit[]) =>
    [...list].sort(
      (a, b) =>
        distance(a.x, a.y, near.x, near.y) - distance(b.x, b.y, near.x, near.y) || a.id - b.id,
    );
  return [...byDistance(idle), ...byDistance(gatherers)].slice(0, count).map((u) => u.id);
}

/**
 * Héroes en su centro, de uno en uno y por orden: uno por cada edad a la que ha
 * avanzado (hasta los de su dificultad), con los aldeanos de su edad. Van antes
 * que ahorrar para la siguiente edad.
 */
function trainHeroes(plan: Plan): void {
  const { world, rules, player, settings, center } = plan;
  if (!center?.built) return;
  const age = (rules.ages ?? []).findIndex((a) => a.id === currentAge(world, rules, player.id));
  const wanted = Math.min(settings.heroes, age);
  if (wanted <= 0 || plan.villagers.length < settings.ageVillagers) return;
  if (center.queue.some((k) => rules.units[k]?.hero)) return;
  const heroes = trains(world, rules, center).filter((k) => rules.units[k]?.hero);
  const have = heroes.filter((k) => plan.units.some((u) => u.kind === k)).length;
  if (have >= wanted) return;
  const kind = heroes.find((k) => !plan.units.some((u) => u.kind === k));
  if (!kind) return;
  const problem = trainProblem(world, rules, player.id, center, kind);
  if (problem === null) {
    plan.out.push({ type: 'train', player: player.id, building: center.id, unit: kind });
  } else if (problem === 'faltan recursos') {
    save(plan, rules.units[kind]?.cost ?? {});
  }
}

/**
 * Los edificios a los que solo mejora una tecnología (sus flechas o su vida), o
 * null si mejora algo más (tropas, recursos, todos los edificios).
 */
export function techBuildingsOnly(tech: TechRules): readonly string[] | null {
  const kinds: string[] = [];
  for (const effect of tech.effects) {
    if (effect.type === 'arrows' || effect.type === 'buildingAttack')
      kinds.push(...effect.buildings);
    else if (effect.type === 'buildingHp' && effect.buildings) kinds.push(...effect.buildings);
    else return null;
  }
  return kinds;
}

/**
 * Tecnologías (no las edades, que van aparte): en cada edificio que no tenga ya
 * una en la cola, la primera de la lista que pueda investigar y pagar. Las que
 * solo mejoran edificios que no tiene (las murallas de piedra sin murallas) no
 * le sirven de nada.
 */
function research(plan: Plan): void {
  const { world, rules, player, settings } = plan;
  if (plan.villagers.length < settings.ageVillagers) return;
  const ages = new Set((rules.ages ?? []).map((a) => a.id));
  const owned = new Set(plan.buildings.map((b) => b.kind));
  const techs = Object.values(rules.techs ?? {}).filter((t) => {
    if (ages.has(t.id)) return false;
    const only = techBuildingsOnly(t);
    return only === null || only.some((kind) => owned.has(kind));
  });
  for (const b of plan.buildings) {
    if (!b.built || b.queue.some((k) => rules.techs?.[k])) continue;
    const tech = techs.find(
      (t) =>
        t.building === b.kind &&
        affordable(plan, researchCost(world, rules, player.id, t.id)) &&
        researchProblem(world, rules, player.id, b, t.id) === null,
    );
    if (tech) plan.out.push({ type: 'research', player: player.id, building: b.id, tech: tech.id });
  }
}

/** Lo que deja de un recurso al cambiarlo en el mercado, además de lo que guarda. */
const TRADE_KEEP = 300;
/** Sin ahorrar para nada, cambia solo si casi no le queda algo y le sobra mucho de otra cosa. */
const SCARCE = 200;
const PLENTY = 1500;
/** No vende un lote por menos de esto ni lo compra por más (en la moneda). */
const CHEAPEST_SALE = 40;
const DEAREST_BUY = 200;

/**
 * El mercado, un lote por turno y no a cualquier precio. Si le
 * falta algo para lo que ahorra (la edad, un edificio), lo cambia por lo que le sobra;
 * si no ahorra, solo cuando casi no le queda algo y tiene mucho de otra cosa (en las
 * partidas largas, cuando se acaba el oro). Sin oro, vende lo que más le sobra; sin
 * otra cosa, la compra con el oro.
 */
function trade(plan: Plan): void {
  const { world, rules, player } = plan;
  const market = rules.economy?.market;
  if (!market) return;
  const building = plan.buildings.find((b) => b.built && rules.buildings?.[b.kind]?.market);
  if (!building) return;
  const stock = (resource: string) => player.resources[resource] ?? 0;
  const spare = (resource: string) => stock(resource) - (plan.reserve[resource] ?? 0);
  const saving = [market.currency, ...market.goods].some((r) => spare(r) < 0);
  const needs = (resource: string) => (saving ? spare(resource) < 0 : stock(resource) < SCARCE);
  const keep = saving ? TRADE_KEEP : PLENTY;
  const order = (resource: string, sell: boolean) => {
    if (tradeProblem(world, rules, player.id, building, resource, sell) !== null) return;
    plan.out.push({ type: 'trade', player: player.id, building: building.id, resource, sell });
  };
  if (needs(market.currency)) {
    const good = [...market.goods].sort((a, b) => spare(b) - spare(a))[0];
    if (
      good &&
      spare(good) >= market.lot + keep &&
      sellPrice(world, rules, good) >= CHEAPEST_SALE
    ) {
      order(good, true);
    }
    return;
  }
  const good = market.goods.filter(needs).sort((a, b) => stock(a) - stock(b))[0];
  if (!good) return;
  const price = buyPrice(world, rules, good);
  if (price <= DEAREST_BUY && spare(market.currency) >= price + keep) order(good, false);
}

/** Desde cuánto bonus una tropa gana a una clase (como en la tabla de contadores). */
const COUNTER_BONUS = 1.5;
/** Cuántas unidades de más vale, al elegir qué entrenar, ganar a todo el ejército enemigo que ve. */
const COUNTER_WEIGHT = 4;

/**
 * Lo que le conviene entrenar `kind` contra el ejército enemigo que ve, de -1 a 1:
 * la parte de ese ejército a la que gana menos la parte que le gana a ella.
 */
function counterValue(rules: Rules, kind: string, enemies: readonly Unit[]): number {
  if (enemies.length === 0) return 0;
  const mine = rules.units[kind];
  const beats = (a: AttackRules | undefined, classes: readonly string[] | undefined) =>
    (classes ?? []).some((c) => (a?.bonus?.[c] ?? 1) >= COUNTER_BONUS);
  // El asedio va con tope y a por los edificios: no se elige por lo que aguanta.
  const tough = !isSiege(rules, kind);
  let value = 0;
  for (const e of enemies) {
    const theirs = rules.units[e.kind];
    if (beats(mine?.attack, theirs?.classes)) value++;
    // El Escudero frente a los que disparan: su armadura puede más que el bonus.
    if (tough && shrugsOff(mine, theirs?.attack)) value++;
    else if (beats(theirs?.attack, mine?.classes)) value--;
  }
  return value / enemies.length;
}

/** ¿Para la armadura de `unit` casi todo ese golpe? */
function shrugsOff(unit: UnitRules | undefined, attack: AttackRules | undefined): boolean {
  let hit = 0;
  let stopped = 0;
  for (const [type, amount] of Object.entries(attack?.damage ?? {})) {
    hit += amount;
    stopped += amount * (unit?.armor?.[type] ?? 0);
  }
  return hit > 0 && stopped / hit >= SHRUGS_OFF;
}

/** Los militares enemigos que el jugador ve ahora. */
function visibleEnemyArmy(plan: Plan): Unit[] {
  const { world, rules, player } = plan;
  return world.units.filter(
    (u) =>
      hostile(world, player.id, u.owner) &&
      isMilitary(rules, u.kind) &&
      !isHidden(u) &&
      isVisibleTo(world, player.id, u.x, u.y),
  );
}

/**
 * Militares en los cuarteles, campos de tiro, establos, talleres y templos: en cada
 * uno, el tipo del que menos tiene, si llega a la edad y puede pagarlo (el asedio y
 * las criaturas, hasta su tope). Con `counters`, cuenta como
 * si tuviera menos de lo que gana al ejército enemigo que ve (y más de lo que pierde
 * contra él). Pide primero el edificio cuyo tipo más le hace falta: si no llega a
 * todos (el tope de militares), lo que gana al enemigo va antes.
 */
function trainArmy(plan: Plan): void {
  const { world, rules, player, settings } = plan;
  if (plan.villagers.length < 6) return;
  const enemies = settings.counters ? visibleEnemyArmy(plan) : [];
  let army = plan.units.filter((u) => isMilitary(rules, u.kind)).length;
  let siege = plan.units.filter((u) => isSiege(rules, u.kind)).length;
  let creatures = plan.units.filter((u) => isCreature(rules, u.kind)).length;
  for (const b of plan.buildings) {
    army += b.queue.filter((k) => isMilitary(rules, k)).length;
    siege += b.queue.filter((k) => isSiege(rules, k)).length;
    creatures += b.queue.filter((k) => isCreature(rules, k)).length;
  }
  const choices: { building: Building; kind: string; want: number }[] = [];
  for (const b of plan.buildings) {
    if (!b.built || b === plan.center || b.queue.length >= Math.min(2, MAX_QUEUE)) continue;
    const options = trains(world, rules, b).filter(
      (k) =>
        isMilitary(rules, k) &&
        rules.units[k]?.domain === 'land' &&
        // Las de apoyo van aparte (trainSupports).
        !isSupport(rules, k) &&
        (!isSiege(rules, k) || siege < settings.siege) &&
        (!isCreature(rules, k) || creatures < settings.creatures) &&
        reachedAge(world, rules, player.id, rules.units[k]?.age) &&
        affordable(plan, rules.units[k]?.cost),
    );
    if (options.length === 0) continue;
    const count = (k: string) =>
      plan.units.filter((u) => u.kind === k).length + b.queue.filter((q) => q === k).length;
    const want = (k: string) => count(k) - COUNTER_WEIGHT * counterValue(rules, k, enemies);
    const kind = [...options].sort((a, c) => want(a) - want(c))[0]!;
    choices.push({ building: b, kind, want: want(kind) });
  }
  for (const { building, kind } of choices.sort((a, b) => a.want - b.want)) {
    if (army >= settings.armyCap || trainProblem(world, rules, player.id, building, kind)) continue;
    if (isSiege(rules, kind) && siege >= settings.siege) continue;
    if (isCreature(rules, kind) && creatures >= settings.creatures) continue;
    plan.out.push({ type: 'train', player: player.id, building: building.id, unit: kind });
    army++;
    if (isSiege(rules, kind)) siege++;
    if (isCreature(rules, kind)) creatures++;
  }
}

/**
 * La criatura del templo es cara (150 de comida y 150 de oro): si puede entrenarla
 * y no le llega, guarda para ella, como para la edad. Si no, se lo gasta siempre
 * antes en tropa barata y casi nunca la saca. Va antes del mercado, que así vende
 * lo que le sobra para juntarlo.
 */
function saveForCreature(plan: Plan): void {
  const { world, rules, player, settings } = plan;
  if (settings.creatures <= 0 || plan.villagers.length < 6) return;
  let army = plan.units.filter((u) => isMilitary(rules, u.kind)).length;
  let creatures = plan.units.filter((u) => isCreature(rules, u.kind)).length;
  for (const b of plan.buildings) {
    army += b.queue.filter((k) => isMilitary(rules, k)).length;
    creatures += b.queue.filter((k) => isCreature(rules, k)).length;
  }
  if (army >= settings.armyCap || creatures >= settings.creatures) return;
  for (const b of plan.buildings) {
    if (!b.built || b.queue.length >= Math.min(2, MAX_QUEUE)) continue;
    const kind = trains(world, rules, b).find(
      (k) => isCreature(rules, k) && reachedAge(world, rules, player.id, rules.units[k]?.age),
    );
    if (!kind) continue;
    const cost = rules.units[kind]?.cost ?? {};
    if (!affordable(plan, cost)) save(plan, cost);
    return;
  }
}

/**
 * Sanadores en el templo, uno por cada `HEALER_EVERY` militares y hasta `healers`,
 * de uno en uno, si llega a su edad y puede pagarlo.
 */
function trainHealers(plan: Plan): void {
  trainFew(plan, isHealer, plan.settings.healers, HEALER_EVERY, 1);
}

/**
 * Tropas de apoyo (el Aullador, el Dron de escudo): una por cada `SUPPORT_EVERY`
 * militares. Van antes que los edificios y el ejército, y si no le llega, guarda para
 * ella: si esperan a que sobre algo no las saca casi nunca. Con menos militares, en
 * cambio, reponerlas las primeras la deja sin ejército (`docs/BALANCE.md`).
 */
function trainSupports(plan: Plan): void {
  const { supports } = plan.settings;
  trainFew(plan, isSupport, supports, SUPPORT_EVERY, 2, true);
}

/**
 * Unas pocas de las que cumplen `is`: una por cada `every` militares, hasta `most`, en
 * los edificios con menos de `queue` en la cola. Con `saves`, si solo le faltan
 * recursos, guarda para ella.
 */
function trainFew(
  plan: Plan,
  is: (rules: Rules, kind: string) => boolean,
  most: number,
  every: number,
  queue: number,
  saves = false,
): void {
  const { world, rules, player } = plan;
  if (most <= 0) return;
  let army = plan.units.filter((u) => isMilitary(rules, u.kind)).length;
  let have = plan.units.filter((u) => is(rules, u.kind)).length;
  for (const b of plan.buildings) {
    army += b.queue.filter((k) => isMilitary(rules, k)).length;
    have += b.queue.filter((k) => is(rules, k)).length;
  }
  const wanted = Math.min(most, Math.floor(army / every));
  for (const b of plan.buildings) {
    if (have >= wanted) return;
    if (!b.built || b.queue.length >= queue) continue;
    const kind = trains(world, rules, b).find(
      (k) =>
        is(rules, k) &&
        !rules.units[k]?.hero &&
        reachedAge(world, rules, player.id, rules.units[k]?.age) &&
        (saves || affordable(plan, rules.units[k]?.cost)),
    );
    if (!kind) continue;
    const cost = rules.units[kind]?.cost ?? {};
    if (!affordable(plan, cost)) {
      save(plan, cost);
      return;
    }
    if (trainProblem(world, rules, player.id, b, kind) !== null) continue;
    plan.out.push({ type: 'train', player: player.id, building: b.id, unit: kind });
    have++;
  }
}

/**
 * Los sanadores y las de apoyo que no pelean (el Dron de escudo) van con el ejército:
 * detrás del militar suyo más cercano de los que han salido de casa (curar ya lo hace
 * la simulación). Si todos están en casa, vuelven.
 */
function escort(plan: Plan): void {
  const { rules, player, home } = plan;
  const away = plan.units.filter(
    (u) => isMilitary(rules, u.kind) && distance(u.x, u.y, home.x, home.y) >= HOME_RADIUS,
  );
  for (const healer of plan.units) {
    const follows =
      isHealer(rules, healer.kind) ||
      (isSupport(rules, healer.kind) && !isMilitary(rules, healer.kind));
    if (!follows || plan.busy.has(healer.id)) continue;
    let goal: Point | null = null;
    let best = Infinity;
    for (const u of away) {
      const d = distance(u.x, u.y, healer.x, healer.y);
      if (d < best) {
        best = d;
        goal = u;
      }
    }
    if (goal && best <= ESCORT_GAP) continue;
    if (!goal) {
      if (distance(healer.x, healer.y, home.x, home.y) < HOME_RADIUS) continue;
      goal = home;
    }
    plan.out.push({ type: 'move', player: player.id, units: [healer.id], x: goal.x, y: goal.y });
    plan.busy.add(healer.id);
  }
}

/**
 * Reparto de los aldeanos que quiere para cada recurso: el de `SHARES`, menos
 * para lo que ya le sobra en el almacén y más para lo que ahorra para la edad.
 */
function wantedShares(plan: Plan): [string, number][] {
  const stock = plan.player.resources;
  const weights = SHARES.map(([resource, share]): [string, number] => {
    // Lo que le falta para la edad, el doble de gente.
    const short = (plan.reserve[resource] ?? 0) > (stock[resource] ?? 0) ? 2 : 1;
    return [resource, (share * short) / (1 + (stock[resource] ?? 0) / 400)];
  });
  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  return weights.map(([resource, w]) => [resource, w / total]);
}

/**
 * Aldeanos parados: al recurso al que más gente le falta respecto a lo que quiere.
 * Además, si un recurso tiene de sobra y a otro le faltan, cambia a uno de sitio.
 */
function gather(plan: Plan): void {
  const { world, player } = plan;
  const shares = wantedShares(plan);
  const workers = new Map<string, Unit[]>();
  for (const u of plan.villagers) {
    if (u.task?.type === 'gather' && !plan.busy.has(u.id)) {
      const list = workers.get(u.task.resource) ?? [];
      list.push(u);
      workers.set(u.task.resource, list);
    }
  }
  const total = plan.villagers.length;
  const lack = (resource: string, share: number) =>
    share * total - (workers.get(resource)?.length ?? 0);
  const takenFarms = new Set<number>();
  const assign = (unit: Unit): boolean => {
    const needs = [...shares].sort((a, b) => lack(b[0], b[1]) - lack(a[0], a[1]));
    for (const [resource] of needs) {
      const target = gatherTarget(plan, unit, resource, takenFarms);
      if (target === null) continue;
      plan.out.push({ type: 'gather', player: player.id, units: [unit.id], node: target });
      const list = workers.get(resource) ?? [];
      list.push(unit);
      workers.set(resource, list);
      if (world.buildings.some((b) => b.id === target)) takenFarms.add(target);
      plan.busy.add(unit.id);
      return true;
    }
    return false;
  };
  for (const unit of plan.villagers.filter((u) => isIdle(u) && !plan.busy.has(u.id))) {
    assign(unit);
  }
  // Uno por turno, del recurso que más sobra al que más falta (si la diferencia es clara).
  const sorted = [...shares].sort((a, b) => lack(b[0], b[1]) - lack(a[0], a[1]));
  const [needed, extra] = [sorted[0], sorted.at(-1)];
  if (!needed || !extra || needed[0] === extra[0]) return;
  if (lack(needed[0], needed[1]) < 1.5 || lack(extra[0], extra[1]) > -1.5) return;
  const mover = workers.get(extra[0])?.find((u) => {
    const t = u.task;
    return t?.type === 'gather' && !(t.phase === 'toDrop' && u.carry && u.carry.amount > 0);
  });
  if (!mover) return;
  const target = gatherTarget(plan, mover, needed[0], takenFarms);
  if (target === null) return;
  plan.out.push({ type: 'gather', player: player.id, units: [mover.id], node: target });
  plan.busy.add(mover.id);
}

/**
 * Nodo (o granja propia libre) más cercano de ese recurso, sin alejarse mucho de
 * casa (de alguno de sus centros urbanos).
 */
function gatherTarget(
  plan: Plan,
  unit: Unit,
  resource: string,
  takenFarms: Set<number>,
): number | null {
  const { world, rules, player } = plan;
  if (!rules.units[unit.kind]?.gatherer?.rates[resource]) return null;
  const homes = plan.homes.length > 0 ? plan.homes : [plan.home];
  const near = (f: Footprint) => homes.some((h) => distanceToFootprint(h, f) <= GATHER_RADIUS);
  let best: number | null = null;
  let bestD = Infinity;
  for (const n of world.nodes) {
    const type = rules.nodes?.[n.kind];
    if (type?.resource !== resource || type.water) continue;
    const f = nodeFootprint(rules, n);
    if (!near(f)) continue;
    const d = distanceToFootprint(unit, f);
    if (d < bestD) {
      bestD = d;
      best = n.id;
    }
  }
  for (const b of world.buildings) {
    const farm = rules.buildings?.[b.kind]?.farm;
    if (b.owner !== player.id || !b.built || farm?.resource !== resource) continue;
    if (takenFarms.has(b.id) || farmTaken(world, b.id)) continue;
    const d = distanceToFootprint(unit, buildingFootprint(rules, b));
    // Mejor una granja libre que un nodo lejano.
    if (d - 6 < bestD) {
      bestD = d - 6;
      best = b.id;
    }
  }
  return best;
}

type AbilityCommand = Extract<Command, { type: 'ability' }>;

/**
 * Habilidades: cada unidad que tenga una lista usa, como mucho, una en cada
 * turno, si le sirve ahora (lo decide `aim` por sus efectos).
 */
function useAbilities(plan: Plan): void {
  const { world, rules } = plan;
  for (const unit of plan.units) {
    if (isHidden(unit)) continue;
    for (const ability of unitAbilities(world, rules, unit)) {
      if ((unit.cooldowns[ability.id] ?? 0) > 0) continue;
      const command = aim(plan, unit, ability);
      if (command && abilityProblem(world, rules, command) === null) {
        plan.out.push(command);
        break;
      }
    }
  }
}

/** A quién o dónde usarla, o null si ahora no sirve. */
function aim(plan: Plan, unit: Unit, ability: AbilityRules): AbilityCommand | null {
  const { rules, player } = plan;
  const use = (aimed: { target?: number; x?: number; y?: number } = {}): AbilityCommand => ({
    type: 'ability',
    player: player.id,
    unit: unit.id,
    ability: ability.id,
    ...aimed,
  });
  const effects = ability.effects;
  const heals = effects.find((e) => e.type === 'heal' || e.type === 'transfer');
  const gives = effects.some((e) => e.type === 'transfer');
  // Pasar vida solo con vida de sobra.
  if (gives && unit.damage > unitMaxHp(rules, unit) / 2) return null;
  const range = ability.range ?? 0;
  const radius = ability.radius ?? 0;
  const enemies = enemyUnits(plan);
  const allies = plan.units.filter((u) => unitMaxHp(rules, u) > 0);
  const near = (list: Unit[], from: Point, r: number) =>
    list.filter((u) => distance(u.x, u.y, from.x, from.y) <= r);
  const fighting = (u: Unit) => near(enemies, u, FIGHT_RADIUS).length > 0;
  const missing = (u: Unit) => u.damage;
  const hurt = (u: Unit) => u.damage >= unitMaxHp(rules, u) * HURT;
  switch (ability.target) {
    case 'self':
      return fighting(unit) ? use() : null;
    case 'enemyBuilding':
      // Esconderse: cuando le queda poca vida y le están pegando.
      return unit.damage >= unitMaxHp(rules, unit) * 0.6 && fighting(unit) ? use() : null;
    case 'ally': {
      const reach = near(allies, unit, range).filter((u) => (heals ? hurt(u) : fighting(u)));
      const best = heals ? mostBy(reach, missing) : reach[0];
      return best && !(gives && best === unit) ? use({ target: best.id }) : null;
    }
    case 'enemy':
    case 'point': {
      const target = nearest(near(enemies, unit, range), unit);
      if (!target) return null;
      return ability.target === 'enemy'
        ? use({ target: target.id })
        : use({ x: target.x, y: target.y });
    }
    case 'around': {
      if (ability.affects === 'enemies')
        return near(enemies, unit, radius).length > 0 ? use() : null;
      const around = near(allies, unit, radius);
      if (effects.some((e) => e.type === 'sacrifice')) {
        // Un aldeano por cada grupo de heridos: si no, se sacrificaban a la vez todos
        // los de alrededor por los mismos.
        const others = around.filter((u) => u !== unit && !plan.healed.has(u.id));
        const need = others.reduce((sum, u) => sum + missing(u), 0);
        if (need < SACRIFICE_WORTH) return null;
        for (const u of others) plan.healed.add(u.id);
        return use();
      }
      if (heals) {
        const need = around
          .filter((u) => u !== unit || !gives)
          .reduce((sum, u) => sum + missing(u), 0);
        return need >= heals.amount ? use() : null;
      }
      return fighting(unit) && around.length >= 2 ? use() : null;
    }
  }
}

/** Las unidades enemigas que se pueden atacar y se ven (no las escondidas). */
function enemyUnits(plan: Plan): Unit[] {
  const { world, rules, player } = plan;
  return world.units.filter(
    (u) => hostile(world, player.id, u.owner) && unitMaxHp(rules, u) > 0 && !isHidden(u),
  );
}

/** La más cercana a `from` (con empate, la primera de la lista). */
function nearest(list: Unit[], from: Point): Unit | undefined {
  return mostBy(list, (u) => -distance(u.x, u.y, from.x, from.y));
}

/** La que más tiene de `score` (con empate, la primera de la lista). */
function mostBy(list: Unit[], score: (u: Unit) => number): Unit | undefined {
  let best: Unit | undefined;
  let bestScore = -Infinity;
  for (const u of list) {
    const value = score(u);
    if (value > bestScore) {
      best = u;
      bestScore = value;
    }
  }
  return best;
}
