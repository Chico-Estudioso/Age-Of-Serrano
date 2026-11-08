import type { Firestore } from '../cloud/firestore';
import { DRAFTS_KEY, parseDrafts } from '../editor/campaign-doc';
import { openIndexedDbMaps } from '../editor/map-store';
import { openIndexedDbMedia } from '../game/media-store';
import { firestoreTeamStore } from '../team/team-store';
import { firestoreVoiceStore } from '../team/voice-store';
import { TeamPanel } from './team-panel';

/**
 * La pantalla del equipo (`?equipo`): el panel con lo que puede hacer quien
 * mira. Se carga aparte, al abrirla (con lo del editor que necesitan las voces).
 */
export function startTeam(
  root: HTMLElement,
  options: {
    db: Firestore;
    owner: boolean;
    email: string | null;
    storage: Pick<Storage, 'getItem'> | null;
    onExit: () => void;
  },
): TeamPanel {
  return new TeamPanel(root, {
    store: firestoreTeamStore(options.db),
    owner: options.owner,
    email: options.email,
    onExit: options.onExit,
    voices: {
      store: firestoreVoiceStore(options.db),
      maps: () => openIndexedDbMaps().catch(() => null),
      media: () => openIndexedDbMedia().catch(() => null),
      drafts: () => {
        try {
          return parseDrafts(options.storage?.getItem(DRAFTS_KEY) ?? null);
        } catch {
          return [];
        }
      },
    },
  });
}
