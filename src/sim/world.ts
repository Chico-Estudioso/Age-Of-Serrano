import { updateAuras } from './auras';
import { useAbility } from './abilities';
import { aiCommands, type Difficulty } from './ai';
import { separateUnits } from './avoidance';
import { orderAttack, orderAttackMove, updateCombat } from './combat';
import { updateFires } from './fires';
import { updateHealing } from './healing';
import { createFog, type FogState, updateFog } from './fog';
import { type MissionState, updateMission } from './mission';
import {
  createScript,
  type ScriptSetup,
  type ScriptState,
  takeScriptCommands,
  updateTriggers,
} from './triggers';
import { updateAnimals } from './animals';
import { updateCompanions } from './companions';
import { orderBuild, orderConstruct, updateConstruction } from './construction';
import {
  cancelTraining,
  queueResearch,
  queueTraining,
  setRally,
  updateProduction,
} from './production';
import { orderGather, orderHunt, updateGathering } from './gathering';
import { trade, updateMarket } from './market';
import { cancelPath, detectStalls, moveUnits, orderMove, planPaths, stopUnit } from './movement';
import { type RngState, seedRng } from './rng';
import type { Rules, TechEffect } from './rules';
import { spawnUnit } from './spawn';
import { updateStatus } from './status';
import { updateTraits } from './traits';
import {
  type BuildingSpawn,
  settlementSpawnsUnder,
  type NodeSpawn,
  placeBuilding,
  placeNode,
} from './structures';
import { clampToMap, type MapState } from './terrain';
import { copyMusicChoice, type MusicChoice, type MusicState, SYNTH_MUSIC } from './music';

export { PATH_BUDGET_PER_TICK } from './movement';
export { spawnUnit } from './spawn';

export type { MapState } from './terrain';
export type { BuildingSpawn, NodeSpawn } from './structures';

export interface Point {
  x: number;
  y: number;
}

export interface Player {
  id: number;
  name: string;
  /** Id del color de equipo (src/data/teams.json). */
  team: string;
  /** Recursos que tiene, por id de recurso (src/data/resources.json). */
  resources: Record<string, number>;
  /** Tecnologías investigadas (ids de src/data/technologies.json), en el orden en que acabaron. */
  techs: string[];
  /** Si lo maneja la IA, con qué dificultad; null si es una persona. */
  ai: Difficulty | null;
  /** Sin IA, sus unidades usan sus habilidades solas (los héroes enemigos de una misión). */
  casts?: boolean;
  /** Tropas y héroes que no puede entrenar en esta partida, aunque sean de su raza. */
  bans?: string[];
  /** Su raza (id de src/data/races.json): entrena las unidades de esa raza. */
  race: string;
  /** Su bando (src/sim/sides.ts): los del mismo bando son aliados. */
  side: number;
  /**
   * Mejoras de las tiendas de guerra de su aldea, que valen como tecnologías ya
   * investigadas (sin ellas, ninguna).
   */
  bonuses?: TechEffect[];
  /** Tropas que entrena cambiadas por un personaje del respeto (tropa → personaje). */
  swaps?: Record<string, string>;
  /**
   * En qué tick de su ciclo piensa la IA: sale de la semilla de la partida (src/sim/ai.ts).
   * Las partidas guardadas antes no lo tienen: piensan según su id, como entonces.
   */
  aiPhase?: number;
}

/**
 * Jugador al crear la partida; sin `resources`, empieza con los de las reglas;
 * sin `techs`, sin nada investigado; sin `race`, con la primera de las reglas;
 * y sin `side`, en su propio bando (su id).
 */
export type PlayerSetup = Omit<Player, 'resources' | 'techs' | 'ai' | 'race' | 'side'> & {
  resources?: Record<string, number>;
  techs?: string[];
  ai?: Difficulty | null;
  race?: string;
  side?: number;
};

