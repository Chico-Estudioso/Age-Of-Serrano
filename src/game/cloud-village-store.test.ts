import { describe, expect, it } from 'vitest';
import { VILLAGE } from '../data/village';
import { type CloudDoc, firestoreDoc, syncedVillageStore } from './cloud-village-store';
import { newVillage, type VillageState } from './village';
import type { VillageStore } from './village-store';

const KEY = 'pendiente';

/** Una nube de mentira: lo que tiene, si hay conexión y lo que se ha subido. */
class FakeCloud {
  text: string | null;
  online = true;
  readonly writes: VillageState[] = [];
  readonly doc: CloudDoc = {
    read: () => (this.online ? Promise.resolve(this.text) : Promise.reject(new Error('sin red'))),
    write: (text: string) => {
      if (!this.online) return Promise.reject(new Error('sin red'));
      this.text = text;
      this.writes.push(JSON.parse(text) as VillageState);
      return Promise.resolve();
    },
  };

  constructor(initial: VillageState | null = null) {
    this.text = initial ? JSON.stringify(initial) : null;
  }
}

class MemoryStore {
  readonly impl: VillageStore = {
    load: () => Promise.resolve(this.state),
    save: (s: VillageState) => {
      this.state = s;
      return Promise.resolve();
    },
  };

  constructor(public state: VillageState | null = null) {}
}

function memoryFlags() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

const village = (respect: number): VillageState => ({ ...newVillage(VILLAGE), respect });

describe('aldea en la nube', () => {
  it('la primera vez sube la del aparato; luego manda la de la nube y se copia aquí', async () => {
    const cloud = new FakeCloud();
    const local = new MemoryStore(village(5));
    const store = syncedVillageStore(cloud.doc, local.impl, memoryFlags(), KEY);
    expect(await store.load()).toEqual(village(5));
    expect(cloud.writes).toEqual([village(5)]);

    // Otro aparato la cambia: al abrirla aquí, manda la de la nube.
    cloud.text = JSON.stringify(village(9));
    expect(await store.load()).toEqual(village(9));
    expect(local.state).toEqual(village(9));
  });

  it('guardar es al momento aquí y sube detrás, solo lo último', async () => {
    const cloud = new FakeCloud(village(0));
    const local = new MemoryStore();
    const store = syncedVillageStore(cloud.doc, local.impl, memoryFlags(), KEY);
    await store.save(village(1));
    await store.save(village(2));
    await store.save(village(3));
    expect(local.state).toEqual(village(3));
    await store.synced();
    expect(cloud.writes.at(-1)).toEqual(village(3));
    expect(cloud.writes).not.toContainEqual(village(2));
  });

  it('sin conexión se juega con la copia, y al volver la conexión manda la de aquí', async () => {
    const cloud = new FakeCloud(village(0));
    const local = new MemoryStore(village(0));
    const flags = memoryFlags();
    const store = syncedVillageStore(cloud.doc, local.impl, flags, KEY);
    cloud.online = false;
    expect(await store.load()).toEqual(village(0));
    await store.save(village(4));
    await store.synced();
    expect(flags.getItem(KEY)).toBe('1');

    // Con conexión otra vez, lo de aquí es más nuevo que lo de la nube: se sube.
    cloud.online = true;
    expect(await store.load()).toEqual(village(4));
    expect(JSON.parse(cloud.text!)).toEqual(village(4));
    expect(flags.getItem(KEY)).toBeNull();
  });

  it('si la nube no responde a tiempo, la copia del aparato', async () => {
    const hung: CloudDoc = { read: () => new Promise(() => {}), write: () => Promise.resolve() };
    const store = syncedVillageStore(hung, new MemoryStore(village(2)).impl, null, KEY, 10);
    expect(await store.load()).toEqual(village(2));
  });

  it('una aldea estropeada en la nube falla, como en el aparato', async () => {
    const cloud = new FakeCloud();
    cloud.text = JSON.stringify({ ...village(1), version: 99 });
    const store = syncedVillageStore(cloud.doc, new MemoryStore().impl, memoryFlags(), KEY);
    await expect(store.load()).rejects.toThrow(/Aldea/);
  });
});

describe('documento de Firestore', () => {
  type Call = { url: string; init: RequestInit | undefined };
  const fetcher =
    (calls: Call[], response: () => Response) => (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return Promise.resolve(response());
    };

  it('lee y escribe aldeas/{uid} con el token de la sesión', async () => {
    const calls: Call[] = [];
    const body = { fields: { estado: { stringValue: '{"a":1}' } } };
    const doc = firestoreDoc(
      'age-of-serrano',
      'abc',
      () => Promise.resolve('tok'),
      fetcher(calls, () => new Response(JSON.stringify(body), { status: 200 })),
    );
    expect(await doc.read()).toBe('{"a":1}');
    await doc.write('{"b":2}');
    expect(calls[0]!.url).toBe(
      'https://firestore.googleapis.com/v1/projects/age-of-serrano/databases/(default)/documents/aldeas/abc',
    );
    expect(calls[0]!.init?.headers).toMatchObject({ Authorization: 'Bearer tok' });
    expect(calls[1]!.init?.method).toBe('PATCH');
    expect(JSON.parse(calls[1]!.init!.body as string)).toEqual({
      fields: { estado: { stringValue: '{"b":2}' } },
    });
  });

  it('sin documento, null; con un error o sin sesión, falla', async () => {
    const missing = firestoreDoc(
      'p',
      'u',
      () => Promise.resolve('t'),
      fetcher([], () => new Response('', { status: 404 })),
    );
    expect(await missing.read()).toBeNull();
    const denied = firestoreDoc(
      'p',
      'u',
      () => Promise.resolve('t'),
      fetcher([], () => new Response('', { status: 403 })),
    );
    await expect(denied.read()).rejects.toThrow(/403/);
    await expect(denied.write('x')).rejects.toThrow(/403/);
    const signedOut = firestoreDoc(
      'p',
      'u',
      () => Promise.resolve(null),
      fetcher([], () => new Response('{}')),
    );
    await expect(signedOut.read()).rejects.toThrow(/sesión/);
  });
});
