// Con la extensión: tools/campaigns/install.ts lo usa desde Node.
import type { MapFile } from '../data/map-format';
import { isMediaPath, looksLike, mediaFile } from '../game/media-paths.ts';
import { makeZip, readZip, type ZipEntry } from './zip.ts';

/** El guion de la campaña dentro del paquete; sus mapas van en `mapas/<id>.json`. */
export const CAMPAIGN_FILE = 'campana.json';
const MAPS_DIR = 'mapas/';

/**
 * Hace el paquete de una campaña: su guion, sus mapas y las voces y retratos
 * que usen todos ellos (`mediaPaths`, los de cada mapa) y que encuentre `find`,
 * una vez cada uno. Devuelve también los que faltan.
 */
export async function buildCampaignPackage(
  campaign: Record<string, unknown>,
  maps: Readonly<Record<string, MapFile>>,
  find: (path: string) => Promise<Uint8Array | null>,
  mediaPaths: (map: MapFile) => readonly string[],
): Promise<{ zip: Uint8Array; missing: string[] }> {
  const json = (value: unknown) => new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
  const entries: ZipEntry[] = [{ name: CAMPAIGN_FILE, data: json(campaign) }];
  for (const [id, map] of Object.entries(maps)) {
    entries.push({ name: `${MAPS_DIR}${id}.json`, data: json(map) });
  }
  const missing: string[] = [];
  const paths = new Set(Object.values(maps).flatMap((map) => mediaPaths(map)));
  for (const path of paths) {
    const data = await find(path);
    const name = data && mediaFile(path, data);
    if (data && name) entries.push({ name, data });
    else missing.push(path);
  }
  return { zip: makeZip(entries), missing };
}

/**
 * Lee un paquete de campaña: el guion y los mapas (sin validar todavía) y sus
 * voces y retratos. Si el ZIP se rehízo con la carpeta dentro, vale igual; lo
 * que no es del paquete se deja fuera.
 */
export async function readCampaignPackage(bytes: Uint8Array): Promise<{
  campaign: unknown;
  maps: Record<string, unknown>;
  media: ZipEntry[];
  ignored: string[];
}> {
  const entries = await readZip(bytes);
  const main = entries
    .filter((e) => e.name === CAMPAIGN_FILE || e.name.endsWith(`/${CAMPAIGN_FILE}`))
    .sort((a, b) => a.name.length - b.name.length)[0];
  if (!main) throw new Error(`no es un paquete de campaña: no tiene ${CAMPAIGN_FILE}`);
  const root = main.name.slice(0, -CAMPAIGN_FILE.length);
  const parse = (entry: ZipEntry): unknown => {
    try {
      return JSON.parse(new TextDecoder().decode(entry.data));
    } catch {
      throw new Error(`${entry.name} no es JSON`);
    }
  };
  const campaign = parse(main);
  const maps: Record<string, unknown> = {};
  const media: ZipEntry[] = [];
  const ignored: string[] = [];
  for (const entry of entries) {
    if (entry === main) continue;
    const path = entry.name.startsWith(root) ? entry.name.slice(root.length) : entry.name;
    const map = /^mapas\/([a-z0-9-]{1,40})\.json$/.exec(path);
    if (map) maps[map[1]!] = parse(entry);
    else if (isMediaPath(path) && looksLike(path, entry.data)) {
      media.push({ name: path, data: entry.data });
    } else ignored.push(entry.name);
  }
  return { campaign, maps, media, ignored };
}
