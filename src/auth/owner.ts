/**
 * Quién puede usar el editor de niveles: el autor (su cuenta de Google, con el
 * correo verificado) y cualquiera que ejecute el juego en su propio ordenador
 * (localhost), que ya tiene el código.
 *
 * No es una barrera de seguridad: el editor trabaja en el navegador y guarda en
 * él. Solo aparta el editor de quien juega.
 */

/** Huella (SHA-256 del correo en minúsculas) de la cuenta del autor: el correo no va en el juego. */
export const OWNER_EMAIL_SHA256 =
  '8269414066a60665261a8757cf35d3c80a32acd08d93094422600b43522b9d09';

/** Lo que hace falta saber de una cuenta para decidir si es la del autor. */
export interface AccountIdentity {
  email: string | null;
  emailVerified: boolean;
}

/** SHA-256 de un texto, en hexadecimal. */
export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** ¿Es la cuenta del autor? Hace falta el correo verificado (las de Google lo están). */
export async function isOwner(
  user: AccountIdentity | null,
  hash: string = OWNER_EMAIL_SHA256,
): Promise<boolean> {
  if (!user?.email || !user.emailVerified) return false;
  return (await sha256Hex(user.email.trim().toLowerCase())) === hash;
}

/** ¿Se está jugando en el propio ordenador (el servidor de desarrollo o los tests)? */
export function isLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/**
 * ¿Puede abrir el editor? En el propio ordenador, siempre; si no, con la cuenta
 * del autor (o, mientras se mira la sesión, si la última vez era la suya).
 */
export function canEdit(hostname: string, owner: boolean | null, wasOwner: boolean): boolean {
  return isLocalHost(hostname) || (owner ?? wasOwner);
}