export interface Unit {
  id: number;
  owner: number;
  kind: string;
  x: number;
  y: number;
  /** Posición en el tick anterior: el render interpola entre ambas. */
  px: number;
  py: number;
  /** Destino final de la orden de mover; null si está parada. */
  target: Point | null;
  /** Puntos de paso que le quedan hasta `target` (vacío mientras espera su camino). */
  path: Point[];
  /** Ticks seguidos casi sin avanzar (atascada). */
  stall: number;
  /** Caminos recalculados desde la última orden. */
  retries: number;
  /** Trabajo en curso (recoger, construir); null si solo obedece órdenes de mover. */
  task: UnitTask | null;
  /** Lo que lleva encima para dejarlo en un almacén; null si nada. */
  carry: Carry | null;
  /** Animales: comida que dará al cazarlo (el ganado engorda); 0 en el resto. */
  food: number;
  /** Daño recibido: muere cuando llega a su vida. */
  damage: number;
  /** Golpes dados (para el golpe especial cada tantos). */
  hits: number;
  /** Unidades enemigas que ha matado (su veteranía). */
  kills: number;
  /** Velocidad a la que va con su grupo (la del más lento); 0 si va a la suya. */
  pace: number;
  /** Estados que le duran un rato (aturdida, lenta…). */
  effects: UnitEffect[];
  /** Ticks que le faltan a cada habilidad para estar lista (por id); sin clave, lista. */
  cooldowns: Record<string, number>;
  /** Escudo gastado (las razas con escudo); 0 si está entero o no tiene. */
  shieldLost: number;
  /** Tick en que le pegaron por última vez (NEVER_HURT si nunca). */
  hurtAt: number;
}

/** `hurtAt` de una unidad a la que nunca han pegado. */
export const NEVER_HURT = -1_000_000;

/**
 * Estados que le duran un rato a una unidad:
 * - `stun`, aturdida: ni se mueve ni ataca;
 * - `slow`, lenta, y `haste`, con prisa: anda a `amount` de su velocidad;
 * - `rage`, con furia: su golpe se multiplica por `amount`;
 * - `armorDown`, sin armadura: para `amount` menos de cada tipo de daño;
 * - `flee`, huyendo: no ataca;
 * - `hidden`, escondida: ni se mueve ni ataca, y nadie la puede atacar.
 */
export type UnitEffectType = 'stun' | 'slow' | 'haste' | 'rage' | 'armorDown' | 'flee' | 'hidden';

/** Un estado que le dura un rato a una unidad. */
export interface UnitEffect {
  type: UnitEffectType;
  /** Ticks que le quedan. */
  ticks: number;
  /** Cuánto (según el estado); 0 si no hace falta. */
  amount: number;
}

export type UnitTask = GatherTask | BuildTask | AttackTask;

/** Recoger de un nodo y llevarlo al edificio más cercano donde se deja, una y otra vez. */
export interface GatherTask {
  type: 'gather';
  node: number;
  /** Animal al que va a cazar (id de unidad), o 0; al cazarlo, recoge de su carne. */
  animal: number;
  /** Tipo y recurso del nodo, y su centro: si se agota, se busca otro igual cerca. */
  kind: string;
  resource: string;
  x: number;
  y: number;
  /** Yendo al nodo, recogiendo o llevándolo a dejar. */
  phase: 'toNode' | 'gathering' | 'toDrop';
  /** Casilla junto al nodo a la que va (i + j * ancho del mapa), o -1. */
  spot: number;
  /** Edificio al que lo lleva, o 0. */
  dropSite: number;
  /** Parte ya recogida de la siguiente unidad del recurso. */
  progress: number;
  /** Intentos de llegar que no han salido bien. */
  retries: number;
}

/** Construir un edificio (unos cimientos) propio hasta acabarlo. */
export interface BuildTask {
  type: 'build';
  building: number;
  /** Centro del edificio (para mirar hacia él). */
  x: number;
  y: number;
  /** Yendo a los cimientos o construyendo. */
  phase: 'toSite' | 'building';
  /** Casilla junto al edificio a la que va (i + j * ancho del mapa), o -1. */
  spot: number;
  /** Intentos de llegar que no han salido bien. */
  retries: number;
}

/**
 * Atacar a una unidad o un edificio enemigo hasta acabar con él. Atacando y
 * moviendo (`resume`), primero marcha hacia el punto y ataca a lo que vea por
 * el camino; al acabar con ello, sigue hacia el punto.
 */
export interface AttackTask {
  type: 'attack';
  /** Unidad o edificio al que ataca (id), o 0 mientras marcha sin objetivo. */
  target: number;
  /** Dónde está el objetivo (su centro), para mirar hacia él. */
  x: number;
  y: number;
  /** Marchando (atacar y mover, sin objetivo), yendo hacia el objetivo o golpeándolo. */
  phase: 'marching' | 'toTarget' | 'attacking';
  /** Ticks que faltan para el siguiente golpe. */
  cooldown: number;
  /** Casilla junto al edificio al que va (i + j * ancho del mapa), o -1. */
  spot: number;
  /** Intentos de alcanzar al objetivo que no han salido bien. */
  retries: number;
  /** Atacar y mover: adónde sigue al acabar con lo que encuentre; null en un ataque normal. */
  resume: Point | null;
}

