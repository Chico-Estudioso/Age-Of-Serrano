import './style.css';
import { unlockedAudioElements } from './audio/media-unlock';
import { menuMusic, playMenuMusic } from './audio/menu-music';
import { keepAudioAlive, unlockAudio } from './audio/unlock';
import { browserStorage, loadVolumes } from './audio/volume';
import { musicUrl } from './data/soundtrack';
import { openIndexedDbMedia } from './game/media-store';
import { type LoadedCampaign, parseCampaign } from './data/campaign-format';
import { type MapFile, MapError, parseMap } from './data/map-format';
import { VILLAGE } from './data/village';
import {
  type CampaignChoice,
  campaignFrom,
  campaignUrl,
  gameCampaign,
  gameMaps,
  gameCampaigns,
  loadProgress,
  nodeStates,
  startLabel,
  teamUrl,
  villageUrl,
  wantsVillage,
} from './game/campaign';
import { villageBonus, type VillageBonus } from './game/village';
import { firestoreDoc, syncedVillageStore } from './game/cloud-village-store';
import { localVillageStore, totalWins, villageKey, type VillageStore } from './game/village-store';
import {
  type EditorKind,
  editorKindFrom,
  previewMap,
  readCampaignTest,
  readEditorTest,
  saveEditorKind,
  sessionStore,
  wantsTest,
} from './game/editor-test';
import { openIndexedDbSaves } from './game/idb-saves';
import { parseSaveFile } from './game/save-file';
import { loadUrl, type SavedGame, saveErrorText } from './game/saves';
import { skirmishFrom, skirmishUrl } from './game/skirmish';
import { startGame } from './game/start-game';
import { signInErrorText, startAccounts } from './auth/account';
import { canEdit, isLocalHost } from './auth/owner';
import { adminFrom, adminUrl, clearFromAdmin, readFromAdmin } from './game/admin-link';
import { type Firestore, restFirestore, StoredFirestore } from './cloud/firestore';
import { type Member, wantsTeam } from './team/team';
import { firestoreTeamStore } from './team/team-store';
import { mountAccountPanel } from './ui/account-panel';
import { CampaignMenu } from './ui/campaign-menu';
import { SkirmishMenu } from './ui/skirmish-menu';
import { setupUpdatePrompt } from './ui/update-prompt';
import { MAPS } from './data/maps';
import { fullscreenTip } from './ui/fullscreen';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
}

const body = document.body;
// Safari amplía la página al pellizcar aunque el viewport lo prohíba; el juego tiene su propio zoom.
document.addEventListener('gesturestart', (e) => e.preventDefault());
byId('version').textContent = __APP_VERSION__;
// Ya está todo en el aparato: se puede jugar sin conexión.
setupUpdatePrompt(byId('update'), () => {
  body.dataset.offline = 'lista';
  byId('offline-ready').hidden = false;
});

const start = byId<HTMLButtonElement>('start');
const resume = byId<HTMLButtonElement>('continue');
const notice = byId('start-notice');
const saves = openIndexedDbSaves();

// `?cargar=<id>` (lo pone el menú de la partida al cargar) sigue esa partida; si no,
// "Continuar partida" sigue la última que se guardó.
let loadId = new URLSearchParams(location.search).get('cargar');
let latestId: string | null = null;
const wanted = loadId !== null;
if (wanted) start.textContent = 'Toca para cargar la partida';
const ready = saves
  .then((store) => store.list())
  .then(
    (list) => {
      if (loadId && !list.some((s) => s.id === loadId)) forget('Esa partida ya no está guardada.');
      latestId = wanted ? null : (list[0]?.id ?? null);
      resume.hidden = latestId === null;
    },
    (error: unknown) => {
      if (loadId) forget(`No se pueden cargar partidas: ${saveErrorText(error)}.`);
    },
  );

/** Deja de cargar la partida de `?cargar=`: el botón vuelve a empezar una nueva. */
function forget(why: string): void {
  loadId = null;
  start.textContent = 'Toca para empezar';
  say(why);
  history.replaceState(null, '', loadUrl(location.href, null));
}

