import {
  AGE_SLOT,
  BACK_KEY,
  type BuildingType,
  type Catalog,
  COMMAND_KEYS,
  MILITARY_KEY,
  type CommandKey,
  kindName,
  type TechEffectType,
  techLines,
  techsOfRace,
  type UnitType,
} from '../data/catalog';
import { abilityWait } from '../sim/abilities';
import { className, countersOf, STRONG_BONUS } from './counters';
import { legendOf } from './legend';
import { canMove } from '../sim/status';
import { buildingMaxHp, MAX_ARMOR, unitMaxHp } from '../sim/combat';
import { veteranRank } from '../sim/veterancy';
import { buyPrice, sellPrice, tradeCost, tradeProblem } from '../sim/market';
import { canBuild, workNeeded } from '../sim/construction';
import { canAfford, populationCap, populationUsed, stock } from '../sim/economy';
import {
  hasRoomFor,
  raceTrains,
  researchProblem,
  trainable,
  trainProblem,
} from '../sim/production';
import type { Rules } from '../sim/rules';
import { buildingLook } from '../sim/structures';
import {
  armorBonus,
  attackMultiplier,
  buildingArrows,
  buildingAttackMultiplier,
  currentAge,
  hasTech,
  missingRequirements,
  nextAge,
  reachedAge,
} from '../sim/techs';
import { buildingCost, researchCost, researchTime, shieldMax } from '../sim/traits';
import type { BuildTask, GatherTask, UnitEffect, World } from '../sim/world';

export interface ResourceView {
  id: string;
  name: string;
  color: string;
  amount: number;
  /** URL de su icono (art/iconos/<id>.png). */
  icon: string;
}

/** URL del icono de un recurso o de la población (`poblacion`), que copia `npm run art`. */
export function iconUrl(id: string): string {
  return `art/iconos/${id}.png`;
}

/** Una parte de lo que cuesta algo: cantidad de un recurso, con su icono. */
export interface CostView {
  id: string;
  name: string;
  amount: number;
  icon: string;
  /** El jugador no tiene tanto. */
  short?: true;
}

export interface StatView {
  label: string;
  value: string;
}

export interface UnitGroupView {
  kind: string;
  name: string;
  owner: number;
  /** La raza de cuyo estilo es, si es un edificio (para su retrato). */
  look?: string;
  count: number;
}

export type SelectionView =
  | { type: 'none' }
  | {
      type: 'single';
      id: number;
      kind: string;
      name: string;
      owner: number;
      /** La raza de cuyo estilo es, si es un edificio (para su retrato). */
      look?: string;
      /** Qué es, en pocas palabras ("Lanceros de los Sergones"), de su ficha. */
      role?: string;
      /** Lo que hace, en una frase (no en los edificios: sus datos ya lo dicen). */
      summary?: string;
      stats: StatView[];
      /** Cola, si es un edificio propio que entrena o investiga. */
      queue?: QueueItemView[];
    }
  | { type: 'group'; total: number; onlyUnits: boolean; groups: UnitGroupView[] };

export interface CommandView {
  key: CommandKey;
  id: string;
  name: string;
  /** Lo que hace, para su tarjeta (`; ` separa los renglones). */
  help: string;
  enabled: boolean;
  /** Por qué no se puede usar ahora, si se sabe. */
  needs?: string[];
  /** Texto pequeño del botón (lo que cuesta o lo que le falta), si hace falta. */
  detail?: string;
  /** Segundos que tarda. */
  time?: number;
  /** Lo que cuesta, recurso a recurso, para dibujarlo con iconos. */
  costs?: CostView[];
}

/** Una unidad o una tecnología en la cola de un edificio. */
export interface QueueItemView {
  kind: string;
  name: string;
  /** Las tecnologías y las edades no tienen retrato: llevan su icono. */
  icon?: string;
  /** De 0 a 1, solo la primera (las demás esperan). */
  progress: number;
  /** La primera no avanza porque no hay población para ella. */
  waiting: boolean;
}

/** Prefijo de las órdenes de entrenar de la botonera de un edificio: `entrenar:<unidad>`. */
export const TRAIN_PREFIX = 'entrenar:';
/** Prefijo de las órdenes de investigar de la botonera de un edificio: `investigar:<tecnología>`. */
export const RESEARCH_PREFIX = 'investigar:';
/**
 * Prefijos de las órdenes del mercado: `comprar:<recurso>` y `vender:<recurso>`
 * (un lote de cada vez).
 */
export const BUY_PREFIX = 'comprar:';
export const SELL_PREFIX = 'vender:';
/** Prefijo de las órdenes de construir de la botonera de un aldeano: `construir:<edificio>`. */
export const BUILD_PREFIX = 'construir:';
/** Mientras se elige dónde construir: poner los cimientos donde está el fantasma, o no construir. */
export const PLACE_COMMAND = 'colocar';
export const CANCEL_COMMAND = 'cancelar';
/** Botón de un edificio que entrena: elegir su punto de reunión. */
export const RALLY_COMMAND = 'reunion';
/** Prefijo de las habilidades de la botonera de una unidad: `habilidad:<id>`. */
export const ABILITY_PREFIX = 'habilidad:';
/** Botón del centro urbano que abre la página de los héroes, y el que vuelve de ella. */
export const HEROES_COMMAND = 'heroes';
export const BACK_COMMAND = 'volver';
/** Botón de los aldeanos que abre la página de los edificios militares. */
export const MILITARY_COMMAND = 'militares';

/**
 * Página de la botonera: la normal, la de los héroes (de un edificio) o la de
 * los edificios militares (de unos aldeanos).
 */
export type CommandPage = 'heroes' | 'military' | null;

/**
 * Se está eligiendo un sitio del mapa: el punto de reunión, adónde atacar y
 * mover, o a quién o dónde usar una habilidad (`ability`, su id).
 */
export interface TargetingState {
  kind: 'rally' | 'attackMove' | 'ability';
  touch: boolean;
  ability?: string;
}

/** Edificio que se está colocando: tipo, por qué no se puede ahí (o null) y si se usa el dedo. */
export interface PlacingState {
  kind: string;
  problem: string | null;
  touch: boolean;
  /** Se pone en fila (la muralla): si ya se ha marcado dónde empieza. */
  line?: { started: boolean };
}

/** Aviso de arriba mientras se coloca un edificio. */
export interface PlacementHint {
  text: string;
  /** Por qué no se puede construir donde está ahora, o null. */
  problem: string | null;
}