export interface Carry {
  resource: string;
  amount: number;
}

/** Edificio de un jugador. Ocupa casillas enteras desde (x, y). */
export interface Building {
  id: number;
  owner: number;
  kind: string;
  /** Casilla de la esquina superior (la de menor x e y). */
  x: number;
  y: number;
  /**
   * Lo que va a entrenar o investigar, en orden (ids de unidad o de tecnología);
   * lo primero es lo que está en marcha.
   */
  queue: string[];
  /** Segundos que lleva con lo primero de la cola. */
  progress: number;
  /** false mientras son cimientos: no da población, no entrena y no se deja nada en él. */
  built: boolean;
  /** Trabajo de construcción hecho, en ticks de un aldeano (acaba en buildTime segundos). */
  work: number;
  /** Adónde van las unidades que entrena, o null (se quedan en la puerta). */
  rally: RallyPoint | null;
  /** Daño recibido: se destruye cuando llega a su vida (menos si son cimientos). */
  damage: number;
  /** El que dispara (la torre), mientras tiene a alguien a tiro; si no, null. */
  shot: BuildingShot | null;
  /** La raza de la que entrena, si no es la de su dueño (una aldea aliada que se maneja). */
  race?: string;
  /**
   * La raza de quien lo levantó, si no es la de su dueño (uno tomado): solo cambia el
   * dibujo. Ver `buildingLook`.
   */
  look?: string;
}

/** A quién dispara un edificio y cuánto le falta para el siguiente disparo. */
export interface BuildingShot {
  /** Id de la unidad a la que dispara. */
  target: number;
  /** Dónde está (casillas), para dibujar la flecha. */
  x: number;
  y: number;
  /** Ticks hasta el siguiente disparo. */
  cooldown: number;
  /**
   * Adónde fueron las demás flechas de la última andanada (los que tiran varias,
   * como la fortaleza), para dibujarlas; sin él, solo una.
   */
  volley?: { x: number; y: number }[];
}

/** Punto de reunión: un sitio del mapa y, si se marcó sobre un recurso, su nodo (si no, 0). */
export interface RallyPoint {
  x: number;
  y: number;
  node: number;
}

/** Nodo de recurso (árbol, mina, arbusto…). Ocupa casillas enteras desde (x, y). */
export interface ResourceNode {
  id: number;
  kind: string;
  /** Casilla de la esquina superior (la de menor x e y). */
  x: number;
  y: number;
  /** Lo que le queda. */
  amount: number;
}

/** Un fuego en el suelo: quema a los enemigos de `owner` que estén encima. */
export interface GroundFire {
  x: number;
  y: number;
  owner: number;
  radius: number;
  /** Daño por segundo. */
  damage: number;
  /** Ticks que le quedan. */
  ticks: number;
}

export interface World {
  tick: number;
  rng: RngState;
  map: MapState;
  players: Player[];
  units: Unit[];
  buildings: Building[];
  nodes: ResourceNode[];
  /** Cambia cada vez que se pone o se quita un edificio o nodo (las rejillas de navegación dependen de ellos). */
  obstacleRevision: number;
  /** Siguiente id libre, común a unidades, edificios y nodos. */
  nextId: number;
  /** Niebla de guerra; null si el mapa la tiene desactivada. */
  fog: FogState | null;
  /** Peticiones de camino pendientes, por orden de llegada. */
  pathQueue: PathRequest[];
  /** Objetivos de la misión y los ya cumplidos; null en una partida libre (gana quien conquista). */
  mission: MissionState | null;
  /** Triggers del mapa, sus variables y lo que llevan hecho; null si el mapa no tiene. */
  script: ScriptState | null;
  /** Qué música suena: la del mapa o la que ha puesto un trigger. */
  music: MusicState;
  /** Fuegos que arden en el suelo (los deja el Portador de brasas). */
  fires: GroundFire[];
  /**
   * Precios del mercado que se han movido, por id de recurso (los que no están
   * siguen en el de partida). Son los mismos para todos los jugadores.
   */
  market: Record<string, number>;
}

/**
 * Petición de camino de un grupo: se busca un único camino de la primera unidad
 * (la guía) al punto común, y las demás lo aprovechan.
 */
export interface PathRequest {
  units: number[];
  /** Punto común del grupo (centro de la formación). */
  x: number;
  y: number;
  /** Ya tiene repartidos los huecos de la formación. */
  formed: boolean;
}

