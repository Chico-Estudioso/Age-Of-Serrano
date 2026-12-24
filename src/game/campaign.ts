import { type Campaign, type LoadedCampaign, parseCampaign } from '../data/campaign-format';
import { CAMPAIGNS } from '../data/campaigns';
import type { MapFile } from '../data/map-format';
import { previewMap } from './editor-test';

/** Qué misión de qué campaña se juega (`?campana=<id>&mision=<n>`, n desde 1). */
export interface CampaignChoice {
  campaign: string;
  /** Posición del nodo en la campaña, desde 0. */
  index: number;
}

/** La misión de campaña que pide la dirección, o null si no pide ninguna. */
export function campaignFrom(search: string): CampaignChoice | null {
  const params = new URLSearchParams(search);
  const campaign = params.get('campana');
  const n = Number(params.get('mision') ?? '1');
  if (!campaign || !Number.isInteger(n) || n < 1) return null;
  return { campaign, index: n - 1 };
}

/**
 * La dirección para jugar esa misión (o, con null, sin campaña): quita lo de la
 * escaramuza y la partida que se fuera a cargar.
 */
export function campaignUrl(href: string, choice: CampaignChoice | null): string {
  const url = new URL(href);
  for (const key of [
    'mapa',
    'tamano',
    'semilla',
    'ia',
    'cargar',
    'campana',
    'mision',
    'aldea',
    'equipo',
    'voz',
  ]) {
    url.searchParams.delete(key);
  }
  if (choice) {
    url.searchParams.set('campana', choice.campaign);
    url.searchParams.set('mision', String(choice.index + 1));
  }
  return url.href;
}

/** La dirección del panel del equipo (`?equipo`), al volver de jugar la campaña en desarrollo. */
export function teamUrl(href: string): string {
  const url = new URL(campaignUrl(href, null));
  url.searchParams.delete('editor');
  url.searchParams.set('equipo', '');
  return url.href;
}

/** ¿Pide la dirección la aldea (`?aldea`)? */
export function wantsVillage(search: string): boolean {
  return new URLSearchParams(search).has('aldea');
}

/**
 * La dirección de la aldea: con `next`, "Seguir con la campaña" lleva a esa
 * misión; sin él, la aldea vuelve a la portada.
 */
export function villageUrl(href: string, next: CampaignChoice | null): string {
  const url = new URL(campaignUrl(href, next));
  url.searchParams.set('aldea', '');
  return url.href;
}

/** Misiones ganadas de cada campaña (ids de mapa), guardadas en el navegador. */
export type CampaignProgress = Readonly<Record<string, readonly string[]>>;

/** Dónde se guarda el progreso (localStorage). */
export const PROGRESS_KEY = 'age-of-serrano/campanas';

/** El progreso guardado; lo que no se entienda se ignora. */
export function parseProgress(text: string | null): CampaignProgress {
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
  const progress: Record<string, string[]> = {};
  for (const [id, won] of Object.entries(data)) {
    if (Array.isArray(won)) progress[id] = won.filter((m): m is string => typeof m === 'string');
  }
  return progress;
}

/** El de `storage`, o ninguno si no se puede leer (modo privado, bloqueado). */
export function loadProgress(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): CampaignProgress {
  try {
    return parseProgress(storage?.getItem(PROGRESS_KEY) ?? null);
  } catch {
    return {};
  }
}

/** Lo guarda si se puede (si no, se pierde al cerrar, como los ajustes). */
export function saveProgress(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  progress: CampaignProgress,
): void {
  try {
    storage?.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Sin almacenamiento (modo privado de Safari, cuota llena): no pasa nada.
  }
}

/** El progreso con una misión más ganada (si ya lo estaba, igual). */
export function markWon(
  progress: CampaignProgress,
  campaign: string,
  map: string,
): CampaignProgress {
  const won = progress[campaign] ?? [];
  return won.includes(map) ? progress : { ...progress, [campaign]: [...won, map] };
}

/**
 * Cómo está cada paso: ganado (una escena, vista), abierto (el primero o tras
 * ganar o ver el anterior) o cerrado.
 */
export type NodeState = 'ganada' | 'abierta' | 'cerrada';

export function nodeStates(campaign: Campaign, progress: CampaignProgress): NodeState[] {
  const won = new Set(progress[campaign.id] ?? []);
  return campaign.nodes.map((node, k) => {
    if (won.has(node.map)) return 'ganada';
    const previous = campaign.nodes[k - 1];
    return !previous || won.has(previous.map) ? 'abierta' : 'cerrada';
  });
}

/** Cuántas misiones hay hasta el paso `index` (incluido), sin contar las escenas. */
function missionsUpTo(campaign: Campaign, index: number): number {
  return campaign.nodes.slice(0, index + 1).filter((n) => n.type === 'mision').length;
}

/** "Misión 2 de 3" (las escenas no cuentan), para la pantalla de la misión. */
export function missionLabel(campaign: Campaign, index: number): string {
  return `Misión ${missionsUpTo(campaign, index)} de ${missionsUpTo(campaign, campaign.nodes.length - 1)}`;
}

/** Lo que dice el botón de la portada para empezar ese paso. */
export function startLabel(campaign: Campaign, index: number): string {
  return campaign.nodes[index]?.type === 'escena'
    ? 'Toca para ver la escena'
    : `Toca para empezar la misión ${missionsUpTo(campaign, index)}`;
}

/**
 * El mapa de una escena tal como se ve: sin sus triggers (nada de la misión
 * salta) y con uno que pone su primera cinemática al empezar.
 */
export function sceneMap(map: MapFile): MapFile {
  const first = map.cinematics[0];
  return first ? previewMap({ ...map, triggers: [] }, first.id) : map;
}

/** Una campaña del juego ya comprobada, o null si no hay ninguna con ese id. */
export function gameCampaign(id: string): LoadedCampaign | null {
  const data = Object.hasOwn(CAMPAIGNS, id) ? CAMPAIGNS[id] : undefined;
  return data ? parseCampaign(data.campaign, data.maps) : null;
}

/** Los mapas de todas las campañas del juego, por su id. */
export function gameMaps(): Record<string, unknown> {
  return Object.assign({}, ...Object.values(CAMPAIGNS).map((c) => c.maps)) as Record<
    string,
    unknown
  >;
}

/** Las campañas del juego, en el orden de su lista. */
export function gameCampaigns(): LoadedCampaign[] {
  return Object.keys(CAMPAIGNS).map((id) => gameCampaign(id)!);
}