/** Lo que muestra el HUD: datos planos, sin DOM, para poder probarlo sin navegador. */
export interface HudModel {
  resources: ResourceView[];
  /** Plazas ocupadas y límite (Infinity si no hay límite). */
  population: { used: number; cap: number };
  /** Edad en la que está el jugador (nombre), o null si el juego no tiene edades. */
  age: string | null;
  /** Su id, que es el de su icono; null si no hay edades. */
  ageId: string | null;
  selection: SelectionView;
  /** Los 12 huecos de la botonera en orden de lectura (Q W E R / A S D F / Z X C V). */
  commands: (CommandView | null)[];
  /** Instrucciones mientras se coloca un edificio; null si no. */
  placement: PlacementHint | null;
}

const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/**
 * Construye el modelo del HUD para el jugador `viewer`. `available` dice qué
 * órdenes funcionan ya (las demás salen desactivadas).
 */
export function hudModel(
  world: World,
  catalog: Catalog,
  rules: Rules,
  viewer: number,
  selected: readonly number[],
  available: (commandId: string) => boolean,
  placing: PlacingState | null = null,
  targeting: TargetingState | null = null,
  page: CommandPage = null,
): HudModel {
  const ids = new Set(selected);
  const units = world.units.filter((u) => ids.has(u.id));
  const buildings = world.buildings.filter((b) => ids.has(b.id));
  const nodes = world.nodes.filter((n) => ids.has(n.id));
  // Solo se manda a las unidades propias (un enemigo elegido solo se mira).
  const own = units.filter((u) => u.owner === viewer);
  const player = world.players.find((p) => p.id === viewer);
  const age = currentAge(world, rules, viewer);
  return {
    resources: catalog.resources.map((r) => ({
      ...r,
      amount: player ? Math.floor(stock(player, r.id)) : 0,
      icon: iconUrl(r.id),
    })),
    population: {
      used: populationUsed(world, rules, viewer),
      cap: populationCap(world, rules, viewer),
    },
    age: ageName(catalog, age),
    ageId: age ?? null,
    selection: selectionView(world, rules, viewer, units, buildings, nodes, catalog),
    commands: targeting
      ? cancelOnlySlots()
      : placing
        ? placingSlots(placing)
        : own.length > 0
          ? page === 'military' && buildKinds(rules, viewer, own, catalog, true).length > 0
            ? militarySlots(world, rules, viewer, own, catalog)
            : withBuildSlots(
                world,
                rules,
                viewer,
                own,
                catalog,
                withAbilitySlots(world, rules, own, catalog, commandSlots(own, catalog, available)),
              )
          : buildingSlots(world, rules, viewer, buildings, catalog, page),
    placement: targeting
      ? targetingHint(world, rules, targeting, own, catalog)
      : placing
        ? placementHint(placing, catalog)
        : null,
  };
}

function ageName(catalog: Catalog, age: string | undefined): string | null {
  return age ? kindName(catalog, age) : null;
}

/** "Disponible desde la edad Nueva Era", si al jugador aún le falta esa edad; si no, nada. */
function ageNeeded(
  world: World,
  rules: Rules,
  catalog: Catalog,
  viewer: number,
  age: string | undefined,
): string[] {
  return reachedAge(world, rules, viewer, age)
    ? []
    : [`Disponible desde la edad ${kindName(catalog, age!)}`];
}

/** Lo que falta para poder pulsar un botón: lo que ya se sabe o, si no, el motivo de la simulación. */
function needsOf(known: readonly string[], problem: string | null): { needs?: string[] } {
  if (known.length > 0) return { needs: [...known] };
  return problem ? { needs: [problem.charAt(0).toUpperCase() + problem.slice(1)] } : {};
}

function targetingHint(
  world: World,
  rules: Rules,
  targeting: TargetingState,
  own: World['units'],
  catalog: Catalog,
): PlacementHint {
  if (targeting.kind === 'ability') {
    const ability = selectedAbility(world, rules, own, catalog, targeting.ability ?? '');
    const range = decimal.format(ability?.range ?? 0);
    const who =
      ability?.target === 'ally'
        ? `a uno de los tuyos (a ${range} casillas o menos)`
        : ability?.target === 'enemy'
          ? `a un enemigo (a ${range} casillas o menos)`
          : `dónde (a ${range} casillas o menos)`;
    const how = targeting.touch ? `toca ${who}` : `clic ${who}; clic derecho o Esc para cancelar`;
    return { text: `${ability?.name ?? 'Habilidad'}: ${how}`, problem: null };
  }
  if (targeting.kind === 'attackMove') {
    const how = targeting.touch
      ? 'toca adónde ir; atacarán a los enemigos que encuentren por el camino'
      : 'clic adónde ir, atacando por el camino; clic derecho o Esc para cancelar';
    return { text: `Atacar y mover: ${how}`, problem: null };
  }
  const how = targeting.touch
    ? 'toca dónde deben ir las unidades nuevas (sobre un recurso, se ponen a recogerlo)'
    : 'clic dónde deben ir las unidades nuevas (sobre un recurso, a recogerlo); clic derecho o Esc para cancelar';
  return { text: `Punto de reunión: ${how}`, problem: null };
}

/** Botonera mientras se elige un sitio: solo cancelar (V). */
function cancelOnlySlots(): (CommandView | null)[] {
  return COMMAND_KEYS.map((key, slot) =>
    slot === COMMAND_KEYS.length - 1
      ? { key, id: CANCEL_COMMAND, name: 'Cancelar', help: 'no elegir nada', enabled: true }
      : null,
  );
}

function placementHint(placing: PlacingState, catalog: Catalog): PlacementHint {
  const name = kindName(catalog, placing.kind);
  const line = placing.line;
  const how = line
    ? placing.touch
      ? line.started
        ? 'toca donde acaba y otra vez encima para construir los tramos'
        : 'toca donde empieza y otra vez encima'
      : line.started
        ? 'clic donde acaba para construir los tramos (con mayúsculas, sigue); clic derecho o Esc para cancelar'
        : 'clic donde empieza; clic derecho o Esc para cancelar'
    : placing.touch
      ? 'toca donde la quieras y otra vez encima para construir'
      : 'clic para construir (con mayúsculas, varias); clic derecho o Esc para cancelar';
  return { text: `${name}: ${how}`, problem: placing.problem };
}

