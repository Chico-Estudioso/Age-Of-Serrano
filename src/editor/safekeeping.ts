import type { MapFile } from '../data/map-format';
import type { MediaStore } from '../game/media-store';
import type { BackupMap } from './backup';
import type { CampaignDraft } from './campaign-doc';
import type { MapInfo, MapStore } from './map-store';

/**
 * La papelera y las copias automáticas del panel y del editor
 * (docs/PANEL_ADMIN.md, sección 9), para que no se pierda nada de lo que hace el
 * autor: lo que se borra y las voces que se sustituyen se quedan aquí 30 días, y
 * antes de poner al día una campaña (o de importar una copia) se guarda cómo
 * estaban todos los mapas y las campañas. Todo en este navegador: si se borran
 * sus datos, se va con ellos (para eso están «Exportar todo» y publicar).
 */
export type KeptKind = 'mapa' | 'archivo' | 'campana' | 'copia';

/** La ficha de algo guardado: lo que enseña la lista sin traer lo que pesa. */
export interface KeptInfo {
  id: string;
  kind: KeptKind;
  /** El id del mapa o de la campaña, o la ruta del archivo; vacío en una copia. */
  key: string;
  /** El nombre del mapa o de la campaña, la ruta del archivo o qué se iba a hacer. */
  title: string;
  /** Cuándo se guardó (ms desde 1970). */
  at: number;
  /** Lo que ocupa, más o menos, en bytes. */
  size: number;
  /** Es un archivo que se cambió por otro (no se borró). */
  replaced?: boolean;
  /** Lo que dice, si es una voz y se sabe. */
  said?: string;
}

export type KeptContent =
  | { kind: 'mapa'; map: BackupMap }
  | { kind: 'archivo'; path: string; blob: Blob }
  | { kind: 'campana'; draft: CampaignDraft }
  | { kind: 'copia'; maps: BackupMap[]; drafts: CampaignDraft[] };

/** Dónde se guarda (en el navegador; en los tests, en memoria). */
export interface KeptStore {
  /** Las fichas, lo más reciente primero. */
  list(): Promise<KeptInfo[]>;
  get(id: string): Promise<KeptContent | null>;
  put(info: KeptInfo, content: KeptContent): Promise<void>;
  remove(ids: readonly string[]): Promise<void>;
}

/** Lo que dura algo en la papelera. */
export const TRASH_DAYS = 30;
/** Las copias automáticas que se guardan: las últimas. */
export const MAX_SNAPSHOTS = 5;
/** Lo que puede ocupar la papelera; si se pasa, sale lo más viejo. */
export const MAX_TRASH_BYTES = 500 * 1024 * 1024;

const DAY = 24 * 60 * 60 * 1000;

export function sortKept(kept: readonly KeptInfo[]): KeptInfo[] {
  return [...kept].sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1));
}

/** Lo que ya toca tirar: lo de hace más de 30 días, las copias viejas y lo que no cabe. */
export function expiredKept(kept: readonly KeptInfo[], now: number): string[] {
  const out: string[] = [];
  let snapshots = 0;
  let bytes = 0;
  for (const info of sortKept(kept)) {
    if (info.kind === 'copia') {
      if (++snapshots > MAX_SNAPSHOTS) out.push(info.id);
      continue;
    }
    bytes += info.size;
    if (now - info.at > TRASH_DAYS * DAY || bytes > MAX_TRASH_BYTES) out.push(info.id);
  }
  return out;
}

/** Los archivos de la papelera que se pueden devolver a su sitio: de cada ruta que falta, el último. */
export function recoverableFiles(
  kept: readonly KeptInfo[],
  stored: (path: string) => boolean,
): KeptInfo[] {
  const seen = new Set<string>();
  return sortKept(kept).filter((info) => {
    if (info.kind !== 'archivo' || stored(info.key) || seen.has(info.key)) return false;
    seen.add(info.key);
    return true;
  });
}

