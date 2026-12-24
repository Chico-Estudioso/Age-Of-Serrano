import { MapError, type MapFile, readMap } from '../data/map-format';
import { type MediaStore, mediaKey, mediaType } from '../game/media-store';
import type { CampaignData } from '../data/campaigns';
import { addDraft, type CampaignDraft, campaignVersion, updateDraft } from './campaign-doc';
import { lineNumberIn } from './dialog-doc';
import { applyTexts, lineTexts, rejoinVoices } from './library';
import {
  type MergeConflict,
  type MergePlan,
  mergeMaps,
  type PieceHashes,
  pieceHashes,
  planMerge,
  resolvedChoices,
  type Side,
} from './map-merge';
import { type MapStore, newMapId } from './map-store';
import { carryNames } from './voice-names';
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
): Promise<{
  drafts: CampaignDraft[];
  draft: CampaignDraft;
  withoutMedia: boolean;
  /** Las huellas de las partes de cada mapa guardado, por su id (`pieceHashes`). */
  bases: Record<string, PieceHashes>;
}> {
  const campaign = pack.campaign as Partial<CampaignDraft> & {
    nodes: { type?: string; map: string; aldea?: boolean }[];
  };
  const missions: string[] = [];
  const village: string[] = [];
  const scenes: string[] = [];
  const bases: Record<string, PieceHashes> = {};
  for (const node of campaign.nodes) {
    const id = newMapId(deps.now(), deps.random());
    const map = readMap(pack.maps[node.map]);
    await deps.maps.put(id, map, deps.now());
    bases[id] = pieceHashes(map);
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
  return { drafts, draft, withoutMedia: pack.media.length > 0 && !deps.media, bases };
}

/**
 * Apunta en tu copia de qué campaña del juego es, con qué versión (está al día
 * con ella) y las huellas de cada mapa, para juntar bien la próxima vez.
 */
export function markSource(
  drafts: readonly CampaignDraft[],
  draftId: string,
  id: string,
  data: CampaignData,
  game: Record<string, PieceHashes>,
): CampaignDraft[] {
  const source = { campaign: id, version: campaignVersion(data), game };
  return drafts.map((d) => (d.id === draftId ? { ...d, source } : d));
}

/** Copia una campaña del juego a las tuyas, para cambiarla y publicarla. */
export async function copyGameCampaign(
  id: string,
  data: CampaignData,
  deps: Parameters<typeof saveCampaignPackage>[1],
): Promise<{ drafts: CampaignDraft[]; draft: CampaignDraft }> {
  const pack = { campaign: data.campaign, maps: data.maps, media: [] };
  const saved = await saveCampaignPackage(pack, deps);
  const drafts = markSource(saved.drafts, saved.draft.id, id, data, saved.bases);
  return { drafts, draft: drafts.find((d) => d.id === saved.draft.id)! };
}

/** Un mapa de la puesta al día con partes que hay que elegir (`planMerge`). */
export interface RefreshConflicts {
  /** Su id en el editor y su nombre. */
  mapId: string;
  name: string;
  conflicts: MergeConflict[];
}

/** Lo que eliges en cada mapa (por su id): con qué versión de cada parte te quedas. */
export type RefreshChoices = Record<string, Record<string, Side>>;

/**
 * Pone al día una campaña que ya tienes con la versión nueva de su paquete (la
 * del juego, que va creciendo). Cada mapa tuyo que se llama como uno del
 * paquete se junta con el nuevo y se queda con el mismo id (así no se repite
 * en Niveles), los que faltan se añaden, y el orden, las escenas y la aldea
 * pasan a ser los del paquete. Los pasos que añadiste tú se quedan al final,
 * como estaban, menos los de mapas que ya no están guardados (no llevan a nada).
 *
 * Los mapas se juntan parte por parte (`planMerge`), con las huellas de la
 * última vez (`bases`, por id): lo que solo cambió el juego entra, lo que solo
 * cambiaste tú se queda y, lo que cambiasteis los dos (o todo lo distinto, si
 * no hay huellas), lo elige `resolve`; sin `resolve`, va lo del juego. Si
 * `resolve` devuelve null, no se cambia nada y devuelve null.
 *
 * Las voces grabadas no se pierden: van por el nombre de audio de cada línea, y
 * si una línea nueva no lo trae pero la de antes sí, se queda con el de antes
 * (`carryNames`). Un mapa que entra nuevo (el tuyo se
 * borró) se une con las voces guardadas que lleven sus nombres. Los textos que cambiaste en el panel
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
    /** Las huellas de la última vez, por id del mapa (las de `source.game`). */
    bases?: Readonly<Record<string, PieceHashes>>;
    resolve?: (maps: RefreshConflicts[]) => Promise<RefreshChoices | null>;
    /** Justo antes de guardar el primer mapa: si devuelve false, no se cambia nada. */
    beforeSave?: () => Promise<boolean>;
  },
): Promise<{
  drafts: CampaignDraft[];
  draft: CampaignDraft;
  /** Mapas tuyos que han cambiado, y nuevos. */
  updated: number;
  added: number;
  /** Cambios tuyos que se quedan (solos o porque los has elegido). */
  kept: number;
  /** Las huellas de cada mapa como viene ahora en el juego, para la próxima vez. */
  bases: Record<string, PieceHashes>;
} | null> {
  const old = deps.drafts.find((d) => d.id === draftId);
  if (!old) throw new Error(`No existe la campaña ${draftId}`);
  const campaign = pack.campaign as Partial<CampaignDraft> & {
    nodes: { type?: string; map: string; aldea?: boolean }[];
  };
  // Los mapas de tu campaña, por su nombre (los que ya no se pueden leer, fuera).
  const mine: { id: string; map: MapFile }[] = [];
  const gone = new Set<string>();
  for (const id of old.missions) {
    const raw = await deps.maps.get(id);
    if (raw === null) {
      gone.add(id);
      continue;
    }
    try {
      mine.push({ id, map: readMap(raw) });
    } catch {
      // Un mapa roto: si el paquete trae uno con su nombre, se añade como nuevo.
    }
  }
  const used = new Set<string>();
  const missions: string[] = [];
  const village: string[] = [];
  const scenes: string[] = [];
  const texts = { ...old.texts };
  // Primero se mira todo (sin guardar nada), por si hay que elegir.
  let recorded: ReadonlyMap<string, string | null> | undefined;
  const steps: { id: string; before?: MapFile; theirs: MapFile; plan?: MergePlan }[] = [];
  for (const node of campaign.nodes) {
    const fresh = readMap(pack.maps[node.map]);
    const before = mine.find((m) => !used.has(m.id) && m.map.name === fresh.name);
    const id = before?.id ?? newMapId(deps.now(), deps.random());
    used.add(id);
    const voiced = before
      ? keepVoices(fresh, before.map)
      : rejoinVoices(fresh, (recorded ??= await recordedTexts(deps.media)));
    for (const [audio, text] of lineTexts(voiced)) {
      if (texts[audio] === text) delete texts[audio];
    }
    const theirs = applyTexts(voiced, texts);
    steps.push(
      before
        ? { id, before: before.map, theirs, plan: planMerge(before.map, theirs, deps.bases?.[id]) }
        : { id, theirs },
    );
    missions.push(id);
    if (node.aldea) village.push(id);
    if (node.type === 'escena') scenes.push(id);
  }
  const conflicts = steps.flatMap((step): RefreshConflicts[] =>
    step.plan && step.plan.conflicts.length > 0
      ? [{ mapId: step.id, name: step.before!.name, conflicts: step.plan.conflicts }]
      : [],
  );
  let chosen: RefreshChoices = {};
  if (conflicts.length > 0 && deps.resolve) {
    const answer = await deps.resolve(conflicts);
    if (!answer) return null;
    chosen = answer;
  }
  // Se junta y se comprueba cada mapa antes de guardar ninguno.
  let updated = 0;
  let added = 0;
  let kept = 0;
  const results: { id: string; map: MapFile; theirs: MapFile }[] = [];
  for (const step of steps) {
    if (!step.before || !step.plan) {
      results.push({ id: step.id, map: step.theirs, theirs: step.theirs });
      added++;
      continue;
    }
    const choices = resolvedChoices(step.plan, chosen[step.id] ?? {});
    kept += Object.values(choices).filter((side) => side === 'mine').length;
    let map: MapFile;
    try {
      map = readMap(mergeMaps(step.before, step.theirs, choices));
    } catch (error) {
      const detail = error instanceof MapError ? `: ${error.problems.join('; ')}` : '';
      throw new Error(
        `Al juntar «${step.before.name}» queda un mapa que no vale${detail}. Elige otra cosa en sus partes.`,
        { cause: error },
      );
    }
    results.push({ id: step.id, map, theirs: step.theirs });
    if (JSON.stringify(pieceHashes(map)) !== JSON.stringify(pieceHashes(step.before))) updated++;
  }
  if (deps.beforeSave && !(await deps.beforeSave())) return null;
  const bases: Record<string, PieceHashes> = {};
  for (const r of results) {
    await deps.maps.put(r.id, r.map, deps.now());
    // Las del juego, no las del mapa juntado: lo tuyo tiene que seguir contando como tuyo.
    bases[r.id] = pieceHashes(r.theirs);
  }
  // Lo que añadiste tú, detrás y con sus marcas.
  for (const id of old.missions) {
    if (used.has(id) || gone.has(id)) continue;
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
  return { drafts, draft, updated, added, kept, bases };
}

/**
 * El mapa nuevo con los nombres de audio del de antes en las líneas que no traen
 * el suyo: cada frase conserva su voz aunque haya cambiado de sitio (`carryNames`).
 */
function keepVoices(fresh: MapFile, before: MapFile): MapFile {
  const linesOf = (c: MapFile['cinematics'][number]) => c.events.filter((e) => e.type === 'line');
  return {
    ...fresh,
    dialogs: fresh.dialogs.map((dialog) => {
      const was = before.dialogs.find((d) => d.id === dialog.id);
      const names = carryNames(dialog.lines, was?.lines ?? []);
      return { ...dialog, lines: dialog.lines.map((l, k) => ({ ...l, audio: names[k] ?? null })) };
    }),
    cinematics: fresh.cinematics.map((c) => {
      const was = before.cinematics.find((x) => x.id === c.id);
      const names = carryNames(linesOf(c), was ? linesOf(was) : []);
      return {
        ...c,
        events: c.events.map((e, k) =>
          e.type === 'line' ? { ...e, audio: names[lineNumberIn(c, k)] ?? null } : e,
        ),
      };
    }),
  };
}

/** Las voces guardadas (sus rutas) y lo que decía la línea al grabar cada una, si se sabe. */
async function recordedTexts(media: MediaStore | null): Promise<Map<string, string | null>> {
  const texts = new Map<string, string | null>();
  for (const path of (await media?.list()) ?? []) texts.set(path, await media!.said(path));
  return texts;
}