/** Botonera mientras se coloca: construir aquí (Q) y cancelar (V). */
function placingSlots(placing: PlacingState): (CommandView | null)[] {
  return COMMAND_KEYS.map((key, slot) => {
    if (slot === 0) {
      return {
        key,
        id: PLACE_COMMAND,
        name: placing.line && !placing.line.started ? 'Empezar aquí' : 'Construir aquí',
        help:
          placing.line && !placing.line.started
            ? 'marcar dónde empieza la fila'
            : 'poner los cimientos donde está el edificio',
        enabled: placing.problem === null,
      };
    }
    if (slot === COMMAND_KEYS.length - 1) {
      return { key, id: CANCEL_COMMAND, name: 'Cancelar', help: 'no construir', enabled: true };
    }
    return null;
  });
}

/** Los edificios que saben construir unas unidades propias: los militares o los demás. */
function buildKinds(
  rules: Rules,
  viewer: number,
  units: World['units'],
  catalog: Catalog,
  military: boolean,
): string[] {
  const kinds: string[] = [];
  for (const unit of units) {
    if (unit.owner !== viewer || !canBuild(rules, unit.kind)) continue;
    for (const kind of catalog.units[unit.kind]?.builds ?? []) {
      if (catalog.buildings[kind]?.military === military && !kinds.includes(kind)) {
        kinds.push(kind);
      }
    }
  }
  return kinds;
}

/** El botón de construir un edificio, con lo que cuesta y si se puede ya. */
function buildButton(
  world: World,
  rules: Rules,
  viewer: number,
  catalog: Catalog,
  kind: string,
): CommandView | null {
  const building = catalog.buildings[kind];
  if (!building?.key) return null;
  const player = world.players.find((p) => p.id === viewer);
  // Con lo que cambia su raza (las murallas de los Constructores, a mitad de precio).
  const price = buildingCost(world, rules, viewer, kind);
  const age = ageNeeded(world, rules, catalog, viewer, building.age);
  const affordable = player !== undefined && canAfford(player, price);
  return {
    key: building.key,
    id: `${BUILD_PREFIX}${kind}`,
    name: building.name,
    help: `construir; ${legendOf(catalog, kind, player?.race)?.summary.replace(/\.$/, '') ?? ''}`,
    ...needsOf(age, affordable ? null : 'faltan recursos'),
    detail: costText(price, catalog),
    costs: costViews(price, catalog, player),
    time: building.buildTime ?? 0,
    enabled: affordable && age.length === 0,
  };
}

/**
 * Añade a la botonera de unas unidades propias un botón por edificio que saben
 * construir, con lo que cuesta, cada uno en su tecla de siempre (`key` en
 * buildings.json): no se mueven aunque haya otras órdenes. Si su sitio ya lo ocupa
 * otra cosa (la habilidad de un héroe elegido a la vez), no sale. Los militares van
 * en su página, que se abre con el botón «Militares» (MILITARY_KEY).
 */
function withBuildSlots(
  world: World,
  rules: Rules,
  viewer: number,
  units: World['units'],
  catalog: Catalog,
  slots: (CommandView | null)[],
): (CommandView | null)[] {
  const out = [...slots];
  for (const kind of buildKinds(rules, viewer, units, catalog, false)) {
    const button = buildButton(world, rules, viewer, catalog, kind);
    const slot = button ? COMMAND_KEYS.indexOf(button.key) : -1;
    if (button && slot >= 0 && !out[slot]) out[slot] = button;
  }
  const military = buildKinds(rules, viewer, units, catalog, true);
  const slot = COMMAND_KEYS.indexOf(MILITARY_KEY);
  if (military.length > 0 && !out[slot]) {
    out[slot] = {
      key: MILITARY_KEY,
      id: MILITARY_COMMAND,
      name: 'Militares',
      help: `construir edificios militares: ${andList(military.map((k) => kindName(catalog, k).toLowerCase()))}`,
      enabled: true,
    };
  }
  return out;
}

/** Página de los edificios militares de unos aldeanos: cada uno en su tecla y, en la V, volver. */
function militarySlots(
  world: World,
  rules: Rules,
  viewer: number,
  units: World['units'],
  catalog: Catalog,
): (CommandView | null)[] {
  const out: (CommandView | null)[] = COMMAND_KEYS.map(() => null);
  for (const kind of buildKinds(rules, viewer, units, catalog, true)) {
    const button = buildButton(world, rules, viewer, catalog, kind);
    if (button) out[COMMAND_KEYS.indexOf(button.key)] = button;
  }
  out[COMMAND_KEYS.indexOf(BACK_KEY)] = {
    key: BACK_KEY,
    id: BACK_COMMAND,
    name: 'Volver',
    help: 'volver a la botonera de los aldeanos',
    enabled: true,
  };
  return out;
}

/**
 * Las habilidades de una unidad, con su nombre y su ayuda: las suyas y las que
 * le da la raza de su dueño desde la edad que toque (como `unitAbilities`).
 */
function abilitiesOf(
  world: World,
  rules: Rules,
  catalog: Catalog,
  unit: World['units'][number],
): UnitType['abilities'] {
  const own = catalog.units[unit.kind]?.abilities ?? [];
  const race = world.players.find((p) => p.id === unit.owner)?.race;
  const extra = (catalog.races.find((r) => r.id === race)?.traits ?? [])
    .filter((t) => reachedAge(world, rules, unit.owner, t.age))
    .flatMap((t) =>
      t.effects.flatMap((e) =>
        e.type === 'ability' && e.units.includes(unit.kind) ? [e.ability] : [],
      ),
    );
  return extra.length > 0 ? [...own, ...extra] : own;
}

/** La habilidad `id` de alguna de las unidades elegidas, o undefined. */
export function selectedAbility(
  world: World,
  rules: Rules,
  units: World['units'],
  catalog: Catalog,
  id: string,
): UnitType['abilities'][number] | undefined {
  for (const unit of units) {
    const ability = abilitiesOf(world, rules, catalog, unit).find((a) => a.id === id);
    if (ability) return ability;
  }
  return undefined;
}

/**
 * Las habilidades del primer tipo elegido que tenga, cada una en su tecla (`key`)
 * o, si no la dice, en la de su orden en la fila de arriba (de la Q a la R). Se
 * pueden usar si alguna de las elegidas de ese tipo está lista y puede actuar.
 */