/**
 * Órdenes del jugador (o de la IA). Con varias unidades, `move` las lleva en
 * formación alrededor del punto.
 */
export type Command =
  | { type: 'move'; player: number; units: number[]; x: number; y: number }
  | { type: 'stop'; player: number; units: number[] }
  | { type: 'gather'; player: number; units: number[]; node: number }
  | { type: 'hunt'; player: number; units: number[]; animal: number }
  | { type: 'train'; player: number; building: number; unit: string }
  /** Investigar una tecnología en un edificio propio (va a su cola, como las unidades). */
  | { type: 'research'; player: number; building: number; tech: string }
  /** Comprar (o vender, con `sell`) un lote de un recurso en un mercado propio. */
  | { type: 'trade'; player: number; building: number; resource: string; sell: boolean }
  /** Quitar algo de la cola (unidad o tecnología) y devolver lo que costó. */
  | { type: 'cancelTrain'; player: number; building: number; index: number }
  /** Poner los cimientos de un edificio (casilla de su esquina superior) y construirlo. */
  | { type: 'build'; player: number; units: number[]; kind: string; x: number; y: number }
  /** Ayudar a construir unos cimientos propios. */
  | { type: 'construct'; player: number; units: number[]; building: number }
  /** Punto de reunión de un edificio que entrena (`node`: recurso marcado, o 0). */
  | { type: 'rally'; player: number; building: number; x: number; y: number; node: number }
  /** Atacar a una unidad o un edificio enemigo (`target`: su id). */
  | { type: 'attack'; player: number; units: number[]; target: number }
  /** Ir a un punto atacando a los enemigos que se encuentren por el camino. */
  | { type: 'attackMove'; player: number; units: number[]; x: number; y: number }
  /**
   * Usar una habilidad de una unidad: sobre una unidad o un edificio (`target`, su
   * id) o en un punto (`x`, `y`), según lo que pida.
   */
  | {
      type: 'ability';
      player: number;
      unit: number;
      ability: string;
      target?: number;
      x?: number;
      y?: number;
    };

export interface UnitSpawn {
  owner: number;
  kind: string;
  x: number;
  y: number;
}

export interface WorldOptions {
  seed: number;
  map: MapState;
  players: PlayerSetup[];
  units?: UnitSpawn[];
  buildings?: BuildingSpawn[];
  nodes?: NodeSpawn[];
  /** Niebla de guerra (activada por defecto). */
  fog?: boolean;
  /** La misión que se juega (sus objetivos); sin ella, se gana conquistando. */
  mission?: Omit<MissionState, 'done'> | null;
  /** Los triggers del mapa y sus variables. */
  script?: ScriptSetup | null;
  /** La música del mapa (por defecto, la del juego). */
  music?: MusicChoice;
}

/**
 * La fase en que piensa la IA de un jugador (0 a 9999), mezclando la semilla y
 * su id, sin gastar del azar de la partida. Con una fase fija por id, las
 * partidas IA contra IA eran casi la misma con cualquier semilla y un detalle
 * de orden decidía quién ganaba; así cada semilla es una partida distinta.
 */
export function aiPhaseFor(seed: number, player: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(player + 1, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) % 10000;
}

export function createWorld(options: WorldOptions, rules: Rules): World {
  const world: World = {
    tick: 0,
    rng: seedRng(options.seed),
    map: { ...options.map, terrain: [...options.map.terrain], heights: [...options.map.heights] },
    players: options.players.map((p) => ({
      ...p,
      resources: { ...(p.resources ?? rules.economy?.startingResources ?? {}) },
      techs: [...(p.techs ?? [])],
      ai: p.ai ?? null,
      race: p.race ?? rules.races?.[0]?.id ?? '',
      side: p.side ?? p.id,
      aiPhase: p.aiPhase ?? aiPhaseFor(options.seed, p.id),
    })),
    units: [],
    buildings: [],
    nodes: [],
    obstacleRevision: 0,
    nextId: 1,
    fog: null,
    pathQueue: [],
    mission: options.mission
      ? {
          player: options.mission.player,
          objectives: options.mission.objectives.map((o) => ({ ...o })),
          defeat: options.mission.defeat.map((d) => ({ ...d })),
          regions: options.mission.regions.map((r) => ({ ...r })),
          done: [],
        }
      : null,
    script: options.script ? createScript(options.script) : null,
    music: { choice: copyMusicChoice(options.music ?? SYNTH_MUSIC), fade: 0, tick: 0 },
    fires: [],
    market: {},
  };
  if (options.fog !== false) world.fog = createFog(world);
  // Primero lo que ocupa casillas: las unidades no pueden empezar encima.
  const owners = new Int32Array(world.map.width * world.map.height);
  for (const spawn of options.buildings ?? []) placeBuilding(world, rules, spawn, owners);
  // Un asentamiento con un centro urbano (u otro edificio) encima ya está ocupado.
  const occupied = settlementSpawnsUnder(rules, options.buildings ?? []);
  for (const spawn of options.nodes ?? []) {
    if (!occupied(spawn)) placeNode(world, rules, spawn, owners);
  }
  for (const spawn of options.units ?? []) spawnUnit(world, rules, spawn);
  updateFog(world, rules);
  return world;
}