// `?probar` (lo pone el botón "Probar" del editor): una partida en el mapa que se está editando.
let testMap: MapFile | null = null;
if (wantsTest(location.search)) {
  const url = new URL(location.href);
  url.searchParams.delete('probar');
  try {
    const test = readEditorTest(sessionStore());
    if (!test) throw new MapError('No hay ningún mapa del editor que probar', []);
    testMap = parseMap(test.map);
    // La vista previa de una cinemática: la pone al empezar.
    if (test.preview) testMap = previewMap(testMap, test.preview);
    start.textContent = 'Toca para probar el mapa';
  } catch (error) {
    say(error instanceof MapError ? `${error.message.split(':')[0]}.` : String(error));
    history.replaceState(null, '', url.href);
  }
}

// `?campana=<id>&mision=<n>` (lo ponen el menú de campaña y "Siguiente misión"): esa misión.
/** La misión de campaña que se juega; `test` si es la que se prueba (del editor o del equipo). */
type PlayedCampaign = {
  loaded: LoadedCampaign;
  index: number;
  test: boolean;
  team?: boolean;
  admin?: boolean;
};
let campaign: PlayedCampaign | null = null;
const campaignChoice = campaignFrom(location.search);
if (campaignChoice && !wanted && !testMap) {
  campaign = campaignOf(campaignChoice);
  if (campaign) {
    start.textContent = startLabel(campaign.loaded.campaign, campaign.index);
  } else {
    say('Esa misión de campaña no existe.');
    history.replaceState(null, '', campaignUrl(location.href, null));
  }
}

/**
 * La campaña y la misión que se piden, si existen: la que se está probando desde
 * el editor o la del equipo (si es esa) o una del juego.
 */
function campaignOf(choice: CampaignChoice): PlayedCampaign | null {
  let loaded: LoadedCampaign | null = null;
  let test = false;
  let team = false;
  let admin = false;
  const tried = readCampaignTest(sessionStore());
  if (tried) {
    try {
      const own = Object.keys(tried.maps).length > 0;
      const parsed = parseCampaign(tried.campaign, own ? tried.maps : gameMaps());
      if (parsed.campaign.id === choice.campaign) {
        loaded = parsed;
        test = true;
        team = tried.origin === 'equipo';
        admin = tried.origin === 'admin';
      }
    } catch {
      // Si no vale, como si no hubiera: la del juego, si la hay.
    }
  }
  loaded ??= gameCampaign(choice.campaign);
  return loaded && choice.index < loaded.campaign.nodes.length
    ? { loaded, index: choice.index, test, ...(team ? { team } : {}), ...(admin ? { admin } : {}) }
    : null;
}

let starting = false;

/**
 * Empieza una partida nueva o, con `pick`, la guardada que diga. Con `test`,
 * la nueva es en el mapa del editor que se está probando.
 */
function begin(pick: () => string | null, test: MapFile | null = null): void {
  if (starting) return;
  starting = true;
  stopMenuMusic();
  // El audio se desbloquea dentro del propio toque (requisito de Safari).
  const audio = unlockAudio();
  body.dataset.audio = audio?.state ?? 'no-disponible';
  audio?.addEventListener('statechange', () => {
    body.dataset.audio = audio.state;
  });
  if (audio) keepAudioAlive(audio);
  // Para la música: dos de la misión (la que suena y la que entra al cambiar, con
  // fundido) y dos de las cinemáticas (así la de la misión sigue donde iba).
  const musicElements = audio ? unlockedAudioElements(4) : [];

  void (async () => {
    await ready;
    const id = pick();
    let load: SavedGame | null = null;
    try {
      if (id) load = await (await saves).get(id);
      if (id && !load) throw new Error('ya no está guardada');
      // Una misión de campaña nueva lleva lo que da la aldea (una escena no se juega).
      const village =
        !load &&
        !test &&
        campaign &&
        !campaign.test &&
        campaign.loaded.campaign.nodes[campaign.index]?.type !== 'escena'
          ? await villageForMission()
          : null;
      body.classList.add('started');
      await startGame(byId('game'), {
        saves,
        load,
        audio,
        musicElements,
        test: id ? null : test,
        villageAllowed: mayVisitVillage(),
        village,
        // La guardada, la misión de campaña que era; una nueva, la que pide la dirección.
        campaign: load
          ? load.campaign
            ? campaignOf(load.campaign)
            : null
          : test
            ? null
            : campaign,
      });
    } catch (error) {
      // Lo que falla al cargar falla antes de dibujar nada: se vuelve a la portada.
      if (!id) throw error;
      body.classList.remove('started');
      if (id === latestId) {
        latestId = null;
        resume.hidden = true;
      }
      forget(`No se ha podido cargar la partida: ${saveErrorText(error)}.`);
      starting = false;
      return;
    }
    // La dirección vuelve a ser la de siempre: recargar no carga otra vez la partida.
    if (wanted) history.replaceState(null, '', loadUrl(location.href, null));
    body.dataset.scene = 'partida';
  })();
}