function withAbilitySlots(
  world: World,
  rules: Rules,
  units: World['units'],
  catalog: Catalog,
  slots: (CommandView | null)[],
): (CommandView | null)[] {
  const first = units.find((u) => abilitiesOf(world, rules, catalog, u).length > 0);
  if (!first) return slots;
  const casters = units.filter((u) => u.kind === first.kind);
  const out = [...slots];
  abilitiesOf(world, rules, catalog, first).forEach((ability, k) => {
    const slot = COMMAND_KEYS.indexOf(ability.key ?? COMMAND_KEYS[k]!);
    if (out[slot]) return;
    const wait = Math.min(...casters.map((u) => abilityWait(u, ability.id)));
    // Aturdida o escondida no puede usar ninguna.
    const able = casters.some(canMove);
    out[slot] = {
      key: COMMAND_KEYS[slot]!,
      id: `${ABILITY_PREFIX}${ability.id}`,
      name: ability.name,
      help: `${ability.help} (se recarga en ${decimal.format(ability.cooldown)} s)`,
      ...needsOf(wait > 0 ? [`Lista en ${Math.ceil(wait)} s`] : [], able ? null : 'ahora no puede'),
      detail: wait > 0 ? `${Math.ceil(wait)} s` : undefined,
      enabled: wait === 0 && able,
    };
  });
  return out;
}

/** Hueco de la botonera donde empiezan las tecnologías de un edificio: la A. */
const FIRST_TECH_SLOT = 4;

/**
 * Botonera de un edificio propio: arriba (desde la Q), un botón por unidad que
 * entrena y, en la R, el de avanzar a la siguiente edad si se avanza en él;
 * abajo (desde la A), uno por línea de tecnologías (las que se piden una a otra,
 * como el equipo de bronce, plata y oro), siempre en el mismo hueco, con la
 * siguiente que falta (con todas investigadas, vacío); en la V, el punto de reunión.
 */
function buildingSlots(
  world: World,
  rules: Rules,
  viewer: number,
  buildings: World['buildings'],
  catalog: Catalog,
  page: CommandPage,
): (CommandView | null)[] {
  const building = buildings.find((b) => b.owner === viewer && b.built);
  // Solo lo de la raza de quien mira (y lo que no es de ninguna, como el aldeano).
  const all = building ? trainable(world, rules, building) : [];
  const heroes = all.filter((k) => rules.units[k]?.hero);
  if (building && page === 'heroes' && heroes.length > 0) {
    return heroSlots(world, rules, viewer, building, catalog, heroes);
  }
  // Los héroes tienen su página: en la fila de arriba, un botón que la abre.
  const trains = all.filter((k) => !rules.units[k]?.hero);
  const heroSlot = heroes.length > 0 ? trains.length : -1;
  const player = world.players.find((p) => p.id === viewer);
  const race = player?.race ?? '';
  const lines = building
    ? techLines(techsOfRace(Object.values(catalog.techs), race), building.kind)
    : [];
  return COMMAND_KEYS.map((key, slot) => {
    if (slot === heroSlot) {
      return {
        key,
        id: HEROES_COMMAND,
        name: 'Héroes',
        help: `entrenar a tus héroes (${andList(heroes.map((k) => kindName(catalog, k)))}): uno de cada a la vez`,
        enabled: true,
      };
    }
    if (slot === COMMAND_KEYS.length - 1 && trains.length > 0) {
      return {
        key,
        id: RALLY_COMMAND,
        name: 'Reunión',
        help: 'elegir adónde van las unidades nuevas (con ratón, también clic derecho)',
        enabled: true,
      };
    }
    if (!building) return null;
    const trade = tradeButton(world, rules, viewer, building, catalog, slot);
    if (trade) return { key, ...trade };
    if (slot === AGE_SLOT) {
      const age = ageButton(world, rules, viewer, building, catalog);
      if (age) return { key, ...age };
    }
    if (slot >= FIRST_TECH_SLOT) {
      // Cada línea, en su hueco: la siguiente que falta (investigadas todas, vacío).
      const tech = lines[slot - FIRST_TECH_SLOT]?.find((t) => !hasTech(world, viewer, t.id));
      if (!tech) return null;
      // Con lo que cambia su raza (los Sergones, más baratas y rápidas).
      const price = researchCost(world, rules, viewer, tech.id);
      const missing = missingRequirements(world, rules, viewer, tech.id).map((id) =>
        kindName(catalog, id),
      );
      const known = [
        ...(missing.length > 0 ? [`Antes hace falta ${andList(missing)}`] : []),
        ...ageNeeded(world, rules, catalog, viewer, tech.age),
      ];
      const problem = researchProblem(world, rules, viewer, building, tech.id);
      return {
        key,
        id: `${RESEARCH_PREFIX}${tech.id}`,
        name: tech.name,
        help: effectsText(tech.effects, catalog, race),
        ...needsOf(known, problem),
        detail: costText(price, catalog),
        costs: costViews(price, catalog, player),
        time: researchTime(world, rules, viewer, tech.id),
        enabled: problem === null,
      };
    }
    const kind = trains[slot];
    const unit = kind ? catalog.units[kind] : undefined;
    if (!kind || !unit) return null;
    const problem = trainProblem(world, rules, viewer, building, kind);
    return {
      key,
      id: `${TRAIN_PREFIX}${kind}`,
      name: unit.name,
      help: `entrenar${countersNote(catalog, kind)}`,
      ...needsOf(ageNeeded(world, rules, catalog, viewer, unit.age), problem),
      detail: costText(unit.cost ?? {}, catalog),
      costs: costViews(unit.cost ?? {}, catalog, player),
      time: unit.trainTime ?? 0,
      enabled: problem === null,
    };
  });
}

/**
 * Botón del mercado en ese hueco: en la fila de arriba, primero comprar cada
 * recurso (desde la Q) y luego venderlos, en el orden de `economy.market.goods`.
 */
function tradeButton(
  world: World,
  rules: Rules,
  viewer: number,
  building: World['buildings'][number],
  catalog: Catalog,
  slot: number,
): Omit<CommandView, 'key'> | null {
  const market = rules.economy?.market;
  if (!market || !rules.buildings?.[building.kind]?.market) return null;
  const goods = market.goods;
  if (slot >= Math.min(2 * goods.length, FIRST_TECH_SLOT)) return null;
  const sell = slot >= goods.length;
  const good = goods[sell ? slot - goods.length : slot]!;
  const name = catalog.resources.find((r) => r.id === good)?.name ?? good;
  const currency = catalog.resources.find((r) => r.id === market.currency)?.name ?? market.currency;
  const price = sell ? sellPrice(world, rules, good) : buyPrice(world, rules, good);
  const pay = tradeCost(world, market, rules, good, sell);
  const help = sell
    ? `vender ${market.lot} de ${name.toLowerCase()} por ${price} de ${currency.toLowerCase()} (cada venta la abarata)`
    : `comprar ${market.lot} de ${name.toLowerCase()} por ${price} de ${currency.toLowerCase()} (cada compra la encarece)`;
  const problem = tradeProblem(world, rules, viewer, building, good, sell);
  return {
    id: `${sell ? SELL_PREFIX : BUY_PREFIX}${good}`,
    name: `${sell ? 'Vender' : 'Comprar'} ${name.toLowerCase()}`,
    help,
    ...needsOf([], problem),
    detail: costText(pay, catalog),
    costs: costViews(
      pay,
      catalog,
      world.players.find((p) => p.id === viewer),
    ),
    enabled: problem === null,
  };
}

