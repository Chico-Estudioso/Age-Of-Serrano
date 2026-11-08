import { describe, expect, it } from 'vitest';
import {
  decodeValue,
  encodeValue,
  FirestoreError,
  MemoryFirestore,
  restFirestore,
  StoredFirestore,
} from './firestore';

/** Un fetch de mentira que apunta lo que se le pide y responde lo que toca. */
function fakeFetch(responses: { status: number; body?: unknown }[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetcher = async (url: string, init?: RequestInit): Promise<Response> => {
    calls.push({ url, init });
    const next = responses.shift() ?? { status: 200, body: {} };
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), {
      status: next.status,
    });
  };
  return { calls, fetcher };
}

const BASE = 'https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents';

describe('Firestore por su API REST', () => {
  it('cada tipo de campo va y vuelve igual', () => {
    for (const v of ['hola', 3, 2.5, true, false, null, new Uint8Array([0, 255, 7])]) {
      expect(decodeValue(encodeValue(v))).toEqual(v);
    }
    expect(encodeValue(3)).toEqual({ integerValue: '3' });
    expect(encodeValue(new Uint8Array([82, 73, 70, 70]))).toEqual({ bytesValue: 'UklGRg==' });
  });

  it('lee un documento con el token de la sesión; si no existe, null', async () => {
    const { calls, fetcher } = fakeFetch([
      {
        status: 200,
        body: { name: `${BASE}/equipo/ana%40x.com`, fields: { nombre: { stringValue: 'Ana' } } },
      },
      { status: 404 },
    ]);
    const db = restFirestore('p', async () => 'tok', fetcher);
    expect(await db.get('equipo/ana@x.com')).toEqual({
      id: 'ana@x.com',
      fields: { nombre: 'Ana' },
    });
    expect(calls[0]!.url).toBe(`${BASE}/equipo/ana%40x.com`);
    expect(new Headers(calls[0]!.init?.headers).get('Authorization')).toBe('Bearer tok');
    expect(await db.get('equipo/nadie@x.com')).toBeNull();
  });

  it('sin sesión no pide nada; un error dice lo que ha respondido Firestore', async () => {
    const { calls, fetcher } = fakeFetch([
      { status: 403, body: { error: { message: 'Missing or insufficient permissions.' } } },
    ]);
    await expect(restFirestore('p', async () => null, fetcher).get('a/b')).rejects.toThrow(
      'sin sesión',
    );
    expect(calls).toHaveLength(0);
    const error = await restFirestore('p', async () => 't', fetcher)
      .set('a/b', { x: 1 })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(FirestoreError);
    expect((error as FirestoreError).status).toBe(403);
    expect((error as Error).message).toBe(
      'Firestore respondió 403: Missing or insufficient permissions.',
    );
  });

  it('cambiar unos campos manda la máscara y que el documento exista', async () => {
    const { calls, fetcher } = fakeFetch([{ status: 200, body: {} }]);
    await restFirestore('p', async () => 't', fetcher).update('voces/v1', {
      estado: 'enviada',
      partes: 2,
    });
    expect(calls[0]!.init?.method).toBe('PATCH');
    expect(calls[0]!.url).toBe(
      `${BASE}/voces/v1?updateMask.fieldPaths=estado&updateMask.fieldPaths=partes&currentDocument.exists=true`,
    );
    expect(JSON.parse(String(calls[0]!.init?.body))).toEqual({
      fields: { estado: { stringValue: 'enviada' }, partes: { integerValue: '2' } },
    });
  });

  it('lista por páginas y busca por un campo', async () => {
    const doc = (id: string) => ({ name: `${BASE}/equipo/${id}`, fields: {} });
    const { calls, fetcher } = fakeFetch([
      { status: 200, body: { documents: [doc('a')], nextPageToken: 'siguiente' } },
      { status: 200, body: { documents: [doc('b')] } },
      { status: 200, body: [{ readTime: 'x' }, { document: doc('c') }] },
    ]);
    const db = restFirestore('p', async () => 't', fetcher);
    expect((await db.list('equipo')).map((d) => d.id)).toEqual(['a', 'b']);
    expect(calls[1]!.url).toContain('pageToken=siguiente');
    expect((await db.where('voces', 'para', 'ana@x.com')).map((d) => d.id)).toEqual(['c']);
    expect(calls[2]!.url).toBe(`${BASE}:runQuery`);
    expect(JSON.parse(String(calls[2]!.init?.body)).structuredQuery.where.fieldFilter).toEqual({
      field: { fieldPath: 'para' },
      op: 'EQUAL',
      value: { stringValue: 'ana@x.com' },
    });
  });

  it('borrar lo que no existe no falla', async () => {
    const { fetcher } = fakeFetch([{ status: 404 }]);
    await expect(restFirestore('p', async () => 't', fetcher).remove('a/b')).resolves.toBe(
      undefined,
    );
  });
});

describe('Firestore en el navegador (el propio ordenador)', () => {
  it('en memoria: listar solo los de esa colección, no los de más abajo', async () => {
    const db = new MemoryFirestore();
    await db.set('voces/v1', { para: 'a' });
    await db.set('voces/v1/partes/0', { datos: new Uint8Array([1]) });
    await db.set('voces/v2', { para: 'b' });
    expect((await db.list('voces')).map((d) => d.id)).toEqual(['v1', 'v2']);
    expect((await db.where('voces', 'para', 'b')).map((d) => d.id)).toEqual(['v2']);
    await expect(db.update('voces/v9', { para: 'c' })).rejects.toThrow('no existe');
  });

  it('se guarda y se vuelve a leer, también el audio', async () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    const db = new StoredFirestore(storage, 'k');
    await db.set('voces/v1/partes/0', { datos: new Uint8Array([82, 73, 70, 70]) });
    await db.set('equipo/ana@x.com', { nombre: 'Ana', voces: true });
    const again = new StoredFirestore(storage, 'k');
    expect(await again.get('voces/v1/partes/0')).toEqual({
      id: '0',
      fields: { datos: new Uint8Array([82, 73, 70, 70]) },
    });
    expect((await again.get('equipo/ana@x.com'))?.fields).toEqual({ nombre: 'Ana', voces: true });
  });
});
