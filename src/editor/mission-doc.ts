import { type Catalog, CATALOG, kindName } from '../data/catalog';
import type { MapFile } from '../data/map-format';
import { TEAMS } from '../data/teams';
import type { Area } from './map-doc';

export type MapPlayer = MapFile['players'][number];
export type MapObjective = MapFile['objectives'][number];
export type MapDefeat = MapFile['defeat'][number];
export type ObjectiveType = MapObjective['type'];
export type DefeatType = MapDefeat['type'];

/** Como mucho, tantos jugadores en un mapa (los del formato). */
export const MAX_PLAYERS = 8;

/** Cambia los datos del mapa que no son el terreno ni lo que hay encima. */
export function updateInfo(
  doc: MapFile,
  patch: Partial<Pick<MapFile, 'name' | 'description' | 'author' | 'fog'>>,
): MapFile {
  return { ...doc, ...patch };
}

/**
 * Añade un jugador con el primer número y el primer color que estén libres, en
 * el bando `side` o, sin él, en un bando nuevo (el primer número libre).
 */
export function addPlayer(doc: MapFile, side?: number): MapFile {
  if (doc.players.length >= MAX_PLAYERS) return doc;
  const ids = new Set(doc.players.map((p) => p.id));
  let id = 1;
  while (ids.has(id)) id++;
  const teams = new Set(doc.players.map((p) => p.team));
  const team = TEAMS.find((t) => !teams.has(t.id))?.id ?? TEAMS[0]?.id ?? 'azul';
  const race = CATALOG.races[0]?.id ?? '';
  return {
    ...doc,
    players: [
      ...doc.players,
      { id, name: `Jugador ${id}`, team, ai: null, race, side: side ?? freeSide(doc), age: null },
    ],
  };
}

/** El primer número de bando que no tiene nadie. */
export function freeSide(doc: MapFile): number {
  const used = new Set(doc.players.map((p) => p.side));
  let side = 1;
  while (used.has(side)) side++;
  return side;
}

/** Cambia el nombre, el color, la IA, la raza o el bando de un jugador. */
export function updatePlayer(
  doc: MapFile,
  id: number,
  patch: Partial<Pick<MapPlayer, 'name' | 'team' | 'ai' | 'casts' | 'race' | 'side' | 'age'>>,
): MapFile {
  const next = {
    ...doc,
    players: doc.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  };
  return refreshTexts(doc, next);
}

/**
 * Pone con cuánto de un recurso empieza un jugador, o con `null` vuelve a lo de
 * siempre (src/data/economy.json).
 */
export function setStartingResource(
  doc: MapFile,
  id: number,
  resource: string,
  amount: number | null,
): MapFile {
  return {
    ...doc,
    players: doc.players.map((p) => {
      if (p.id !== id) return p;
      const resources = { ...p.resources };
      if (amount === null) delete resources[resource];
      else resources[resource] = Math.max(0, Math.round(amount));
      const next: MapPlayer = { ...p, resources };
      if (Object.keys(resources).length === 0) delete next.resources;
      return next;
    }),
  };
}

/** Lo que tiene un jugador en el mapa (para avisar antes de quitarlo). */
export function ownedBy(doc: MapFile, id: number): { units: number; buildings: number } {
  return {
    units: doc.units.filter((u) => u.owner === id).length,
    buildings: doc.buildings.filter((b) => b.owner === id).length,
  };
}

/** Un grupo de lo que tiene un jugador al empezar: todas las de un tipo. */
export interface Force {
  list: 'units' | 'buildings';
  kind: string;
  count: number;
  /** El centro del grupo (para llevar la cámara allí). */
  x: number;
  y: number;
}

/**
 * Con qué empieza un jugador, agrupado por tipo: primero las unidades y después
 * los edificios, cada lista en el orden en que se pusieron.
 */
export function forcesOf(doc: MapFile, id: number): Force[] {
  const groups = new Map<string, Force & { sx: number; sy: number }>();
  const add = (list: Force['list'], kind: string, x: number, y: number) => {
    const key = `${list}:${kind}`;
    const g = groups.get(key) ?? { list, kind, count: 0, x: 0, y: 0, sx: 0, sy: 0 };
    g.count++;
    g.sx += x;
    g.sy += y;
    groups.set(key, g);
  };
  for (const u of doc.units) if (u.owner === id) add('units', u.kind, u.x, u.y);
  for (const b of doc.buildings) {
    if (b.owner !== id) continue;
    const [w, h] = CATALOG.buildings[b.kind]?.size ?? [1, 1];
    add('buildings', b.kind, b.x + w / 2, b.y + h / 2);
  }
  return [...groups.values()].map(({ sx, sy, ...g }) => ({
    ...g,
    x: sx / g.count,
    y: sy / g.count,
  }));
}