/** Página de los héroes de un edificio: uno por botón desde la Q y, en la V, volver. */
function heroSlots(
  world: World,
  rules: Rules,
  viewer: number,
  building: World['buildings'][number],
  catalog: Catalog,
  heroes: readonly string[],
): (CommandView | null)[] {
  const player = world.players.find((p) => p.id === viewer);
  return COMMAND_KEYS.map((key, slot) => {
    if (slot === COMMAND_KEYS.length - 1) {
      return {
        key,
        id: BACK_COMMAND,
        name: 'Volver',
        help: 'volver a la botonera del edificio',
        enabled: true,
      };
    }
    const kind = heroes[slot];
    const unit = kind ? catalog.units[kind] : undefined;
    if (!kind || !unit) return null;
    const problem = trainProblem(world, rules, viewer, building, kind);
    const abilities = unit.abilities.map((a) => a.name);
    return {
      key,
      id: `${TRAIN_PREFIX}${kind}`,
      name: unit.name,
      help: `entrenar al héroe${abilities.length > 0 ? `; habilidad: ${andList(abilities)}` : ''}`,
      ...needsOf(ageNeeded(world, rules, catalog, viewer, unit.age), problem),
      detail: costText(unit.cost ?? {}, catalog),
      costs: costViews(unit.cost ?? {}, catalog, player),
      time: unit.trainTime ?? 0,
      enabled: problem === null,
    };
  });
}

/** Botón de avanzar a la siguiente edad, si se avanza en ese edificio (sin la tecla). */
function ageButton(
  world: World,
  rules: Rules,
  viewer: number,
  building: World['buildings'][number],
  catalog: Catalog,
): Omit<CommandView, 'key'> | null {
  const next = nextAge(world, rules, viewer);
  const age = catalog.ages.find((a) => a.id === next);
  if (!age || age.building !== building.kind) return null;
  // Con lo que cambia su raza (los Sergones, más baratos y rápidos).
  const price = researchCost(world, rules, viewer, age.id);
  const player = world.players.find((p) => p.id === viewer);
  const race = player?.race ?? '';
  const problem = researchProblem(world, rules, viewer, building, age.id);
  const unlocks = [
    // Las unidades que se entrenan en algún edificio, de su raza.
    ...Object.values(catalog.units).filter(
      (u) =>
        raceTrains(rules, race, u.id) &&
        Object.values(catalog.buildings).some((b) => b.trains.includes(u.id)),
    ),
    ...Object.values(catalog.buildings),
    ...techsOfRace(Object.values(catalog.techs), race),
  ]
    .filter((thing) => thing.age === age.id)
    .map((thing) => thing.name);
  const list = andList(unlocks);
  return {
    id: `${RESEARCH_PREFIX}${age.id}`,
    name: age.name,
    help: `avanzar de edad${list ? `; llegan ${list}` : ''}`,
    ...needsOf([], problem),
    detail: costText(price, catalog),
    costs: costViews(price, catalog, player),
    time: researchTime(world, rules, viewer, age.id),
    enabled: problem === null,
  };
}

/**
 * Lo que hace una tecnología, en pocas palabras: "recoger madera +15 %", "granjas
 * +20 %"… Si todos sus efectos son para las mismas unidades, se dicen una vez al
 * final: "ataque +10 %, armadura +5 % y equipo de bronce (soldado y lancero)".
 * Con `race`, de las unidades solo se nombran las de esa raza.
 */
export function effectsText(
  effects: readonly TechEffectType[],
  catalog: Catalog,
  race?: string,
): string {
  const percent = (multiply: number) => signed(Math.round((multiply - 1) * 100), ' %');
  const names = (units: readonly string[]) =>
    andList(
      units
        .filter(
          (id) =>
            race === undefined || !catalog.units[id]?.race || catalog.units[id]?.race === race,
        )
        .map((id) => kindName(catalog, id).toLowerCase()),
    );
  const buildingNames = (ids: readonly string[]) =>
    andList(ids.map((id) => kindName(catalog, id).toLowerCase()));
  const unitsOf = (effect: TechEffectType) => ('units' in effect ? effect.units : undefined);
  const shared = effects.length > 1 ? unitsOf(effects[0]!) : undefined;
  const together =
    shared !== undefined && effects.every((e) => unitsOf(e)?.join() === shared.join());
  const of = (units?: readonly string[]) => (units && !together ? ` de ${names(units)}` : '');
  const text = andList(
    effects.map((effect) => {
      switch (effect.type) {
        case 'gatherRate': {
          const resource = catalog.resources.find((r) => r.id === effect.resource);
          return `recoger ${(resource?.name ?? effect.resource).toLowerCase()}${of(effect.units)} ${percent(effect.multiply)}`;
        }
        case 'carryCapacity':
          return `carga${of(effect.units)} ${signed(effect.add)}`;
        case 'farmRate':
          return `granjas ${percent(effect.multiply)}`;
        case 'speed':
          return `velocidad${of(effect.units)} ${percent(effect.multiply)}`;
        case 'attack':
          return `ataque${of(effect.units)} ${percent(effect.multiply)}`;
        case 'armor':
          return `armadura${of(effect.units)} ${signed(Math.round(effect.add * 100), ' %')}`;
        case 'equipment': {
          const material = catalog.materials[effect.material]?.name ?? effect.material;
          return `equipo${of(effect.units)} de ${material.toLowerCase()}`;
        }
        case 'arrows':
          return `${signed(effect.add)} ${effect.add === 1 ? 'flecha' : 'flechas'} por andanada de ${buildingNames(effect.buildings)}`;
        case 'buildingAttack':
          return `ataque de ${buildingNames(effect.buildings)} ${percent(effect.multiply)}`;
        case 'buildingHp':
          return `vida ${effect.buildings ? `de ${buildingNames(effect.buildings)}` : 'de los edificios'} ${percent(effect.multiply)}`;
        case 'trait': {
          const number = (key: string) => TRAIT_NUMBERS[`${effect.trait}.${key}`] ?? key;
          const parts = [
            ...Object.entries(effect.multiply ?? {}).map(
              ([key, factor]) => `${number(key)} ${percent(factor)}`,
            ),
            ...Object.entries(effect.add ?? {}).map(
              ([key, more]) => `${number(key)} ${signed(more)}`,
            ),
          ];
          return `${traitName(catalog, effect.trait, race)}: ${andList(parts)}`;
        }
      }
    }),
  );
  return together ? `${text} (${names(shared)})` : text;
}

