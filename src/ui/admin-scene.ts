import { CAMPAIGNS } from '../data/campaigns';
import { MAPS } from '../data/maps';
import { PUBLISHED } from '../data/published';
import type { Firestore } from '../cloud/firestore';
import { type AdminSection, adminUrl, markFromAdmin } from '../game/admin-link';
import { campaignUrl } from '../game/campaign';
import {
  clearCampaignTest,
  clearEditorTest,
  readCampaignTest,
  readEditorTest,
  saveCampaignTest,
  saveEditorTest,
  sessionStore,
  testUrl,
} from '../game/editor-test';
import { loadMenuMusic, saveMenuMusic } from '../audio/menu-music';
import { openIndexedDbMedia } from '../game/media-store';
import { loadDrafts, saveDrafts } from '../editor/campaign-doc';
import { download } from '../editor/dom';
import { openIndexedDbMaps } from '../editor/map-store';
import { publicationQuery, publicationState } from '../editor/publish';
import { uploadPublication } from '../team/publications';
import { rulesConsoleUrl } from '../team/team';
import rulesText from '../../firestore.rules?raw';
import { AdminPanel } from './admin-panel';

/**
 * La pantalla del panel de administrador (`?admin`, docs/PANEL_ADMIN.md). Se
 * carga aparte, al abrirla. Lo que abre (el editor, una prueba o el equipo)
 * vuelve aquí al salir, al mismo apartado.
 */
export function startAdmin(
  root: HTMLElement,
  options: {
    section: AdminSection;
    storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
    desktop: boolean;
    onExit: () => void;
    /** La nube, para publicar en el juego; null si (todavía) no hay sesión. */
    db: () => Firestore | null;
    /** El proyecto de Firebase (null en el propio ordenador, donde nadie recoge lo publicado). */
    projectId: string | null;
  },
): AdminPanel {
  const session = sessionStore();
  // Al volver de probar un mapa desde aquí, se olvida (el editor no tiene que abrirlo).
  if (session && readEditorTest(session)?.origin === 'admin') clearEditorTest(session);
  if (session && readCampaignTest(session)?.origin === 'admin') clearCampaignTest(session);
  let section = options.section;
  const maps = openIndexedDbMaps().catch(() => null);
  const media = openIndexedDbMedia().catch(() => null);
  const editorHref = (kind: 'libre' | 'campana') => {
    const url = new URL(location.href);
    url.searchParams.delete('admin');
    url.searchParams.set('editor', kind === 'campana' ? 'campana' : '');
    return url.href;
  };
  return new AdminPanel(root, {
    section,
    maps: () => maps,
    media: () => media,
    drafts: {
      load: () => loadDrafts(options.storage),
      save: (drafts) => {
        try {
          saveDrafts(options.storage, drafts);
        } catch {
          alert('Este navegador no deja guardar campañas.');
        }
      },
    },
    gameMaps: MAPS,
    gameCampaigns: CAMPAIGNS,
    desktop: options.desktop,
    onSection: (next) => {
      section = next;
      history.replaceState(null, '', adminUrl(location.href, next));
    },
    // El editor abre el mapa al empezar, como al volver de probarlo.
    openEditor: (kind, target) => {
      if (target && session) {
        saveEditorTest(session, {
          map: target.map,
          mapId: target.mapId,
          saved: target.mapId !== null,
        });
      }
      markFromAdmin(session, section);
      location.assign(editorHref(kind));
    },
    test: (map, mapId, preview) => {
      if (!session) {
        alert('Este navegador no deja probar el mapa.');
        return;
      }
      saveEditorTest(session, { map, mapId, saved: true, preview, origin: 'admin' });
      markFromAdmin(session, section);
      location.assign(testUrl(location.href));
    },
    playCampaign: (test, index) => {
      if (!session) {
        alert('Este navegador no deja probar la campaña.');
        return;
      }
      try {
        saveCampaignTest(session, { ...test, origin: 'admin' });
      } catch {
        alert('La campaña no cabe en la sesión del navegador.');
        return;
      }
      markFromAdmin(session, section);
      const url = new URL(location.href);
      url.searchParams.delete('admin');
      const id = String((test.campaign as { id?: unknown }).id);
      location.assign(campaignUrl(url.href, { campaign: id, index }));
    },
    openTeam: () => {
      markFromAdmin(session, section);
      const url = new URL(location.href);
      url.searchParams.delete('admin');
      url.searchParams.set('equipo', '');
      location.assign(url.href);
    },
    onExit: options.onExit,
    download,
    published: PUBLISHED,
    publishing: {
      upload: async (plan, progress) => {
        const db = options.db();
        if (!db) throw new Error('inicia sesión con tu cuenta de Google en la portada');
        await uploadPublication(db, plan, progress);
      },
      state: async (id) => {
        if (!options.projectId) return { kind: 'cola' };
        const response = await fetch(publicationQuery(id));
        return response.ok ? publicationState(await response.json()) : { kind: 'cola' };
      },
      rules: { text: rulesText, consoleUrl: rulesConsoleUrl(options.projectId) },
    },
    menuMusic: {
      load: () => loadMenuMusic(options.storage),
      save: (music) => saveMenuMusic(options.storage, music),
    },
    // Como el editor al exportar: la del navegador o, si no, la del juego.
    find: async (path) => {
      const blob = await (await media)?.get(path);
      if (blob) return new Uint8Array(await blob.arrayBuffer());
      const response = await fetch(path).catch(() => null);
      return response?.ok ? new Uint8Array(await response.arrayBuffer()) : null;
    },
  });
}
