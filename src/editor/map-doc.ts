import { type Catalog, CATALOG } from '../data/catalog';
import {
  MAP_FORMAT,
  MAP_VERSION,
  type MapFile,
  type ObjectRef,
  objectProblems,
} from '../data/map-format';
import type { Rules } from '../sim/rules';

/** Lo más alto que puede estar una esquina (un dígito en el archivo). */
const MAX_LEVEL = 9;

/** Lo que se elige al hacer un mapa nuevo. */
export interface NewMapOptions {
  name: string;
  width: number;
  height: number;
  /** Letra del terreno con el que empieza (src/data/terrains.json). */
  terrain: string;
  /** Altura de todas las esquinas (0-9). */
  level: number;
}

/** Zona de casillas (ambas esquinas incluidas) que ha cambiado: para repintar solo eso. */
export interface Area {
  i0: number;
  j0: number;
  i1: number;
  j1: number;
}

/** La raza de los jugadores nuevos: la primera del catálogo. */
function firstRace(): string {
  return CATALOG.races[0]?.id ?? '';
}

/** Un mapa nuevo, todo del mismo terreno y a la misma altura, con dos jugadores. */
export function blankMap(options: NewMapOptions): MapFile {
  const level = String(clamp(Math.round(options.level), 0, MAX_LEVEL));
  return {
    format: MAP_FORMAT,
    version: MAP_VERSION,
    name: options.name,
    description: '',
    author: '',
    width: options.width,
    height: options.height,
    terrain: Array.from({ length: options.height }, () => options.terrain.repeat(options.width)),
    heights: Array.from({ length: options.height + 1 }, () => level.repeat(options.width + 1)),
    fog: true,
    players: [
      { id: 1, name: 'Jugador', team: 'azul', ai: null, race: firstRace() },
      { id: 2, name: 'Rival', team: 'rojo', ai: null, race: firstRace() },
    ],
    units: [],
    buildings: [],
    nodes: [],
    regions: [],
    objectives: [],
    defeat: [],
    variables: {},
    triggers: [],
    characters: [],
    dialogs: [],
    cinematics: [],
  };
}

/**
 * Casillas que cubre un pincel cuadrado de `size` de lado centrado en (i, j),
 * recortado al mapa.
 */
export function brushArea(doc: MapFile, i: number, j: number, size: number): Area | null {
  const half = Math.floor((size - 1) / 2);
  const area = {
    i0: Math.max(0, i - half),
    j0: Math.max(0, j - half),
    i1: Math.min(doc.width - 1, i - half + size - 1),
    j1: Math.min(doc.height - 1, j - half + size - 1),
  };
  return area.i0 > area.i1 || area.j0 > area.j1 ? null : area;
}

/** Pinta de un terreno las casillas de la zona. Devuelve el mismo mapa si no cambia nada. */
export function paintTerrain(doc: MapFile, area: Area, char: string): MapFile {
  let changed = false;
  const terrain = doc.terrain.map((row, j) => {
    if (j < area.j0 || j > area.j1) return row;
    const next =
      row.slice(0, area.i0) + char.repeat(area.i1 - area.i0 + 1) + row.slice(area.i1 + 1);
    if (next !== row) changed = true;
    return next;
  });
  return changed ? { ...doc, terrain } : doc;
}

/** Sube (o baja, con `delta` negativo) las esquinas de las casillas de la zona. */
export function raiseCorners(doc: MapFile, area: Area, delta: number): MapFile {
  return editCorners(doc, area, (h) => h + delta);
}

/** Deja todas las esquinas de la zona a la altura `level`. */
export function flattenCorners(doc: MapFile, area: Area, level: number): MapFile {
  return editCorners(doc, area, () => level);
}

/** Altura de la esquina (ci, cj), o 0 fuera del mapa. */
export function cornerLevel(doc: MapFile, ci: number, cj: number): number {
  return Number(doc.heights[cj]?.[ci] ?? 0);
}

function editCorners(doc: MapFile, area: Area, change: (h: number) => number): MapFile {
  let changed = false;
  // Las esquinas de una zona de casillas van de (i0, j0) a (i1 + 1, j1 + 1).
  const heights = doc.heights.map((row, cj) => {
    if (cj < area.j0 || cj > area.j1 + 1) return row;
    const chars = row.split('');
    for (let ci = area.i0; ci <= area.i1 + 1; ci++) {
      const h = Number(chars[ci] ?? 0);
      const next = clamp(change(h), 0, MAX_LEVEL);
      if (next !== h) {
        chars[ci] = String(next);
        changed = true;
      }
    }
    return chars.join('');
  });
  return changed ? { ...doc, heights } : doc;
}

/**
 * Lo que se pone en el mapa: una unidad en un punto (sus pies), o un edificio
 * o un nodo de recurso en su casilla de arriba (la de menor x e y).
 */
