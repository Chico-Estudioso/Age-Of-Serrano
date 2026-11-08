import type { Firestore } from '../cloud/firestore';
import { DRAFTS_KEY, parseDrafts } from '../editor/campaign-doc';
import { openIndexedDbMaps } from '../editor/map-store';
import { openIndexedDbMedia } from '../game/media-store';
import { firestoreTeamStore } from '../team/team-store';
import { firestoreVoiceStore } from '../team/voice-store';
import { firestoreLevelStore } from '../team/levels';
import { saveEditorTest, sessionStore } from '../game/editor-test';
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
    /** La dirección del editor (para abrir un mapa en él). */
    editorUrl: string;
  },
): TeamPanel {
  const maps = () => openIndexedDbMaps().catch(() => null);
  return new TeamPanel(root, {
    store: firestoreTeamStore(options.db),
    owner: options.owner,
    email: options.email,
    onExit: options.onExit,
    voices: {
      store: firestoreVoiceStore(options.db),
      maps,
      media: () => openIndexedDbMedia().catch(() => null),
      drafts: () => {
        try {
          return parseDrafts(options.storage?.getItem(DRAFTS_KEY) ?? null);
        } catch {
          return [];
        }
      },
    },
    levels: {
      store: firestoreLevelStore(options.db),
      maps,
      // El editor lo abre al empezar, como al volver de probar un mapa.
      openInEditor: (map, mapId) => {
        const session = sessionStore();
        if (!session) return;
        saveEditorTest(session, { map, mapId, saved: mapId !== null });
        location.assign(options.editorUrl);
      },
      desktop: window.matchMedia('(pointer: fine)').matches,
    },
  });
}
