import type { TestStorage } from './editor-test';

/**
 * Cómo se llega al panel de administrador (`?admin=<apartado>`, docs/PANEL_ADMIN.md)
 * y cómo se vuelve a él desde el editor, una prueba o el equipo.
 */
export const ADMIN_SECTIONS = [
  'inicio',
  'niveles',
  'campanas',
  'cinematicas',
  'audio',
  'equipo',
] as const;
export type AdminSection = (typeof ADMIN_SECTIONS)[number];

/** El apartado del panel que pide la dirección (`?admin` es el inicio), o null si no pide el panel. */
export function adminFrom(search: string): AdminSection | null {
  const params = new URLSearchParams(search);
  if (!params.has('admin')) return null;
  const wanted = params.get('admin') ?? '';
  return (ADMIN_SECTIONS as readonly string[]).includes(wanted)
    ? (wanted as AdminSection)
    : 'inicio';
}

/** La dirección del panel en ese apartado (sin editor, prueba, equipo ni partida que cargar). */
export function adminUrl(href: string, section: AdminSection = 'inicio'): string {
  const url = new URL(href);
  for (const key of ['editor', 'probar', 'cargar', 'campana', 'mision', 'equipo', 'como', 'voz']) {
    url.searchParams.delete(key);
  }
  url.searchParams.set('admin', section === 'inicio' ? '' : section);
  return url.href;
}

const RETURN_KEY = 'age-of-serrano:volver-al-panel';

/** Lo que se abre desde el panel (el editor o el equipo) vuelve a ese apartado al salir. */
export function markFromAdmin(storage: TestStorage | null, section: AdminSection): void {
  try {
    storage?.setItem(RETURN_KEY, section);
  } catch {
    // Sin sesión del navegador, se sale a la portada como siempre.
  }
}

/** El apartado del panel al que volver, o null si no se vino del panel. */
export function readFromAdmin(storage: TestStorage | null): AdminSection | null {
  let value: string | null;
  try {
    value = storage?.getItem(RETURN_KEY) ?? null;
  } catch {
    return null;
  }
  return value !== null && (ADMIN_SECTIONS as readonly string[]).includes(value)
    ? (value as AdminSection)
    : null;
}

/** Abriendo el editor o el equipo desde la portada: al salir, a la portada. */
export function clearFromAdmin(storage: TestStorage | null): void {
  try {
    storage?.removeItem(RETURN_KEY);
  } catch {
    // Nada que olvidar.
  }
}
