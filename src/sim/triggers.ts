import type { Cinematic } from './cinematics';
import { SIM_TICKS_PER_SECOND } from './constants';
import type { Region } from './mission';
import { copyMusicChoice, type MusicChoice } from './music';
import { cancelPath, stopUnit } from './movement';
import { navGrid, passableTile } from './nav';
import { type Outcome, outcomeFor } from './outcome';
import { cancelTraining } from './production';
import type { Rules } from './rules';
import { spawnUnit } from './spawn';
import {
  buildingFootprint,
  buildingLook,
  footprintCenter,
  nodeFootprint,
  occupancy,
  placeBuilding,
  placementOf,
  placementProblem,
  removeNode,
} from './structures';
import { isPassable } from './terrain';
import { removeDestroyed, unitMaxHp } from './combat';
import type { Command, World } from './world';

/** Cómo se compara un número (una variable, cuántos hay, un recurso). */
export type CompareOp = '<' | '<=' | '=' | '>=' | '>';

/** Cuándo salta un trigger. */
export type TriggerEvent =
  /** Al empezar la partida. */
  | { type: 'start' }
  /** Al llegar a ese segundo de juego (con `repeat`, cada tantos segundos). */
  | { type: 'time'; seconds: number; repeat: boolean }
  /** Al entrar en la región una unidad del jugador (de un tipo, o cualquiera) que no había. */
  | { type: 'enterRegion'; region: string; player: number; kind: string | null }
  /** Al morir una unidad del jugador (0: un animal de la naturaleza). */
  | { type: 'unitDies'; player: number; kind: string | null }
  /** Al acabar de construir el jugador un edificio. */
  | { type: 'buildingBuilt'; player: number; kind: string | null }
  /** Al llegar el jugador a tener tanto de un recurso. */
  | { type: 'resource'; player: number; resource: string; amount: number }
  /** Al pasar a cumplirse una comparación de una variable. */
  | { type: 'variable'; name: string; op: CompareOp; value: number }
  /**
   * Al acabar la partida para quien juega, con victoria o con derrota. Se mira
   * después de los demás triggers del tick, para ver también el final que
   * decidan ellos.
   */
  | { type: 'missionEnd'; result: Outcome };

/** Lo que tiene que cumplirse, además del evento, para que haga algo. */
export type TriggerCondition =
  | { type: 'variable'; name: string; op: CompareOp; value: number }
  /** Cuántas unidades (o, con tipo, unidades o edificios de ese tipo) tiene, en una región o en todo el mapa. */
  | {
      type: 'count';
      player: number;
      kind: string | null;
      region: string | null;
      op: CompareOp;
      value: number;
    }
  | { type: 'resource'; player: number; resource: string; op: CompareOp; value: number };

/** Lo que hace un trigger, en orden. */
export type TriggerAction =
  /** Unidades nuevas de un jugador en una región. */
  | { type: 'spawn'; player: number; kind: string; count: number; region: string }
  /** Mandar sus unidades (de un tipo y de una región, o todas) a otra región, atacando o no. */
  | {
      type: 'order';
      player: number;
      kind: string | null;
      from: string | null;
      to: string;
      attack: boolean;
    }
  /** Enseñar un objetivo escondido de la misión (desde entonces cuenta). */
  | { type: 'showObjective'; objective: string }
  /** Un aviso en pantalla (hasta que lleguen los diálogos). */
  | { type: 'message'; text: string }
  | { type: 'setVariable'; name: string; op: 'set' | 'add'; value: number }
  /** Activar o desactivar otro trigger (o el mismo). */
  | { type: 'enableTrigger'; trigger: string; enabled: boolean }
  /** Acabar la partida: gana o pierde quien juega. */
  | { type: 'victory' }
  | { type: 'defeat' }
  /** Lanzar un diálogo del mapa (sale en pantalla sin parar la partida). */
  | { type: 'dialog'; dialog: string }
  /** Lanzar una cinemática del mapa (la partida se para mientras dura). */
  | { type: 'cinematic'; cinematic: string }
  /** Cambiar la música de la partida, pasando de la de antes a esta en `fade` segundos. */
  | { type: 'music'; music: MusicChoice; fade: number }
  /**
   * Cambiar de bando: las unidades de un jugador (de un tipo y de una región, o
   * todas) pasan a otro, con sus mascotas; con `buildings`, también sus edificios.
   */
  | {
      type: 'changeOwner';
      player: number;
      kind: string | null;
      region: string | null;
      to: number;
      buildings: boolean;
    }
  /**
   * Transformar las unidades de un tipo de un jugador (de una región, o todas) en
   * otro: siguen siendo las mismas y en su sitio, pero con toda la vida y sin lo
   * que estuvieran haciendo.
   */
  | { type: 'transform'; player: number; kind: string; region: string | null; to: string }
  /**
   * Cambiar el terreno de una región: sus casillas de `from` (o todas, si es null)
   * pasan a ser de `terrain` (letra del terreno). Las unidades que se quedan sin
   * suelo caen (las de tierra en agua profunda, los barcos en tierra).
   */
  | { type: 'terrain'; region: string; terrain: string; from: string | null }
  /**
   * Poner un edificio acabado de un jugador en una región, lo más cerca de su
   * centro que quepa sin pisar a nadie; si no cabe, nada.
   */
  | { type: 'building'; player: number; kind: string; region: string }
  /** Quemar el bosque de una región: sus árboles (lo que da madera) desaparecen y se puede pasar. */
  | { type: 'burn'; region: string }
  /** Dar recursos a un jugador, o quitárselos con una cantidad negativa (sin bajar de 0). */
  | { type: 'resources'; player: number; resource: string; amount: number };