function say(text: string, ok = false): void {
  notice.textContent = text;
  notice.classList.toggle('start-notice-ok', ok);
  notice.hidden = false;
}

// Importar una partida exportada (una copia de seguridad, o de otro aparato).
const importFile = byId<HTMLInputElement>('import-save-file');
byId('import-save').addEventListener('click', () => importFile.click());
importFile.addEventListener('change', () => {
  const file = importFile.files?.[0];
  importFile.value = '';
  if (file) void importSave(file);
});

async function importSave(file: File): Promise<void> {
  try {
    const game = parseSaveFile(await file.text(), Date.now());
    await (await saves).put(game);
    // "Continuar partida" sigue la importada.
    await ready;
    latestId = game.id;
    resume.hidden = false;
    say(`Partida importada: ${game.name}. Toca «Continuar partida» para seguirla.`, true);
  } catch (error) {
    say(`No se ha podido importar: ${saveErrorText(error)}.`);
  }
}

start.addEventListener('click', () => begin(() => loadId, testMap));

// Escaramuza: lo elegido va a la dirección (?mapa=, &tamano=, &semilla=, &ia=) y empieza.
const skirmish = new SkirmishMenu(
  document.body,
  Object.entries(MAPS).map(([id, data]) => {
    const map = data as { name: string; objectives?: unknown[] };
    return { id, name: map.name, mission: (map.objectives?.length ?? 0) > 0 };
  }),
  skirmishFrom(location.search),
  (choice) => {
    history.replaceState(null, '', skirmishUrl(location.href, choice));
    loadId = null;
    campaign = null;
    begin(() => null);
  },
);
byId('skirmish').addEventListener('click', () => skirmish.open());

// Campaña: sus misiones en orden; la elegida va a la dirección (?campana=, &mision=) y empieza.
const campaignMenu = new CampaignMenu(document.body, (id, index) => {
  const choice = { campaign: id, index };
  history.replaceState(null, '', campaignUrl(location.href, choice));
  loadId = null;
  campaign = campaignOf(choice);
  begin(() => null);
});
byId('campaign-open').addEventListener('click', () => {
  const progress = loadProgress(browserStorage());
  campaignMenu.open(
    gameCampaigns().map(({ campaign: c, maps }) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      author: c.author,
      missions: nodeStates(c, progress).map((state, k) => ({
        name: maps[k]!.name,
        state,
        scene: c.nodes[k]!.type === 'escena',
      })),
    })),
  );
});

// La cuenta (Google): arriba a la derecha de la portada.
const accounts = startAccounts(browserStorage());
mountAccountPanel(byId('account'), accounts, (text) => say(text));
/** La ficha del equipo de quien ha entrado (null si no está o aún no se sabe). */
let teamMember: Member | null = null;
/**
 * El editor es del autor (y de quien ejecuta el juego en su ordenador), y de
 * quien tenga permiso de niveles en el equipo (para hacer las misiones que le encarguen).
 */
const mayEdit = (): boolean =>
  canEdit(location.hostname, accounts.account?.owner ?? null, accounts.wasOwner) ||
  (teamMember?.niveles ?? false);

