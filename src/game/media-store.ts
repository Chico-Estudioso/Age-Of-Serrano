/**
 * Voces y retratos que no vienen con el juego: los de las misiones que se
 * importan en paquete y los que se suben en el editor. Se guardan en el
 * navegador con su ruta (`voces/<nombre>.m4a`, `retratos/<nombre>.png`), la
 * misma que tendrían en `public/`; la partida los busca aquí antes. Una voz
 * puede ser AAC o WAV (las convertidas en el editor): lo dice el tipo del archivo.
 */
export interface MediaStore {
  get(path: string): Promise<Blob | null>;
  /**
   * Lo que decía la línea al grabar esa voz (null si no se sabe): si después
   * cambia el texto, se puede avisar.
   */
  said(path: string): Promise<string | null>;
  /** Guarda el archivo (y, de una voz, lo que dice). */
  put(path: string, blob: Blob, said?: string | null): Promise<void>;
  /** Las rutas guardadas. */
  list(): Promise<string[]>;
  /** Lo borra (si no está, nada). */
  remove(path: string): Promise<void>;
}

// Las rutas y la comprobación del contenido, aparte: las usa también tools/campaigns/install.ts.
export { isMediaPath, looksLike, mediaFile, mediaKey } from './media-paths.ts';

/** El tipo para el navegador de cada archivo. */
export function mediaType(path: string): string {
  if (path.endsWith('.png')) return 'image/png';
  if (path.endsWith('.jpg')) return 'image/jpeg';
  if (path.endsWith('.mp3')) return 'audio/mpeg';
  return path.endsWith('.wav') ? 'audio/wav' : 'audio/mp4';
}

/**
 * Direcciones para la partida de los archivos guardados en el navegador (las
 * rutas que no están no salen: se usan las de `public/`).
 */
export async function localMediaUrls(
  store: MediaStore | null,
  paths: readonly string[],
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (!store) return urls;
  const saved = new Set(await store.list());
  for (const path of new Set(paths)) {
    if (!saved.has(path)) continue;
    const blob = await store.get(path);
    if (blob) urls.set(path, URL.createObjectURL(blob));
  }
  return urls;
}

/** Almacén en memoria, para los tests. */
export class MemoryMediaStore implements MediaStore {
  readonly files = new Map<string, Blob>();
  readonly texts = new Map<string, string>();

  async get(path: string): Promise<Blob | null> {
    return this.files.get(path) ?? null;
  }

  async said(path: string): Promise<string | null> {
    return this.texts.get(path) ?? null;
  }

  async put(path: string, blob: Blob, said?: string | null): Promise<void> {
    this.files.set(path, blob);
    if (said) this.texts.set(path, said);
    else this.texts.delete(path);
  }

  async list(): Promise<string[]> {
    return [...this.files.keys()].sort();
  }

  async remove(path: string): Promise<void> {
    this.files.delete(path);
    this.texts.delete(path);
  }
}

const DB_NAME = 'age-of-serrano-archivos';
const DB_VERSION = 1;
const FILES = 'archivos';

/** Abre (o crea) las voces y retratos guardados en el navegador. */
export function openIndexedDbMedia(
  factory: IDBFactory | undefined = globalThis.indexedDB,
): Promise<MediaStore> {
  return new Promise((resolve, reject) => {
    if (!factory) {
      reject(new Error('este navegador no deja guardar archivos'));
      return;
    }
    const open = factory.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(FILES)) db.createObjectStore(FILES, { keyPath: 'path' });
    };
    open.onsuccess = () => resolve(new IndexedDbMedia(open.result));
    open.onerror = () => reject(open.error ?? new Error('no se pudo abrir el almacén de archivos'));
  });
}

interface StoredMedia {
  path: string;
  blob: Blob;
  said?: string;
}

class IndexedDbMedia implements MediaStore {
  private readonly db: IDBDatabase;

  constructor(db: IDBDatabase) {
    this.db = db;
    db.onversionchange = () => db.close();
  }

  private read(path: string): Promise<StoredMedia | undefined> {
    const tx = this.db.transaction(FILES, 'readonly');
    return request<StoredMedia | undefined>(tx.objectStore(FILES).get(path));
  }

  async get(path: string): Promise<Blob | null> {
    return (await this.read(path))?.blob ?? null;
  }

  async said(path: string): Promise<string | null> {
    return (await this.read(path))?.said ?? null;
  }

  async put(path: string, blob: Blob, said?: string | null): Promise<void> {
    const tx = this.db.transaction(FILES, 'readwrite');
    const stored: StoredMedia = { path, blob, ...(said ? { said } : {}) };
    tx.objectStore(FILES).put(stored);
    await finished(tx, 'no se pudo guardar el archivo');
  }

  async remove(path: string): Promise<void> {
    const tx = this.db.transaction(FILES, 'readwrite');
    tx.objectStore(FILES).delete(path);
    await finished(tx, 'no se pudo borrar el archivo');
  }

  async list(): Promise<string[]> {
    const tx = this.db.transaction(FILES, 'readonly');
    const keys = await request<IDBValidKey[]>(tx.objectStore(FILES).getAllKeys());
    return keys.map(String).sort();
  }
}

function finished(tx: IDBTransaction, problem: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(problem));
    tx.onabort = () => reject(tx.error ?? new Error(problem));
  });
}

function request<T>(req: IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error ?? new Error('fallo del almacén de archivos'));
  });
}
