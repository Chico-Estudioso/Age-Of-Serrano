import { CAMPAIGN_FORMAT, CAMPAIGN_VERSION, parseCampaign } from '../data/campaign-format';
import { MapError, type MapFile } from '../data/map-format';
import type { PieceHashes } from './map-merge';
import { fileSlug } from './map-store';

export { campaignVersion } from './campaign-version';

/**
 * Una campaña a medio hacer en el editor: su nombre y sus misiones (y escenas)
 * en orden, que son mapas guardados en el navegador (por su id del editor).
 */
export interface CampaignDraft {
  /** Clave de la campaña en el editor (la del juego sale de su nombre al montarla). */
  id: string;
  name: string;
  description: string;
  author: string;
  /** Ids de los mapas guardados en el editor, en orden. */
  missions: string[];
  /** Las misiones (por su id) que llevan a la aldea al ganarlas. */
  village: string[];
  /** Los pasos (por su id) que son escenas: solo se ve su primera cinemática. */
  scenes: string[];
  /**
   * Los textos de línea que has cambiado en el panel, por el nombre de audio de
   * la línea: al poner la campaña al día con la del juego se vuelven a poner.
   */
  texts?: Record<string, string>;
  /**
   * Si es la copia de una campaña del juego: cuál y su huella al copiarla o
   * ponerla al día la última vez, para saber si el juego trae algo nuevo.
   */
  source?: CampaignSource;
  /** Lo último que has publicado en el juego y aún no ha llegado a este navegador (`publish.ts`). */
  published?: PublishedDraft;
}

/** Una publicación enviada al juego: lo que hace falta para reconocerla cuando salga. */
export interface PublishedDraft {
  id: string;
  /** Cuándo se envió (ms desde 1970). */
  date: number;
  /** La campaña del juego, y la huella que tendrá con lo publicado (`campaignVersion`). */
  campaign: string;
  version: string;
  /** Las huellas de cada mapa (por su id del editor) tal como se publicó. */
  maps: Record<string, PieceHashes>;
  /** Las que se enviaron antes sin que este navegador las viera llegar al juego. */
  previous?: string[];
}

/** De qué campaña del juego es la copia (su id) y con qué versión (`campaignVersion`). */
export interface CampaignSource {
  campaign: string;
  version: string;
  /**
   * Las huellas de cada parte de cada mapa (por su id del editor) tal y como
   * venían en el juego la última vez: al ponerla al día dicen qué cambiaste tú
   * y qué el juego, para juntar solo lo que no choca (`planMerge`). Antes se
   * guardaban en `maps` las del mapa ya juntado, y a la siguiente lo tuyo
   * parecía del juego y se perdía: esas no se leen.
   */
  game?: Record<string, PieceHashes>;
}

/** Dónde guarda el editor las campañas (localStorage: son pocas y pequeñas). */
export const DRAFTS_KEY = 'age-of-serrano/editor-campanas';

const MAX_ID = 40;

/** Las campañas guardadas; lo que no se entienda se deja fuera. */
export function parseDrafts(text: string | null): CampaignDraft[] {
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : [];
  } catch {
    data = [];
  }
  if (!Array.isArray(data)) return [];
  return data.flatMap((item): CampaignDraft[] => {
    if (typeof item !== 'object' || item === null) return [];
    const d = item as Partial<CampaignDraft>;
    if (typeof d.id !== 'string' || typeof d.name !== 'string' || !Array.isArray(d.missions)) {
      return [];
    }
    return [
      {
        id: d.id,
        name: d.name,
        description: typeof d.description === 'string' ? d.description : '',
        author: typeof d.author === 'string' ? d.author : '',
        missions: d.missions.filter((m): m is string => typeof m === 'string'),
        village: Array.isArray(d.village)
          ? d.village.filter((m): m is string => typeof m === 'string')
          : [],
        scenes: Array.isArray(d.scenes)
          ? d.scenes.filter((m): m is string => typeof m === 'string')
          : [],
        ...parseTexts(d.texts),
        ...parseSource(d.source),
        ...parsePublished(d.published),
      },
    ];
  });
}

/** La campaña del juego de la que es copia, si se entiende; si no, nada. */
function parseSource(value: unknown): Pick<CampaignDraft, 'source'> {
  if (typeof value !== 'object' || value === null) return {};
  const s = value as Partial<CampaignSource>;
  if (typeof s.campaign !== 'string' || typeof s.version !== 'string') return {};
  const source: CampaignSource = { campaign: s.campaign, version: s.version };
  const game = parseHashes(s.game);
  if (game) source.game = game;
  return { source };
}