/** Quita todas las de un tipo de un jugador (las unidades o los edificios). */
export function removeForce(doc: MapFile, id: number, list: Force['list'], kind: string): MapFile {
  const keep = (o: { owner: number; kind: string }) => o.owner !== id || o.kind !== kind;
  return list === 'units'
    ? { ...doc, units: doc.units.filter(keep) }
    : { ...doc, buildings: doc.buildings.filter(keep) };
}

/** Quita un jugador y lo suyo. Siempre queda uno: el que juega. */
export function removePlayer(doc: MapFile, id: number): MapFile {
  if (doc.players.length <= 1 || !doc.players.some((p) => p.id === id)) return doc;
  return {
    ...doc,
    players: doc.players.filter((p) => p.id !== id),
    units: doc.units.filter((u) => u.owner !== id),
    buildings: doc.buildings.filter((b) => b.owner !== id),
  };
}

/** Añade una región que cubre la zona, con el primer número libre. */
export function addRegion(doc: MapFile, area: Area): { doc: MapFile; id: string } {
  const n = nextNumber(
    doc.regions.map((r) => r.id),
    'zona',
  );
  const region = {
    id: `zona-${n}`,
    name: `Zona ${n}`,
    x: area.i0,
    y: area.j0,
    width: area.i1 - area.i0 + 1,
    height: area.j1 - area.j0 + 1,
  };
  return { doc: { ...doc, regions: [...doc.regions, region] }, id: region.id };
}

/** Cambia el nombre de una región (su id no cambia: lo usan los objetivos). */
export function renameRegion(doc: MapFile, id: string, name: string): MapFile {
  const next = { ...doc, regions: doc.regions.map((r) => (r.id === id ? { ...r, name } : r)) };
  return refreshTexts(doc, next);
}

export function removeRegion(doc: MapFile, id: string): MapFile {
  return { ...doc, regions: doc.regions.filter((r) => r.id !== id) };
}

/**
 * Un objetivo nuevo de ese tipo con lo más probable rellenado, o null si en
 * este mapa no se puede (contra nadie, llegar sin regiones o una variable sin
 * variables).
 */
export function newObjective(
  doc: MapFile,
  type: ObjectiveType,
  catalog: Catalog = CATALOG,
): MapObjective | null {
  const id = `objetivo-${nextNumber(
    doc.objectives.map((o) => o.id),
    'objetivo',
  )}`;
  const rival = doc.players[1]?.id;
  const base = { id, text: '', optional: false, hidden: false };
  let objective: MapObjective;
  switch (type) {
    case 'conquer':
      if (rival === undefined) return null;
      objective = { ...base, type, player: rival };
      break;
    case 'destroy':
      if (rival === undefined) return null;
      objective = { ...base, type, player: rival, kind: startingKind(doc, rival, catalog) };
      break;
    case 'build':
      objective = {
        ...base,
        type,
        kind: catalog.buildings['casa'] ? 'casa' : (Object.keys(catalog.buildings)[0] ?? ''),
        count: 1,
      };
      break;
    case 'units':
      objective = {
        ...base,
        type,
        kind: catalog.units['soldado'] ? 'soldado' : (Object.keys(catalog.units)[0] ?? ''),
        count: 5,
      };
      break;
    case 'gather':
      objective = { ...base, type, resource: catalog.resources[0]?.id ?? '', amount: 500 };
      break;
    case 'reach': {
      const region = doc.regions[0]?.id;
      if (region === undefined) return null;
      objective = { ...base, type, region, kind: null };
      break;
    }
    case 'survive':
      objective = { ...base, type, minutes: 10 };
      break;
    case 'variable': {
      const name = Object.keys(doc.variables)[0];
      if (name === undefined) return null;
      objective = { ...base, type, name, op: '>=', value: 1 };
      break;
    }
  }
  return { ...objective, text: objectiveText(doc, objective, catalog) };
}

/** Añade un objetivo nuevo de ese tipo (si se puede en este mapa). */
export function addObjective(
  doc: MapFile,
  type: ObjectiveType,
  catalog: Catalog = CATALOG,
): MapFile {
  const objective = newObjective(doc, type, catalog);
  return objective ? { ...doc, objectives: [...doc.objectives, objective] } : doc;
}

