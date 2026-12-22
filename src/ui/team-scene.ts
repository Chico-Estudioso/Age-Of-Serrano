import type { Firestore } from '../cloud/firestore';
import { DRAFTS_KEY, parseDrafts } from '../editor/campaign-doc';
import { openAuthorStores } from '../editor/author-stores';
import { firestoreTeamStore } from '../team/team-store';
import { firestoreVoiceStore } from '../team/voice-store';
import { firestoreLevelStore } from '../team/levels';
import { firestoreCampaignStore } from '../team/campaigns';
import { saveCampaignTest, saveEditorTest, sessionStore } from '../game/editor-test';
import { campaignUrl } from '../game/campaign';
import { rulesConsoleUrl } from '../team/team';
import rulesText from '../../firestore.rules?raw';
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
    /** El proyecto de Firebase (null en el propio ordenador), para la página de sus reglas. */
    projectId: string | null;
  },
): TeamPanel {
  // Con papelera: la voz que sustituya la de alguien del equipo se puede recuperar en el panel.
  const author = openAuthorStores();
  const maps = () => author.maps;
  const media = () => author.media;
  const drafts = () => {
    try {
      return parseDrafts(options.storage?.getItem(DRAFTS_KEY) ?? null);
    } catch {
      return [];
    }
  };
  return new TeamPanel(root, {
    store: firestoreTeamStore(options.db),
    owner: options.owner,
    email: options.email,
    onExit: options.onExit,
    rules: { text: rulesText, consoleUrl: rulesConsoleUrl(options.projectId) },
    voices: {
      store: firestoreVoiceStore(options.db),
      maps,
      media,
      drafts,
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
    campaigns: {
      store: firestoreCampaignStore(options.db),
      maps,
      media,
      drafts,
      // Como el editor al exportar: la del navegador o, si no, la del juego.
      find: async (path) => {
        const blob = await (await media())?.get(path);
        if (blob) return new Uint8Array(await blob.arrayBuffer());
        const response = await fetch(path).catch(() => null);
        return response?.ok ? new Uint8Array(await response.arrayBuffer()) : null;
      },
      // Se juega como una campaña probada desde el editor, pero vuelve aquí.
      play: (test, id, index) => {
        const session = sessionStore();
        if (!session) {
          alert('Este navegador no deja jugar la campaña desde aquí.');
          return;
        }
        try {
          saveCampaignTest(session, { ...test, origin: 'equipo' });
        } catch {
          alert('La campaña no cabe en la sesión del navegador.');
          return;
        }
        location.assign(campaignUrl(location.href, { campaign: id, index }));
      },
    },
  });
}