/** Avanza la simulación un tick (1 / SIM_TICKS_PER_SECOND segundos). */
export function step(world: World, rules: Rules, commands: readonly Command[] = []): void {
  // Los jugadores de la IA mandan como los demás, en el mismo tick.
  const ai = world.players.some((p) => p.ai || p.casts) ? aiCommands(world, rules) : [];
  // Y lo que mandaron los triggers en el tick anterior.
  const scripted = takeScriptCommands(world);
  const all = ai.length > 0 || scripted.length > 0 ? [...commands, ...ai, ...scripted] : commands;
  if (all.length > 0) applyCommands(world, rules, all);
  for (const unit of world.units) {
    unit.px = unit.x;
    unit.py = unit.y;
  }
  planPaths(world, rules);
  moveUnits(world, rules);
  separateUnits(world, rules);
  detectStalls(world, rules);
  updateCombat(world, rules);
  updateFires(world, rules);
  updateHealing(world, rules);
  updateStatus(world, rules);
  updateAuras(world, rules);
  updateTraits(world, rules);
  updateCompanions(world, rules);
  updateAnimals(world, rules);
  updateGathering(world, rules);
  updateConstruction(world, rules);
  updateProduction(world, rules);
  updateMarket(world, rules);
  updateMission(world, rules);
  updateTriggers(world, rules);
  updateFog(world, rules);
  world.tick++;
}

function applyCommands(world: World, rules: Rules, commands: readonly Command[]): void {
  const byId = new Map(world.units.map((u) => [u.id, u]));
  for (const command of commands) {
    if (command.type === 'train') {
      queueTraining(world, rules, command.player, command.building, command.unit);
      continue;
    }
    if (command.type === 'research') {
      queueResearch(world, rules, command.player, command.building, command.tech);
      continue;
    }
    if (command.type === 'trade') {
      trade(world, rules, command.player, command.building, command.resource, command.sell);
      continue;
    }
    if (command.type === 'cancelTrain') {
      cancelTraining(world, rules, command.player, command.building, command.index);
      continue;
    }
    if (command.type === 'rally') {
      setRally(world, rules, command.player, command.building, command);
      continue;
    }
    if (command.type === 'ability') {
      useAbility(world, rules, command);
      continue;
    }
    const units: Unit[] = [];
    for (const id of command.units) {
      const unit = byId.get(id);
      // Solo se obedecen órdenes del dueño de la unidad.
      if (!unit || unit.owner !== command.player || units.includes(unit)) continue;
      units.push(unit);
    }
    if (command.type === 'gather') {
      orderGather(world, rules, units, command.node);
      continue;
    }
    if (command.type === 'hunt') {
      orderHunt(world, rules, units, command.animal);
      continue;
    }
    if (command.type === 'build') {
      orderBuild(world, rules, command.player, units, command.kind, command.x, command.y);
      continue;
    }
    if (command.type === 'construct') {
      orderConstruct(world, rules, units, command.building);
      continue;
    }
    if (command.type === 'attack') {
      orderAttack(world, rules, command.player, units, command.target);
      continue;
    }
    if (command.type === 'attackMove') {
      const target = {
        x: clampToMap(command.x, world.map.width),
        y: clampToMap(command.y, world.map.height),
      };
      orderAttackMove(world, rules, units, target);
      continue;
    }
    // Mover o parar deja el trabajo que tuviera (lo que lleva encima no se pierde).
    for (const unit of units) unit.task = null;
    if (command.type === 'move') {
      const target = {
        x: clampToMap(command.x, world.map.width),
        y: clampToMap(command.y, world.map.height),
      };
      orderMove(world, rules, units, target, true);
    } else {
      for (const unit of units) {
        cancelPath(world, unit);
        stopUnit(unit);
      }
    }
  }
}
