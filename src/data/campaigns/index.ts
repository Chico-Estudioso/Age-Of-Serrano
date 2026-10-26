/// <reference types="vite/client" />
// (import.meta.glob es de Vite; así también lo saben los tests y las herramientas.)

/** Una campaña tal como va en el juego: su guion (campana.json) y sus mapas por id. */
export interface CampaignData {
  campaign: unknown;
  maps: Readonly<Record<string, unknown>>;
}

/**
 * Campañas del juego por id: cada carpeta de aquí es una, con su `campana.json`
 * y un JSON por mapa (`<id del mapa>.json`); el nombre de la carpeta es el id de
 * la campaña. Para meter una exportada del editor: `node tools/campaigns/install.ts`.
 * Sus mapas van aparte de los de la escaramuza: solo se juegan dentro de su campaña.
 */
export const CAMPAIGNS: Readonly<Record<string, CampaignData>> = campaignsFrom(
  import.meta.glob<unknown>('./*/*.json', { eager: true, import: 'default' }),
);

/** Agrupa los JSON por carpeta (`./<campaña>/<archivo>.json`), en orden de nombre de carpeta. */
export function campaignsFrom(
  files: Readonly<Record<string, unknown>>,
): Record<string, CampaignData> {
  const byFolder = new Map<string, { campaign?: unknown; maps: Record<string, unknown> }>();
  for (const [path, json] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const match = /^\.\/([^/]+)\/([^/]+)\.json$/.exec(path);
    if (!match) continue;
    const [, folder, file] = match as unknown as [string, string, string];
    const entry = byFolder.get(folder) ?? { maps: {} };
    if (file === 'campana') entry.campaign = json;
    else entry.maps[file] = json;
    byFolder.set(folder, entry);
  }
  const campaigns: Record<string, CampaignData> = {};
  for (const [folder, entry] of byFolder) {
    if (entry.campaign !== undefined)
      campaigns[folder] = { campaign: entry.campaign, maps: entry.maps };
  }
  return campaigns;
}
