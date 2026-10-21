import { MAP_FORMAT, MAP_VERSION, type MapFile } from '../data/map-format';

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
      { id: 1, name: 'Jugador', team: 'azul', ai: null },
      { id: 2, name: 'Rival', team: 'rojo', ai: null },
    ],
    units: [],
    buildings: [],
    nodes: [],
    regions: [],
    objectives: [],
    defeat: [],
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