/** Cómo se llama cada número de las características de raza, en la ayuda de sus mejoras. */
const TRAIT_NUMBERS: Readonly<Record<string, string>> = {
  'research.cost': 'coste de investigar',
  'research.time': 'tiempo de investigar',
  'pack.per': 'golpe por cada una cerca',
  'pack.max': 'tope',
  'pack.radius': 'alcance',
  'souls.amount': 'botín por alma',
  'souls.radius': 'alcance',
  'souls.heal': 'vida a los suyos de alrededor por alma',
  'shield.fraction': 'escudo',
  'shield.delay': 'espera para recargar',
  'shield.recharge': 'tiempo de recarga',
  'buildingHp.multiply': 'vida de los edificios',
  'buildCost.multiply': 'coste',
  'regen.amount': 'vida por segundo',
  'regen.delay': 'espera para regenerarse',
  'selfBuild.rate': 'ritmo',
};

/** El nombre de la característica de raza con ese efecto (de esa raza, si se dice). */
function traitName(catalog: Catalog, type: string, race?: string): string {
  const races = catalog.races.filter((r) => race === undefined || r.id === race);
  const trait = races.flatMap((r) => r.traits).find((t) => t.effects.some((e) => e.type === type));
  return trait?.name ?? type;
}

/** "; fuerte contra caballería; débil contra infantería y a distancia", o nada. */
function countersNote(catalog: Catalog, kind: string): string {
  const { strong, weak } = countersOf(catalog, kind);
  const name = (id: string) => className(catalog, id);
  return [
    strong.length > 0 ? `; fuerte contra ${andList(strong.map(name))}` : '',
    weak.length > 0 ? `; débil contra ${andList(weak.map(name))}` : '',
  ].join('');
}

/** "2 galones (8 bajas)", "sin galones (1 baja)"… */
function veteranText(rules: Rules, unit: World['units'][number]): string {
  const rank = veteranRank(rules, unit);
  const stripes = rank === 0 ? 'sin galones' : rank === 1 ? '1 galón' : `${rank} galones`;
  return `${stripes} (${unit.kills} ${unit.kills === 1 ? 'baja' : 'bajas'})`;
}

/** "+3", "-10 %"… */
function signed(value: number, unit = ''): string {
  return `${value >= 0 ? '+' : ''}${value}${unit}`;
}

