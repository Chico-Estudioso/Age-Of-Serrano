import { type MediaStore, openIndexedDbMedia } from '../game/media-store';
import { type MapStore, openIndexedDbMaps } from './map-store';
import { mapsWithTrash, mediaWithTrash, openIndexedDbKept, Safekeeping } from './safekeeping';

/** Los almacenes de este navegador con lo del autor; null, el que el navegador no deje abrir. */
export interface AuthorStores {
  maps: Promise<MapStore | null>;
  media: Promise<MediaStore | null>;
  /** La papelera y las copias automáticas. */
  safe: Promise<Safekeeping | null>;
}

/**
 * Abre los mapas y las voces del autor con su papelera: el panel, el editor y el
 * equipo los abren así, y nada de lo que borren o sustituyan se pierde. Sin
 * papelera (si el navegador no la deja abrir), funcionan como siempre.
 */
export function openAuthorStores(): AuthorStores {
  const safe = openIndexedDbKept()
    .then((store) => new Safekeeping(store))
    .catch(() => null);
  return {
    safe,
    maps: Promise.all([openIndexedDbMaps(), safe])
      .then(([maps, trash]) => (trash ? mapsWithTrash(maps, trash) : maps))
      .catch(() => null),
    media: Promise.all([openIndexedDbMedia(), safe])
      .then(([media, trash]) => (trash ? mediaWithTrash(media, trash) : media))
      .catch(() => null),
  };
}

/**
 * Pide al navegador que no borre lo guardado cuando le falte sitio. Devuelve si
 * lo va a respetar, o null si no lo dice. Firefox pregunta; los demás deciden solos.
 */
export async function askToKeepStorage(
  storage: Partial<Pick<StorageManager, 'persist' | 'persisted'>> | undefined = globalThis.navigator
    ?.storage,
): Promise<boolean | null> {
  try {
    if (await storage?.persisted?.()) return true;
    return (await storage?.persist?.()) ?? null;
  } catch {
    return null;
  }
}
