import type { Doc, Fields, Firestore } from '../cloud/firestore';
import {
  joinParts,
  MAX_PARTS,
  splitParts,
  VOICE_COLLECTION,
  type VoiceRequest,
  type VoiceState,
} from './voices';

/**
 * Las voces del equipo en Firestore: un documento por línea pedida en `voces` y
 * su audio en `voces/{id}/partes/{n}`. Lo que puede hacer cada uno lo deciden
 * las reglas: el autor, todo; el colaborador, leer las suyas y enviarlas.
 */
export interface VoiceStore {
  /** Todas las pedidas (el autor). */
  all(): Promise<VoiceRequest[]>;
  /** Las pedidas a ese correo (el colaborador). */
  mine(email: string): Promise<VoiceRequest[]>;
  /** Pide una línea (el autor). Si ya estaba pedida, se vuelve a pedir desde cero. */
  request(voice: VoiceRequest): Promise<void>;
  /** Sube el audio y la marca como enviada (el colaborador). */
  submit(id: string, audio: Uint8Array, type: string, seconds: number, now: number): Promise<void>;
  /** El audio enviado. */
  audio(voice: VoiceRequest): Promise<Uint8Array>;
  accept(id: string, now: number): Promise<void>;
  /** Pide repetirla con un comentario (el autor). */
  redo(id: string, comment: string, now: number): Promise<void>;
  /** La quita de la nube con su audio (el autor). */
  remove(voice: VoiceRequest): Promise<void>;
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
    texto: text(f.texto, 300),
    notas: text(f.notas, 300),
    ruta: f.ruta,
    estado,
    comentario: text(f.comentario, 300),
    partes: Math.min(MAX_PARTS, Math.max(0, Math.floor(num(f.partes)))),
    tipo: text(f.tipo, 40),
    segundos: num(f.segundos),
    actualizada: num(f.actualizada),
  };
}

export function voiceFields(voice: VoiceRequest): Fields {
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
    async submit(id, audio, type, seconds, now) {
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
    async accept(id, now) {
      await db.update(path(id), { estado: 'aceptada', comentario: '', actualizada: now });
    },
    async redo(id, comment, now) {
      await db.update(path(id), {
        estado: 'repetir',
        comentario: comment.trim().slice(0, 300),
        actualizada: now,
      });
    },
    async remove(voice) {
      for (let n = 0; n < MAX_PARTS; n++) await db.remove(part(voice.id, n));
      await db.remove(path(voice.id));
    },
  };
}
