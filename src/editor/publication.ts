// Sin nada que Node no sepa quitar de TypeScript: lo usa tools/campaigns/publish.ts.
import { isMediaPath } from '../game/media-paths.ts';

/**
 * Una publicación: lo que el panel deja en la nube al pulsar «Publicar en el
 * juego» y lo que recoge el robot de GitHub (`tools/campaigns/publish.ts`) para
 * meterlo en el repositorio (docs/PUBLICAR.md). Hay una como mucho: la última.
 *
 * - `publicaciones/juego`: la ficha (esto), que se escribe lo último.
 * - `publicaciones/juego/partes/{n}`: un ZIP con el guion y los mapas que cambian.
 * - `medios/{huella}` y `medios/{huella}/partes/{n}`: cada grabación (o retrato,
 *   música o ilustración) por la huella de su contenido, para subirla una sola vez.
 */
export interface Publication {
  id: string;
  /** El id de la campaña en el juego y su nombre. */
  campaign: string;
  name: string;
  /** La versión del juego de la que sale (`campaignVersion`); «» si la campaña es nueva. */
  base: string;
  /** Las publicaciones anteriores de esta copia que aún no habían llegado al navegador. */
  after: string[];
  /** La versión que tiene que quedar en el juego. */
  version: string;
  /** Los mapas que cambian o son nuevos (sus ids en el juego): los que van en el ZIP. */
  maps: string[];
  parts: number;
  /** La huella SHA-256 del ZIP. */
  hash: string;
  media: PublicationMedia[];
  /** Cuándo se ha enviado (ms desde 1970). */
  date: number;
}

export interface PublicationMedia {
  /** Su ruta en el juego (`voces/intro-01.m4a`), aunque el archivo sea un WAV. */
  path: string;
  hash: string;
  parts: number;
}

export const PUBLICATION_PATH = 'publicaciones/juego';
export const MEDIA_COLLECTION = 'medios';
/** Trozos como mucho (como en las reglas): el ZIP o un archivo de hasta unos 57 MB. */
export const MAX_PUBLICATION_PARTS = 64;

export const publicationPart = (n: number): string => `${PUBLICATION_PATH}/partes/${n}`;
export const mediaDoc = (hash: string): string => `${MEDIA_COLLECTION}/${hash}`;
export const mediaPart = (hash: string, n: number): string => `${mediaDoc(hash)}/partes/${n}`;

/** La rama de su PR: por ella sabe el robot que ya la ha cogido y el panel, cómo va. */
export const publicationBranch = (id: string): string => `feat/publicacion-${id}`;

const HASH = /^[0-9a-f]{64}$/;
const SLUG = /^[a-z0-9-]{1,40}$/;

/** La huella SHA-256 de unos bytes, en hexadecimal. */
export async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Un id nuevo: la hora y algo de azar (de la interfaz, no de la simulación). */
export function newPublicationId(now: number, random: number): string {
  const time = new Date(now).toISOString().replace(/[-:]/g, '').slice(0, 13).toLowerCase();
  return `${time}-${Math.floor(random * 36 ** 4)
    .toString(36)
    .padStart(4, '0')}`;
}

/** La ficha tal como se guarda en Firestore (las listas, en texto). */
export function publicationFields(p: Publication): Record<string, string | number> {
  return {
    id: p.id,
    campana: p.campaign,
    nombre: p.name,
    base: p.base,
    tras: JSON.stringify(p.after),
    version: p.version,
    mapas: JSON.stringify(p.maps),
    partes: p.parts,
    huella: p.hash,
    medios: JSON.stringify(p.media.map((m) => [m.path, m.hash, m.parts])),
    fecha: p.date,
  };
}

/** Lee una ficha y comprueba cada dato (acaban en rutas de archivos); null si algo no vale. */
export function readPublication(fields: Readonly<Record<string, unknown>>): Publication | null {
  const text = (key: string, valid: RegExp): string | null => {
    const v = fields[key];
    return typeof v === 'string' && valid.test(v) ? v : null;
  };
  const parts = (v: unknown): v is number =>
    Number.isInteger(v) && Number(v) > 0 && Number(v) <= MAX_PUBLICATION_PARTS;
  const list = (key: string): unknown[] | null => {
    try {
      const v: unknown = JSON.parse(String(fields[key]));
      return Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  };
  const id = text('id', SLUG);
  const campaign = text('campana', SLUG);
  const name = text('nombre', /^[^\n\r]{1,80}$/);
  const base = text('base', /^[0-9a-f]{0,16}$/);
  const version = text('version', /^[0-9a-f]{1,16}$/);
  const hash = text('huella', HASH);
  const slugs = (key: string): string[] | null => {
    const v = list(key);
    return v?.every((m): m is string => typeof m === 'string' && SLUG.test(m)) ? v : null;
  };
  const after = slugs('tras');
  const maps = slugs('mapas');
  const media = list('medios')?.map((item): PublicationMedia | null => {
    if (!Array.isArray(item)) return null;
    const [path, mediaHash, mediaParts] = item as unknown[];
    return typeof path === 'string' &&
      isMediaPath(path) &&
      typeof mediaHash === 'string' &&
      HASH.test(mediaHash) &&
      parts(mediaParts)
      ? { path, hash: mediaHash, parts: mediaParts }
      : null;
  });
  if (
    id === null ||
    campaign === null ||
    name === null ||
    base === null ||
    after === null ||
    version === null ||
    hash === null ||
    maps === null ||
    !media?.every((m) => m !== null) ||
    !parts(fields.partes) ||
    !Number.isInteger(fields.fecha)
  ) {
    return null;
  }
  return {
    id,
    campaign,
    name,
    base,
    after,
    version,
    maps,
    parts: fields.partes,
    hash,
    media: media as PublicationMedia[],
    date: Number(fields.fecha),
  };
}