/** Lo último publicado, si se entiende; si no, nada. */
function parsePublished(value: unknown): Pick<CampaignDraft, 'published'> {
  if (typeof value !== 'object' || value === null) return {};
  const p = value as Partial<PublishedDraft>;
  const maps = parseHashes(p.maps);
  if (
    typeof p.id !== 'string' ||
    typeof p.date !== 'number' ||
    typeof p.campaign !== 'string' ||
    typeof p.version !== 'string' ||
    !maps
  ) {
    return {};
  }
  const { id, date, campaign, version } = p;
  const previous = Array.isArray(p.previous)
    ? p.previous.filter((x): x is string => typeof x === 'string')
    : [];
  return {
    published: {
      id,
      date,
      campaign,
      version,
      maps,
      ...(previous.length > 0 ? { previous } : {}),
    },
  };
}

/** Las huellas de los mapas que se entienden (id → parte → huella), o nada. */
function parseHashes(value: unknown): Record<string, PieceHashes> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const maps: Record<string, PieceHashes> = {};
  for (const [id, pieces] of Object.entries(value)) {
    if (typeof pieces !== 'object' || pieces === null || Array.isArray(pieces)) continue;
    maps[id] = Object.fromEntries(
      Object.entries(pieces).filter(
        (pair): pair is [string, string] => typeof pair[1] === 'string',
      ),
    );
  }
  return Object.keys(maps).length > 0 ? maps : undefined;
}

/** Los textos cambiados que se entienden (nombre de audio → texto), o nada. */
function parseTexts(value: unknown): Pick<CampaignDraft, 'texts'> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const texts = Object.fromEntries(
    Object.entries(value).filter(
      (pair): pair is [string, string] => typeof pair[1] === 'string' && pair[1].length > 0,
    ),
  );
  return Object.keys(texts).length > 0 ? { texts } : {};
}

/**
 * Apunta el texto nuevo de una línea (por su nombre de audio) en las campañas
 * que llevan su mapa, para no perderlo al ponerlas al día.
 */
export function rememberText(
  drafts: readonly CampaignDraft[],
  mapId: string,
  audio: string,
  text: string,
): CampaignDraft[] {
  return drafts.map((d) =>
    d.missions.includes(mapId) ? { ...d, texts: { ...d.texts, [audio]: text } } : d,
  );
}

/** Tu copia de una campaña del juego: la que lo apunta y, si no, la que se llama igual. */
export function draftOf(
  drafts: readonly CampaignDraft[],
  id: string,
  name: string,
): CampaignDraft | undefined {
  return drafts.find((d) => d.source?.campaign === id) ?? drafts.find((d) => d.name === name);
}

export function loadDrafts(storage: Pick<Storage, 'getItem'> | null | undefined): CampaignDraft[] {
  try {
    return parseDrafts(storage?.getItem(DRAFTS_KEY) ?? null);
  } catch {
    return [];
  }
}

/** Las guarda; si el navegador no deja, lanza el error para decirlo. */
export function saveDrafts(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  drafts: readonly CampaignDraft[],
): void {
  if (!storage) throw new Error('este navegador no deja guardar campañas');
  storage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
}

/** Un id del nombre que no esté en `taken` (con -2, -3… si hace falta). */
export function uniqueId(name: string, taken: ReadonlySet<string>, fallback: string): string {
  const base =
    fileSlug(name, fallback)
      .slice(0, MAX_ID - 3)
      .replace(/-+$/, '') || fallback;
  let id = base;
  for (let k = 2; taken.has(id); k++) id = `${base}-${k}`;
  return id;
}

/** Una campaña nueva, sin misiones, al final de la lista. */
export function addDraft(
  drafts: readonly CampaignDraft[],
  name: string,
): { drafts: CampaignDraft[]; draft: CampaignDraft } {
  const id = uniqueId(name, new Set(drafts.map((d) => d.id)), 'campana');
  const draft: CampaignDraft = {
    id,
    name,
    description: '',
    author: '',
    missions: [],
    village: [],
    scenes: [],
  };
  return { drafts: [...drafts, draft], draft };
}

/** Cambia el nombre, la descripción o el autor. */
export function updateDraft(
  drafts: readonly CampaignDraft[],
  id: string,
  patch: Partial<Pick<CampaignDraft, 'name' | 'description' | 'author'>>,
): CampaignDraft[] {
  return drafts.map((d) => (d.id === id ? { ...d, ...patch } : d));
}

export function removeDraft(drafts: readonly CampaignDraft[], id: string): CampaignDraft[] {
  return drafts.filter((d) => d.id !== id);
}

/** Cambia las misiones de una campaña. */
export function setMissions(
  drafts: readonly CampaignDraft[],
  id: string,
  change: (missions: string[]) => string[],
): CampaignDraft[] {
  return drafts.map((d) => (d.id === id ? { ...d, missions: change([...d.missions]) } : d));
}

