import { parseVillageState } from './village';
import type { VillageStore } from './village-store';

/**
 * La aldea en la nube: un documento de Firestore por cuenta (`aldeas/{uid}`) con
 * el estado entero en un texto. Se usa la API REST con el token de la sesión, sin
 * el SDK de Firestore (docs/VILLAGE_DESIGN.md, apartado 9).
 */
export interface CloudDoc {
  /** El texto guardado, o null si aún no hay. Falla sin conexión o si la nube no responde. */
  read(): Promise<string | null>;
  write(text: string): Promise<void>;
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** El documento de la aldea de `uid` en el Firestore del proyecto. */
export function firestoreDoc(
  projectId: string,
  uid: string,
  token: () => Promise<string | null>,
  fetcher: Fetch = (url, init) => fetch(url, init),
): CloudDoc {
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents/aldeas/${encodeURIComponent(uid)}`;
  const headers = async (): Promise<Record<string, string>> => {
    const t = await token();
    if (!t) throw new Error('sin sesión');
    return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
  };
  return {
    async read() {
      const response = await fetcher(url, { headers: await headers() });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Firestore respondió ${response.status}`);
      const doc = (await response.json()) as { fields?: { estado?: { stringValue?: string } } };
      return doc.fields?.estado?.stringValue ?? null;
    },
    async write(text) {
      const response = await fetcher(url, {
        method: 'PATCH',
        headers: await headers(),
        body: JSON.stringify({ fields: { estado: { stringValue: text } } }),
      });
      if (!response.ok) throw new Error(`Firestore respondió ${response.status}`);
    },
  };
}

type Flags = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Falla si `promise` tarda más de `ms`. */
function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('la nube no responde')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/** La aldea en la nube, con `synced` para esperar a que suba lo último guardado. */
export interface SyncedVillageStore extends VillageStore {
  /** Termina cuando lo guardado hasta ahora ha subido o no ha podido subir. */
  synced(): Promise<void>;
}

/**
 * La aldea en la nube con una copia en el aparato. Al abrirla manda la de la nube
 * (y se copia en el aparato), salvo que lo último que se guardó aquí no llegara a
 * subir: entonces se sube y manda esta. Guardar es al momento en el aparato; la
 * subida va detrás, en orden y solo con lo último. Sin conexión se juega con la
 * copia y se sube la próxima vez que se abra. Si dos aparatos cambian la aldea sin
 * conexión, queda la que suba la última.
 */
export function syncedVillageStore(
  cloud: CloudDoc,
  local: VillageStore,
  flags: Flags | null,
  pendingKey: string,
  timeoutMs = 6000,
): SyncedVillageStore {
  const pending = (): boolean => {
    try {
      return flags?.getItem(pendingKey) === '1';
    } catch {
      return false;
    }
  };
  const mark = (on: boolean): void => {
    try {
      if (on) flags?.setItem(pendingKey, '1');
      else flags?.removeItem(pendingKey);
    } catch {
      // Sin almacenamiento: la próxima vez manda la nube.
    }
  };
  /** Lo último guardado que aún no ha subido. */
  let waiting: string | null = null;
  let queue: Promise<void> = Promise.resolve();
  const sync = (): Promise<void> => {
    queue = queue.then(async () => {
      const text = waiting;
      if (text === null) return;
      waiting = null;
      try {
        await within(cloud.write(text), timeoutMs);
        // Si mientras tanto se ha guardado otra, sigue pendiente.
        if (waiting === null) mark(false);
      } catch {
        // Sigue pendiente: sube al abrirla otra vez.
      }
    });
    return queue;
  };
  const upload = (text: string): Promise<void> => {
    mark(true);
    waiting = text;
    return sync();
  };
  return {
    async load() {
      const mine = await local.load();
      if (mine && pending()) {
        await upload(JSON.stringify(mine));
        return mine;
      }
      let text: string | null;
      try {
        text = await within(cloud.read(), timeoutMs);
      } catch {
        // Sin conexión: la copia del aparato.
        return mine;
      }
      if (text === null) {
        // La primera vez con la nube: sube la del aparato, si la hay.
        if (mine) await upload(JSON.stringify(mine));
        return mine;
      }
      const theirs = parseVillageState(JSON.parse(text));
      await local.save(theirs);
      return theirs;
    },
    async save(state) {
      await local.save(state);
      void upload(JSON.stringify(state));
    },
    synced: () => queue,
  };
}