const sizeOf = (value: unknown): number => JSON.stringify(value).length;

/** Guarda cosas en la papelera y hace las copias automáticas. */
export class Safekeeping {
  private last = 0;

  constructor(
    readonly store: KeptStore,
    private readonly now: () => number = Date.now,
  ) {}

  /** Un mapa que se va a borrar. */
  async keepMap(map: BackupMap, name: string): Promise<void> {
    await this.keep(
      { kind: 'mapa', key: map.id, title: name, size: sizeOf(map.map) },
      { kind: 'mapa', map },
    );
  }

  /** Un archivo que se va a borrar (o, con `replaced`, a cambiar por otro); de una voz, lo que dice. */
  async keepFile(
    path: string,
    blob: Blob,
    { replaced = false, said = null }: { replaced?: boolean; said?: string | null } = {},
  ): Promise<void> {
    await this.keep(
      {
        kind: 'archivo',
        key: path,
        title: path,
        size: blob.size,
        ...(replaced ? { replaced } : {}),
        ...(said ? { said } : {}),
      },
      { kind: 'archivo', path, blob },
    );
  }

  /** Una campaña que se va a borrar (sus mapas se quedan). */
  async keepDraft(draft: CampaignDraft): Promise<void> {
    await this.keep(
      { kind: 'campana', key: draft.id, title: draft.name, size: sizeOf(draft) },
      { kind: 'campana', draft },
    );
  }

  /**
   * La copia automática: cómo están ahora todos los mapas y las campañas.
   * `title`: qué se va a hacer («Antes de poner al día…»). Las voces no van
   * dentro: nada de esto las toca, y las que se borran van a la papelera.
   */
  async snapshot(title: string, maps: MapStore, drafts: readonly CampaignDraft[]): Promise<void> {
    const all: BackupMap[] = [];
    for (const info of await maps.list()) {
      all.push({ id: info.id, savedAt: info.savedAt, map: await maps.get(info.id) });
    }
    const content = { kind: 'copia' as const, maps: all, drafts: [...drafts] };
    await this.keep({ kind: 'copia', key: '', title, size: sizeOf(content) }, content);
  }

  private async keep(info: Omit<KeptInfo, 'id' | 'at'>, content: KeptContent): Promise<void> {
    const at = this.now();
    // Varias cosas en el mismo milisegundo: cada una con su clave, y en orden.
    this.last = Math.max(at, this.last + 1);
    await this.store.put({ ...info, id: `${info.kind}-${this.last.toString(36)}`, at }, content);
    const old = expiredKept(await this.store.list(), at);
    if (old.length > 0) await this.store.remove(old);
  }
}

/** Los mapas del editor con papelera: lo que se borra, se guarda antes en ella. */
export function mapsWithTrash(maps: MapStore, safe: Safekeeping): MapStore {
  return {
    list: () => maps.list(),
    get: (id) => maps.get(id),
    put: (id: string, map: MapFile, savedAt: number): Promise<MapInfo> =>
      maps.put(id, map, savedAt),
    remove: async (id) => {
      const info = (await maps.list()).find((m) => m.id === id);
      const map = await maps.get(id);
      if (info && map !== null) await safe.keepMap({ id, savedAt: info.savedAt, map }, info.name);
      await maps.remove(id);
    },
  };
}

/**
 * Las voces, retratos, música e ilustraciones con papelera: lo que se borra y lo
 * que se cambia por otra cosa. Si lo cambiado no cabe en la papelera, lo nuevo
 * se guarda igual (es lo que se acaba de grabar); si no cabe lo que se borra, no
 * se borra y se dice.
 */
