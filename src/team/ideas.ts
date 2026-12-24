import type { Doc, Fields, Firestore } from '../cloud/firestore';

/**
 * Las ideas del equipo (docs/TEAM_DESIGN.md, fase 7): lo que cualquiera, tenga
 * los permisos que tenga, le quiere decir al autor desde su enlace. El autor las
 * lee y las contesta. Un documento por idea en la colección `sugerencias`.
 */

export const IDEA_COLLECTION = 'sugerencias';
export const MAX_IDEA = 1000;
export const MAX_ABOUT = 80;
export const MAX_REPLY = 500;

/** `nueva`, sin leer; `vista`, leída o contestada; `hecha`, ya está en el juego. */
export type IdeaState = 'nueva' | 'vista' | 'hecha';

const STATES: readonly IdeaState[] = ['nueva', 'vista', 'hecha'];

/** Cómo se lee cada estado para quien la mandó. */
export const IDEA_STATES: Record<IdeaState, string> = {
  nueva: 'Enviada',
  vista: 'Leída',
  hecha: 'Hecha',
};

export interface Idea {
  id: string;
  /** El correo de quien la manda. */
  de: string;
  texto: string;
  /** De qué va, si se sabe (una misión, por ejemplo). */
  sobre: string;
  /** Cuándo la mandó (ms desde 1970). */
  fecha: number;
  estado: IdeaState;
  respuesta: string;
}

/** Lo que cambia el autor. */
export type IdeaAnswer = Pick<Idea, 'estado' | 'respuesta'>;

/** Una idea lista para enviar, o por qué no se puede. */
export function newIdea(
  input: { de: string; texto: string; sobre?: string },
  now: number,
  random: number,
): Idea | string {
  const texto = input.texto.trim();
  if (!texto) return 'Escribe primero la idea.';
  if (texto.length > MAX_IDEA) return `Como mucho, ${MAX_IDEA} letras: mándala en dos.`;
  const fecha = Math.round(now);
  return {
    id: `idea-${fecha.toString(36)}-${Math.floor(random * 36 ** 4).toString(36)}`,
    de: input.de,
    texto,
    sobre: (input.sobre ?? '').trim().slice(0, MAX_ABOUT),
    fecha,
    estado: 'nueva',
    respuesta: '',
  };
}

/** Las más nuevas, primero. */
export function sortIdeas(ideas: readonly Idea[]): Idea[] {
  return [...ideas].sort((a, b) => b.fecha - a.fecha || a.id.localeCompare(b.id));
}

export interface IdeaStore {
  /** Todas (el autor). */
  all(): Promise<Idea[]>;
  /** Las que ha mandado ese correo. */
  mine(email: string): Promise<Idea[]>;
  /** La manda (cualquiera del equipo). */
  send(idea: Idea): Promise<void>;
  /** La contesta o le cambia el estado (el autor). */
  answer(id: string, answer: IdeaAnswer): Promise<void>;
  /** La borra: el autor, cualquiera; quien la mandó, mientras esté sin leer. */
  remove(id: string): Promise<void>;
}

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');

/** Una idea leída de Firestore, o null si no tiene lo que debe. */
export function ideaFromDoc(doc: Doc): Idea | null {
  const f = doc.fields;
  if (typeof f.de !== 'string' || typeof f.texto !== 'string' || !f.texto) return null;
  return {
    id: doc.id,
    de: f.de,
    texto: f.texto.slice(0, MAX_IDEA),
    sobre: text(f.sobre, MAX_ABOUT),
    fecha: typeof f.fecha === 'number' ? f.fecha : 0,
    estado: STATES.includes(f.estado as IdeaState) ? (f.estado as IdeaState) : 'nueva',
    respuesta: text(f.respuesta, MAX_REPLY),
  };
}

export function firestoreIdeaStore(db: Firestore): IdeaStore {
  const path = (id: string): string => `${IDEA_COLLECTION}/${id}`;
  const read = (docs: readonly Doc[]): Idea[] =>
    sortIdeas(docs.flatMap((doc) => ideaFromDoc(doc) ?? []));
  return {
    all: async () => read(await db.list(IDEA_COLLECTION)),
    mine: async (email) => read(await db.where(IDEA_COLLECTION, 'de', email)),
    send: async ({ id, ...fields }) => db.set(path(id), fields satisfies Fields),
    answer: async (id, { estado, respuesta }) =>
      db.update(path(id), { estado, respuesta: respuesta.trim().slice(0, MAX_REPLY) }),
    remove: async (id) => db.remove(path(id)),
  };
}

/** Cuántas ideas tiene el autor sin leer. */
export async function ideasToRead(db: Firestore): Promise<number> {
  return (await db.where(IDEA_COLLECTION, 'estado', 'nueva')).length;
}