/** "a", "a y b", "a, b y c". */
function andList(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items.at(-1)}` : (items[0] ?? '');
}

/** Los precios del mercado, un renglón por recurso: lo que cuesta comprar y lo que da vender. */
function marketStats(world: World, rules: Rules, catalog: Catalog): StatView[] {
  const market = rules.economy?.market;
  if (!market) return [];
  const currency = catalog.resources.find((r) => r.id === market.currency)?.name ?? market.currency;
  return market.goods.map((good) => ({
    label: `${market.lot} de ${(catalog.resources.find((r) => r.id === good)?.name ?? good).toLowerCase()}`,
    value: `compra ${buyPrice(world, rules, good)}, venta ${sellPrice(world, rules, good)} ${currency.toLowerCase()}`,
  }));
}

/** Lo que cuesta, recurso a recurso en el orden de la barra de recursos, con lo que no tiene `payer`. */
function costViews(
  cost: Readonly<Record<string, number>>,
  catalog: Catalog,
  payer: World['players'][number] | undefined,
): CostView[] {
  return catalog.resources
    .filter((r) => (cost[r.id] ?? 0) > 0)
    .map((r) => ({
      id: r.id,
      name: r.name,
      amount: cost[r.id]!,
      icon: iconUrl(r.id),
      ...(payer && stock(payer, r.id) < cost[r.id]! ? { short: true as const } : {}),
    }));
}

/** "50 comida", "60 comida y 20 oro"… */
function costText(cost: Readonly<Record<string, number>>, catalog: Catalog): string {
  const parts = catalog.resources
    .filter((r) => (cost[r.id] ?? 0) > 0)
    .map((r) => `${cost[r.id]} ${r.name.toLowerCase()}`);
  return parts.length === 0 ? 'gratis' : andList(parts);
}

function selectionView(
  world: World,
  rules: Rules,
  viewer: number,
  units: World['units'],
  buildings: World['buildings'],
  nodes: World['nodes'],
  catalog: Catalog,
): SelectionView {
  const total = units.length + buildings.length + nodes.length;
  if (total === 0) return { type: 'none' };
  if (total === 1 && buildings.length === 1) {
    const building = buildings[0]!;
    const type = catalog.buildings[building.kind];
    const stats: StatView[] = [...buildingLife(world, rules, building)];
    if (!building.built) {
      const done = Math.floor((building.work / workNeeded(rules, building.kind)) * 100);
      stats.push({ label: 'Construcción', value: `${Math.min(done, 99)} %` });
      return {
        type: 'single',
        id: building.id,
        kind: building.kind,
        name: kindName(catalog, building.kind),
        owner: building.owner,
        look: buildingLook(world, building),
        stats,
      };
    }
    if (type?.population) stats.push({ label: 'Población', value: `+${type.population}` });
    if (type?.attack) {
      stats.push(
        ...towerStats(
          catalog,
          type.attack,
          buildingArrows(world, rules, building),
          buildingAttackMultiplier(world, rules, building),
        ),
      );
    }
    if (type?.farm) {
      const resource = catalog.resources.find((r) => r.id === type.farm?.resource);
      stats.push({ label: resource?.name ?? type.farm.resource, value: 'Sin fin' });
      const farmer = world.units.some(
        (u) => u.task?.type === 'gather' && u.task.node === building.id,
      );
      stats.push({ label: 'Granjero', value: farmer ? 'Trabajando' : 'Nadie' });
    }
    if (type?.market) stats.push(...marketStats(world, rules, catalog));
    if (type?.dropSite.length) {
      const names = type.dropSite.map(
        (id) => catalog.resources.find((r) => r.id === id)?.name ?? id,
      );
      const list = names.map((name, k) => (k === 0 ? name : name.toLowerCase())).join(', ');
      stats.push({ label: 'Se deja', value: list });
    }
    // La aldea de otra raza que lleva quien juega (los lobos, en la misión 31).
    const race = catalog.races.find((r) => r.id === building.race);
    if (race) stats.push({ label: 'Raza', value: race.name });
    // Las tropas que entrena para su dueño (las de su raza); los héroes van en su página.
    const troops = trainable(world, rules, building).filter((id) => !catalog.units[id]?.hero);
    if (troops.length > 0) {
      stats.push({ label: 'Entrena', value: andList(troops.map((id) => kindName(catalog, id))) });
    }
    const trains = (catalog.buildings[building.kind]?.trains.length ?? 0) > 0;
    const researches = Object.values(catalog.techs).some((t) => t.building === building.kind);
    return {
      type: 'single',
      id: building.id,
      kind: building.kind,
      name: kindName(catalog, building.kind),
      owner: building.owner,
      look: buildingLook(world, building),
      role: 'Edificio',
      stats,
      ...((trains || researches) && building.owner === viewer
        ? { queue: queueView(world, rules, building, catalog) }
        : {}),
    };
  }
  if (total === 1 && nodes.length === 1) {
    const node = nodes[0]!;
    const resource = catalog.nodes[node.kind]?.resource ?? '';
    const legend = legendOf(catalog, node.kind);
    return {
      type: 'single',
      id: node.id,
      kind: node.kind,
      name: kindName(catalog, node.kind),
      owner: 0,
      ...(legend ? { role: legend.role, summary: legend.summary } : {}),
      // Un asentamiento o un adorno no dan nada: no hay cantidad que enseñar.
      stats: resource
        ? [
            {
              label: catalog.resources.find((r) => r.id === resource)?.name ?? resource,
              value: String(Math.floor(node.amount)),
            },
          ]
        : [],
    };
  }
  if (total === 1) {
    const unit = units[0]!;
    const type = catalog.units[unit.kind];
    const legend = legendOf(catalog, unit.kind);
    return {
      type: 'single',
      id: unit.id,
      kind: unit.kind,
      name: type?.name ?? unit.kind,
      owner: unit.owner,
      ...(legend ? { role: legend.role, summary: legend.summary } : {}),
      stats: type
        ? [
            ...combatStats(world, rules, catalog, unit),
            { label: 'Velocidad', value: decimal.format(type.speed) },
            { label: 'Visión', value: decimal.format(type.sight) },
            ...workStats(world, unit, catalog),
            ...(type.animal ? [{ label: 'Comida', value: String(Math.floor(unit.food)) }] : []),
          ]
        : [],
    };
  }
  // Un grupo por tipo, en el orden del catálogo: unidades, edificios y nodos.
  const order = [
    ...Object.keys(catalog.units),
    ...Object.keys(catalog.buildings),
    ...Object.keys(catalog.nodes),
  ];
  const groups = new Map<string, UnitGroupView>();
  const things: { kind: string; owner: number; look?: string }[] = [
    ...units,
    ...buildings.map((b) => ({ kind: b.kind, owner: b.owner, look: buildingLook(world, b) })),
    ...nodes.map((n) => ({ kind: n.kind, owner: 0 })),
  ];
  for (const thing of things) {
    const group = groups.get(thing.kind);
    if (group) group.count++;
    else {
      groups.set(thing.kind, {
        kind: thing.kind,
        name: kindName(catalog, thing.kind),
        owner: thing.owner,
        ...(thing.look ? { look: thing.look } : {}),
        count: 1,
      });
    }
  }
  return {
    type: 'group',
    total,
    onlyUnits: units.length === total,
    groups: [...groups.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)),
  };
}

function queueView(
  world: World,
  rules: Rules,
  building: World['buildings'][number],
  catalog: Catalog,
): QueueItemView[] {
  return building.queue.map((kind, index) => {
    // Las edades también se investigan (están en las reglas, no entre las tecnologías del catálogo).
    const research = rules.techs?.[kind] !== undefined;
    const time =
      (research
        ? researchTime(world, rules, building.owner, kind)
        : catalog.units[kind]?.trainTime) || 1;
    return {
      kind,
      name: kindName(catalog, kind),
      ...(research ? { icon: iconUrl(kind) } : {}),
      // A décimas: el panel no tiene que redibujarse en cada tick.
      progress: index === 0 ? Math.floor((building.progress / time) * 10) / 10 : 0,
      waiting: index === 0 && !hasRoomFor(world, rules, building),
    };
  });
}

/** Vida que le queda y la que tiene en total, como en el juego: "45/60". */
function lifeText(left: number, max: number): string {
  // Hacia arriba (con 0,5 de vida aún vive), sin que 220,0000001 se vea como 221.
  const up = (value: number) => Math.max(0, Math.ceil(value - 1e-6));
  return `${up(left)}/${up(max)}`;
}

/** Vida de un edificio (la de unos cimientos crece al construirlos). */
function buildingLife(
  world: World,
  rules: Rules,
  building: World['buildings'][number],
): StatView[] {
  if (!rules.buildings?.[building.kind]?.hp) return [];
  const max = buildingMaxHp(rules, building, world);
  return [{ label: 'Vida', value: lifeText(max - building.damage, max) }];
}

/** Lo que dispara un edificio (la torre): daño y tipo, alcance y cada cuánto. */
function towerStats(
  catalog: Catalog,
  attack: NonNullable<BuildingType['attack']>,
  arrows: number,
  multiply: number,
): StatView[] {
  const damage = Object.entries(attack.damage)
    .map(([id, amount]) => {
      const name = catalog.combat.damageTypes.find((t) => t.id === id)?.name ?? id;
      return `${decimal.format(amount * multiply)} de ${name.toLowerCase()}`;
    })
    .join(' y ');
  return [
    { label: 'Dispara', value: `${damage} cada ${decimal.format(attack.reload)} s` },
    ...(arrows > 1 ? [{ label: 'Flechas', value: `${arrows} por andanada` }] : []),
    { label: 'Alcance', value: decimal.format(attack.range) },
  ];
}

/**
 * Vida, ataque (daño, tipo, alcance y bonus) y armadura de una unidad, con las
 * mejoras de su dueño: "7 de corte", "×1,5 contra edificio", "corte 25 %,
 * perforación 15 %".
 */
function combatStats(
  world: World,
  rules: Rules,
  catalog: Catalog,
  unit: World['units'][number],
): StatView[] {
  const type = rules.units[unit.kind];
  if (!type?.hp) return [];
  const typeName = (id: string) =>
    (catalog.combat.damageTypes.find((t) => t.id === id)?.name ?? id).toLowerCase();
  const maxHp = unitMaxHp(rules, unit);
  const stats: StatView[] = [{ label: 'Vida', value: lifeText(maxHp - unit.damage, maxHp) }];
  if (unit.kills > 0) stats.push({ label: 'Veteranía', value: veteranText(rules, unit) });
  const shield = shieldMax(world, rules, unit);
  if (shield > 0) {
    stats.push({ label: 'Escudo', value: lifeText(shield - unit.shieldLost, shield) });
  }
  const attack = type.attack;
  if (attack) {
    const multiply = attackMultiplier(world, rules, unit);
    const damage = Object.entries(attack.damage)
      .map(([id, amount]) => `${decimal.format(amount * multiply)} de ${typeName(id)}`)
      .join(' y ');
    stats.push({ label: 'Ataque', value: damage });
    if (attack.range >= 2) {
      const from = attack.minRange === undefined ? '' : `de ${decimal.format(attack.minRange)} a `;
      stats.push({ label: 'Alcance', value: `${from}${decimal.format(attack.range)}` });
    }
    if (attack.buildingsOnly) stats.push({ label: 'Objetivos', value: 'Solo edificios' });
    // Lo que hace ×1,5 o más va en "Fuerte contra"; un bonus menor, aparte.
    const strong = Object.entries(attack.bonus ?? {})
      .filter(([, times]) => times >= STRONG_BONUS)
      .sort((a, b) => b[1] - a[1])
      .map(([id, times]) => `${className(catalog, id)} (×${decimal.format(times)})`);
    if (strong.length > 0) stats.push({ label: 'Fuerte contra', value: andList(strong) });
    const bonus = Object.entries(attack.bonus ?? {})
      .filter(([, times]) => times < STRONG_BONUS)
      .map(([id, times]) => `×${decimal.format(times)} contra ${className(catalog, id)}`);
    if (bonus.length > 0) stats.push({ label: 'Bonus', value: bonus.join(', ') });
    const strike = attack.strike;
    if (strike) {
      const what = [
        strike.multiply ? `×${decimal.format(strike.multiply)}` : '',
        strike.push ? `empuja ${decimal.format(strike.push)} casillas` : '',
        strike.stun ? `aturde ${decimal.format(strike.stun)} s` : '',
      ].filter(Boolean);
      stats.push({ label: 'Especial', value: `cada ${strike.every} golpes: ${andList(what)}` });
    }
    if (attack.splash) {
      const { fraction, radius } = attack.splash;
      stats.push({
        label: 'En área',
        value: `${Math.round(fraction * 100)} % a ${decimal.format(radius)} casillas`,
      });
    }
    if (attack.lifesteal) {
      stats.push({ label: 'Roba vida', value: `${Math.round(attack.lifesteal * 100)} %` });
    }
  }
  if (type.regen)
    stats.push({ label: 'Se cura', value: `${decimal.format(type.regen)} por segundo` });
  if (type.heal) {
    const { amount, reload, range } = type.heal;
    stats.push({
      label: 'Cura',
      value: `${decimal.format(amount)} de vida cada ${decimal.format(reload)} s, a ${decimal.format(range)} casillas`,
    });
  }
  const bonus = armorBonus(world, rules, unit);
  const armor = catalog.combat.damageTypes
    .map((t): [string, number] => [t.id, Math.min(MAX_ARMOR, (type.armor?.[t.id] ?? 0) + bonus)])
    .filter(([, amount]) => amount > 0)
    .map(([id, amount]) => `${typeName(id)} ${Math.round(amount * 100)} %`);
  stats.push({ label: 'Armadura', value: armor.length > 0 ? armor.join(', ') : 'Ninguna' });
  const { weak } = countersOf(catalog, unit.kind);
  if (weak.length > 0) {
    stats.push({ label: 'Débil contra', value: andList(weak.map((id) => className(catalog, id))) });
  }
  const status = unit.effects.map((e) => STATUS_NAMES[e.type]);
  if (status.length > 0) stats.push({ label: 'Estado', value: andList(status) });
  return stats;
}

const STATUS_NAMES: Record<UnitEffect['type'], string> = {
  stun: 'Aturdido',
  slow: 'Lento',
  haste: 'Rápido',
  rage: 'Con furia',
  armorDown: 'Sin armadura',
  flee: 'Huyendo',
  hidden: 'Escondido',
};

const WORK: Record<GatherTask['phase'] | BuildTask['phase'], string> = {
  toNode: 'Va a por',
  gathering: 'Recoge',
  toDrop: 'Lleva a dejar',
  toSite: 'Va a construir',
  building: 'Construye',
};

/** Qué hace y qué lleva encima una unidad que trabaja. */
function workStats(world: World, unit: World['units'][number], catalog: Catalog): StatView[] {
  const name = (id: string) =>
    (catalog.resources.find((r) => r.id === id)?.name ?? id).toLowerCase();
  const stats: StatView[] = [];
  const task = unit.task;
  if (task?.type === 'gather') {
    stats.push({ label: 'Trabajo', value: `${WORK[task.phase]} ${name(task.resource)}` });
  } else if (task?.type === 'build') {
    const kind = world.buildings.find((b) => b.id === task.building)?.kind ?? '';
    stats.push({ label: WORK[task.phase], value: kindName(catalog, kind) });
  } else if (task?.type === 'attack' && task.target !== 0) {
    const target =
      world.units.find((u) => u.id === task.target) ??
      world.buildings.find((b) => b.id === task.target);
    if (target) stats.push({ label: 'Ataca a', value: kindName(catalog, target.kind) });
  } else if (task?.type === 'attack') {
    stats.push({ label: 'Trabajo', value: 'Ataca y mueve' });
  }
  if (unit.carry && unit.carry.amount > 0) {
    stats.push({ label: 'Lleva', value: `${unit.carry.amount} de ${name(unit.carry.resource)}` });
  }
  return stats;
}

/** Órdenes de todos los tipos seleccionados; si dos chocan en la misma tecla, gana el primero. */
function commandSlots(
  units: World['units'],
  catalog: Catalog,
  available: (commandId: string) => boolean,
): (CommandView | null)[] {
  const kinds = Object.keys(catalog.units).filter((kind) => units.some((u) => u.kind === kind));
  const byKey = new Map<CommandKey, CommandView>();
  for (const kind of kinds) {
    for (const id of catalog.units[kind]?.commands ?? []) {
      const command = catalog.commands[id];
      if (!command || byKey.has(command.key)) continue;
      byKey.set(command.key, {
        key: command.key,
        id,
        name: command.name,
        help: command.help,
        enabled: available(id),
      });
    }
  }
  return COMMAND_KEYS.map((key) => byKey.get(key) ?? null);
}
