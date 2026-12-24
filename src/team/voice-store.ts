import type { Doc, Fields, Firestore } from '../cloud/firestore';
import type { CastPlan } from './cast';
import {
  isTodo,
  joinParts,
  MAX_NOTE,
  MAX_PARTS,
  MAX_TEXT,
  splitParts,
  toReview,
  VOICE_COLLECTION,
  type VoiceRequest,
  type VoiceState,
} from './voices';

/**
 * Las voces del equipo en Firestore: un documento por línea pedida en `voces` y
 * su audio en `voces/{id}/partes/{n}`. Lo que puede hacer cada uno lo deciden
 * las reglas: el autor, todo; el colaborador, leer las suyas, enviarlas y
 * proponer otro texto.
 */
export interface VoiceStore {
  /** Todas las pedidas (el autor). */
  all(): Promise<VoiceRequest[]>;
  /** Las pedidas a ese correo (el colaborador). */
  mine(email: string): Promise<VoiceRequest[]>;
  /** Pide una línea (el autor). Si ya estaba pedida, se vuelve a pedir desde cero. */
  request(voice: VoiceRequest): Promise<void>;
  /** Sube el audio y la marca como enviada, con lo que proponga (el colaborador). */
  submit(
    id: string,
    audio: Uint8Array,
    type: string,
    seconds: number,
    now: number,
    proposal?: Partial<Pick<VoiceRequest, 'propuesta' | 'nota'>>,
  ): Promise<void>;
  /** El audio enviado. */
  audio(voice: VoiceRequest): Promise<Uint8Array>;
  /** Cambia unos campos (`approval`, `redo`, `answer` o `proposal`, en `voices.ts`). */
  change(id: string, fields: Partial<VoiceRequest>): Promise<void>;
  /** La quita de la nube con su audio (el autor). */
  remove(voice: VoiceRequest): Promise<void>;
  /** Apunta quién hace ahora el personaje de una línea ya enviada (el autor). */
  cast(id: string, email: string): Promise<void>;
}

const STATES: readonly VoiceState[] = ['pendiente', 'enviada', 'aceptada', 'repetir'];

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Una línea pedida leída de Firestore, o null si no tiene lo que debe. */
export function voiceFromDoc(doc: Doc): VoiceRequest | null {
  const f = doc.fields;
  if (typeof f.para !== 'string' || typeof f.ruta !== 'string' || typeof f.texto !== 'string') {
    return null;
  }
  const estado = STATES.includes(f.estado as VoiceState) ? (f.estado as VoiceState) : 'pendiente';
  return {
    id: doc.id,
    para: f.para,
    campana: text(f.campana, 80),
    mision: text(f.mision, 80),
    mapa: text(f.mapa, 200),
    donde: text(f.donde, 200),
    personaje: text(f.personaje, 40),
    texto: text(f.texto, MAX_TEXT),
    notas: text(f.notas, 300),
    ruta: f.ruta,
    estado,
    comentario: text(f.comentario, 300),
    partes: Math.min(MAX_PARTS, Math.max(0, Math.floor(num(f.partes)))),
    tipo: text(f.tipo, 40),
    segundos: num(f.segundos),
    actualizada: num(f.actualizada),
    reparto: text(f.reparto, 254),
    antes: text(f.antes, 360),
    orden: num(f.orden),
    propuesta: text(f.propuesta, MAX_TEXT),
    nota: text(f.nota, MAX_NOTE),
    cambiado: f.cambiado === true,
    aprobada: num(f.aprobada),
  };
}

export function voiceFields(voice: Partial<VoiceRequest>): Fields {
  const fields: Fields = { ...voice };
  delete fields.id;
  return fields;
}

export function firestoreVoiceStore(db: Firestore): VoiceStore {
  const path = (id: string) => `${VOICE_COLLECTION}/${id}`;
  const part = (id: string, n: number) => `${VOICE_COLLECTION}/${id}/partes/${n}`;
  const read = (docs: Doc[]) => docs.flatMap((doc) => voiceFromDoc(doc) ?? []);
  return {
    async all() {
      return read(await db.list(VOICE_COLLECTION));
    },
    async mine(email) {
      return read(await db.where(VOICE_COLLECTION, 'para', email));
    },
    async request(voice) {
      await db.set(path(voice.id), voiceFields(voice));
    },
    async submit(id, audio, type, seconds, now, proposal = {}) {
      const parts = splitParts(audio);
      if (parts.length > MAX_PARTS) throw new Error('el audio es demasiado largo');
      // Primero el audio: si se corta a medias, la línea sigue sin enviar.
      for (const [n, bytes] of parts.entries()) await db.set(part(id, n), { datos: bytes });
      await db.update(path(id), {
        estado: 'enviada',
        partes: parts.length,
        tipo: type,
        segundos: Math.round(seconds * 10) / 10,
        actualizada: now,
        ...proposal,
      });
    },
    async audio(voice) {
      const parts: Uint8Array[] = [];
      for (let n = 0; n < voice.partes; n++) {
        const doc = await db.get(part(voice.id, n));
        const bytes = doc?.fields.datos;
        if (!(bytes instanceof Uint8Array)) throw new Error('falta un trozo del audio');
        parts.push(bytes);
      }
      return joinParts(parts);
    },
    async change(id, fields) {
      await db.update(path(id), voiceFields(fields));
    },
    async remove(voice) {
      // Sin enviar no hay audio: al quitar un personaje entero son cientos de borrados menos.
      const parts = voice.estado === 'pendiente' ? 0 : MAX_PARTS;
      for (let n = 0; n < parts; n++) await db.remove(part(voice.id, n));
      await db.remove(path(voice.id));
    },
    async cast(id, email) {
      await db.update(path(id), { reparto: email });
    },
  };
}

/** Cuántas líneas le quedan por grabar (o repetir) a alguien. */
export async function voicesLeft(db: Firestore, email: string): Promise<number> {
  return (await firestoreVoiceStore(db).mine(email)).filter(isTodo).length;
}

/**
 * Cuántas líneas tiene el autor por revisar: las que han llegado con su audio y
 * las que traen otro texto o una nota. Con búsquedas, para no leer todas las
 * pedidas cada vez que se abre la portada.
 */
export async function voicesToReview(db: Firestore): Promise<number> {
  const found = await Promise.all([
    db.where(VOICE_COLLECTION, 'estado', 'enviada'),
    db.where(VOICE_COLLECTION, 'propuesta', '', 'mayor'),
    db.where(VOICE_COLLECTION, 'nota', '', 'mayor'),
  ]);
  const ids = found.flat().flatMap((doc) => {
    const voice = voiceFromDoc(doc);
    return voice && toReview(voice) ? voice.id : [];
  });
  return new Set(ids).size;
}

/** Cuántas escrituras van a la vez: un personaje puede tener 200 líneas, y una a una tardan. */
const AT_ONCE = 8;

/** Lleva a la nube un cambio de reparto; `progress` dice cuántas van. Si algo falla, para y falla. */
export async function applyCast(
  store: VoiceStore,
  plan: CastPlan,
  progress: (done: number, total: number) => void = () => {},
): Promise<void> {
  const jobs = [
    ...plan.ask.map((voice) => () => store.request(voice)),
    ...plan.mark.map(
      ({ id, reparto }) =>
        () =>
          store.cast(id, reparto),
    ),
    ...plan.drop.map((voice) => () => store.remove(voice)),
  ];
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < jobs.length) {
      await jobs[next++]!();
      progress(++done, jobs.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, jobs.length) }, worker)).catch(
    (error: unknown) => {
      next = jobs.length;
      throw error;
    },
  );
}
