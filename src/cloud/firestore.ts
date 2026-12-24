/**
 * Firestore por su API REST, con el token de la sesión de Firebase
 * Authentication y sin el SDK (como la aldea: docs/DECISIONS.md, 2026-11-04).
 * Lo justo para el equipo (docs/TEAM_DESIGN.md): leer, escribir, cambiar unos
 * campos, borrar, listar una colección y buscar por un campo. Lo que se puede o
 * no hacer lo deciden las reglas (firestore.rules), no este código.
 */

/** Lo que cabe en un campo: textos, números, sí o no, bytes (audio) o nada. */
export type FieldValue = string | number | boolean | Uint8Array | null;
export type Fields = Record<string, FieldValue>;

/** Un documento: su id (lo último de la ruta) y sus campos. */
export interface Doc {
  id: string;
  fields: Fields;
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Un campo tal como lo manda y lo devuelve la API REST. */
type RestValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { bytesValue: string }
  | { nullValue: null };

interface RestDoc {
  name?: string;
  fields?: Record<string, RestValue>;
}

/** Falla con lo que ha respondido Firestore (o sin conexión). */
export class FirestoreError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'FirestoreError';
  }
}

function toBase64(bytes: Uint8Array): string {
  let text = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    text += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(text);
}

function fromBase64(text: string): Uint8Array {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export function encodeValue(value: FieldValue): RestValue {
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (value instanceof Uint8Array) return { bytesValue: toBase64(value) };
  return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
}

export function decodeValue(value: RestValue): FieldValue {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('bytesValue' in value) return fromBase64(value.bytesValue);
  return null;
}

function encodeFields(fields: Fields): Record<string, RestValue> {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, encodeValue(v)]));
}

function decodeDoc(doc: RestDoc): Doc {
  const id = decodeURIComponent((doc.name ?? '').split('/').pop() ?? '');
  const fields: Fields = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) fields[k] = decodeValue(v);
  return { id, fields };
}

/** Una ruta de documento o colección, con cada parte codificada para la URL. */
function encodePath(path: string): string {
  return path
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
}

/** Cómo se compara el campo al buscar. */
export type WhereOp = 'igual' | 'mayor';

export interface Firestore {
  /** El documento, o null si no existe. */
  get(path: string): Promise<Doc | null>;
  /** Escribe el documento entero (lo crea o lo sustituye). */
  set(path: string, fields: Fields): Promise<void>;
  /** Cambia solo esos campos de un documento que ya existe. */
  update(path: string, fields: Fields): Promise<void>;
  remove(path: string): Promise<void>;
  /** Todos los documentos de una colección. */
  list(collection: string): Promise<Doc[]>;
  /** Los documentos de una colección con `field` igual a `value` (o mayor, con `op`). */
  where(collection: string, field: string, value: FieldValue, op?: WhereOp): Promise<Doc[]>;
}

/** Firestore del proyecto `projectId` con el token de la sesión. */
export function restFirestore(
  projectId: string,
  token: () => Promise<string | null>,
  fetcher: Fetch = (url, init) => fetch(url, init),
  base = 'https://firestore.googleapis.com/v1',
): Firestore {
  const root = `projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
  const url = (path: string): string => `${base}/${root}/${encodePath(path)}`;
  const request = async (target: string, init: RequestInit = {}): Promise<Response> => {
    const t = await token();
    if (!t) throw new FirestoreError(401, 'sin sesión');
    const response = await fetcher(target, {
      ...init,
      headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
    });
    return response;
  };
  const check = async (response: Response): Promise<void> => {
    if (response.ok) return;
    let detail = '';
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      detail = body.error?.message ?? '';
    } catch {
      // Sin cuerpo: basta el código.
    }
    throw new FirestoreError(
      response.status,
      `Firestore respondió ${response.status}${detail ? `: ${detail}` : ''}`,
    );
  };
  return {
    async get(path) {
      const response = await request(url(path));
      if (response.status === 404) return null;
      await check(response);
      return decodeDoc((await response.json()) as RestDoc);
    },
    async set(path, fields) {
      const response = await request(url(path), {
        method: 'PATCH',
        body: JSON.stringify({ fields: encodeFields(fields) }),
      });
      await check(response);
    },
    async update(path, fields) {
      const mask = Object.keys(fields)
        .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
        .join('&');
      const response = await request(`${url(path)}?${mask}&currentDocument.exists=true`, {
        method: 'PATCH',
        body: JSON.stringify({ fields: encodeFields(fields) }),
      });
      await check(response);
    },
    async remove(path) {
      const response = await request(url(path), { method: 'DELETE' });
      if (response.status === 404) return;
      await check(response);
    },
    async list(collection) {
      const docs: Doc[] = [];
      let pageToken = '';
      do {
        const query = `pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
        const response = await request(`${url(collection)}?${query}`);
        await check(response);
        const body = (await response.json()) as { documents?: RestDoc[]; nextPageToken?: string };
        docs.push(...(body.documents ?? []).map(decodeDoc));
        pageToken = body.nextPageToken ?? '';
      } while (pageToken);
      return docs;
    },
    async where(collection, field, value, op = 'igual') {
      // La colección cuelga de la raíz o de un documento: la consulta va a su padre.
      const parts = collection.split('/');
      const id = parts.pop()!;
      const parent = parts.length > 0 ? `/${encodePath(parts.join('/'))}` : '';
      const response = await request(`${base}/${root}${parent}:runQuery`, {
        method: 'POST',
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: id }],
            where: {
              fieldFilter: {
                field: { fieldPath: field },
                op: op === 'mayor' ? 'GREATER_THAN' : 'EQUAL',
                value: encodeValue(value),
              },
            },
          },
        }),
      });
      await check(response);
      const rows = (await response.json()) as { document?: RestDoc }[];
      return rows.flatMap((row) => (row.document ? [decodeDoc(row.document)] : []));
    },
  };
}