/** Un trigger tal como va en el mapa. */
export interface Trigger {
  id: string;
  name: string;
  /** Activo al empezar. */
  enabled: boolean;
  /** Solo una vez: al saltar se desactiva. */
  once: boolean;
  event: TriggerEvent;
  conditions: TriggerCondition[];
  actions: TriggerAction[];
}

/** Retrato de quien habla: el de un tipo de unidad con un color, o una imagen. */
export type ScriptPortrait = { unit: string; team: string } | { image: string } | null;

/** Personaje propio del mapa (los del juego están en src/data/characters.json). */
export interface ScriptCharacter {
  id: string;
  name: string;
  portrait: ScriptPortrait;
}

/** Un diálogo del mapa: quién dice qué y su audio (nombre estable), si lo tiene. */
export interface ScriptDialog {
  id: string;
  name: string;
  lines: { character: string; text: string; audio: string | null }[];
}

/** Lo que ha pasado en el tick que interesa a los triggers; se vacía al acabarlo. */
export type ScriptEvent =
  { type: 'death'; owner: number; kind: string } | { type: 'built'; owner: number; kind: string };

/** Los triggers de la partida y lo que llevan hecho. */
export interface ScriptState {
  /** El jugador que juega (el que gana o pierde con las acciones de fin). */
  player: number;
  triggers: (Trigger & {
    /** En los eventos que saltan al pasar a cumplirse algo: si se cumplía en el tick anterior. */
    was: boolean;
  })[];
  variables: Record<string, number>;
  regions: Region[];
  /** Avisos de las acciones de mensaje, en orden (la interfaz enseña los nuevos). */
  messages: { tick: number; text: string }[];
  /** Personajes y diálogos del mapa (los dibuja la interfaz). */
  characters: ScriptCharacter[];
  dialogs: ScriptDialog[];
  /** Diálogos lanzados, en orden (la interfaz enseña los nuevos). */
  said: { tick: number; dialog: string }[];
  /** Cinemáticas del mapa (las reproduce la interfaz). */
  cinematics: Cinematic[];
  /** Cinemáticas lanzadas, en orden (la interfaz reproduce las nuevas). */
  played: { tick: number; cinematic: string }[];
  /** Fin de la partida que ha decidido un trigger, o null. */
  result: Outcome | null;
  /** Órdenes de los triggers: se dan al empezar el tick siguiente, como las del jugador. */
  commands: Command[];
  /** Muertes y edificios acabados de este tick. */
  events: ScriptEvent[];
}

/** Lo que trae el mapa para los triggers. */
export type ScriptSetup = Pick<
  ScriptState,
  'player' | 'variables' | 'regions' | 'characters' | 'dialogs' | 'cinematics'
> & {
  triggers: Trigger[];
};

/** Lo máximo que puede crear una acción de una vez. */
export const MAX_SPAWN = 50;

