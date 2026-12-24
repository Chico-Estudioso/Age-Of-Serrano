import type { Firestore } from '../cloud/firestore';
import { loadDrafts, saveDrafts } from '../editor/campaign-doc';
import { openAuthorStores } from '../editor/author-stores';
import { firestoreTeamStore } from '../team/team-store';
import { firestoreVoiceStore } from '../team/voice-store';
import { firestoreLevelStore } from '../team/levels';
import { firestoreCampaignStore } from '../team/campaigns';
import { firestoreIdeaStore } from '../team/ideas';
import { DEMO_CAMPAIGN, demoCampaign, type DemoMission, demoMissions } from '../team/demo';
import {
  type CampaignTest,
  saveCampaignTest,
  saveEditorTest,
  sessionStore,
} from '../game/editor-test';
import { campaignUrl, gameCampaigns } from '../game/campaign';
import { type MapFile, parseMap } from '../data/map-format';
import { PUBLISHED } from '../data/published';
import type { CampaignDraft } from '../editor/campaign-doc';
import type { MapStore } from '../editor/map-store';
import { type CastCampaign, castMissions, castRoles } from '../team/cast';
import { Approvals } from '../team/voice-approval';
import { CAMPAIGNS } from '../data/campaigns';
import { adminUrl } from '../game/admin-link';
import { withVoiceNames } from '../team/voices';
import { rulesConsoleUrl, wantedVoice } from '../team/team';
import rulesText from '../../firestore.rules?raw';
import { TeamPanel } from './team-panel';

/** La campaña de ejemplo enseña el editor: no es de la historia y no se reparte. */
const EXAMPLE_CAMPAIGN = 'ejemplo';

/** Las campañas de la historia. */
const stories = () => gameCampaigns().filter(({ campaign }) => campaign.id !== EXAMPLE_CAMPAIGN);

/** Las campañas del juego, para repartir sus personajes. */
function gameCast(): CastCampaign[] {
  return stories().map(({ campaign, maps }) => ({
    name: campaign.name,
    maps: campaign.nodes.map((node, k) => ({ id: node.map, map: maps[k]! })),
  }));
}

/** Las campañas del panel del autor con sus mapas (las copias de las del juego, primero). */
async function ownCast(
  store: MapStore | null,
  drafts: readonly CampaignDraft[],
): Promise<CastCampaign[]> {
  if (!store) return [];
  const sorted = [...drafts].sort((a, b) => Number(!a.source) - Number(!b.source));
  const out: CastCampaign[] = [];
  for (const draft of sorted) {
    const maps: { id: string; map: MapFile }[] = [];
    for (const id of draft.missions) {
      try {
        const raw = await store.get(id);
        if (raw) maps.push({ id, map: parseMap(raw) });
      } catch {
        // Un mapa que no se puede leer: se reparte el del juego, si lo hay.
      }
    }
    out.push({ name: draft.name, maps });
  }
  return out;
}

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
    storage: Pick<Storage, 'getItem' | 'setItem'> | null;
    onExit: () => void;
    /** Entrar con otra cuenta de Google (null en el propio ordenador). */
    switchAccount: (() => void) | null;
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
  const drafts = () => loadDrafts(options.storage);
  // Leer todos los mapas del juego tarda: una vez, y solo si hace falta.
  let demos: DemoMission[] | null = null;
  /** Juega una campaña como las que se prueban desde el editor, pero al salir se vuelve aquí. */
  const play = (test: CampaignTest, id: string, index: number): void => {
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
  };
  return new TeamPanel(root, {
    switchAccount: options.switchAccount,
    store: firestoreTeamStore(options.db),
    owner: options.owner,
    email: options.email,
    onExit: options.onExit,
    rules: { text: rulesText, consoleUrl: rulesConsoleUrl(options.projectId) },
    // Un documento que no existe: con las reglas nuevas no está; con las de antes, 403.
    checkRules: async () => {
      await options.db.get('sugerencias/reglas');
    },
    ideas: firestoreIdeaStore(options.db),
    demos: {
      missions: () => (demos ??= demoMissions(stories())),
      play: (missions, index) => play(demoCampaign(missions), DEMO_CAMPAIGN, index),
    },
    voices: {
      store: firestoreVoiceStore(options.db),
      maps,
      drafts,
      wanted: wantedVoice(location.search),
      openPublish: () => location.assign(adminUrl(location.href, 'campanas')),
      approvals: new Approvals({
        maps,
        media,
        drafts: { load: drafts, save: (next) => saveDrafts(options.storage, next) },
        games: CAMPAIGNS,
        published: PUBLISHED,
        storage: options.storage,
        now: Date.now,
        random: Math.random,
      }),
      storage: options.storage,
      url: `${location.origin}${location.pathname}?equipo`,
      roles: async () => castRoles(castMissions(gameCast(), await ownCast(await maps(), drafts()))),
      voiced: async () =>
        new Set(
          [...Object.keys(PUBLISHED.media), ...((await (await media())?.list()) ?? [])].flatMap(
            (path) => /^voces\/(.+)\.m4a$/.exec(path)?.[1] ?? [],
          ),
        ),
      keepNames: async (ids) => {
        const store = await maps();
        for (const id of ids) {
          const raw = await store?.get(id);
          if (!store || !raw) continue; // del juego, no del autor
          const { map, changed } = withVoiceNames(parseMap(raw));
          if (changed) await store.put(id, map, Date.now());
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
      play,
    },
  });
}