export type NewObject =
  | { list: 'units' | 'buildings'; kind: string; owner: number; x: number; y: number }
  | { list: 'nodes'; kind: string; x: number; y: number };

/** Añade algo al final de su lista; devuelve el mapa nuevo y dónde ha quedado. */
export function addObject(doc: MapFile, object: NewObject): { doc: MapFile; ref: ObjectRef } {
  const { kind, x, y } = object;
  if (object.list === 'nodes') {
    return {
      doc: { ...doc, nodes: [...doc.nodes, { kind, x, y }] },
      ref: { list: 'nodes', index: doc.nodes.length },
    };
  }
  const placed = { owner: object.owner, kind, x, y };
  return object.list === 'units'
    ? {
        doc: { ...doc, units: [...doc.units, placed] },
        ref: { list: 'units', index: doc.units.length },
      }
    : {
        doc: { ...doc, buildings: [...doc.buildings, placed] },
        ref: { list: 'buildings', index: doc.buildings.length },
      };
}

/** Quita algo del mapa (lo que va detrás en su lista sube un puesto). */
export function removeObject(doc: MapFile, ref: ObjectRef): MapFile {
  return { ...doc, [ref.list]: doc[ref.list].filter((_, k) => k !== ref.index) };
}

/** Lleva algo a otro sitio: los pies de una unidad, o la casilla de arriba de lo demás. */
export function moveObject(doc: MapFile, ref: ObjectRef, x: number, y: number): MapFile {
  const item = doc[ref.list][ref.index];
  if (!item || (item.x === x && item.y === y)) return doc;
  return {
    ...doc,
    [ref.list]: doc[ref.list].map((o, k) => (k === ref.index ? { ...o, x, y } : o)),
  };
}

/** Lo que es `ref` en el mapa, o null si ya no está. */
export function objectOf(
  doc: MapFile,
  ref: ObjectRef,
): { kind: string; owner: number | null; x: number; y: number } | null {
  if (ref.list === 'nodes') {
    const n = doc.nodes[ref.index];
    return n ? { kind: n.kind, owner: null, x: n.x, y: n.y } : null;
  }
  const o = doc[ref.list][ref.index];
  return o ? { kind: o.kind, owner: o.owner, x: o.x, y: o.y } : null;
}

/** Por qué `ref` está mal colocado en el mapa (o null si está bien). */
export function objectProblem(
  doc: MapFile,
  ref: ObjectRef,
  catalog: Catalog = CATALOG,
  rules?: Rules,
): string | null {
  if (ref.list === 'buildings') {
    const owner = doc.buildings[ref.index]?.owner;
    if (!doc.players.some((p) => p.id === owner)) {
      return 'Los edificios tienen que ser de un jugador';
    }
  }
  const problem = objectProblems(doc, catalog, rules).find((p) =>
    p.refs.some((r) => r.list === ref.list && r.index === ref.index),
  );
  return problem?.text ?? null;
}

/** Casilla de arriba de algo de `w` x `h` casillas centrado en el punto (x, y), como en el juego. */
export function cornerFor(w: number, h: number, x: number, y: number): { x: number; y: number } {
  return { x: Math.floor(x - w / 2 + 0.5), y: Math.floor(y - h / 2 + 0.5) };
}

/** Los pies de una unidad puesta en (x, y): a cuartos de casilla, dentro del mapa. */
export function unitSpot(doc: MapFile, x: number, y: number): { x: number; y: number } {
  const snap = (v: number, size: number) => clamp(Math.round(v * 4) / 4, 0, size - 0.25);
  return { x: snap(x, doc.width), y: snap(y, doc.height) };
}

/** ¿Hay algo puesto en la zona o pegado a ella? (Lo que sube o baja al cambiar sus alturas.) */
export function objectsNear(doc: MapFile, area: Area, catalog: Catalog = CATALOG): boolean {
  const touches = (x: number, y: number, size: readonly [number, number] = [1, 1]) =>
    x <= area.i1 + 1 && x + size[0] >= area.i0 && y <= area.j1 + 1 && y + size[1] >= area.j0;
  return (
    doc.units.some((u) => touches(Math.floor(u.x), Math.floor(u.y))) ||
    doc.buildings.some((b) => touches(b.x, b.y, catalog.buildings[b.kind]?.size)) ||
    doc.nodes.some((n) => touches(n.x, n.y, catalog.nodes[n.kind]?.size))
  );
}

/** Une dos zonas en la que las contiene. */
export function mergeAreas(a: Area | null, b: Area): Area {
  if (!a) return { ...b };
  return {
    i0: Math.min(a.i0, b.i0),
    j0: Math.min(a.j0, b.j0),
    i1: Math.max(a.i1, b.i1),
    j1: Math.max(a.j1, b.j1),
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