export function createScript(setup: ScriptSetup): ScriptState {
  return {
    player: setup.player,
    triggers: setup.triggers.map((t) => ({ ...structuredCopy(t), was: false })),
    variables: { ...setup.variables },
    regions: setup.regions.map((r) => ({ ...r })),
    messages: [],
    characters: setup.characters.map((c) => ({ ...c, portrait: c.portrait && { ...c.portrait } })),
    dialogs: setup.dialogs.map((d) => ({ ...d, lines: d.lines.map((l) => ({ ...l })) })),
    said: [],
    cinematics: setup.cinematics.map(copyCinematic),
    played: [],
    result: null,
    commands: [],
    events: [],
  };
}

/** Apunta algo que ha pasado en el tick (si hay triggers que lo puedan querer). */
export function noteEvent(world: World, event: ScriptEvent): void {
  world.script?.events.push(event);
}

/** Las órdenes que dejaron los triggers en el tick anterior (y las quita). */
export function takeScriptCommands(world: World): Command[] {
  const script = world.script;
  if (!script || script.commands.length === 0) return [];
  const commands = script.commands;
  script.commands = [];
  return commands;
}

/**
 * Mira los triggers (cada tick, al final): los que saltan con lo que ha pasado
 * y cumplen sus condiciones hacen sus acciones, en el orden del mapa.
 */
export function updateTriggers(world: World, rules: Rules): void {
  const script = world.script;
  if (!script) return;
  // Lo que pase por las acciones de ahora (los que caen de un puente) se mira en el tick siguiente.
  const seen = script.events.length;
  // Los de fin de la partida, al final: así ven el final que decidan los demás en este tick.
  const last = (t: Trigger) => t.event.type === 'missionEnd';
  for (const pass of [false, true]) {
    for (const trigger of script.triggers) {
      if (last(trigger) !== pass) continue;
      // El evento se mira aunque esté desactivado: al activarlo, no salta por lo que ya había.
      const fires = eventFires(world, rules, script, trigger);
      if (!fires || !trigger.enabled) continue;
      if (!trigger.conditions.every((c) => holds(world, rules, script, c))) continue;
      if (trigger.once) trigger.enabled = false;
      for (const action of trigger.actions) run(world, rules, script, action);
    }
  }
  script.events = script.events.slice(seen);
}

function eventFires(
  world: World,
  rules: Rules,
  script: ScriptState,
  trigger: ScriptState['triggers'][number],
): boolean {
  const e = trigger.event;
  switch (e.type) {
    case 'start':
      return world.tick === 0;
    case 'time': {
      const at = Math.max(1, Math.round(e.seconds * SIM_TICKS_PER_SECOND));
      return e.repeat ? world.tick > 0 && world.tick % at === 0 : world.tick === at;
    }
    case 'unitDies':
      return script.events.some(
        (ev) =>
          ev.type === 'death' && ev.owner === e.player && (e.kind === null || ev.kind === e.kind),
      );
    case 'buildingBuilt':
      return script.events.some(
        (ev) =>
          ev.type === 'built' && ev.owner === e.player && (e.kind === null || ev.kind === e.kind),
      );
    case 'enterRegion':
    case 'resource':
    case 'variable':
    case 'missionEnd': {
      // Saltan al pasar a cumplirse; lo que ya se cumple al empezar no cuenta.
      const now =
        e.type === 'missionEnd'
          ? outcomeFor(world, rules, script.player) === e.result
          : levelHolds(world, script, e);
      const rising = now && !trigger.was && world.tick > 0;
      trigger.was = now;
      return rising;
    }
  }
}

function levelHolds(
  world: World,
  script: ScriptState,
  e: Extract<TriggerEvent, { type: 'enterRegion' | 'resource' | 'variable' }>,
): boolean {
  if (e.type === 'enterRegion') {
    const region = script.regions.find((r) => r.id === e.region);
    return Boolean(
      region &&
      world.units.some(
        (u) =>
          u.owner === e.player &&
          (e.kind === null || u.kind === e.kind) &&
          inRegion(region, u.x, u.y),
      ),
    );
  }
  if (e.type === 'resource') return resourceOf(world, e.player, e.resource) >= e.amount;
  return compare(script.variables[e.name] ?? 0, e.op, e.value);
}

function holds(world: World, rules: Rules, script: ScriptState, c: TriggerCondition): boolean {
  switch (c.type) {
    case 'variable':
      return compare(script.variables[c.name] ?? 0, c.op, c.value);
    case 'resource':
      return compare(resourceOf(world, c.player, c.resource), c.op, c.value);
    case 'count':
      return compare(countOf(world, rules, script, c), c.op, c.value);
  }
}