/**
 * Cambia un objetivo. Si su texto era el que sale solo, se rehace con los
 * datos nuevos; si alguien lo escribió, se respeta.
 */
export function updateObjective(
  doc: MapFile,
  index: number,
  next: MapObjective,
  catalog: Catalog = CATALOG,
): MapFile {
  const old = doc.objectives[index];
  if (!old) return doc;
  const automatic = old.text === objectiveText(doc, old, catalog) && next.text === old.text;
  const objective = automatic ? { ...next, text: objectiveText(doc, next, catalog) } : next;
  return { ...doc, objectives: doc.objectives.map((o, k) => (k === index ? objective : o)) };
}

export function removeObjective(doc: MapFile, index: number): MapFile {
  return { ...doc, objectives: doc.objectives.filter((_, k) => k !== index) };
}

/** Cómo se lee una comparación en el texto de un objetivo. */
const COMPARE_WORDS: Record<Extract<MapObjective, { type: 'variable' }>['op'], string> = {
  '<': 'menos de',
  '<=': 'como mucho',
  '=': 'justo',
  '>=': 'al menos',
  '>': 'más de',
};

/** Lo que se lee de un objetivo si nadie escribe otra cosa. */
export function objectiveText(doc: MapFile, o: MapObjective, catalog: Catalog = CATALOG): string {
  const player = (id: number) => doc.players.find((p) => p.id === id)?.name ?? `Jugador ${id}`;
  switch (o.type) {
    case 'conquer':
      return `Derrota a ${player(o.player)}`;
    case 'destroy':
      return `Destruye: ${kindName(catalog, o.kind)} de ${player(o.player)}`;
    case 'build':
      return o.count > 1
        ? `Construye: ${kindName(catalog, o.kind)} (${o.count})`
        : `Construye: ${kindName(catalog, o.kind)}`;
    case 'units':
      return o.count > 1
        ? `Entrena: ${kindName(catalog, o.kind)} (${o.count})`
        : `Entrena: ${kindName(catalog, o.kind)}`;
    case 'gather': {
      const name = catalog.resources.find((r) => r.id === o.resource)?.name ?? o.resource;
      return `Reúne ${o.amount} de ${name.toLowerCase()}`;
    }
    case 'reach': {
      const region = doc.regions.find((r) => r.id === o.region)?.name ?? o.region;
      return o.kind ? `Llega a ${region} con: ${kindName(catalog, o.kind)}` : `Llega a ${region}`;
    }
    case 'survive':
      return `Resiste ${o.minutes} minuto${o.minutes === 1 ? '' : 's'}`;
    case 'variable':
      return `Lleva ${o.name} a ${COMPARE_WORDS[o.op]} ${o.value}`;
  }
}

/** Añade una condición de derrota de ese tipo. */
export function addDefeat(doc: MapFile, type: DefeatType, catalog: Catalog = CATALOG): MapFile {
  const self = doc.players[0]?.id ?? 1;
  const defeat: MapDefeat =
    type === 'timeLimit' ? { type, minutes: 30 } : { type, kind: startingKind(doc, self, catalog) };
  return { ...doc, defeat: [...doc.defeat, defeat] };
}

export function updateDefeat(doc: MapFile, index: number, next: MapDefeat): MapFile {
  return { ...doc, defeat: doc.defeat.map((d, k) => (k === index ? next : d)) };
}

export function removeDefeat(doc: MapFile, index: number): MapFile {
  return { ...doc, defeat: doc.defeat.filter((_, k) => k !== index) };
}

/**
 * Al cambiar el nombre de un jugador o de una región, los objetivos que lo
 * nombran con el texto que sale solo se rehacen; los escritos a mano, no.
 */
function refreshTexts(before: MapFile, after: MapFile): MapFile {
  return {
    ...after,
    objectives: after.objectives.map((o) =>
      o.text === objectiveText(before, o) ? { ...o, text: objectiveText(after, o) } : o,
    ),
  };
}

/** Lo primero que tiene un jugador al empezar (mejor un edificio), o el centro urbano. */
function startingKind(doc: MapFile, player: number, catalog: Catalog): string {
  const kind =
    doc.buildings.find((b) => b.owner === player)?.kind ??
    doc.units.find((u) => u.owner === player)?.kind;
  return kind ?? (catalog.buildings['centro-urbano'] ? 'centro-urbano' : '');
}

/** El primer n tal que `${prefix}-${n}` no está usado. */
function nextNumber(ids: readonly string[], prefix: string): number {
  let n = 1;
  while (ids.includes(`${prefix}-${n}`)) n++;
  return n;
}
