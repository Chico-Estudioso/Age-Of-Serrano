import { mediaPaths } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { musicUrl, tracksIn } from '../data/soundtrack';
import type { MusicChoice } from '../sim/music';
import { isMediaPath, looksLike, mediaFile } from '../game/media-store';
import { illustrationUrl } from '../data/illustrations';
import { cinematicImages, cinematicLines, cinematicTracks } from '../sim/cinematics';
import { makeZip, readZip, type ZipEntry } from './zip';

/**
 * El mapa dentro del paquete. Las voces van en `voces/`, la música en
 * `musica/`, los retratos en `retratos/` y las ilustraciones en
 * `ilustraciones/`, como en `public/`.
 */
export const PACKAGE_MAP = 'mapa.json';

/** Las músicas que puede poner un mapa: la del principio y las de sus triggers. */
export function mapMusic(doc: Pick<MapFile, 'music' | 'triggers'>): MusicChoice[] {
  return [
    doc.music,
    ...doc.triggers.flatMap((t) => t.actions.flatMap((a) => (a.type === 'music' ? [a.music] : []))),
  ];
}

/** Las pistas de música que usa un mapa: la suya, las de sus triggers y las de sus cinemáticas. */
export function mapTracks(doc: Pick<MapFile, 'music' | 'triggers' | 'cinematics'>): string[] {
  return [...new Set([...tracksIn(mapMusic(doc)), ...doc.cinematics.flatMap(cinematicTracks)])];
}

/**
 * Las voces, retratos, músicas e ilustraciones que usa un mapa: los de sus
 * diálogos, sus cinemáticas, sus personajes y su música.
 */
export function missionMediaPaths(doc: MapFile): string[] {
  const lines = [...doc.dialogs, ...doc.cinematics.map((c) => ({ lines: cinematicLines(c) }))];
  const images = [...new Set(doc.cinematics.flatMap(cinematicImages))];
  return [
    ...mediaPaths(lines, doc.characters),
    ...mapTracks(doc).map(musicUrl),
    ...images.map(illustrationUrl),
  ];
}

/**
 * Hace el paquete de una misión: el mapa y las voces y retratos que usen sus
 * diálogos y sus cinemáticas y que encuentre `find` (en el navegador o en el
 * juego). Devuelve también los que faltan: la misión va sin ellos (subtítulo,
 * sin retrato).
 */
export async function buildPackage(
  doc: MapFile,
  find: (path: string) => Promise<Uint8Array | null>,
): Promise<{ zip: Uint8Array; missing: string[] }> {
  const json = new TextEncoder().encode(`${JSON.stringify(doc, null, 2)}\n`);
  const entries: ZipEntry[] = [{ name: PACKAGE_MAP, data: json }];
  const missing: string[] = [];
  for (const path of missionMediaPaths(doc)) {
    const data = await find(path);
    const name = data && mediaFile(path, data);
    if (data && name) entries.push({ name, data });
    else missing.push(path);
  }
  return { zip: makeZip(entries), missing };
}

/**
 * Lee un paquete: el mapa (sin validar todavía) y sus voces y retratos. Si el
 * ZIP se rehízo con la carpeta dentro (`mi-mision/mapa.json`), vale igual; lo
 * que no es de un paquete se deja fuera.
 */
export async function readPackage(
  bytes: Uint8Array,
): Promise<{ map: unknown; media: ZipEntry[]; ignored: string[] }> {
  const entries = await readZip(bytes);
  const mapEntry = entries
    .filter((e) => e.name === PACKAGE_MAP || e.name.endsWith(`/${PACKAGE_MAP}`))
    .sort((a, b) => a.name.length - b.name.length)[0];
  if (!mapEntry) throw new Error(`el paquete no tiene ${PACKAGE_MAP}`);
  const root = mapEntry.name.slice(0, -PACKAGE_MAP.length);
  let map: unknown;
  try {
    map = JSON.parse(new TextDecoder().decode(mapEntry.data));
  } catch {
    throw new Error(`${PACKAGE_MAP} no es JSON`);
  }
  const media: ZipEntry[] = [];
  const ignored: string[] = [];
  for (const entry of entries) {
    if (entry === mapEntry) continue;
    const path = entry.name.startsWith(root) ? entry.name.slice(root.length) : entry.name;
    if (isMediaPath(path) && looksLike(path, entry.data)) {
      media.push({ name: path, data: entry.data });
    } else {
      ignored.push(entry.name);
    }
  }
  return { map, media, ignored };
}