// Editores (el de niveles y el de campaña): solo en escritorio (con ratón) y para el autor.
// Se cargan aparte, al abrirlos.
const editorButtons: [HTMLButtonElement, EditorKind][] = [
  [byId<HTMLButtonElement>('editor-open'), 'libre'],
  [byId<HTMLButtonElement>('campaign-editor-open'), 'campana'],
];
const desktop = window.matchMedia('(pointer: fine)').matches;
// En el ordenador, el consejo de jugar a pantalla completa (con su tecla y un botón),
// después de los modos de juego: así se ve aunque salgan todos los botones del autor.
if (desktop) byId('admin-open').before(fullscreenTip());
const showEditorButtons = (): void => {
  for (const [button] of editorButtons) button.hidden = !desktop || !mayEdit();
};
showEditorButtons();
accounts.onChange(showEditorButtons);
for (const [button, kind] of editorButtons) {
  button.addEventListener('click', () => {
    // Abierto desde la portada, al salir vuelve a la portada (no al panel).
    clearFromAdmin(sessionStore());
    const url = new URL(location.href);
    url.searchParams.set('editor', kind === 'campana' ? 'campana' : '');
    url.searchParams.delete('cargar');
    location.assign(url.href);
  });
}
const editorKind = editorKindFrom(location.search);
if (editorKind) {
  body.classList.add('started');
  body.dataset.scene = 'editor';
  void (async () => {
    // Si no se sabe aún, se espera a saber si hay sesión.
    if (!mayEdit()) {
      await accounts.ready;
      await showTeamButton();
    }
    if (!mayEdit()) {
      body.classList.remove('started');
      delete body.dataset.scene;
      const url = new URL(location.href);
      url.searchParams.delete('editor');
      history.replaceState(null, '', url.href);
      say(
        'El editor de niveles es para el autor y para quien tenga permiso de niveles en el equipo: inicia sesión con tu cuenta de Google.',
      );
      return;
    }
    saveEditorKind(sessionStore(), editorKind);
    const { startEditor } = await import('./editor/editor');
    await startEditor(byId('game'), byId('editor'), editorKind);
  })();
}
resume.addEventListener('click', () => begin(() => latestId));

// El equipo (docs/TEAM_DESIGN.md): el autor invita y da permisos; cada colaborador
// ve lo suyo. En la nube (Firestore, con las reglas de firestore.rules); en el propio
// ordenador, donde no hay Firebase, en el navegador.
const LOCAL_TEAM_KEY = 'age-of-serrano/equipo-local';
function teamDb(): Firestore | null {
  const project = accounts.projectId;
  if (accounts.account && project) return restFirestore(project, () => accounts.idToken());
  return isLocalHost(location.hostname)
    ? new StoredFirestore(browserStorage(), LOCAL_TEAM_KEY)
    : null;
}
/** ¿Gestiona el equipo? El autor y, en su ordenador, quien ejecuta el juego. */
const leadsTeam = (): boolean =>
  (accounts.account?.owner ?? false) || isLocalHost(location.hostname);
// En el propio ordenador, `?como=<correo>` enseña lo que ve ese colaborador.
const teamAs = isLocalHost(location.hostname)
  ? new URLSearchParams(location.search).get('como')
  : null;