/** Firestore en memoria, para los tests y para probar en el propio ordenador. */
export class MemoryFirestore implements Firestore {
  readonly docs = new Map<string, Fields>();

  async get(path: string): Promise<Doc | null> {
    const fields = this.docs.get(path);
    return fields ? { id: path.split('/').pop()!, fields: { ...fields } } : null;
  }

  async set(path: string, fields: Fields): Promise<void> {
    this.docs.set(path, { ...fields });
  }

  async update(path: string, fields: Fields): Promise<void> {
    const current = this.docs.get(path);
    if (!current) throw new FirestoreError(404, 'no existe');
    this.docs.set(path, { ...current, ...fields });
  }

  async remove(path: string): Promise<void> {
    this.docs.delete(path);
  }

  async list(collection: string): Promise<Doc[]> {
    const depth = collection.split('/').length + 1;
    return [...this.docs.entries()]
      .filter(([path]) => path.startsWith(`${collection}/`) && path.split('/').length === depth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([path, fields]) => ({ id: path.split('/').pop()!, fields: { ...fields } }));
  }

  async where(
    collection: string,
    field: string,
    value: FieldValue,
    op: WhereOp = 'igual',
  ): Promise<Doc[]> {
    const matches = (own: FieldValue | undefined): boolean => {
      if (op === 'igual') return own === value;
      // Como Firestore: solo se comparan los del mismo tipo.
      return typeof own === typeof value && own != null && value !== null && own > value;
    };
    return (await this.list(collection)).filter((doc) => matches(doc.fields[field]));
  }
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Firestore en memoria que se guarda en el navegador (`localStorage`): para el
 * propio ordenador, donde no hay Firebase (el servidor de desarrollo y los e2e).
 * Sin reglas: quien ejecuta el juego en su ordenador ya tiene el código.
 */
export class StoredFirestore extends MemoryFirestore {
  private readonly storage: Store | null;
  private readonly key: string;

  constructor(storage: Store | null, key: string) {
    super();
    this.storage = storage;
    this.key = key;
    try {
      const saved = JSON.parse(storage?.getItem(key) ?? '{}') as Record<
        string,
        Record<string, FieldValue | { bytes: string }>
      >;
      for (const [path, fields] of Object.entries(saved)) {
        const decoded: Fields = {};
        for (const [k, v] of Object.entries(fields)) {
          decoded[k] =
            v !== null && typeof v === 'object' && 'bytes' in v ? fromBase64(v.bytes) : v;
        }
        this.docs.set(path, decoded);
      }
    } catch {
      // Nada guardado o roto: se empieza de cero.
    }
  }

  private save(): void {
    const out: Record<string, Record<string, FieldValue | { bytes: string }>> = {};
    for (const [path, fields] of this.docs) {
      out[path] = Object.fromEntries(
        Object.entries(fields).map(([k, v]) => [
          k,
          v instanceof Uint8Array ? { bytes: toBase64(v) } : v,
        ]),
      );
    }
    try {
      this.storage?.setItem(this.key, JSON.stringify(out));
    } catch {
      // Sin sitio en el navegador: se queda en memoria.
    }
  }

  override async set(path: string, fields: Fields): Promise<void> {
    await super.set(path, fields);
    this.save();
  }

  override async update(path: string, fields: Fields): Promise<void> {
    await super.update(path, fields);
    this.save();
  }

  override async remove(path: string): Promise<void> {
    await super.remove(path);
    this.save();
  }
}
