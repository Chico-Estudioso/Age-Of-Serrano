import type { CampaignData } from '../data/campaigns';
import { type MapFile, readMap } from '../data/map-format';
import type { CampaignDraft } from './campaign-doc';
import { type PieceHashes, pieceHashes } from './map-merge';
import { type KeptInfo, sortKept } from './safekeeping';

/** Un paso de una campaña tuya cuyo mapa ya no está guardado, y de dónde puede volver. */
export interface MissingMap {
  mapId: string;
  /** Cómo se llamaba, si se sabe. */
  name: string | null;
  from:
    | { kind: 'papelera'; keptId: string }
    /** No está en la papelera, pero es un mapa del juego: vuelve como está allí. */
    | { kind: 'juego'; map: MapFile }
    | null;
}

/**
 * Los mapas que faltan en una campaña: los que se borraron de Niveles y siguen
 * siendo un paso suyo. Primero se buscan en la papelera (tal como estaban) y, si
 * no, en la campaña del juego de la que es copia: las huellas de la última
 * puesta al día (`source.game`) dicen cuál era.
 */
export function missingMaps(
  draft: CampaignDraft,
  stored: ReadonlySet<string>,
  kept: readonly KeptInfo[],
  games: Readonly<Record<string, CampaignData>>,
): MissingMap[] {
  return draft.missions
    .filter((id) => !stored.has(id))
    .map((mapId): MissingMap => {
      const trashed = sortKept(kept).find((k) => k.kind === 'mapa' && k.key === mapId);
      if (trashed) {
        return { mapId, name: trashed.title, from: { kind: 'papelera', keptId: trashed.id } };
      }
      const map = gameMapOf(draft, mapId, games);
      return { mapId, name: map?.name ?? null, from: map ? { kind: 'juego', map } : null };
    });
}

/** El mapa del juego del que salió ese paso: el que tiene los mismos datos o el mismo terreno. */
function gameMapOf(
  draft: CampaignDraft,
  mapId: string,
  games: Readonly<Record<string, CampaignData>>,
): MapFile | null {
  const base = draft.source?.game?.[mapId];
  const game = draft.source ? games[draft.source.campaign] : undefined;
  if (!base || !game) return null;
  const maps = hashesOf(game);
  const same = (key: string) => maps.find((m) => base[key] && m.hashes[key] === base[key])?.map;
  return same('datos') ?? same('terreno') ?? null;
}

const known = new WeakMap<CampaignData, { map: MapFile; hashes: PieceHashes }[]>();

function hashesOf(game: CampaignData): { map: MapFile; hashes: PieceHashes }[] {
  let list = known.get(game);
  if (!list) {
    list = Object.values(game.maps).map((raw) => {
      const map = readMap(raw);
      return { map, hashes: pieceHashes(map) };
    });
    known.set(game, list);
  }
  return list;
}

/** Lo que se pregunta antes de poner al día una copia a la que le faltan mapas. */
export function missingQuestion(name: string, missing: readonly MissingMap[]): string {
  const lines = missing.map((m) => {
    const what = m.name ? `«${m.name}»` : 'Un mapa que ya no se sabe cuál era';
    if (m.from?.kind === 'papelera') return `• ${what}: vuelve de la papelera, tal como lo tenías.`;
    if (m.from) return `• ${what}: vuelve como está en el juego, con los textos que cambiaste.`;
    return `• ${what}: no está en ningún sitio y se quita de la campaña.`;
  });
  return [
    `A tu copia de «${name}» ${missing.length === 1 ? 'le falta 1 mapa' : `le faltan ${missing.length} mapas`}:`,
    '',
    ...lines,
    '',
    'Las voces se guardan aparte: borrar un mapa no las borra. ¿Seguir?',
  ].join('\n');
}
