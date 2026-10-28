import type { Difficulty } from '../sim/ai';
import { type Catalog, CATALOG } from '../data/catalog';
import { generateMap, type MapSizes } from '../data/map-generator';
import { DEFAULT_MAP, MAPS } from '../data/maps';
import { aiDifficultyFrom } from './ai-setup';

/** Mapa del generador, con tamaño y semilla. */
export const RANDOM_MAP = 'aleatorio';
/** Tamaños de los mapas aleatorios (casillas de lado), de pequeño a grande. */
export const RANDOM_SIZES = [64, 96, 128, 192] as const;
const DEFAULT_SIZE = 96;
const MAX_SEED = 999_999;

/** Lo que se elige en el menú de escaramuza (y va en la dirección). */
export interface Skirmish {
  /** Id de un mapa fijo (`valle`, `prueba`) o `aleatorio`. */
  map: string;
  /** Lado del mapa aleatorio. */
  size: number;
  /** Semilla del mapa aleatorio. */
  seed: number;
  /** Dificultad del rival, o null si no lo maneja nadie. */
  ai: Difficulty | null;
  /** Raza de quien juega (id de races.json). */
  race: string;
  /** Raza del rival. */
  rivalRace: string;
}

/**
 * La escaramuza que pide la dirección: `?mapa=`, `&tamano=`, `&semilla=`, `&ia=`,
 * `&raza=` y `&raza-rival=` (sin raza, o con una que no existe, la primera).
 */
export function skirmishFrom(search: string, catalog: Catalog = CATALOG): Skirmish {
  const params = new URLSearchParams(search);
  const map = params.get('mapa') ?? DEFAULT_MAP;
  const size = Number(params.get('tamano'));
  const seed = Number.parseInt(params.get('semilla') ?? '', 10);
  const race = (key: string) => {
    const id = params.get(key);
    return catalog.races.find((r) => r.id === id)?.id ?? catalog.races[0]?.id ?? '';
  };
  return {
    map: map in MAPS || map === RANDOM_MAP ? map : DEFAULT_MAP,
    size: (RANDOM_SIZES as readonly number[]).includes(size) ? size : DEFAULT_SIZE,
    seed: Number.isFinite(seed) ? Math.min(Math.max(seed, 0), MAX_SEED) : 1,
    ai: aiDifficultyFrom(search),
    race: race('raza'),
    rivalRace: race('raza-rival'),
  };
}

/** La dirección con la escaramuza elegida (lo demás, como estaba). */
export function skirmishUrl(href: string, choice: Skirmish): string {
  const url = new URL(href);
  url.searchParams.set('mapa', choice.map);
  if (choice.map === RANDOM_MAP) {
    url.searchParams.set('tamano', String(choice.size));
    url.searchParams.set('semilla', String(choice.seed));
  } else {
    url.searchParams.delete('tamano');
    url.searchParams.delete('semilla');
  }
  url.searchParams.set('ia', choice.ai ?? 'no');
  url.searchParams.set('raza', choice.race);
  url.searchParams.set('raza-rival', choice.rivalRace);
  url.searchParams.delete('cargar');
  // Una escaramuza no es parte de ninguna campaña.
  url.searchParams.delete('campana');
  url.searchParams.delete('mision');
  return url.href;
}

/** Casillas de cada edificio y nodo, como las necesita el generador. */
export function catalogSizes(catalog: Catalog): MapSizes {
  return {
    buildings: Object.fromEntries(Object.values(catalog.buildings).map((b) => [b.id, b.size])),
    nodes: Object.fromEntries(Object.values(catalog.nodes).map((n) => [n.id, n.size])),
  };
}

/** El mapa elegido, sin validar (uno fijo o uno nuevo del generador). */
export function skirmishMap(choice: Skirmish, sizes: MapSizes): unknown {
  if (choice.map !== RANDOM_MAP) return MAPS[choice.map];
  return generateMap({ size: choice.size, seed: choice.seed, name: 'Aleatorio' }, sizes);
}

/** Nombre del mapa para las partidas guardadas: el aleatorio dice su semilla. */
export function skirmishMapName(choice: Skirmish, name: string): string {
  return choice.map === RANDOM_MAP ? `${name} ${choice.size} (semilla ${choice.seed})` : name;
}