/** Unidades del jugador (o, con tipo, unidades y edificios de ese tipo), en la región o en todo el mapa. */
function countOf(
  world: World,
  rules: Rules,
  script: ScriptState,
  c: Extract<TriggerCondition, { type: 'count' }>,
): number {
  const region = c.region === null ? null : script.regions.find((r) => r.id === c.region);
  if (c.region !== null && !region) return 0;
  const inside = (x: number, y: number) => !region || inRegion(region, x, y);
  let n = 0;
  for (const u of world.units) {
    if (u.owner === c.player && (c.kind === null || u.kind === c.kind) && inside(u.x, u.y)) n++;
  }
  if (c.kind !== null) {
    for (const b of world.buildings) {
      if (b.owner !== c.player || b.kind !== c.kind) continue;
      const center = footprintCenter(buildingFootprint(rules, b));
      if (inside(center.x, center.y)) n++;
    }
  }
  return n;
}

function run(world: World, rules: Rules, script: ScriptState, a: TriggerAction): void {
  switch (a.type) {
    case 'spawn':
      spawnIn(world, rules, script, a);
      return;
    case 'order': {
      const to = script.regions.find((r) => r.id === a.to);
      const from = a.from === null ? null : script.regions.find((r) => r.id === a.from);
      if (!to || (a.from !== null && !from)) return;
      const units = world.units
        .filter(
          (u) =>
            u.owner === a.player &&
            (a.kind === null || u.kind === a.kind) &&
            (!from || inRegion(from, u.x, u.y)),
        )
        .map((u) => u.id);
      if (units.length === 0) return;
      const x = to.x + to.width / 2;
      const y = to.y + to.height / 2;
      script.commands.push(
        a.attack
          ? { type: 'attackMove', player: a.player, units, x, y }
          : { type: 'move', player: a.player, units, x, y },
      );
      return;
    }
    case 'showObjective': {
      const objective = world.mission?.objectives.find((o) => o.id === a.objective);
      if (objective) objective.hidden = false;
      return;
    }
    case 'message':
      script.messages.push({ tick: world.tick, text: a.text });
      return;
    case 'setVariable': {
      const old = script.variables[a.name] ?? 0;
      script.variables[a.name] = a.op === 'add' ? old + a.value : a.value;
      return;
    }
    case 'enableTrigger': {
      const target = script.triggers.find((t) => t.id === a.trigger);
      if (target) target.enabled = a.enabled;
      return;
    }
    case 'victory':
      script.result ??= 'victoria';
      return;
    case 'defeat':
      script.result ??= 'derrota';
      return;
    case 'dialog':
      if (script.dialogs.some((d) => d.id === a.dialog)) {
        script.said.push({ tick: world.tick, dialog: a.dialog });
      }
      return;
    case 'cinematic':
      if (script.cinematics.some((c) => c.id === a.cinematic)) {
        script.played.push({ tick: world.tick, cinematic: a.cinematic });
      }
      return;
    case 'changeOwner':
      changeOwner(world, rules, script, a);
      return;
    case 'transform':
      transform(world, rules, script, a);
      return;
    case 'terrain':
      changeTerrain(world, rules, script, a);
      return;
    case 'building':
      placeIn(world, rules, script, a);
      return;
    case 'burn':
      burn(world, rules, script, a.region);
      return;
    case 'resources': {
      const player = world.players.find((p) => p.id === a.player);
      if (!player) return;
      const now = player.resources[a.resource] ?? 0;
      player.resources[a.resource] = Math.max(0, now + a.amount);
      return;
    }
    case 'music':
      world.music = { choice: copyMusicChoice(a.music), fade: a.fade, tick: world.tick };
      return;
  }
}

/**
 * Pasa al otro bando lo que diga la acción. Las unidades dejan lo que hacían;
 * los edificios devuelven a su dueño de antes lo que tenían en la cola.
 */
