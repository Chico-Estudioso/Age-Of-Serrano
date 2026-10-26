import { restoreWorld, type WorldSnapshot } from '../sim/snapshot';
import type { SavedGame } from './saves';

/**
 * Partidas guardadas en un archivo, para tener copia fuera del navegador: iOS
 * puede borrar lo guardado en una web que no se usa en un tiempo, y así se
 * pueden llevar a otro aparato.
 */
export const SAVE_FILE_FORMAT = 'age-of-serrano/partida-guardada';
export const SAVE_FILE_VERSION = 1;

/** El archivo de una partida guardada (JSON). */
export function exportSave(game: SavedGame): string {
  return `${JSON.stringify({ format: SAVE_FILE_FORMAT, version: SAVE_FILE_VERSION, game })}\n`;
}

/** Nombre del archivo: el mapa y cuándo se guardó, en minúsculas y sin tildes. */
export function saveFileName(game: Pick<SavedGame, 'name' | 'savedAt'>): string {
  const slug =
    game.name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'partida';
  // 2026-10-22T13:45 → 2026-10-22-1345 (hora UTC, para que no dependa del aparato).
  const when = new Date(game.savedAt).toISOString().slice(0, 16).replace('T', '-').replace(':', '');
  return `${slug}-${when}.json`;
}

/**
 * La partida de un archivo, con un id nuevo (`partida-<now>`) para no pisar
 * ninguna. Falla, con el motivo en español, si no es una partida guardada o
 * es de una versión del juego más nueva.
 */
export function parseSaveFile(text: string, now: number): SavedGame {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('no es un archivo de partida (JSON)');
  }
  const file = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  if (file.format !== SAVE_FILE_FORMAT) throw new Error('no es una partida guardada');
  if (typeof file.version !== 'number' || file.version > SAVE_FILE_VERSION) {
    throw new Error('es de una versión del juego más nueva');
  }
  const game = (file.game ?? {}) as Partial<SavedGame>;
  if (
    typeof game.name !== 'string' ||
    typeof game.mapId !== 'string' ||
    typeof game.savedAt !== 'number' ||
    typeof game.tick !== 'number' ||
    typeof game.snapshot !== 'object' ||
    game.snapshot === null
  ) {
    throw new Error('la partida está incompleta');
  }
  // Que se pueda cargar (convierte las de versiones anteriores y falla con las más nuevas).
  restoreWorld(structuredClone(game.snapshot) as WorldSnapshot);
  const view = game.view;
  const campaign = game.campaign;
  return {
    id: `partida-${now}`,
    name: game.name,
    mapId: game.mapId,
    savedAt: game.savedAt,
    tick: game.tick,
    snapshot: game.snapshot,
    view:
      view && typeof view.x === 'number' && typeof view.y === 'number'
        ? { x: view.x, y: view.y, zoom: typeof view.zoom === 'number' ? view.zoom : 1 }
        : null,
    campaign:
      campaign && typeof campaign.campaign === 'string' && Number.isInteger(campaign.index)
        ? { campaign: campaign.campaign, index: campaign.index }
        : null,
  };
}
