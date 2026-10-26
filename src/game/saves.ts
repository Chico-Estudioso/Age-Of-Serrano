import { SIM_TICKS_PER_SECOND } from '../sim/constants';
import type { Rules } from '../sim/rules';
import { restoreWorld, serializeWorld, type WorldSnapshot } from '../sim/snapshot';
import type { World } from '../sim/world';
import type { CampaignChoice } from './campaign';

/** Lo que dice la lista de partidas guardadas, sin cargar el mundo. */
export interface SaveInfo {
  id: string;
  /** Nombre del mapa. */
  name: string;
  mapId: string;
  /** Cuándo se guardó (ms desde 1970). */
  savedAt: number;
  /** Tick de la partida al guardar: el tiempo de juego. */
  tick: number;
}

/** Lo que se veía al guardar, para volver a verlo al cargar. */
export interface SavedView {
  x: number;
  y: number;
  zoom: number;
}

/** Una partida guardada: el mundo entero, en el JSON de `serializeWorld`. */
export interface SavedGame extends SaveInfo {
  snapshot: WorldSnapshot;
  view: SavedView | null;
  /** La misión de campaña que era, para seguir la campaña al ganarla (no en las de antes). */
  campaign?: CampaignChoice | null;
}

/** Dónde se guardan las partidas: IndexedDB en el navegador y memoria en los tests. */
export interface SaveStore {
  /** Las partidas guardadas, la más reciente primero. */
  list(): Promise<SaveInfo[]>;
  get(id: string): Promise<SavedGame | null>;
  put(game: SavedGame): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Guarda la partida tal y como está ahora (entre dos ticks). */
export function newSave(
  world: World,
  map: { id: string; name: string },
  savedAt: number,
  view: SavedView | null = null,
  campaign: CampaignChoice | null = null,
): SavedGame {
  return {
    id: `partida-${savedAt}`,
    name: map.name,
    mapId: map.id,
    savedAt,
    tick: world.tick,
    snapshot: serializeWorld(world),
    view,
    campaign,
  };
}

/** La más reciente primero; a igual hora, por id para que el orden no dependa del almacén. */
export function sortSaves<T extends SaveInfo>(saves: readonly T[]): T[] {
  return [...saves].sort((a, b) => b.savedAt - a.savedAt || (a.id < b.id ? 1 : -1));
}

/** Solo lo que va en la lista. */
export function saveInfo(game: SaveInfo): SaveInfo {
  const { id, name, mapId, savedAt, tick } = game;
  return { id, name, mapId, savedAt, tick };
}

/**
 * El mundo de una partida guardada, listo para jugar con estas reglas. Falla, con
 * el motivo en español, si es de otra versión del juego o usa cosas que ya no existen.
 */
export function loadSavedWorld(game: SavedGame, rules: Rules): World {
  const world = restoreWorld(game.snapshot);
  const missing = new Set<string>();
  const check = (id: string, ...tables: (Record<string, unknown> | undefined)[]): void => {
    if (!tables.some((t) => t && id in t)) missing.add(id);
  };
  for (const u of world.units) check(u.kind, rules.units);
  for (const b of world.buildings) {
    check(b.kind, rules.buildings);
    for (const item of b.queue) check(item, rules.units, rules.techs);
  }
  for (const n of world.nodes) check(n.kind, rules.nodes);
  for (const p of world.players) for (const tech of p.techs) check(tech, rules.techs);
  if (missing.size > 0) {
    throw new Error(`usa cosas que ya no están en el juego (${[...missing].join(', ')})`);
  }
  return world;
}

/** Tiempo de juego como en un reloj: "12:05" o, pasada la hora, "1:02:05". */
export function gameTimeText(tick: number): string {
  const total = Math.floor(tick / SIM_TICKS_PER_SECOND);
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** Segunda línea de la lista: cuándo se guardó y cuánto se llevaba jugado. */
export function saveDetail(info: SaveInfo, timeZone?: string): string {
  const date = new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(info.savedAt);
  return `${date} · ${gameTimeText(info.tick)} de juego`;
}

/** La dirección que carga la partida `id` al abrirse (`?cargar=`), con el resto igual. */
export function loadUrl(href: string, id: string | null): string {
  const url = new URL(href);
  if (id === null) url.searchParams.delete('cargar');
  else url.searchParams.set('cargar', id);
  return url.href;
}

/** Por qué ha fallado guardar, cargar o borrar, en español y sin mayúscula inicial. */
export function saveErrorText(error: unknown): string {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'no queda espacio: borra alguna partida guardada';
  }
  return error instanceof Error && error.message ? error.message : 'error desconocido';
}

/** Partidas en memoria, para los tests. Guarda el JSON como el almacén de verdad. */
export class MemorySaveStore implements SaveStore {
  private readonly games = new Map<string, string>();

  async list(): Promise<SaveInfo[]> {
    return sortSaves([...this.games.values()].map((text) => saveInfo(JSON.parse(text))));
  }

  async get(id: string): Promise<SavedGame | null> {
    const text = this.games.get(id);
    return text === undefined ? null : (JSON.parse(text) as SavedGame);
  }

  async put(game: SavedGame): Promise<void> {
    this.games.set(game.id, JSON.stringify(game));
  }

  async remove(id: string): Promise<void> {
    this.games.delete(id);
  }
}