const teamButton = byId<HTMLButtonElement>('team-open');
const voicesButton = byId<HTMLButtonElement>('voices-open');
/** "Equipo" en la portada: para el autor y para quien esté en el equipo (una lectura al entrar). */
async function showTeamButton(): Promise<void> {
  voicesButton.hidden = true;
  const db = teamDb();
  if (leadsTeam() && !teamAs) {
    teamButton.hidden = false;
    if (db && !wantsTeam(location.search)) await showToReview(db);
    return;
  }
  const email = teamAs ?? accounts.account?.email ?? null;
  if (!db || !email) {
    teamButton.hidden = true;
    return;
  }
  try {
    teamMember = await firestoreTeamStore(db).member(email);
  } catch {
    teamMember = null;
  }
  teamButton.hidden = teamMember === null;
  showEditorButtons();
  if (!teamMember || wantsTeam(location.search)) return;
  const left = teamMember.voces ? await showVoicesLeft(db, email) : 0;
  const { length: demo } = teamMember.demo;
  if (left === 0 && demo > 0) {
    showTeamNotice(
      `Tienes ${demo === 1 ? '1 misión' : `${demo} misiones`} para jugar`,
      demo === 1 ? 'Pulsa para verla' : 'Pulsa para verlas',
    );
  }
}
/** Un aviso en la portada que lleva al equipo. */
function showTeamNotice(what: string, press: string): void {
  const count = document.createElement('b');
  count.textContent = what;
  const go = document.createElement('span');
  go.textContent = press;
  voicesButton.replaceChildren(count, go);
  voicesButton.hidden = false;
}
/** El autor ve en la portada si le ha llegado algo del equipo, y de ahí va a revisarlo. */
async function showToReview(db: Firestore): Promise<void> {
  try {
    const [{ voicesToReview }, { ideasToRead }] = await Promise.all([
      import('./team/voice-store'),
      import('./team/ideas'),
    ]);
    const counts = await Promise.all([
      voicesToReview(db),
      // Con las reglas de antes no hay ideas, pero sí voces.
      ideasToRead(db).catch(() => 0),
    ]);
    const n = counts[0] + counts[1];
    if (n === 0) return;
    showTeamNotice(
      `Tienes ${n === 1 ? '1 cosa' : `${n} cosas`} del equipo por revisar`,
      n === 1 ? 'Pulsa para verla' : 'Pulsa para verlas',
    );
  } catch {
    // Sin conexión, o aún sin las reglas del equipo: el botón «Equipo» sigue ahí.
  }
}
/** Quien pone voces ve en la portada cuántas líneas le quedan, y de ahí va a grabarlas. */
async function showVoicesLeft(db: Firestore, email: string): Promise<number> {
  try {
    const { voicesLeft } = await import('./team/voice-store');
    const left = await voicesLeft(db, email);
    if (left === 0) return 0;
    showTeamNotice(
      `Tienes ${left === 1 ? '1 línea' : `${left} líneas`} de voz sin grabar`,
      'Pulsa para grabar',
    );
    return left;
  } catch {
    // Sin conexión: el botón «Equipo» sigue ahí.
    return 0;
  }
}
void showTeamButton();
accounts.onChange(() => void showTeamButton());
for (const open of [teamButton, voicesButton]) {
  open.addEventListener('click', () => {
    clearFromAdmin(sessionStore());
    location.assign(teamUrl(location.href));
  });
}
/** La portada, sin nada en la dirección que lleve a otra parte. */
const titleUrl = (): string => campaignUrl(location.href, null);
if (wantsTeam(location.search)) {
  body.classList.add('started');
  body.dataset.scene = 'equipo';
  const toTitle = () => location.assign(titleUrl());
  void (async () => {
    if (!accounts.account) await accounts.ready;
    const db = teamDb();
    if (!db) {
      // Quien abre el enlace de su invitación: que entre aquí mismo.
      const { showTeamWelcome } = await import('./ui/team-welcome');
      showTeamWelcome(byId('team'), accounts, {
        // De nuevas: la sesión ya está guardada y así se abre con la cuenta que toca.
        entered: () => location.reload(),
        onExit: toTitle,
      });
      return;
    }
    const { startTeam } = await import('./ui/team-scene');
    startTeam(byId('team'), {
      db,
      owner: teamAs ? false : leadsTeam(),
      email: teamAs ?? accounts.account?.email ?? null,
      storage: browserStorage(),
      onExit: () => {
        const panel = readFromAdmin(sessionStore());
        if (panel) location.assign(adminUrl(location.href, panel));
        else toTitle();
      },
      switchAccount: accounts.available
        ? () => {
            accounts
              .signIn()
              .then(() => location.reload())
              .catch((error: unknown) => {
                const why = signInErrorText(error);
                if (why) alert(`No se ha podido entrar: ${why}.`);
              });
          }
        : null,
      editorUrl: (() => {
        const url = new URL(titleUrl());
        url.searchParams.set('editor', '');
        return url.href;
      })(),
      projectId: accounts.projectId,
    });
  })();
}

// El panel de administrador (docs/PANEL_ADMIN.md): niveles, campañas, cinemáticas,
// audio y equipo en un sitio. Del autor (y de quien ejecuta el juego en su ordenador),
// también en el iPad (allí sin editor). Se carga aparte, al abrirlo.
const mayAdmin = (): boolean =>
  canEdit(location.hostname, accounts.account?.owner ?? null, accounts.wasOwner);
const adminButton = byId<HTMLButtonElement>('admin-open');
const showAdminButton = (): void => {
  adminButton.hidden = !mayAdmin();
};
showAdminButton();
accounts.onChange(showAdminButton);
adminButton.addEventListener('click', () => location.assign(adminUrl(location.href)));
const adminSection = adminFrom(location.search);
if (adminSection) {
  body.classList.add('started');
  body.dataset.scene = 'admin';
  void (async () => {
    if (!mayAdmin()) await accounts.ready;
    if (!mayAdmin()) {
      body.classList.remove('started');
      delete body.dataset.scene;
      const url = new URL(location.href);
      url.searchParams.delete('admin');
      history.replaceState(null, '', url.href);
      say('El panel de administrador es para el autor: inicia sesión con tu cuenta de Google.');
      return;
    }
    const { startAdmin } = await import('./ui/admin-scene');
    startAdmin(byId('admin'), {
      db: teamDb,
      projectId: accounts.projectId,
      section: adminSection,
      storage: browserStorage(),
      desktop,
      onExit: () => {
        clearFromAdmin(sessionStore());
        const url = new URL(location.href);
        url.searchParams.delete('admin');
        location.assign(url.href);
      },
    });
  })();
}