function changeOwner(
  world: World,
  rules: Rules,
  script: ScriptState,
  a: Extract<TriggerAction, { type: 'changeOwner' }>,
): void {
  if (a.to === a.player || !world.players.some((p) => p.id === a.to)) return;
  const region = a.region === null ? null : script.regions.find((r) => r.id === a.region);
  if (a.region !== null && !region) return;
  const inside = (x: number, y: number) => !region || inRegion(region, x, y);
  const units = world.units.filter(
    (u) => u.owner === a.player && (a.kind === null || u.kind === a.kind) && inside(u.x, u.y),
  );
  // Las mascotas se van con su héroe.
  const heroes = new Set(units.map((u) => u.kind));
  for (const u of world.units) {
    const follows = rules.units[u.kind]?.follows;
    if (u.owner === a.player && follows && heroes.has(follows) && !units.includes(u)) units.push(u);
  }
  for (const unit of units) {
    unit.owner = a.to;
    unit.task = null;
    cancelPath(world, unit);
    stopUnit(unit);
  }
  if (!a.buildings) return;
  for (const b of world.buildings) {
    if (b.owner !== a.player || (a.kind !== null && b.kind !== a.kind)) continue;
    const center = footprintCenter(buildingFootprint(rules, b));
    if (!inside(center.x, center.y)) continue;
    for (let k = b.queue.length - 1; k >= 0; k--) cancelTraining(world, rules, b.owner, b.id, k);
    // Sigue siendo como lo levantaron, aunque su dueño sea de otra raza.
    const look = buildingLook(world, b);
    b.owner = a.to;
    if (buildingLook(world, b) !== look) b.look = look;
    b.rally = null;
    // Las puertas dejan pasar a su dueño: ahora, al nuevo.
    if (rules.buildings?.[b.kind]?.gate) world.obstacleRevision++;
  }
}

/** Cambia el tipo de las unidades que diga la acción: enteras, paradas y sin efectos ni esperas. */
function transform(
  world: World,
  rules: Rules,
  script: ScriptState,
  a: Extract<TriggerAction, { type: 'transform' }>,
): void {
  if (!rules.units[a.to]) return;
  const region = a.region === null ? null : script.regions.find((r) => r.id === a.region);
  if (a.region !== null && !region) return;
  for (const unit of world.units) {
    if (unit.owner !== a.player || unit.kind !== a.kind) continue;
    if (region && !inRegion(region, unit.x, unit.y)) continue;
    unit.kind = a.to;
    unit.damage = 0;
    unit.shieldLost = 0;
    unit.effects = [];
    unit.cooldowns = {};
    unit.task = null;
    cancelPath(world, unit);
    stopUnit(unit);
  }
}

/**
 * Pone las unidades en la región, una por casilla donde puedan estar, de la del
 * centro hacia fuera; si no caben, vuelve a empezar por el centro.
 */
function spawnIn(
  world: World,
  rules: Rules,
  script: ScriptState,
  a: Extract<TriggerAction, { type: 'spawn' }>,
): void {
  const region = script.regions.find((r) => r.id === a.region);
  const type = rules.units[a.kind];
  if (!region || !type) return;
  if (a.player !== 0 && !world.players.some((p) => p.id === a.player)) return;
  const grid = navGrid(world, rules, type.domain, a.player);
  const cx = region.x + region.width / 2 - 0.5;
  const cy = region.y + region.height / 2 - 0.5;
  const tiles: [number, number][] = [];
  for (let j = region.y; j < region.y + region.height; j++) {
    for (let i = region.x; i < region.x + region.width; i++) {
      if (passableTile(grid, i, j)) tiles.push([i, j]);
    }
  }
  if (tiles.length === 0) return;
  const far = ([i, j]: [number, number]) => (i - cx) * (i - cx) + (j - cy) * (j - cy);
  tiles.sort((a, b) => far(a) - far(b) || a[1] - b[1] || a[0] - b[0]);
  const count = Math.min(MAX_SPAWN, Math.max(0, Math.floor(a.count)));
  for (let k = 0; k < count; k++) {
    const [i, j] = tiles[k % tiles.length]!;
    spawnUnit(world, rules, { owner: a.player, kind: a.kind, x: i + 0.5, y: j + 0.5 });
  }
}

