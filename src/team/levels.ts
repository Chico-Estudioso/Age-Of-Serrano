import type { Doc, Fields, Firestore } from '../cloud/firestore';

/**
 * Los niveles del equipo (docs/TEAM_DESIGN.md, fase 3): el autor encarga una
 * misión a un colaborador con permiso de niveles; este la hace en su editor, la
 * guarda en la nube y la envía; el autor la acepta en su editor o pide cambios.
 */

export type LevelState = 'asignado' | 'enviado' | 'aceptado' | 'cambios';

export const LEVEL_STATES: Readonly<Record<LevelState, string>> = {
  asignado: 'Por hacer',
  enviado: 'Para revisar',
  aceptado: 'Aceptado',
  cambios: 'Con cambios pedidos',
};

/** Una misión encargada (un documento de `niveles`); el mapa va aparte, en trozos. */
export interface LevelRequest {
  id: string;
  /** Correo del colaborador. */
  para: string;
  nombre: string;
  notas: string;
  estado: LevelState;
  /** Lo que dice el autor al pedir cambios. */
  comentario: string;
  /** Lo que dice el colaborador al enviarla. */
  respuesta: string;
  /** Id del mapa en el editor del autor del que se partió (o '' si era nuevo). */
  origen: string;
  partes: number;
  actualizada: number;
}

export const LEVEL_COLLECTION = 'niveles';
/** Letras por trozo del mapa: con tildes, cada una puede ocupar hasta 3 bytes, y un documento no pasa de 1 MiB. */
export const LEVEL_PART_CHARS = 300_000;
/** Trozos como mucho (como en las reglas): mapas de hasta 4,8 millones de letras. */
export const MAX_LEVEL_PARTS = 16;
export const MAX_LEVEL_NAME = 80;

const STATES: readonly LevelState[] = ['asignado', 'enviado', 'aceptado', 'cambios'];

/** Un id nuevo para una misión encargada (la hora y algo de azar, de la interfaz). */
export function newLevelId(now: number, random: number): string {
  return `nivel-${now.toString(36)}-${Math.floor(random * 36 ** 4).toString(36)}`;
}

/** Dónde guarda el colaborador su copia en el editor. */
export function localLevelMapId(levelId: string): string {
  return `equipo-${levelId}`;
}

export function newLevelRequest(input: {
  id: string;
  para: string;
  name: string;
  notes: string;
  origin: string;
  now: number;
}): LevelRequest {
  return {
    id: input.id,
    para: input.para,
    nombre: input.name.trim().slice(0, MAX_LEVEL_NAME),
    notas: input.notes.trim().slice(0, 500),
    estado: 'asignado',
    comentario: '',
    respuesta: '',
    origen: input.origin,
    partes: 0,
    actualizada: input.now,
  };
}

/** Un texto largo en trozos que caben en un documento. */
export function splitText(text: string, size = LEVEL_PART_CHARS): string[] {
  const parts: string[] = [];
  for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size));
  return parts.length > 0 ? parts : [''];
}

/** Por qué no se puede subir ese mapa (o null si se puede). */
export function levelProblem(json: string): string | null {
  if (!json) return 'El mapa está vacío.';
  if (splitText(json).length > MAX_LEVEL_PARTS) return 'El mapa es demasiado grande para la nube.';
  return null;
}

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export function levelFromDoc(doc: Doc): LevelRequest | null {
  const f = doc.fields;
  if (typeof f.para !== 'string' || typeof f.nombre !== 'string') return null;
  return {
    id: doc.id,
    para: f.para,
    nombre: f.nombre.slice(0, MAX_LEVEL_NAME),
    notas: text(f.notas, 500),
    estado: STATES.includes(f.estado as LevelState) ? (f.estado as LevelState) : 'asignado',
    comentario: text(f.comentario, 500),
    respuesta: text(f.respuesta, 500),
    origen: text(f.origen, 200),
    partes: Math.min(MAX_LEVEL_PARTS, Math.max(0, Math.floor(num(f.partes)))),
    actualizada: num(f.actualizada),
  };
}

export function levelFields(level: LevelRequest): Fields {
  const fields: Fields = { ...level };
  delete fields.id;
  return fields;
}