// La aldea: solo con la sesión iniciada (y en el ordenador de quien ejecuta el juego).
function mayVisitVillage(): boolean {
  return accounts.account !== null || ['localhost', '127.0.0.1'].includes(location.hostname);
}
/**
 * Dónde está la aldea de la cuenta: en la nube (Firestore) con una copia en el
 * aparato; sin Firebase (el servidor de desarrollo), solo en el aparato.
 */
function villageStore(): VillageStore {
  const uid = accounts.account?.uid ?? null;
  const local = localVillageStore(browserStorage(), uid);
  const project = accounts.projectId;
  if (!uid || !project) return local;
  const cloud = firestoreDoc(project, uid, () => accounts.idToken());
  return syncedVillageStore(cloud, local, browserStorage(), `${villageKey(uid)}/pendiente`);
}

/**
 * Lo que da la aldea de la cuenta en las misiones (tiendas de guerra y personajes),
 * o null sin sesión, sin aldea o si no se puede leer. Espera poco a saber si hay
 * sesión: sin conexión, la misión empieza igual.
 */
async function villageForMission(): Promise<VillageBonus | null> {
  await Promise.race([accounts.ready, new Promise((done) => setTimeout(done, 2000))]);
  if (!mayVisitVillage()) return null;
  try {
    const state = await villageStore().load();
    return state ? villageBonus(state, VILLAGE) : null;
  } catch {
    return null;
  }
}
const villageButton = byId<HTMLButtonElement>('village-open');
const showVillageButton = (): void => {
  villageButton.hidden = !mayVisitVillage();
};
showVillageButton();
accounts.onChange(showVillageButton);
villageButton.addEventListener('click', () => location.assign(villageUrl(location.href, null)));
if (wantsVillage(location.search)) {
  body.classList.add('started');
  body.dataset.scene = 'aldea';
  void (async () => {
    if (!mayVisitVillage()) await accounts.ready;
    if (!mayVisitVillage()) {
      body.classList.remove('started');
      delete body.dataset.scene;
      history.replaceState(null, '', campaignUrl(location.href, null));
      say('La aldea es para quien ha iniciado sesión con su cuenta de Google.');
      return;
    }
    // "Seguir con la campaña" lleva a la misión que venía después.
    const next = campaignFrom(location.search);
    const { startVillage } = await import('./game/village-scene');
    await startVillage(byId('game'), byId('village'), {
      store: villageStore(),
      wins: totalWins(loadProgress(browserStorage())),
      exitLabel: next ? 'Seguir con la campaña' : 'Volver a la portada',
      onExit: () => location.assign(campaignUrl(location.href, next)),
    });
  })();
}

// La música de la portada (la elegida en el panel de administrador o la del juego,
// docs/PANEL_ADMIN.md): Safari no deja que suene antes del primer toque, así que
// empieza con él (con el de empezar la partida, no) y se va al empezar la partida.
let menuPlayer: { stop(): void } | null = null;
const menuTrack = body.classList.contains('started') ? null : menuMusic(browserStorage());
function menuTap(event: Event): void {
  const target = event.target instanceof Element ? event.target : null;
  if (starting || body.classList.contains('started') || target?.closest('#start, #continue')) {
    return;
  }
  window.removeEventListener('click', menuTap, true);
  const audio = menuTrack ? unlockAudio() : null;
  if (!audio || !menuTrack) return;
  // La del navegador (subida en el panel) o, si no está, la del juego.
  const url = openIndexedDbMedia()
    .then((store) => store.get(musicUrl(menuTrack.track)))
    .then((blob) => (blob ? URL.createObjectURL(blob) : musicUrl(menuTrack.track)))
    .catch(() => musicUrl(menuTrack.track));
  menuPlayer = playMenuMusic(
    audio,
    unlockedAudioElements(2),
    menuTrack,
    url,
    loadVolumes(browserStorage()),
  );
  body.dataset.menuMusic = menuTrack.track;
}
function stopMenuMusic(): void {
  window.removeEventListener('click', menuTap, true);
  menuPlayer?.stop();
  menuPlayer = null;
  delete body.dataset.menuMusic;
}
if (menuTrack) window.addEventListener('click', menuTap, true);
