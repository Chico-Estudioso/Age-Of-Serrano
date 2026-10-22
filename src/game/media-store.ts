/**
 * Voces y retratos que no vienen con el juego: los de las misiones que se
 * importan en paquete y los que se suben en el editor. Se guardan en el
 * navegador con su ruta (`voces/<nombre>.m4a`, `retratos/<nombre>.png`), la
 * misma que tendrían en `public/`; la partida los busca aquí antes.
 */
export interface MediaStore {
  get(path: string): Promise<Blob | null>;
  put(path: string, blob: Blob): Promise<void>;
  /** Las rutas guardadas. */
  list(): Promise<string[]>;
}

/** Las rutas que se pueden guardar: voces en AAC y retratos en PNG, con nombre estable. */
export function isMediaPath(path: string): boolean {
  return /^(voces\/[a-z0-9-]{1,60}\.m4a|retratos\/[a-z0-9-]{1,40}\.png)$/.test(path);
}

/**
 * ¿Es de verdad lo que dice su ruta? Un `.m4a` lleva `ftyp` en el byte 4 y un
 * PNG empieza con su firma. Sirve también para no tomar por voz la página de
 * "no encontrado" que algunos servidores devuelven en su lugar.
 */
export function looksLike(path: string, bytes: Uint8Array): boolean {
  if (path.endsWith('.m4a')) {
    return bytes.length >= 8 && String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp';
  }
  if (path.endsWith('.png')) {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return png.every((b, k) => bytes[k] === b);
  }
  return false;
}

/** El tipo para el navegador de cada ruta. */
export function mediaType(path: string): string {
  return path.endsWith('.png') ? 'image/png' : 'audio/mp4';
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

  async get(path: string): Promise<Blob | null> {
    return this.files.get(path) ?? null;
  }

  async put(path: string, blob: Blob): Promise<void> {
    this.files.set(path, blob);
  }

  async list(): Promise<string[]> {
    return [...this.files.keys()].sort();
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

class IndexedDbMedia implements MediaStore {
  constructor(private readonly db: IDBDatabase) {
    db.onversionchange = () => db.close();
  }

  async get(path: string): Promise<Blob | null> {
    const tx = this.db.transaction(FILES, 'readonly');
    const stored = await request<{ path: string; blob: Blob } | undefined>(
      tx.objectStore(FILES).get(path),
    );
    return stored?.blob ?? null;
  }

  async put(path: string, blob: Blob): Promise<void> {
    const tx = this.db.transaction(FILES, 'readwrite');
    tx.objectStore(FILES).put({ path, blob });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('no se pudo guardar el archivo'));
      tx.onabort = () => reject(tx.error ?? new Error('no se pudo guardar el archivo'));
    });
  }

  async list(): Promise<string[]> {
    const tx = this.db.transaction(FILES, 'readonly');
    const keys = await request<IDBValidKey[]>(tx.objectStore(FILES).getAllKeys());
    return keys.map(String).sort();
  }
}

function request<T>(req: IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error ?? new Error('fallo del almacén de archivos'));
  });
}