/** Cambia el terreno de la región; quien se queda sin suelo, cae. */
function changeTerrain(
  world: World,
  rules: Rules,
  script: ScriptState,
  a: Extract<TriggerAction, { type: 'terrain' }>,
): void {
  const region = script.regions.find((r) => r.id === a.region);
  if (!region || !rules.terrains[a.terrain]) return;
  const map = world.map;
  const i0 = Math.max(0, region.x);
  const i1 = Math.min(map.width, region.x + region.width);
  let changed = false;
  for (let j = Math.max(0, region.y); j < Math.min(map.height, region.y + region.height); j++) {
    const row = map.terrain[j]!;
    let next = '';
    for (let i = 0; i < row.length; i++) {
      const c = row[i]!;
      next += i >= i0 && i < i1 && (a.from === null || c === a.from) ? a.terrain : c;
    }
    if (next !== row) {
      map.terrain[j] = next;
      changed = true;
    }
  }
  if (!changed) return;
  let fell = false;
  for (const unit of world.units) {
    if (!inRegion(region, unit.x, unit.y)) continue;
    const domain = rules.units[unit.kind]?.domain ?? 'land';
    if (isPassable(map, rules, domain, unit.x, unit.y)) continue;
    const hp = unitMaxHp(rules, unit);
    if (hp > 0) {
      unit.damage = hp;
      fell = true;
    }
  }
  // Mueren ya (como en un combate): cuentan para "al morir una unidad".
  if (fell) removeDestroyed(world, rules);
}

/** Quita los árboles (los nodos que dan madera) cuyo centro está en la región. */
function burn(world: World, rules: Rules, script: ScriptState, id: string): void {
  const region = script.regions.find((r) => r.id === id);
  if (!region) return;
  const trees = world.nodes.filter((n) => {
    if (rules.nodes?.[n.kind]?.resource !== 'madera') return false;
    const center = footprintCenter(nodeFootprint(rules, n));
    return inRegion(region, center.x, center.y);
  });
  for (const tree of trees) removeNode(world, tree.id);
}

/** Pone el edificio en la región, lo más cerca de su centro, sin pisar unidades. */
function placeIn(
  world: World,
  rules: Rules,
  script: ScriptState,
  a: Extract<TriggerAction, { type: 'building' }>,
): void {
  const region = script.regions.find((r) => r.id === a.region);
  const type = rules.buildings?.[a.kind];
  if (!region || !type || !world.players.some((p) => p.id === a.player)) return;
  const [w, h] = type.size;
  const owners = occupancy(world, rules);
  const width = world.map.width;
  // Las casillas con alguien encima cuentan como ocupadas: que nadie quede atrapado.
  const taken = Int32Array.from(owners);
  for (const u of world.units) {
    const i = Math.floor(u.x);
    const j = Math.floor(u.y);
    if (i >= 0 && j >= 0 && i < width && j < world.map.height) taken[i + j * width] = -1;
  }
  const cx = region.x + region.width / 2;
  const cy = region.y + region.height / 2;
  const spots: [number, number][] = [];
  for (let y = region.y; y + h <= region.y + region.height; y++) {
    for (let x = region.x; x + w <= region.x + region.width; x++) spots.push([x, y]);
  }
  const far = ([x, y]: [number, number]) => {
    const dx = x + w / 2 - cx;
    const dy = y + h / 2 - cy;
    return dx * dx + dy * dy;
  };
  spots.sort((p, q) => far(p) - far(q) || p[1] - q[1] || p[0] - q[0]);
  const where = placementOf(rules, a.kind);
  for (const [x, y] of spots) {
    if (placementProblem(world, rules, { x, y, w, h }, taken, where) === null) {
      placeBuilding(world, rules, { owner: a.player, kind: a.kind, x, y }, owners);
      return;
    }
  }
}

export function inRegion(r: Region, x: number, y: number): boolean {
  return x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
}

function resourceOf(world: World, player: number, resource: string): number {
  return world.players.find((p) => p.id === player)?.resources[resource] ?? 0;
}

/** Compara dos números con el operador de un trigger o un objetivo. */
export function compare(a: number, op: CompareOp, b: number): boolean {
  switch (op) {
    case '<':
      return a < b;
    case '<=':
      return a <= b;
    case '=':
      return a === b;
    case '>=':
      return a >= b;
    case '>':
      return a > b;
  }
}

/** Copia de una cinemática (datos planos). */
export function copyCinematic(c: Cinematic): Cinematic {
  return {
    ...c,
    actors: c.actors.map((a) => ({ ...a })),
    events: c.events.map((e) => ({ ...e })),
  };
}

/** Copia de una acción (la de música lleva dentro qué música). */
export function copyAction(a: TriggerAction): TriggerAction {
  return a.type === 'music' ? { ...a, music: copyMusicChoice(a.music) } : { ...a };
}

/** Copia de un trigger (sus listas y lo que llevan dentro son datos planos). */
function structuredCopy(t: Trigger): Trigger {
  return {
    ...t,
    event: { ...t.event },
    conditions: t.conditions.map((c) => ({ ...c })),
    actions: t.actions.map(copyAction),
  };
}