export function mediaWithTrash(media: MediaStore, safe: Safekeeping): MediaStore {
  return {
    get: (path) => media.get(path),
    said: (path) => media.said(path),
    list: () => media.list(),
    put: async (path, blob, said) => {
      const before = await media.get(path);
      if (before && !(await sameBytes(before, blob))) {
        const old = { replaced: true, said: await media.said(path) };
        await safe.keepFile(path, before, old).catch(() => {});
      }
      await media.put(path, blob, said);
    },
    remove: async (path) => {
      const before = await media.get(path);
      if (before) await safe.keepFile(path, before, { said: await media.said(path) });
      await media.remove(path);
    },
  };
}

async function sameBytes(a: Blob, b: Blob): Promise<boolean> {
  if (a.size !== b.size) return false;
  const [x, y] = await Promise.all([a.arrayBuffer(), b.arrayBuffer()]);
  const [p, q] = [new Uint8Array(x), new Uint8Array(y)];
  return p.every((byte, k) => byte === q[k]);
}

/** En memoria, para los tests. */
export class MemoryKeptStore implements KeptStore {
  private readonly kept = new Map<string, { info: KeptInfo; content: KeptContent }>();

  async list(): Promise<KeptInfo[]> {
    return sortKept([...this.kept.values()].map((k) => k.info));
  }

  async get(id: string): Promise<KeptContent | null> {
    return this.kept.get(id)?.content ?? null;
  }

  async put(info: KeptInfo, content: KeptContent): Promise<void> {
    this.kept.set(info.id, { info, content });
  }

  async remove(ids: readonly string[]): Promise<void> {
    for (const id of ids) this.kept.delete(id);
  }
}

const DB_NAME = 'age-of-serrano-papelera';
const DB_VERSION = 1;
/** Las fichas: la lista se lee entera sin traer lo que pesa. */
const INFO = 'fichas';
/** Lo guardado, con la misma clave que su ficha. */
const CONTENT = 'contenido';

/** Abre (o crea) la papelera del navegador. */
export function openIndexedDbKept(
  factory: IDBFactory | undefined = globalThis.indexedDB,
): Promise<KeptStore> {
  return new Promise((resolve, reject) => {
    if (!factory) {
      reject(new Error('este navegador no deja guardar la papelera'));
      return;
    }
    const open = factory.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(INFO)) db.createObjectStore(INFO, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(CONTENT)) db.createObjectStore(CONTENT, { keyPath: 'id' });
    };
    open.onsuccess = () => resolve(new IndexedDbKept(open.result));
    open.onerror = () => reject(open.error ?? new Error('no se pudo abrir la papelera'));
  });
}

class IndexedDbKept implements KeptStore {
  private readonly db: IDBDatabase;

  constructor(db: IDBDatabase) {
    this.db = db;
    db.onversionchange = () => db.close();
  }

  async list(): Promise<KeptInfo[]> {
    const tx = this.db.transaction(INFO, 'readonly');
    return sortKept(await request<KeptInfo[]>(tx.objectStore(INFO).getAll()));
  }

  async get(id: string): Promise<KeptContent | null> {
    const tx = this.db.transaction(CONTENT, 'readonly');
    const stored = await request<{ id: string; content: KeptContent } | undefined>(
      tx.objectStore(CONTENT).get(id),
    );
    return stored?.content ?? null;
  }

  async put(info: KeptInfo, content: KeptContent): Promise<void> {
    const tx = this.db.transaction([INFO, CONTENT], 'readwrite');
    tx.objectStore(CONTENT).put({ id: info.id, content });
    tx.objectStore(INFO).put(info);
    await finished(tx, 'no cabe en la papelera');
  }

  async remove(ids: readonly string[]): Promise<void> {
    const tx = this.db.transaction([INFO, CONTENT], 'readwrite');
    for (const id of ids) {
      tx.objectStore(INFO).delete(id);
      tx.objectStore(CONTENT).delete(id);
    }
    await finished(tx, 'no se pudo vaciar la papelera');
  }
}

function request<T>(req: IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error ?? new Error('fallo de la papelera'));
  });
}

function finished(tx: IDBTransaction, problem: string): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(problem));
    tx.onabort = () => reject(tx.error ?? new Error(problem));
  });
}
