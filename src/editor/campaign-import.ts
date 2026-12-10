import { readMap } from '../data/map-format';
import { type MediaStore, mediaKey, mediaType } from '../game/media-store';
import { addDraft, type CampaignDraft, updateDraft } from './campaign-doc';
import { type MapStore, newMapId } from './map-store';
import type { ZipEntry } from './zip';

/**
 * Guarda una campaña importada (un paquete ya leído y comprobado con
 * `parseCampaign`): sus mapas como mapas nuevos del editor, sus voces y
 * retratos en el navegador y una campaña nueva con sus misiones en orden. La
 * usan el editor de campaña y el panel de administrador.
 */
export async function saveCampaignPackage(
  pack: { campaign: unknown; maps: Readonly<Record<string, unknown>>; media: readonly ZipEntry[] },
  deps: {
    maps: MapStore;
    media: MediaStore | null;
    drafts: readonly CampaignDraft[];
    now: () => number;
    random: () => number;
  },
): Promise<{ drafts: CampaignDraft[]; draft: CampaignDraft; withoutMedia: boolean }> {
  const campaign = pack.campaign as Partial<CampaignDraft> & {
    nodes: { type?: string; map: string; aldea?: boolean }[];
  };
  const missions: string[] = [];
  const village: string[] = [];
  const scenes: string[] = [];
  for (const node of campaign.nodes) {
    const id = newMapId(deps.now(), deps.random());
    await deps.maps.put(id, readMap(pack.maps[node.map]), deps.now());
    missions.push(id);
    if (node.aldea) village.push(id);
    if (node.type === 'escena') scenes.push(id);
  }
  for (const entry of pack.media) {
    await deps.media?.put(
      mediaKey(entry.name),
      new Blob([entry.data as BlobPart], { type: mediaType(entry.name) }),
    );
  }
  const name = String(campaign.name ?? 'Campaña');
  const added = addDraft(deps.drafts, name);
  const drafts = updateDraft(added.drafts, added.draft.id, {
    description: String(campaign.description ?? ''),
    author: String(campaign.author ?? ''),
  }).map((d) => (d.id === added.draft.id ? { ...d, missions, village, scenes } : d));
  const draft = drafts.find((d) => d.id === added.draft.id)!;
  return { drafts, draft, withoutMedia: pack.media.length > 0 && !deps.media };
}
