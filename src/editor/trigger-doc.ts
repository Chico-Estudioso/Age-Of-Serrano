import { type Catalog, CATALOG, kindName } from '../data/catalog';
import type { MapFile } from '../data/map-format';
import { trackName } from '../data/soundtrack';
import type { MusicChoice } from '../sim/music';

export type MapTrigger = MapFile['triggers'][number];
export type MapEvent = MapTrigger['event'];
export type MapCondition = MapTrigger['conditions'][number];
export type MapAction = MapTrigger['actions'][number];
export type EventType = MapEvent['type'];
export type ConditionType = MapCondition['type'];
export type ActionType = MapAction['type'];

/** Nombre de una variable: minúsculas, números y guiones (como los ids del mapa). */
export function variableName(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** Añade una variable (a 0). Si el nombre no vale o ya está, el mapa no cambia. */
export function addVariable(doc: MapFile, text: string): MapFile {
  const name = variableName(text);
  if (!name || name in doc.variables) return doc;
  return { ...doc, variables: { ...doc.variables, [name]: 0 } };
}

export function setVariableValue(doc: MapFile, name: string, value: number): MapFile {
  if (!(name in doc.variables)) return doc;
  return { ...doc, variables: { ...doc.variables, [name]: value } };
}

/** Quita una variable (lo que la nombre sale después en el aviso de problemas). */
export function removeVariable(doc: MapFile, name: string): MapFile {
  const variables = { ...doc.variables };
  delete variables[name];
  return { ...doc, variables };
}

/** Añade un trigger nuevo: al empezar, sin condiciones ni acciones todavía. */
export function addTrigger(doc: MapFile): MapFile {
  const ids = doc.triggers.map((t) => t.id);
  let n = 1;
  while (ids.includes(`trigger-${n}`)) n++;
  const trigger: MapTrigger = {
    id: `trigger-${n}`,
    name: `Trigger ${n}`,
    enabled: true,
    once: true,
    event: { type: 'start' },
    conditions: [],
    actions: [],
  };
  return { ...doc, triggers: [...doc.triggers, trigger] };
}

export function updateTrigger(doc: MapFile, index: number, trigger: MapTrigger): MapFile {
  return { ...doc, triggers: doc.triggers.map((t, k) => (k === index ? trigger : t)) };
}

export function removeTrigger(doc: MapFile, index: number): MapFile {
  return { ...doc, triggers: doc.triggers.filter((_, k) => k !== index) };
}

/** Sube (−1) o baja (+1) un trigger en la lista: se miran en ese orden. */
export function moveTrigger(doc: MapFile, index: number, by: -1 | 1): MapFile {
  const to = index + by;
  if (to < 0 || to >= doc.triggers.length) return doc;
  const triggers = [...doc.triggers];
  [triggers[index], triggers[to]] = [triggers[to]!, triggers[index]!];
  return { ...doc, triggers };
}

/** Lo más probable para cada cosa nueva: el rival, la primera región, la primera variable… */
function defaults(doc: MapFile) {
  return {
    self: doc.players[0]?.id ?? 1,
    rival: doc.players[1]?.id ?? doc.players[0]?.id ?? 1,
    region: doc.regions[0]?.id ?? null,
    variable: Object.keys(doc.variables)[0] ?? null,
    resource: CATALOG.resources[0]?.id ?? 'oro',
  };
}

/** Un evento nuevo de ese tipo, o null si en este mapa no se puede (sin regiones o sin variables). */
export function newEvent(doc: MapFile, type: EventType): MapEvent | null {
  const d = defaults(doc);
  switch (type) {
    case 'start':
      return { type };
    case 'time':
      return { type, seconds: 60, repeat: false };
    case 'enterRegion':
      return d.region === null ? null : { type, region: d.region, player: d.self, kind: null };
    case 'unitDies':
      return { type, player: d.rival, kind: null };
    case 'buildingBuilt':
      return { type, player: d.self, kind: null };
    case 'resource':
      return { type, player: d.self, resource: d.resource, amount: 500 };
    case 'variable':
      return d.variable === null ? null : { type, name: d.variable, op: '>=', value: 1 };
    case 'missionEnd':
      return { type, result: 'victoria' };
  }
}

export function newCondition(doc: MapFile, type: ConditionType): MapCondition | null {
  const d = defaults(doc);
  switch (type) {
    case 'variable':
      return d.variable === null ? null : { type, name: d.variable, op: '=', value: 0 };
    case 'count':
      return { type, player: d.self, kind: null, region: null, op: '>=', value: 1 };
    case 'resource':
      return { type, player: d.self, resource: d.resource, op: '>=', value: 100 };
  }
}

export function newAction(doc: MapFile, type: ActionType): MapAction | null {
  const d = defaults(doc);
  switch (type) {
    case 'spawn':
      return d.region === null
        ? null
        : { type, player: d.rival, kind: 'soldado', count: 3, region: d.region };
    case 'order':
      return d.region === null
        ? null
        : { type, player: d.rival, kind: null, from: null, to: d.region, attack: true };
    case 'showObjective': {
      const objective = doc.objectives.find((o) => o.hidden) ?? doc.objectives[0];
      return objective ? { type, objective: objective.id } : null;
    }
    case 'message':
      return { type, text: 'Escribe aquí el mensaje' };
    case 'setVariable':
      return d.variable === null ? null : { type, name: d.variable, op: 'add', value: 1 };
    case 'enableTrigger': {
      const trigger = doc.triggers[0];
      return trigger ? { type, trigger: trigger.id, enabled: true } : null;
    }
    case 'victory':
    case 'defeat':
      return { type };
    case 'dialog': {
      const dialog = doc.dialogs[0];
      return dialog ? { type, dialog: dialog.id } : null;
    }
    case 'cinematic': {
      const cinematic = doc.cinematics[0];
      return cinematic ? { type, cinematic: cinematic.id } : null;
    }
    case 'changeOwner':
      return d.rival === d.self
        ? null
        : { type, player: d.rival, kind: null, region: null, to: d.self, buildings: false };
    case 'transform':
      return {
        type,
        player: d.self,
        kind: 'carterista',
        region: null,
        to: 'carterista-transformado',
      };
    case 'music':
      return { type, music: { kind: 'synth' }, fade: 2 };
    case 'terrain':
      return d.region === null ? null : { type, region: d.region, terrain: 'p', from: null };
    case 'building':
      return d.region === null ? null : { type, player: d.rival, kind: 'casa', region: d.region };
    case 'burn':
      return d.region === null ? null : { type, region: d.region };
    case 'resources':
      return { type, player: d.self, resource: d.resource, amount: 100 };
  }
}

const OPS: Record<string, string> = { '<': '<', '<=': '≤', '=': '=', '>=': '≥', '>': '>' };

/** Un trigger en palabras: "Cuando …, si …: …". */
export function triggerSummary(doc: MapFile, t: MapTrigger, catalog: Catalog = CATALOG): string {
  const when = `Cuando ${eventWords(doc, t.event, catalog)}`;
  const conditions = t.conditions.map((c) => conditionWords(doc, c, catalog));
  const actions = t.actions.map((a) => actionWords(doc, a, catalog));
  const cond = conditions.length > 0 ? `, si ${conditions.join(' y ')}` : '';
  const act = actions.length > 0 ? actions.join('; ') : 'no hace nada (falta alguna acción)';
  return `${when}${cond}: ${act}.`;
}

function playerName(doc: MapFile, id: number): string {
  if (id === 0) return 'la naturaleza';
  return doc.players.find((p) => p.id === id)?.name ?? `el jugador ${id}`;
}

function regionName(doc: MapFile, id: string | null): string {
  if (id === null) return 'todo el mapa';
  return doc.regions.find((r) => r.id === id)?.name ?? id;
}

function kindWords(catalog: Catalog, kind: string | null, any: string): string {
  return kind === null ? any : kindName(catalog, kind).toLowerCase();
}

function resourceName(catalog: Catalog, id: string): string {
  return (catalog.resources.find((r) => r.id === id)?.name ?? id).toLowerCase();
}

function eventWords(doc: MapFile, e: MapEvent, catalog: Catalog): string {
  switch (e.type) {
    case 'start':
      return 'empiece la partida';
    case 'time':
      return e.repeat ? `pasen cada ${e.seconds} s` : `lleguen los ${e.seconds} s`;
    case 'enterRegion':
      return `entre en ${regionName(doc, e.region)} ${kindWords(catalog, e.kind, 'una unidad')} de ${playerName(doc, e.player)}`;
    case 'unitDies':
      return `muera ${kindWords(catalog, e.kind, 'una unidad')} de ${playerName(doc, e.player)}`;
    case 'buildingBuilt':
      return `${playerName(doc, e.player)} acabe ${kindWords(catalog, e.kind, 'un edificio')}`;
    case 'resource':
      return `${playerName(doc, e.player)} llegue a ${e.amount} de ${resourceName(catalog, e.resource)}`;
    case 'variable':
      return `${e.name} ${OPS[e.op]} ${e.value}`;
    case 'missionEnd':
      return e.result === 'victoria' ? 'gane quien juega' : 'pierda quien juega';
  }
}

function conditionWords(doc: MapFile, c: MapCondition, catalog: Catalog): string {
  switch (c.type) {
    case 'variable':
      return `${c.name} ${OPS[c.op]} ${c.value}`;
    case 'count':
      return `${playerName(doc, c.player)} tiene ${OPS[c.op]} ${c.value} de ${kindWords(catalog, c.kind, 'unidades')} en ${regionName(doc, c.region)}`;
    case 'resource':
      return `${playerName(doc, c.player)} tiene ${OPS[c.op]} ${c.value} de ${resourceName(catalog, c.resource)}`;
  }
}

function actionWords(doc: MapFile, a: MapAction, catalog: Catalog): string {
  switch (a.type) {
    case 'spawn':
      return `crea ${a.count} de ${kindWords(catalog, a.kind, '')} de ${playerName(doc, a.player)} en ${regionName(doc, a.region)}`;
    case 'order':
      return `manda ${kindWords(catalog, a.kind, 'las unidades')} de ${playerName(doc, a.player)}${a.from === null ? '' : ` de ${regionName(doc, a.from)}`} a ${regionName(doc, a.to)}${a.attack ? ' atacando' : ''}`;
    case 'showObjective':
      return `enseña el objetivo "${doc.objectives.find((o) => o.id === a.objective)?.text ?? a.objective}"`;
    case 'message':
      return `avisa "${a.text}"`;
    case 'setVariable':
      return a.op === 'add' ? `suma ${a.value} a ${a.name}` : `pon ${a.name} a ${a.value}`;
    case 'enableTrigger': {
      const name = doc.triggers.find((t) => t.id === a.trigger)?.name || a.trigger;
      return `${a.enabled ? 'activa' : 'desactiva'} "${name}"`;
    }
    case 'victory':
      return 'gana quien juega';
    case 'defeat':
      return 'pierde quien juega';
    case 'dialog': {
      const name = doc.dialogs.find((d) => d.id === a.dialog)?.name || a.dialog;
      return `lanza el diálogo "${name}"`;
    }
    case 'cinematic': {
      const name = doc.cinematics.find((c) => c.id === a.cinematic)?.name || a.cinematic;
      return `pon la cinemática "${name}"`;
    }
    case 'changeOwner':
      return `pasa ${kindWords(catalog, a.kind, 'las unidades')}${a.buildings ? ' (y los edificios)' : ''} de ${playerName(doc, a.player)}${a.region === null ? '' : ` de ${regionName(doc, a.region)}`} al bando de ${playerName(doc, a.to)}`;
    case 'transform':
      return `transforma ${kindWords(catalog, a.kind, '')} de ${playerName(doc, a.player)}${a.region === null ? '' : ` de ${regionName(doc, a.region)}`} en ${kindWords(catalog, a.to, '')}`;
    case 'music':
      return `${musicWords(a.music)}${a.fade > 0 ? ` (fundido de ${a.fade} s)` : ''}`;
    case 'terrain':
      return `en ${regionName(doc, a.region)}, ${a.from === null ? 'todo' : terrainName(catalog, a.from)} pasa a ${terrainName(catalog, a.terrain)}`;
    case 'building':
      return `pon ${kindWords(catalog, a.kind, '')} de ${playerName(doc, a.player)} en ${regionName(doc, a.region)}`;
    case 'burn':
      return `quema el bosque de ${regionName(doc, a.region)}`;
    case 'resources':
      return a.amount >= 0
        ? `da ${a.amount} de ${resourceName(catalog, a.resource)} a ${playerName(doc, a.player)}`
        : `quita ${-a.amount} de ${resourceName(catalog, a.resource)} a ${playerName(doc, a.player)}`;
  }
}

function terrainName(catalog: Catalog, char: string): string {
  return (catalog.terrains[char]?.name ?? char).toLowerCase();
}

/** Qué música pone, en palabras: "pon la música «Batalla» al 80 %". */
export function musicWords(music: MusicChoice): string {
  switch (music.kind) {
    case 'synth':
      return 'pon la música del juego';
    case 'silence':
      return 'quita la música';
    case 'track':
      return `pon la música «${trackName(music.track)}» al ${Math.round(music.volume * 100)} %`;
  }
}
