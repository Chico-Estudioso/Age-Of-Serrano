import { voiceUrl } from '../data/characters';
import { illustrationUrl } from '../data/illustrations';
import { musicUrl } from '../data/soundtrack';
import { cinematicImages } from '../sim/cinematics';
import type { CampaignDraft } from './campaign-doc';
import { type LibraryMap, voiceLines } from './library';
import { mapTracks } from './mission-package';

/**
 * Lo que el panel de administrador enseña de cada paso de una campaña del
 * editor (docs/PANEL_ADMIN.md): qué mapa es, si es misión o escena, si se
 * puede jugar y su audio (voces, música e ilustraciones).
 */
export interface CampaignStep {
  /** El id del mapa guardado en el editor. */
  mapId: string;
  /** El nombre del mapa, o null si ya no está guardado. */
  name: string | null;
  scene: boolean;
  /** Al ganarla, a la aldea (solo misiones). */
  village: boolean;
  /** "Misión 3" o "Escena" (las escenas no cuentan como misión). */
  label: string;
  /** Lo que el juego no aceptaría del mapa (vacío si se puede jugar). */
  problems: string[];
  /** Es una escena y su mapa no tiene cinemáticas: no hay nada que ver. */
  sceneWithoutCinematic: boolean;
  /** Líneas de diálogo y de cinemáticas. */
  lines: number;
  /** Las que no tienen voz en este navegador. */
  linesWithoutVoice: number;
  /** Las músicas que usa (rutas `musica/<id>.m4a`). */
  music: string[];
  /** Las ilustraciones de sus cinemáticas (rutas `ilustraciones/<id>.jpg`). */
  illustrations: string[];
}

/** Los pasos de una campaña en orden; `stored` dice si un archivo está en este navegador. */
export function campaignSteps(
  draft: CampaignDraft,
  library: readonly LibraryMap[],
  stored: (path: string) => boolean,
): CampaignStep[] {
  let missions = 0;
  return draft.missions.map((mapId) => {
    const entry = library.find((m) => m.id === mapId);
    const map = entry?.map ?? null;
    const scene = draft.scenes.includes(mapId);
    if (!scene) missions++;
    const lines = entry ? voiceLines([entry]) : [];
    return {
      mapId,
      name: entry ? entry.name : null,
      scene,
      village: !scene && draft.village.includes(mapId),
      label: scene ? 'Escena' : `Misión ${missions}`,
      problems: entry ? entry.problems : ['el mapa ya no está guardado'],
      sceneWithoutCinematic: scene && map !== null && map.cinematics.length === 0,
      lines: lines.length,
      linesWithoutVoice: lines.filter((l) => {
        const path = voiceUrl(l.audio);
        return path === null || !stored(path);
      }).length,
      music: map ? mapTracks(map).map(musicUrl) : [],
      illustrations: map
        ? [...new Set(map.cinematics.flatMap(cinematicImages))].map(illustrationUrl)
        : [],
    };
  });
}

/** ¿Se puede jugar la campaña tal como está? (sin montarla: lo que se ve en la lista) */
export function stepsReady(steps: readonly CampaignStep[]): boolean {
  return (
    steps.length > 0 && steps.every((s) => s.problems.length === 0 && !s.sceneWithoutCinematic)
  );
}

/** "4 misiones y 1 escena", "Sin misiones". */
export function stepsText(steps: readonly CampaignStep[]): string {
  const scenes = steps.filter((s) => s.scene).length;
  const missions = steps.length - scenes;
  if (steps.length === 0) return 'Sin misiones';
  const parts = [`${missions} ${missions === 1 ? 'misión' : 'misiones'}`];
  if (scenes > 0) parts.push(`${scenes} ${scenes === 1 ? 'escena' : 'escenas'}`);
  return parts.join(' y ');
}

/** "Voces: 12 de 20 líneas · 2 músicas · 1 ilustración" (lo que tenga). */
export function audioText(steps: readonly CampaignStep[]): string {
  const lines = steps.reduce((n, s) => n + s.lines, 0);
  const voiced = lines - steps.reduce((n, s) => n + s.linesWithoutVoice, 0);
  const music = new Set(steps.flatMap((s) => s.music)).size;
  const images = new Set(steps.flatMap((s) => s.illustrations)).size;
  const parts = [lines === 0 ? 'Sin líneas con voz' : `Voces: ${voiced} de ${lines} líneas`];
  if (music > 0) parts.push(`${music} ${music === 1 ? 'música' : 'músicas'}`);
  if (images > 0) parts.push(`${images} ${images === 1 ? 'ilustración' : 'ilustraciones'}`);
  return parts.join(' · ');
}

/** Los mapas guardados que se pueden añadir (los que se leen y no están ya en ella). */
export function addableMaps(
  draft: CampaignDraft,
  library: readonly LibraryMap[],
): readonly LibraryMap[] {
  return library.filter((m) => m.map !== null && !draft.missions.includes(m.id));
}

/**
 * Quita el paso `index` (y, con él, sus marcas de escena y de aldea).
 */
export function removeStep(draft: CampaignDraft, index: number): CampaignDraft {
  const mapId = draft.missions[index];
  if (mapId === undefined) return draft;
  return {
    ...draft,
    missions: draft.missions.filter((_, k) => k !== index),
    village: draft.village.filter((m) => m !== mapId),
    scenes: draft.scenes.filter((m) => m !== mapId),
  };
}
