import { isMediaPath, looksLike, mediaFile, mediaKey } from '../game/media-paths';
import { type CampaignDraft, parseDrafts } from './campaign-doc';
import { makeZip, readZip, type ZipEntry } from './zip';

/**
 * La copia de seguridad del panel de administrador (docs/PANEL_ADMIN.md): todo
 * lo que el autor tiene en este navegador (mapas, campañas, voces y retratos)
 * en un solo ZIP, para no perderlo o llevarlo a otro ordenador.
 *
 * Dentro: `copia.json` (qué es, cuándo se hizo, la ficha de cada mapa, las
 * campañas y lo que dice cada voz), `mapas/<id>.json` y las voces y retratos con sus rutas de siempre.
 */
export const BACKUP_FILE = 'copia.json';
const BACKUP_FORMAT = 'copia-age-of-serrano';
const BACKUP_VERSION = 1;
const MAP_ID = /^[a-z0-9-]{1,60}$/;

/** Un mapa de la copia: su id en el editor, cuándo se guardó y el JSON (sin validar). */
export interface BackupMap {
  id: string;
  savedAt: number;
  map: unknown;
}

export interface BackupContent {
  maps: BackupMap[];
  drafts: CampaignDraft[];
  /**
   * Voces y retratos por su ruta en el navegador (`voces/<nombre>.m4a`, aunque
   * sea WAV), y lo que dice cada voz, si se sabe.
   */
  media: { path: string; data: Uint8Array; said?: string | null }[];
}

/** Hace la copia. Lo que no sea lo que dice su ruta (un archivo roto) no entra y se devuelve aparte. */
export function buildBackup(
  content: BackupContent,
  now: number,
): { zip: Uint8Array; skipped: string[] } {
  const json = (value: unknown) => new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
  const maps = content.maps.filter((m) => MAP_ID.test(m.id));
  const skipped = content.maps.filter((m) => !MAP_ID.test(m.id)).map((m) => `mapas/${m.id}`);
  const manifest = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: now,
    maps: maps.map((m) => ({ id: m.id, savedAt: m.savedAt })),
    campaigns: content.drafts,
    said: Object.fromEntries(content.media.flatMap((m) => (m.said ? [[m.path, m.said]] : []))),
  };
  const entries: ZipEntry[] = [{ name: BACKUP_FILE, data: json(manifest) }];
  for (const m of maps) entries.push({ name: `mapas/${m.id}.json`, data: json(m.map) });
  for (const file of content.media) {
    const name = mediaFile(file.path, file.data);
    if (name) entries.push({ name, data: file.data });
    else skipped.push(file.path);
  }
  return { zip: makeZip(entries), skipped };
}

/** Lo que trae una copia, listo para guardar en el navegador. */
export interface ReadBackup extends BackupContent {
  createdAt: number | null;
  /** Lo que venía en el ZIP y no es de la copia. */
  ignored: string[];
}

/** Lee una copia de seguridad; si no lo es, dice por qué. */
export async function readBackup(bytes: Uint8Array): Promise<ReadBackup> {
  const entries = await readZip(bytes);
  const main = entries
    .filter((e) => e.name === BACKUP_FILE || e.name.endsWith(`/${BACKUP_FILE}`))
    .sort((a, b) => a.name.length - b.name.length)[0];
  if (!main) throw new Error(`no es una copia de seguridad: no tiene ${BACKUP_FILE}`);
  const root = main.name.slice(0, -BACKUP_FILE.length);
  const parse = (entry: ZipEntry): unknown => {
    try {
      return JSON.parse(new TextDecoder().decode(entry.data));
    } catch {
      throw new Error(`${entry.name} no es JSON`);
    }
  };
  const manifest = parse(main) as {
    format?: unknown;
    createdAt?: unknown;
    maps?: unknown;
    campaigns?: unknown;
    said?: unknown;
  } | null;
  if (typeof manifest !== 'object' || manifest === null || manifest.format !== BACKUP_FORMAT) {
    throw new Error('no es una copia de seguridad del panel');
  }
  const savedAt = new Map<string, number>();
  if (Array.isArray(manifest.maps)) {
    for (const item of manifest.maps as { id?: unknown; savedAt?: unknown }[]) {
      if (typeof item?.id === 'string' && typeof item.savedAt === 'number') {
        savedAt.set(item.id, item.savedAt);
      }
    }
  }
  const said = new Map<string, string>();
  for (const [path, text] of Object.entries(manifest.said ?? {})) {
    if (typeof text === 'string') said.set(path, text);
  }
  const createdAt = typeof manifest.createdAt === 'number' ? manifest.createdAt : null;
  const maps: BackupMap[] = [];
  const media: BackupContent['media'] = [];
  const ignored: string[] = [];
  for (const entry of entries) {
    if (entry === main || entry.name.endsWith('/')) continue;
    const path = entry.name.startsWith(root) ? entry.name.slice(root.length) : entry.name;
    const map = /^mapas\/([a-z0-9-]{1,60})\.json$/.exec(path);
    if (map) {
      const id = map[1]!;
      maps.push({ id, savedAt: savedAt.get(id) ?? createdAt ?? 0, map: parse(entry) });
    } else if (isMediaPath(path) && looksLike(path, entry.data)) {
      const key = mediaKey(path);
      media.push({ path: key, data: entry.data, said: said.get(key) ?? null });
    } else {
      ignored.push(entry.name);
    }
  }
  const drafts = parseDrafts(JSON.stringify(manifest.campaigns ?? []));
  return { maps, drafts, media, createdAt, ignored };
}

/** "La copia trae 4 mapas, 1 campaña y 12 archivos". */
export function backupSummary(content: Pick<BackupContent, 'maps' | 'drafts' | 'media'>): string {
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return `${count(content.maps.length, 'mapa', 'mapas')}, ${count(content.drafts.length, 'campaña', 'campañas')} y ${count(content.media.length, 'archivo', 'archivos')}`;
}

/**
 * Mezcla las campañas de una copia con las que ya hay: las del mismo id se
 * sustituyen por las de la copia; las demás se quedan.
 */
export function mergeDrafts(
  current: readonly CampaignDraft[],
  incoming: readonly CampaignDraft[],
): CampaignDraft[] {
  const ids = new Set(incoming.map((d) => d.id));
  return [...current.filter((d) => !ids.has(d.id)), ...incoming];
}
