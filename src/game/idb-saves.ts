import type { WorldSnapshot } from '../sim/snapshot';
import type { CampaignChoice } from './campaign';
import {
  type SavedGame,
  type SavedView,
  type SaveInfo,
  type SaveStore,
  saveInfo,
  sortSaves,
} from './saves';

const DB_NAME = 'age-of-serrano';
const DB_VERSION = 1;
/** Lo que enseña la lista: se lee entero sin traer los mundos, que pesan. */
const INFO = 'partidas';
/** El mundo de cada partida, en JSON, con la misma clave que su ficha. */
const STATES = 'estados';

interface StoredState {
  id: string;
  snapshot: string;
  view: SavedView | null;
  /** Las guardadas antes de las campañas no lo tienen. */
  campaign?: CampaignChoice | null;
}

/** Abre (o crea) la base de datos de partidas guardadas del navegador. */
export function openIndexedDbSaves(
  factory: IDBFactory | undefined = globalThis.indexedDB,
): Promise<SaveStore> {
  return new Promise((resolve, reject) => {
    if (!factory) {
      reject(new Error('este navegador no deja guardar partidas'));
      return;
    }
    const open = factory.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(INFO)) db.createObjectStore(INFO, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(STATES)) db.createObjectStore(STATES, { keyPath: 'id' });
    };
    open.onsuccess = () => resolve(new IndexedDbSaves(open.result));
    open.onerror = () => reject(open.error ?? new Error('no se pudo abrir el almacén'));
  });
}

class IndexedDbSaves implements SaveStore {
  constructor(private readonly db: IDBDatabase) {
    // Si otra pestaña abre una versión más nueva de la base de datos, se la deja pasar.
    db.onversionchange = () => db.close();
  }

  async list(): Promise<SaveInfo[]> {
    const tx = this.db.transaction(INFO, 'readonly');
    const all = await request<SaveInfo[]>(tx.objectStore(INFO).getAll());
    return sortSaves(all);
  }

  async get(id: string): Promise<SavedGame | null> {
    const tx = this.db.transaction([INFO, STATES], 'readonly');
    const [info, state] = await Promise.all([
      request<SaveInfo | undefined>(tx.objectStore(INFO).get(id)),
      request<StoredState | undefined>(tx.objectStore(STATES).get(id)),
    ]);
    if (!info || !state) return null;
    return {
      ...info,
      snapshot: JSON.parse(state.snapshot) as WorldSnapshot,
      view: state.view,
      campaign: state.campaign ?? null,
    };
  }

  async put(game: SavedGame): Promise<void> {
    const tx = this.db.transaction([INFO, STATES], 'readwrite');
    const state: StoredState = {
      id: game.id,
      snapshot: JSON.stringify(game.snapshot),
      view: game.view,
      campaign: game.campaign ?? null,
    };
    tx.objectStore(STATES).put(state);
    tx.objectStore(INFO).put(saveInfo(game));
    await finished(tx);
  }

  async remove(id: string): Promise<void> {
    const tx = this.db.transaction([INFO, STATES], 'readwrite');
    tx.objectStore(INFO).delete(id);
    tx.objectStore(STATES).delete(id);
    await finished(tx);
  }
}

function request<T>(req: IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error ?? new Error('falló la lectura'));
  });
}

/** Espera a que la transacción se escriba entera (o falle entera). */
function finished(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('falló la escritura'));
    tx.onabort = () => reject(tx.error ?? new Error('se canceló la escritura'));
  });
}