/** Pone o quita "Aldea al ganarla" en una misión (por su id). */
export function setVillage(
  drafts: readonly CampaignDraft[],
  id: string,
  mapId: string,
  on: boolean,
): CampaignDraft[] {
  return drafts.map((d) => {
    if (d.id !== id) return d;
    const village = d.village.filter((m) => m !== mapId);
    return { ...d, village: on ? [...village, mapId] : village };
  });
}

/**
 * Hace de un paso una escena (solo se ve su primera cinemática, sin jugarlo)
 * o lo vuelve misión.
 */
export function setScene(
  drafts: readonly CampaignDraft[],
  id: string,
  mapId: string,
  on: boolean,
): CampaignDraft[] {
  return drafts.map((d) => {
    if (d.id !== id) return d;
    const scenes = d.scenes.filter((m) => m !== mapId);
    return { ...d, scenes: on ? [...scenes, mapId] : scenes };
  });
}

/** Añade un mapa al final (si ya está, no: cada mapa va una vez). */
export function addMission(missions: string[], mapId: string): string[] {
  return missions.includes(mapId) ? missions : [...missions, mapId];
}

/** Mueve la misión `index` un puesto arriba (-1) o abajo (+1); en los bordes, nada. */
export function moveMission(missions: string[], index: number, delta: -1 | 1): string[] {
  const to = index + delta;
  if (index < 0 || index >= missions.length || to < 0 || to >= missions.length) return missions;
  const next = [...missions];
  [next[index], next[to]] = [next[to]!, next[index]!];
  return next;
}

export function removeMission(missions: string[], index: number): string[] {
  return missions.filter((_, k) => k !== index);
}

/** Un mapa guardado del editor tal como lo pide la campaña: su nombre y su JSON. */
export interface DraftMap {
  name: string;
  map: unknown;
  /** Al ganarla, a la aldea. */
  aldea?: boolean;
  /** Es una escena: solo se ve su primera cinemática. */
  escena?: boolean;
}

/**
 * La campaña en su formato, con sus mapas por id (del nombre de cada mapa, sin
 * repetir), lista para comprobarla, jugarla o exportarla. Su id sale de su
 * nombre, y los de los mapas del suyo: son los que guarda el progreso, así que
 * cambiar un nombre empieza ese progreso de cero.
 */
export function buildCampaign(
  draft: CampaignDraft,
  maps: readonly DraftMap[],
): { campaign: Record<string, unknown>; maps: Record<string, unknown> } {
  const ids = new Set<string>();
  const byId: Record<string, unknown> = {};
  const nodes = maps.map((m) => {
    const id = uniqueId(m.name, ids, 'mision');
    ids.add(id);
    byId[id] = m.map;
    if (m.escena) return { type: 'escena', map: id };
    return { type: 'mision', map: id, ...(m.aldea ? { aldea: true } : {}) };
  });
  return {
    campaign: {
      format: CAMPAIGN_FORMAT,
      version: CAMPAIGN_VERSION,
      id: uniqueId(draft.name, new Set(), 'campana'),
      name: draft.name,
      description: draft.description,
      author: draft.author,
      nodes,
    },
    maps: byId,
  };
}

/** Una campaña montada y comprobada, o por qué no se puede. */
export type AssembledCampaign =
  | {
      kind: 'ok';
      campaign: Record<string, unknown>;
      maps: Record<string, unknown>;
      parsed: MapFile[];
    }
  /** Una de sus misiones es un mapa que ya no está guardado. */
  | { kind: 'missing'; mapId: string }
  | { kind: 'problems'; problems: string[] };

/**
 * Monta la campaña con sus mapas guardados (`get` da el nombre y el JSON de
 * cada uno) y la comprueba como el juego: la usan el editor de campaña y el
 * panel de administrador para jugarla o exportarla.
 */
export async function assembleCampaign(
  draft: CampaignDraft,
  get: (mapId: string) => Promise<{ name: string; map: unknown } | null>,
): Promise<AssembledCampaign> {
  const maps: DraftMap[] = [];
  for (const id of draft.missions) {
    const saved = await get(id);
    if (!saved) return { kind: 'missing', mapId: id };
    maps.push({
      name: saved.name,
      map: saved.map,
      aldea: draft.village.includes(id),
      escena: draft.scenes.includes(id),
    });
  }
  const built = buildCampaign(draft, maps);
  try {
    const loaded = parseCampaign(built.campaign, built.maps);
    return { kind: 'ok', ...built, parsed: loaded.maps };
  } catch (error) {
    return {
      kind: 'problems',
      problems: error instanceof MapError ? error.problems : [String(error)],
    };
  }
}
