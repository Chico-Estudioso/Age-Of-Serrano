import type { Doc, Firestore } from '../cloud/firestore';
import { demoText, MAX_NAME, type Member, normalizeEmail, parseDemo } from './team';

/**
 * Dónde está el equipo: la colección `equipo` de Firestore, un documento por
 * colaborador con su correo (en minúsculas) como id. Solo el autor la cambia y
 * la ve entera; cada colaborador lee solo la suya (firestore.rules).
 */
export interface TeamStore {
  /** Todo el equipo (solo el autor). */
  members(): Promise<Member[]>;
  /** La ficha de ese correo, o null si no está en el equipo. */
  member(email: string): Promise<Member | null>;
  /** Invita o cambia a un colaborador (solo el autor). */
  save(member: Member): Promise<void>;
  /** Lo saca del equipo (solo el autor). */
  remove(email: string): Promise<void>;
}

export const TEAM_COLLECTION = 'equipo';

/** Una ficha leída de Firestore, o null si no tiene lo que debe. */
export function memberFromDoc(doc: Doc): Member | null {
  const f = doc.fields;
  const email = normalizeEmail(doc.id);
  if (!email || typeof f.nombre !== 'string' || !f.nombre) return null;
  return {
    email,
    name: f.nombre.slice(0, MAX_NAME),
    voces: f.voces === true,
    niveles: f.niveles === true,
    ver: f.ver === true,
    joined: typeof f.alta === 'number' ? f.alta : 0,
    demo: typeof f.demo === 'string' ? parseDemo(f.demo) : [],
  };
}

/** Lo que se escribe en Firestore (los nombres de los campos, en español, como en las reglas). */
export function memberFields(member: Member): Record<string, string | number | boolean> {
  const demo = demoText(member.demo);
  return {
    nombre: member.name.trim().slice(0, MAX_NAME),
    voces: member.voces,
    niveles: member.niveles,
    ver: member.ver,
    alta: Math.round(member.joined),
    // Solo si hay alguna: las reglas de antes no conocen este campo.
    ...(demo ? { demo } : {}),
  };
}

export function firestoreTeamStore(db: Firestore): TeamStore {
  const path = (email: string): string => `${TEAM_COLLECTION}/${email}`;
  return {
    async members() {
      return (await db.list(TEAM_COLLECTION)).flatMap((doc) => memberFromDoc(doc) ?? []);
    },
    async member(email) {
      const key = normalizeEmail(email);
      if (!key) return null;
      const doc = await db.get(path(key));
      return doc ? memberFromDoc(doc) : null;
    },
    async save(member) {
      const key = normalizeEmail(member.email);
      if (!key) throw new Error('correo no válido');
      await db.set(path(key), memberFields(member));
    },
    async remove(email) {
      const key = normalizeEmail(email);
      if (key) await db.remove(path(key));
    },
  };
}
