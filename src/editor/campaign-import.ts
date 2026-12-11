import { type MapFile, readMap } from '../data/map-format';
import { type MediaStore, mediaKey, mediaType } from '../game/media-store';
import { addDraft, type CampaignDraft, updateDraft } from './campaign-doc';
import { lineNumberIn } from './dialog-doc';
import { applyTexts, lineTexts } from './library';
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

/**
 * Pone al día una campaña que ya tienes con la versión nueva de su paquete (la
 * del juego, que va creciendo). Cada mapa tuyo que se llama como uno del
 * paquete se cambia por el nuevo con el mismo id (así no se repite en Niveles),
 * los que faltan se añaden, y el orden, las escenas y la aldea pasan a ser los
 * del paquete. Los pasos que añadiste tú se quedan al final, como estaban.
 *
 * Las voces grabadas no se pierden: van por el nombre de audio de cada línea, y
 * si una línea nueva no lo trae pero la de antes (el mismo diálogo y la misma
 * posición) sí, se queda con el de antes. Los textos que cambiaste en el panel
 * (`texts` de la campaña) se vuelven a poner; los que el juego ya trae igual
 * se dejan de apuntar, para que los cambios que lleguen después se vean.
 */
export async function refreshCampaignPackage(
  pack: { campaign: unknown; maps: Readonly<Record<string, unknown>>; media: readonly ZipEntry[] },
  draftId: string,
  deps: {
    maps: MapStore;
    media: MediaStore | null;
    drafts: readonly CampaignDraft[];
    now: () => number;
    random: () => number;
  },
): Promise<{ drafts: CampaignDraft[]; draft: CampaignDraft; updated: number; added: number }> {
  const old = deps.drafts.find((d) => d.id === draftId);
  if (!old) throw new Error(`No existe la campaña ${draftId}`);
  const campaign = pack.campaign as Partial<CampaignDraft> & {
    nodes: { type?: string; map: string; aldea?: boolean }[];
  };
  // Los mapas de tu campaña, por su nombre (los que ya no se pueden leer, fuera).
  const mine: { id: string; map: MapFile }[] = [];
  for (const id of old.missions) {
    try {
      mine.push({ id, map: readMap(await deps.maps.get(id)) });
    } catch {
      // Un mapa borrado o roto: si el paquete trae uno con su nombre, se añade como nuevo.
    }
  }
  const used = new Set<string>();
  const missions: string[] = [];
  const village: string[] = [];
  const scenes: string[] = [];
  let updated = 0;
  let added = 0;
  const texts = { ...old.texts };
  for (const node of campaign.nodes) {
    const fresh = readMap(pack.maps[node.map]);
    const before = mine.find((m) => !used.has(m.id) && m.map.name === fresh.name);
    const id = before?.id ?? newMapId(deps.now(), deps.random());
    used.add(id);
    const voiced = before ? keepVoices(fresh, before.map) : fresh;
    for (const [audio, text] of lineTexts(voiced)) {
      if (texts[audio] === text) delete texts[audio];
    }
    await deps.maps.put(id, applyTexts(voiced, texts), deps.now());
    if (before) updated++;
    else added++;
    missions.push(id);
    if (node.aldea) village.push(id);
    if (node.type === 'escena') scenes.push(id);
  }
  // Lo que añadiste tú, detrás y con sus marcas.
  for (const id of old.missions) {
    if (used.has(id)) continue;
    used.add(id);
    missions.push(id);
    if (old.village.includes(id)) village.push(id);
    if (old.scenes.includes(id)) scenes.push(id);
  }
  for (const entry of pack.media) {
    await deps.media?.put(
      mediaKey(entry.name),
      new Blob([entry.data as BlobPart], { type: mediaType(entry.name) }),
    );
  }
  const drafts = updateDraft(deps.drafts, draftId, {
    description: String(campaign.description ?? old.description),
    author: String(campaign.author ?? old.author),
  }).map((d) => {
    if (d.id !== draftId) return d;
    const next: CampaignDraft = { ...d, missions, village, scenes };
    if (Object.keys(texts).length > 0) next.texts = texts;
    else delete next.texts;
    return next;
  });
  const draft = drafts.find((d) => d.id === draftId)!;
  return { drafts, draft, updated, added };
}

/** El mapa nuevo con los nombres de audio del de antes en las líneas que no traen el suyo. */
function keepVoices(fresh: MapFile, before: MapFile): MapFile {
  return {
    ...fresh,
    dialogs: fresh.dialogs.map((dialog) => {
      const was = before.dialogs.find((d) => d.id === dialog.id);
      return {
        ...dialog,
        lines: dialog.lines.map((line, k) => ({
          ...line,
          audio: line.audio ?? was?.lines[k]?.audio ?? null,
        })),
      };
    }),
    cinematics: fresh.cinematics.map((c) => {
      const was = before.cinematics.find((x) => x.id === c.id);
      const oldLines = was?.events.filter((e) => e.type === 'line') ?? [];
      return {
        ...c,
        events: c.events.map((e, k) =>
          e.type === 'line'
            ? { ...e, audio: e.audio ?? oldLines[lineNumberIn(c, k)]?.audio ?? null }
            : e,
        ),
      };
    }),
  };
}
