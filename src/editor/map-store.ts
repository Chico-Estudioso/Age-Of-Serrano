import type { MapFile } from '../data/map-format';

/** La ficha de un mapa guardado: lo que enseña la lista sin traer el mapa entero. */
export interface MapInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Cuándo se guardó (ms desde 1970). */
  savedAt: number;
}

/** Dónde guarda el editor los mapas (en el navegador; en los tests, en memoria). */
export interface MapStore {
  /** Los mapas guardados, el más reciente primero. */
  list(): Promise<MapInfo[]>;
  /** El mapa tal como se guardó (sin validar: puede ser de una versión anterior), o null. */
  get(id: string): Promise<unknown>;
  put(id: string, map: MapFile, savedAt: number): Promise<MapInfo>;
  remove(id: string): Promise<void>;
}

export function mapInfo(id: string, map: MapFile, savedAt: number): MapInfo {
  return { id, name: map.name, width: map.width, height: map.height, savedAt };
}

export function sortMaps(maps: readonly MapInfo[]): MapInfo[] {
  return [...maps].sort((a, b) => b.savedAt - a.savedAt || a.name.localeCompare(b.name));
}

/** Un id nuevo para un mapa: la hora y algo de azar (de la interfaz, no de la simulación). */
export function newMapId(now: number, random: number): string {
  return `mapa-${now.toString(36)}-${Math.floor(random * 36 ** 4).toString(36)}`;
}

/** Un nombre en minúsculas, sin tildes ni signos (para archivos e ids), o `fallback` si no queda nada. */
export function fileSlug(name: string, fallback = 'mapa'): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

/** Nombre del archivo al exportar: el del mapa en minúsculas, sin tildes ni signos. */
export function mapFileName(name: string): string {
  return `${fileSlug(name)}.json`;
}

/** Nombre del paquete (el mapa con sus voces y retratos). */
export function packageFileName(name: string): string {
  return `${fileSlug(name)}.zip`;
}

/** "48 x 48 · guardado el 21/10/26, 14:03" para la lista de mapas. */
export function mapDetail(info: MapInfo, timeZone?: string): string {
  const when = new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'short',
    timeStyle: 'short',
    ...(timeZone ? { timeZone } : {}),
  }).format(info.savedAt);
  return `${info.width} x ${info.height} · guardado el ${when}`;
}

/** Almacén en memoria, para los tests. */
export class MemoryMapStore implements MapStore {
  private readonly maps = new Map<string, { info: MapInfo; json: string }>();

  async list(): Promise<MapInfo[]> {
    return sortMaps([...this.maps.values()].map((m) => m.info));
  }

  async get(id: string): Promise<unknown> {
    const entry = this.maps.get(id);
    return entry ? (JSON.parse(entry.json) as unknown) : null;
  }

  async put(id: string, map: MapFile, savedAt: number): Promise<MapInfo> {
    const info = mapInfo(id, map, savedAt);
    this.maps.set(id, { info, json: JSON.stringify(map) });
    return info;
  }

  async remove(id: string): Promise<void> {
    this.maps.delete(id);
  }
}

const DB_NAME = 'age-of-serrano-mapas';
const DB_VERSION = 1;
/** Las fichas: la lista se lee entera sin traer los mapas. */
const INFO = 'fichas';
/** Cada mapa en JSON, con la misma clave que su ficha. */
const MAPS = 'mapas';

/** Abre (o crea) los mapas guardados del editor en el navegador. */
export function openIndexedDbMaps(
  factory: IDBFactory | undefined = globalThis.indexedDB,
): Promise<MapStore> {
  return new Promise((resolve, reject) => {
    if (!factory) {
      reject(new Error('este navegador no deja guardar mapas'));
      return;
    }
    const open = factory.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(INFO)) db.createObjectStore(INFO, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(MAPS)) db.createObjectStore(MAPS, { keyPath: 'id' });
    };
    open.onsuccess = () => resolve(new IndexedDbMaps(open.result));
    open.onerror = () => reject(open.error ?? new Error('no se pudo abrir el almacén de mapas'));
  });
}

class IndexedDbMaps implements MapStore {
  private readonly db: IDBDatabase;

  constructor(db: IDBDatabase) {
    this.db = db;
    db.onversionchange = () => db.close();
  }

  async list(): Promise<MapInfo[]> {
    const tx = this.db.transaction(INFO, 'readonly');
    return sortMaps(await request<MapInfo[]>(tx.objectStore(INFO).getAll()));
  }

  async get(id: string): Promise<unknown> {
    const tx = this.db.transaction(MAPS, 'readonly');
    const stored = await request<{ id: string; json: string } | undefined>(
      tx.objectStore(MAPS).get(id),
    );
    return stored ? (JSON.parse(stored.json) as unknown) : null;
  }

  async put(id: string, map: MapFile, savedAt: number): Promise<MapInfo> {
    const info = mapInfo(id, map, savedAt);
    const tx = this.db.transaction([INFO, MAPS], 'readwrite');
    tx.objectStore(MAPS).put({ id, json: JSON.stringify(map) });
    tx.objectStore(INFO).put(info);
    await finished(tx);
    return info;
  }

  async remove(id: string): Promise<void> {
    const tx = this.db.transaction([INFO, MAPS], 'readwrite');
    tx.objectStore(INFO).delete(id);
    tx.objectStore(MAPS).delete(id);
    await finished(tx);
  }
}

function request<T>(req: IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error ?? new Error('fallo del almacén de mapas'));
  });
}

function finished(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('no se pudo guardar el mapa'));
    tx.onabort = () => reject(tx.error ?? new Error('no se pudo guardar el mapa'));
  });
}
