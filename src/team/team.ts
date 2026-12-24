import { FirestoreError } from '../cloud/firestore';

/**
 * El equipo (docs/TEAM_DESIGN.md): quién ayuda al autor con la campaña y con
 * qué. Cada colaborador entra con su cuenta de Google; el autor lo apunta por su
 * correo y le da permisos.
 */

/** Lo que puede hacer un colaborador. */
export type Permission = 'voces' | 'niveles' | 'ver';

export interface PermissionInfo {
  id: Permission;
  name: string;
  /** Lo que puede hacer con él, para el panel. */
  help: string;
}

export const PERMISSIONS: readonly PermissionInfo[] = [
  {
    id: 'voces',
    name: 'Voces',
    help: 'Graba o sube las líneas de diálogo que le asignes; tú las escuchas y las apruebas.',
  },
  {
    id: 'niveles',
    name: 'Niveles',
    help: 'Trabaja en el editor en las misiones que le asignes y te las envía para revisarlas.',
  },
  {
    id: 'ver',
    name: 'Ver la campaña',
    help: 'Juega la campaña en desarrollo que publiques, para darte su opinión.',
  },
];

/** Un colaborador: su correo de Google (con el que entra), su nombre y sus permisos. */
export interface Member {
  /** En minúsculas: es el id de su ficha. */
  email: string;
  name: string;
  voces: boolean;
  niveles: boolean;
  ver: boolean;
  /** Cuándo se le invitó (ms desde 1970). */
  joined: number;
  /** Las misiones que el autor le deja preparadas para jugar (`campaña/mapa`, fase 8). */
  demo: readonly string[];
}

export const MAX_NAME = 60;
/** Lo que caben las misiones de `demo` en la ficha (firestore.rules). */
export const MAX_DEMO = 2000;

/**
 * ¿Ha dicho Firestore que no (403)? Con la cuenta del autor solo pasa si en
 * Firebase siguen las reglas de antes: las del equipo hay que publicarlas a mano.
 */
export function missingRules(error: unknown): boolean {
  return error instanceof FirestoreError && error.status === 403;
}

/** La página de las reglas de Firestore del proyecto en la consola de Firebase. */
export function rulesConsoleUrl(projectId: string | null): string | null {
  return projectId
    ? `https://console.firebase.google.com/project/${encodeURIComponent(projectId)}/firestore/rules`
    : null;
}

/** ¿Pide la dirección el panel del equipo (`?equipo`)? */
export function wantsTeam(search: string): boolean {
  return new URLSearchParams(search).has('equipo');
}

/** La línea de voz a la que lleva la dirección (`?equipo&voz=<id>`), o null. */
export function wantedVoice(search: string): string | null {
  return new URLSearchParams(search).get('voz');
}

/** Las misiones de `demo` que hay en la ficha. */
export function parseDemo(text: string): string[] {
  return [...new Set(text.split(',').filter((id) => /^[a-z0-9-]+\/[a-z0-9-]+$/.test(id)))];
}

/** Las misiones de `demo` tal como van en la ficha, o null si no caben. */
export function demoText(ids: readonly string[]): string | null {
  const text = ids.join(',');
  return text.length > MAX_DEMO ? null : text;
}

/** El correo en minúsculas y sin espacios, o null si no parece un correo. */
export function normalizeEmail(text: string): string | null {
  const email = text.trim().toLowerCase();
  if (email.length > 254) return null;
  return /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email) ? email : null;
}

/** Por qué no se puede guardar así (o null si se puede). */
export function memberProblem(
  input: { email: string; name: string } & Record<Permission, boolean>,
  existing: readonly Member[] = [],
  editing: string | null = null,
): string | null {
  const email = normalizeEmail(input.email);
  if (!email) return 'Escribe su correo de Google (como nombre@gmail.com).';
  const name = input.name.trim();
  if (!name) return 'Ponle un nombre para reconocerlo.';
  if (name.length > MAX_NAME) return `El nombre, como mucho de ${MAX_NAME} letras.`;
  if (email !== editing && existing.some((m) => m.email === email)) {
    return 'Ese correo ya está en el equipo.';
  }
  return null;
}

/** Los permisos de un colaborador en una frase: "Voces y ver la campaña". */
export function permissionsText(member: Record<Permission, boolean>): string {
  const names = PERMISSIONS.filter((p) => member[p.id]).map((p, k) =>
    k === 0 ? p.name : p.name.toLowerCase(),
  );
  if (names.length === 0) return 'Solo mandar ideas';
  if (names.length === 1) return names[0]!;
  return `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}

/** Los colaboradores en orden: por nombre y, si se llaman igual, por correo. */
export function sortMembers(members: readonly Member[]): Member[] {
  return [...members].sort(
    (a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email),
  );
}