/** Primero lo que hay que hacer: con cambios pedidos y por hacer; luego para revisar y aceptados. */
export function sortLevels(levels: readonly LevelRequest[]): LevelRequest[] {
  const order: Record<LevelState, number> = { cambios: 0, asignado: 1, enviado: 2, aceptado: 3 };
  return [...levels].sort(
    (a, b) => order[a.estado] - order[b.estado] || a.nombre.localeCompare(b.nombre),
  );
}

/**
 * Los niveles en Firestore: un documento por misión encargada en `niveles` y su
 * mapa (JSON) en `niveles/{id}/partes/{n}`. Lo que puede hacer cada uno lo
 * deciden las reglas: el autor, todo; el colaborador, guardar y enviar el suyo.
 */
export interface LevelStore {
  all(): Promise<LevelRequest[]>;
  mine(email: string): Promise<LevelRequest[]>;
  /** Encarga una misión partiendo de ese mapa (el autor). */
  assign(level: LevelRequest, json: string): Promise<void>;
  /** Guarda el mapa en la nube sin enviarlo (el colaborador). */
  save(level: LevelRequest, json: string, now: number): Promise<void>;
  /** Guarda el mapa y lo envía con un mensaje (el colaborador). */
  send(level: LevelRequest, json: string, message: string, now: number): Promise<void>;
  /** El mapa (JSON) tal como está en la nube. */
  map(level: LevelRequest): Promise<string>;
  accept(id: string, now: number): Promise<void>;
  /** Pide cambios con un comentario (el autor). */
  changes(id: string, comment: string, now: number): Promise<void>;
  remove(level: LevelRequest): Promise<void>;
}

export function firestoreLevelStore(db: Firestore): LevelStore {
  const path = (id: string) => `${LEVEL_COLLECTION}/${id}`;
  const part = (id: string, n: number) => `${LEVEL_COLLECTION}/${id}/partes/${n}`;
  const read = (docs: Doc[]) => docs.flatMap((doc) => levelFromDoc(doc) ?? []);
  /** Sube el mapa en trozos y quita los que sobren de una versión más larga. */
  const upload = async (level: LevelRequest, json: string): Promise<number> => {
    const problem = levelProblem(json);
    if (problem) throw new Error(problem);
    const parts = splitText(json);
    for (const [n, datos] of parts.entries()) await db.set(part(level.id, n), { datos });
    for (let n = parts.length; n < level.partes; n++) await db.remove(part(level.id, n));
    return parts.length;
  };
  return {
    async all() {
      return read(await db.list(LEVEL_COLLECTION));
    },
    async mine(email) {
      return read(await db.where(LEVEL_COLLECTION, 'para', email));
    },
    async assign(level, json) {
      // El documento primero, con 0 trozos: si la subida se corta, se ve que falta el mapa.
      await db.set(path(level.id), levelFields({ ...level, partes: 0 }));
      const partes = await upload({ ...level, partes: 0 }, json);
      await db.update(path(level.id), { partes });
    },
    async save(level, json, now) {
      const partes = await upload(level, json);
      await db.update(path(level.id), { partes, actualizada: now });
    },
    async send(level, json, message, now) {
      const partes = await upload(level, json);
      await db.update(path(level.id), {
        estado: 'enviado',
        partes,
        actualizada: now,
        respuesta: message.trim().slice(0, 500),
      });
    },
    async map(level) {
      const parts: string[] = [];
      for (let n = 0; n < level.partes; n++) {
        const doc = await db.get(part(level.id, n));
        const datos = doc?.fields.datos;
        if (typeof datos !== 'string') throw new Error('falta un trozo del mapa');
        parts.push(datos);
      }
      if (parts.length === 0) throw new Error('aún no hay mapa en la nube');
      return parts.join('');
    },
    async accept(id, now) {
      await db.update(path(id), { estado: 'aceptado', comentario: '', actualizada: now });
    },
    async changes(id, comment, now) {
      await db.update(path(id), {
        estado: 'cambios',
        comentario: comment.trim().slice(0, 500),
        actualizada: now,
      });
    },
    async remove(level) {
      for (let n = 0; n < MAX_LEVEL_PARTS; n++) await db.remove(part(level.id, n));
      await db.remove(path(level.id));
    },
  };
}
