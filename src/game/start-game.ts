import { Application, Assets, Container, type Spritesheet } from 'pixi.js';
import { browserStorage, loadVolumes, saveVolumes, sliderGain } from '../audio/volume';
import { AUDIO } from '../data/audio';
import { buildingSprite, CATALOG, kindName, rulesFrom } from '../data/catalog';
import {
  CHARACTERS,
  findCharacter,
  mediaPaths,
  type Portrait,
  portraitImageUrl,
  voiceUrl,
} from '../data/characters';
import {
  banSkirmishOnly,
  campaignWorldOptions,
  type LoadedCampaign,
} from '../data/campaign-format';
import { type MapFile, mapToWorldOptions, parseMap } from '../data/map-format';
import { TEAMS } from '../data/teams';
import { attachDomInput } from '../input/dom-input';
import { canFullscreen, fullscreenKeys } from '../ui/fullscreen';
import { edgePan, GestureRecognizer } from '../input/gestures';
import { Camera, mapBounds } from '../render/camera';
import { mapToWorld, worldToMap } from '../render/iso';
import { terrainPixels } from '../render/minimap';
import { cropToContent } from '../render/portrait';
import { startPoint } from './start-point';
import { changedArea } from './terrain-changes';
import { MoveMarkers } from '../render/move-markers';
import { PlacementGhost } from '../render/placement-ghost';
import { AmbientView } from '../render/ambient';
import { EffectsView } from '../render/effects';
import { VIGNETTE_ALPHA } from '../render/light';
import { Projectiles } from '../render/projectiles';
import { type RallyFlag, RallyFlags } from '../render/rally-flags';
import { SelectionBox } from '../render/selection-box';
import { CinematicActors } from '../render/cinematic-actors';
import { atlasMeta, LayeredSprite } from '../render/layered-sprite';
import { flatKinds, makeShadowLayer } from '../render/shadows';
import { StructuresView } from '../render/structures-view';
import { SCATTER_SPRITE } from '../render/scatter-mesh';
import { hexToRgb, type TerrainLook, terrainLook } from '../render/terrain-geometry';
import { TerrainView } from '../render/terrain-view';
import { UnitsView } from '../render/units-view';
import { cinematicImages, cinematicLines, cinematicTracks } from '../sim/cinematics';
import { HIDDEN, isVisibleTo, VISIBLE, visibilityAt } from '../sim/fog';
import type { MissionState } from '../sim/mission';
import { type Outcome, outcomeFor } from '../sim/outcome';
import { navGrid, passableTile } from '../sim/nav';
import { buildingFootprint, footprintCenter, nodeFootprint } from '../sim/structures';
import { isHidden } from '../sim/status';
import { equipmentOf } from '../sim/techs';
import { unitMaxHp } from '../sim/combat';
import { shieldMax } from '../sim/traits';
import { veteranRank } from '../sim/veterancy';
import { clampToMap, heightAt, tileAt, vertexHeight } from '../sim/terrain';
import { createWorld, spawnUnit, type Unit, type World } from '../sim/world';
import type { VillageBonus } from './village';
import { DebugOverlay } from '../ui/debug-overlay';
import { GameMenu } from '../ui/game-menu';
import { AgeUpDialog } from '../ui/age-up';
import { GuideDialog } from '../ui/guide';
import { GameOver } from '../ui/game-over';
import { MissionBrief, type MissionBriefing } from '../ui/mission-brief';
import { Notice } from '../ui/notice';
import { DialogBox } from '../ui/dialog-box';
import { topMessages } from '../ui/top-messages';
import { saveTextFile } from '../ui/download';
import { Hud } from '../ui/hud';
import { Minimap, type MinimapDot } from '../ui/minimap';
import { BaseBar } from '../ui/base-bar';
import { QUICK_GROUPS, QuickBar } from '../ui/quick-bar';
import { withAi } from './ai-setup';
import { editorUrl, readEditorTest, sessionStore, TEST_MAP_ID } from './editor-test';
import { adminUrl, readFromAdmin } from './admin-link';
import { Controller, MARKER_LIFETIME_MS } from './controller';
import { DemoOrders } from './demo-orders';
import { type BaseView, BaseWatcher } from './bases';
import { type AudioView, GameAudio } from './game-audio';
import { guideSections } from './guide';
import { ageUpView } from './age-up';
import { AGE_PREFIX, hudModel } from './hud-model';
import { legendOf } from './legend';
import { defeatLines, endDetail, newlyDone, objectiveLines } from './mission-text';
import { standIns } from './cinematic';
import { CinematicPlayer } from './cinematic-player';
import { spritesFor } from './sprites';
import {
  campaignUrl,
  loadProgress,
  markWon,
  missionLabel,
  saveProgress,
  sceneMap,
  teamUrl,
  villageUrl,
} from './campaign';
import { exportSave, parseSaveFile, saveFileName } from './save-file';
import { loadSettings, saveSettings } from './settings';
import { dialogLines, readingTime } from './dialog-text';
import { localMediaUrls, openIndexedDbMedia } from './media-store';
import { trackSlots } from '../audio/track-player';
import { illustrationUrl } from '../data/illustrations';
import { musicUrl, tracksIn } from '../data/soundtrack';
import type { SpriteBounds } from './selection';
import {
  loadSavedWorld,
  loadUrl,
  newSave,
  type SavedGame,
  type SaveStore,
  saveErrorText,
} from './saves';
import { GameSession } from './session';
import { catalogSizes, skirmishFrom, skirmishMap, skirmishMapName } from './skirmish';
import { stressCountFrom, stressSpawns } from './stress';

/** Lo grande que es la explosión de una bomba (1, la de un barco). */
const BOMB_BLAST = 0.4;
const BACKGROUND = 0x15110d;
/** Velocidad de la cámara con el ratón en el borde o con las flechas (px de pantalla/s). */
const SCROLL_SPEED = 900;
const FOG_REFRESH_MS = 200;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function byIdOrThrow(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el;
}

export interface StartOptions {
  /** Dónde se guardan las partidas; si falla, el menú dice por qué no se puede guardar. */
  saves: Promise<SaveStore>;
  /** Partida guardada que seguir; si no hay, una nueva en el mapa de `?mapa=`. */
  load?: SavedGame | null;
  /** Contexto de audio ya desbloqueado con el toque de empezar; sin él, la partida no suena. */
  audio?: AudioContext | null;
  /** `<audio>` desbloqueados con ese mismo toque, para las pistas de música. */
  musicElements?: readonly HTMLAudioElement[];
  /**
   * Misión de campaña: la nueva es en su mapa; la guardada, la que era. Al ganarla
   * se apunta en el progreso y se ofrece la siguiente.
   */
  /** `test`: la que se prueba desde el editor o, con `team`, desde el panel del equipo. */
  campaign?: {
    loaded: LoadedCampaign;
    index: number;
    test?: boolean;
    team?: boolean;
    admin?: boolean;
  } | null;
  /**
   * Mapa del editor que se está probando (ya validado): la partida es en él, con la
   * IA que diga el propio mapa, y se sale de vuelta al editor.
   */
  test?: MapFile | null;
  /** Se puede ir a la aldea (sesión iniciada): las misiones con "Aldea al ganarla" lo ofrecen. */
  villageAllowed?: boolean;
  /**
   * Lo que da la aldea (tiendas de guerra y personajes elegidos) a quien juega una
   * misión de campaña nueva. No vale para las escaramuzas ni al probar desde el editor.
   */
  village?: VillageBonus | null;
}

/** Da a quien juega (el primer jugador del mapa) lo que gana con su aldea. */
function withVillage(world: World, village: VillageBonus): void {
  const player = world.players[0];
  if (!player) return;
  if (village.bonuses.length > 0) player.bonuses = village.bonuses.map((e) => ({ ...e }));
  if (Object.keys(village.swaps).length > 0) player.swaps = { ...village.swaps };
}

/**
 * Arranca una partida y la dibuja en `host`: la guardada que se pida o una nueva en el
 * mapa que pide la dirección (`?mapa=`). Si la guardada no se puede cargar, falla
 * antes de tocar la pantalla.
 */
export async function startGame(host: HTMLElement, options: StartOptions): Promise<GameSession> {
  const rules = rulesFrom(CATALOG);
  const load = options.load ?? null;
  let created: World;
  let mapInfo: { id: string; name: string };
  // De qué va la misión, para contarlo al empezar (no al cargar una partida guardada).
  let briefing: Omit<MissionBriefing, 'objectives' | 'defeat'> | null = null;
  const test = load ? null : (options.test ?? null);
  const campaign = options.campaign ?? null;
  // Probando desde el editor (un mapa o una campaña): se sale de vuelta a él. Y
  // jugando la campaña en desarrollo del equipo, al panel del equipo.
  // Y probando un mapa o una campaña desde el panel de administrador, al panel.
  const fromTeam = Boolean(campaign?.team);
  const fromAdmin =
    (test !== null && readEditorTest(sessionStore())?.origin === 'admin') ||
    Boolean(campaign?.admin);
  const back = fromTeam
    ? { label: 'Volver al equipo', url: () => teamUrl(location.href) }
    : fromAdmin
      ? {
          label: 'Volver al panel',
          url: () =>
            adminUrl(
              location.href,
              readFromAdmin(sessionStore()) ?? (test ? 'niveles' : 'campanas'),
            ),
        }
      : test || campaign?.test
        ? { label: 'Volver al editor', url: () => editorUrl(location.href) }
        : null;
  const campaignNode = campaign?.loaded.campaign.nodes[campaign.index] ?? null;
  // Una escena de la campaña: solo se ve su cinemática y sigue la campaña.
  const scene = !test && campaignNode?.type === 'escena';
  if (load) {
    created = loadSavedWorld(load, rules);
    // Las guardadas antes de que hubiera tropa que no sale en la campaña.
    if (load.campaign) banSkirmishOnly(created.players);
    mapInfo = { id: load.mapId, name: load.name };
  } else if (test) {
    // Probar un mapa del editor: tal como está, también quién lleva la IA.
    const setup = mapToWorldOptions(test, 2026);
    created = createWorld(setup, rules);
    mapInfo = { id: TEST_MAP_ID, name: test.name };
    if (setup.mission) {
      briefing = { name: test.name, description: test.description, author: test.author };
    }
  } else if (campaign && campaignNode) {
    // Misión de campaña: su mapa, con la IA que diga él. Una escena, sin sus
    // triggers y con su primera cinemática al empezar.
    const parsed = campaign.loaded.maps[campaign.index]!;
    const setup = campaignWorldOptions(scene ? sceneMap(parsed) : parsed, 2026);
    created = createWorld(setup, rules);
    if (options.village && !campaign.test) withVillage(created, options.village);
    mapInfo = { id: campaignNode.map, name: parsed.name };
    if (setup.mission && !scene) {
      briefing = {
        campaign: `${campaign.loaded.campaign.name} · ${missionLabel(campaign.loaded.campaign, campaign.index)}`,
        name: parsed.name,
        description: parsed.description,
        author: parsed.author,
      };
    }
  } else {
    // La escaramuza que pide la dirección: el mapa (fijo o aleatorio) y la IA del rival.
    const choice = skirmishFrom(location.search);
    const parsed = parseMap(skirmishMap(choice, catalogSizes(CATALOG)));
    const options = mapToWorldOptions(parsed, 2026);
    // El primer jugador del mapa es quien juega; los demás, la IA (salvo en el modo de estrés).
    const viewerId = options.players[0]?.id ?? 1;
    const difficulty = stressCountFrom(location.search) > 0 ? null : choice.ai;
    // En una misión, quién lleva la IA y con qué raza lo dice el propio mapa.
    if (!options.mission) {
      options.players = withAi(options.players, viewerId, difficulty).map((p) => ({
        ...p,
        race: p.id === viewerId ? choice.race : choice.rivalRace,
      }));
    }
    created = createWorld(options, rules);
    mapInfo = { id: choice.map, name: skirmishMapName(choice, parsed.name) };
    if (options.mission) {
      briefing = { name: parsed.name, description: parsed.description, author: parsed.author };
    }
  }
  const map = created.map;
  host.dataset.map = mapInfo.id;
  // Lo que lleva de su aldea quien juega: cuántas mejoras y qué personajes.
  host.dataset.aldeaMejoras = String(created.players[0]?.bonuses?.length ?? 0);
  host.dataset.aldeaPersonajes = Object.values(created.players[0]?.swaps ?? {}).join(',');

  const app = new Application();
  await app.init({
    resizeTo: window,
    background: BACKGROUND,
    antialias: false,
    roundPixels: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    preference: 'webgl',
  });
  host.appendChild(app.canvas);

  // ?estres=N añade N unidades para medir el rendimiento (docs/IPAD_CHECKLIST.md).
  const stress = load ? 0 : stressCountFrom(location.search);
  if (stress > 0) {
    const grid = navGrid(created, rules, 'land');
    const free = (x: number, y: number) => passableTile(grid, Math.floor(x), Math.floor(y));
    const players = created.players.map((p) => p.id);
    for (const spawn of stressSpawns(map.width, map.height, free, players, stress)) {
      spawnUnit(created, rules, spawn);
    }
  }
  const session = new GameSession(created, rules);
  const debug = new DebugOverlay(
    byIdOrThrow('debug'),
    stress > 0 || new URLSearchParams(location.search).has('debug'),
  );

  // Solo los dibujos que puede necesitar esta partida (los de las razas que juegan…);
  // si sale otro, se carga al verlo por primera vez.
  const sheets: Record<string, Spritesheet> = {};
  const loadSheet = async (id: string): Promise<void> => {
    const sheet = await Assets.load<Spritesheet>(`art/${id}.json`);
    sheet.textureSource.scaleMode = 'nearest';
    sheets[id] = sheet;
  };
  const requested = new Set<string>();
  const requestSheet = (id: string): void => {
    if (sheets[id] || requested.has(id)) return;
    requested.add(id);
    loadSheet(id).catch(() => requested.delete(id));
  };
  // A la vez y no uno detrás de otro: son unos cuarenta y en fila tardaban segundos.
  await Promise.all([...spritesFor(created, CATALOG, CHARACTERS), SCATTER_SPRITE].map(loadSheet));

  const looks: Record<string, TerrainLook> = Object.fromEntries(
    Object.values(CATALOG.terrains).map((t) => [t.char, terrainLook(t)]),
  );
  const teamColor = Object.fromEntries(TEAMS.map((t) => [t.id, t.color]));
  const spriteOf = Object.fromEntries(
    [
      ...Object.values(CATALOG.units),
      ...Object.values(CATALOG.buildings),
      ...Object.values(CATALOG.nodes),
    ].map((k) => [k.id, k.sprite]),
  );
  const colorOf = Object.fromEntries(
    session.world.players.map((p) => [p.id, teamColor[p.team] ?? '#ffffff']),
  );

  const world = new Container();
  const terrain = new TerrainView(session.world.map, looks, sheets[SCATTER_SPRITE]);
  // Unidades, edificios y recursos en la misma capa, ordenados por profundidad; sus
  // sombras, en otra justo debajo (la de uno nunca tapa al de detrás).
  const objects = new Container({ sortableChildren: true });
  const shadows = makeShadowLayer();
  const hpOf = Object.fromEntries(
    Object.values(CATALOG.units).flatMap((u) => (u.hp ? [[u.id, u.hp]] : [])),
  );
  // El metal de cada unidad, del color del material de sus mejoras (bronce, plata…).
  const metalOf = (owner: number, kind: string): string | null => {
    const material = equipmentOf(session.world, rules, owner, kind);
    return material ? (CATALOG.materials[material]?.color ?? null) : null;
  };
  const scaleOf = Object.fromEntries(Object.values(CATALOG.units).map((u) => [u.id, u.scale]));
  const radiusOf = Object.fromEntries(Object.values(CATALOG.units).map((u) => [u.id, u.radius]));
  // Cada cuánto golpea cada unidad, para que el golpe del dibujo caiga con el daño.
  const reloadOf = Object.fromEntries(
    Object.values(CATALOG.units).flatMap((u) => (u.attack ? [[u.id, u.attack.reload]] : [])),
  );
  // El escudo de las razas que lo llevan (los Sevix), debajo de la barra de vida.
  const shieldOf = (unit: Unit): number => shieldMax(session.world, rules, unit);
  const units = new UnitsView(
    {
      sheets,
      spriteOf,
      colorOf,
      hpOf,
      metalOf,
      scaleOf,
      radiusOf,
      shieldOf,
      maxHpOf: (unit) => unitMaxHp(rules, unit),
      rankOf: (unit) => veteranRank(rules, unit),
      reloadOf,
      request: requestSheet,
    },
    objects,
    shadows,
  );
  const flat = flatKinds(Object.values(CATALOG.buildings), Object.values(CATALOG.nodes));
  // Los edificios, del estilo de la raza que los levantó.
  const structureSprite = (kind: string, race?: string): string =>
    buildingSprite(CATALOG, kind, race);
  const structures = new StructuresView(
    { sheets, spriteOf: structureSprite, colorOf, flat, request: requestSheet },
    objects,
    shadows,
  );
  const markers = new MoveMarkers(MARKER_LIFETIME_MS);
  const ghost = new PlacementGhost({ sheets, spriteOf: structureSprite, colorOf });
  const rallies = new RallyFlags(objects);
  // Nubes, pájaros y peces: sin el movimiento si el sistema pide menos.
  const stillWater = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const ambient = new AmbientView(session.world.map, looks, stillWater);
  // Chispas, humo, fuego, polvo y escombros, encima de todo lo del mapa (menos las nubes).
  const effects = new EffectsView();
  const arrows = new Projectiles(CATALOG, (x, y) => effects.explode(x, y, BOMB_BLAST));
  world.addChild(
    terrain,
    markers,
    shadows,
    ambient.ground,
    objects,
    arrows,
    effects,
    ambient.sky,
    ghost,
  );
  const box = new SelectionBox();
  box.hide();
  app.stage.addChild(world, box);
  // Viñeta suave en los bordes de la pantalla, en el shader del terreno.
  terrain.setVignette(VIGNETTE_ALPHA);

  // Al empezar, cada píxel del arte ocupa un píxel físico de la pantalla: en el iPad
  // (x2) es zoom 0,5 y en una pantalla normal, 1. Se ve nítido y cabe mucho mapa.
  const dpr = window.devicePixelRatio || 1;
  const camera = new Camera(
    app.screen.width,
    app.screen.height,
    mapBounds(map),
    undefined,
    load?.view?.zoom ?? (dpr >= 2 ? 0.5 : 1),
  );
  const home = startPoint(session.world.units, session.world.players[0]?.id ?? 0);
  if (load?.view) {
    camera.centerOn(load.view.x, load.view.y);
  } else if (home) {
    const p = mapToWorld(home.x, home.y, heightAt(session.world.map, home.x, home.y));
    camera.centerOn(p.x, p.y);
  }
  app.renderer.on('resize', (width: number, height: number) => camera.resize(width, height));

  // El jugador que mira es el primero del mapa.
  const viewer = session.world.players[0]?.id ?? 1;
  // Lo que se ve de cada sprite (meta.bounds del atlas), para tocar edificios y recursos.
  const boundsOf = (kind: string, race?: string): SpriteBounds | null => {
    const sheet = sheets[buildingSprite(CATALOG, kind, race)];
    const bounds = sheet ? (atlasMeta(sheet).bounds ?? null) : null;
    return bounds && bounds.w > 0 ? bounds : null;
  };
  const controller = new Controller(session, camera, viewer, boundsOf);

  // Sonido: efectos, avisos y música, con los volúmenes que se eligieron la última vez.
  const volumes = loadVolumes(browserStorage());
  const settings = loadSettings(browserStorage());
  const audioContext = options.audio;
  const musicElements = options.musicElements ?? [];
  const sound = audioContext
    ? new GameAudio(
        audioContext,
        AUDIO,
        viewer,
        volumes,
        musicElements.length > 0
          ? {
              slots: (bus) => trackSlots(audioContext, bus, musicElements),
              // Las pistas subidas al navegador, o las de public/musica/.
              url: (track) => media(musicUrl(track)) ?? musicUrl(track),
            }
          : null,
      )
    : null;
  const audioView: AudioView = {
    get width() {
      return camera.viewWidth;
    },
    get height() {
      return camera.viewHeight;
    },
    toScreen: (x, y) => {
      const p = mapToWorld(x, y, heightAt(session.world.map, x, y));
      return camera.worldToScreen(p.x, p.y);
    },
    visible: (x, y) => isVisibleTo(session.world, viewer, x, y),
  };

  // Retratos del HUD: el propio sprite en reposo, con el color del dueño, pintado una vez.
  const portraits = new Map<string, string | null>();
  // También los de los personajes de los diálogos que llevan el retrato de una unidad.
  // `cropped`, sin el margen de su celda: en los botones se ve más grande.
  // `race`: la raza de cuyo estilo es, si es un edificio.
  const spritePortrait = (
    kind: string,
    color: string,
    cropped = false,
    race?: string,
  ): string | null => {
    const spriteId = buildingSprite(CATALOG, kind, race);
    const key = `${spriteId}/${color}/${cropped}`;
    if (!portraits.has(key)) {
      const sheet = sheets[spriteId];
      // Sin su dibujo cargado todavía: se pide y se pinta la próxima vez.
      if (!sheet) {
        requestSheet(spriteId);
        return null;
      }
      let url: string | null = null;
      if (sheet) {
        const sprite = new LayeredSprite(sheet, spriteId, color);
        const anims = Object.keys(atlasMeta(sheet).fps);
        sprite.play(anims.includes('reposo') ? 'reposo' : (anims[0] ?? 'reposo'), 'S');
        const canvas = app.renderer.extract.canvas(sprite) as HTMLCanvasElement;
        url = (cropped ? cropToContent(canvas) : canvas).toDataURL();
        sprite.destroy({ children: true });
      }
      portraits.set(key, url);
    }
    return portraits.get(key) ?? null;
  };
  const raceOf = (owner: number): string | undefined =>
    session.world.players.find((p) => p.id === owner)?.race;
  const portraitOf = (kind: string, owner: number): string | null =>
    spritePortrait(kind, colorOf[owner] ?? '#ffffff', false, raceOf(owner));
  const hudPortraitOf = (kind: string, owner: number, look?: string): string | null =>
    spritePortrait(kind, colorOf[owner] ?? '#ffffff', true, look ?? raceOf(owner));
  const hud = new Hud(
    byIdOrThrow('hud'),
    {
      onCommand: (id) => {
        sound?.button();
        runCommand(id);
      },
      onSelectKind: (kind, remove) => {
        sound?.button();
        controller.filterKind(kind, remove);
      },
      onCancelTrain: (index) => {
        sound?.button();
        controller.cancelTrain(index);
      },
    },
    hudPortraitOf,
    viewer,
  );
  hud.visible = true;

  // La pantalla del cambio de era: la abre el botón de la edad y la partida espera.
  const ageUp = new AgeUpDialog(document.body, {
    onToggle: (open) => {
      session.paused = open || menu.isOpen || gameOver.isOpen;
      host.dataset.paused = String(session.paused);
    },
    onConfirm: (id) => {
      sound?.button();
      controller.command(id);
    },
    picture: (kind) => hudPortraitOf(kind, viewer),
  });
  /** Una orden de la botonera: la de la edad abre su pantalla; las demás se dan ya. */
  const runCommand = (id: string): void => {
    if (!id.startsWith(AGE_PREFIX)) {
      controller.command(id);
      return;
    }
    const building = session.world.buildings.find(
      (b) => b.owner === viewer && b.built && controller.selection.has(b.id),
    );
    const view = building && ageUpView(session.world, CATALOG, rules, viewer, building);
    if (view) ageUp.open(view);
  };

  // Menú de la partida (pausa, guardar y cargar). Cargar abre la página otra vez con
  // `?cargar=`: así se empieza de cero, sin restos de la partida de ahora.
  const saves = await options.saves.then(
    (store) => ({ store, problem: null }),
    (error: unknown) => ({ store: null, problem: saveErrorText(error) }),
  );
  // La guía del menú de pausa: lo de la raza de quien juega, con sus fichas y sus dibujos.
  const viewerRace = session.world.players.find((p) => p.id === viewer)?.race ?? '';
  const guide = new GuideDialog(document.body, {
    sections: guideSections(CATALOG, viewerRace),
    name: (kind) => kindName(CATALOG, kind),
    legend: (kind) => legendOf(CATALOG, kind, viewerRace),
    picture: (kind) => portraitOf(kind, viewer),
  });
  const menu = new GameMenu(
    byIdOrThrow('menu'),
    {
      onToggle: (open) => {
        session.paused = open;
        host.dataset.paused = String(open);
      },
      save: async () => {
        if (!saves.store) throw new Error(saves.problem ?? 'no hay dónde guardar');
        const view = { x: camera.x, y: camera.y, zoom: camera.zoom };
        const where = campaign
          ? { campaign: campaign.loaded.campaign.id, index: campaign.index }
          : null;
        await saves.store.put(newSave(session.world, mapInfo, Date.now(), view, where));
        // Que el navegador no borre las partidas por falta de espacio (Safari, sobre todo).
        void navigator.storage?.persist?.().catch(() => false);
      },
      list: () => saves.store?.list() ?? Promise.resolve([]),
      load: (id) => location.assign(loadUrl(location.href, id)),
      remove: (id) => saves.store?.remove(id) ?? Promise.resolve(),
      exportSave: async (id) => {
        const game = await saves.store?.get(id);
        if (!game) throw new Error('ya no está guardada');
        await saveTextFile(exportSave(game), saveFileName(game));
      },
      importSave: async (file) => {
        if (!saves.store) throw new Error(saves.problem ?? 'no hay dónde guardar');
        const game = parseSaveFile(await file.text(), Date.now());
        await saves.store.put(game);
        return game.name;
      },
      setVolumes: (v) => {
        sound?.setVolumes(v);
        saveVolumes(browserStorage(), v);
        voiceVolume = sliderGain(v.general) * sliderGain(v.effects);
      },
      setOneFingerPan: (on) => {
        gestures.oneFingerPan = on;
        settings.oneFingerPan = on;
        saveSettings(browserStorage(), settings);
      },
      objectives: () => objectiveLines(session.world.mission),
      openGuide: () => guide.open(),
      // En el ordenador, un botón para la pantalla completa (el ratón llega a los bordes).
      ...(window.matchMedia('(pointer: fine)').matches && canFullscreen()
        ? { fullscreenKeys: fullscreenKeys(navigator.userAgent) }
        : {}),
      ...(back ? { leave: { label: back.label, run: () => location.assign(back.url()) } } : {}),
    },
    saves.problem,
    volumes,
    settings.oneFingerPan,
  );
  host.dataset.paused = 'false';
  // Final de la partida: se mira cada poco; al ganar o perder, pausa y su pantalla.
  // Después del menú, que vacía su contenedor al hacerse.
  const messages = topMessages(byIdOrThrow('menu'));
  hud.placeHint(messages.center);
  const gameOver = new GameOver(byIdOrThrow('menu'), {
    onContinue: () => {
      session.paused = menu.isOpen;
      host.dataset.paused = String(session.paused);
      sound?.resumeMusic();
    },
    onExit: () => location.assign(back ? back.url() : loadUrl(location.href, null)),
    ...(back ? { exitLabel: back.label } : {}),
    // En una campaña: la siguiente al ganar (si la hay) y otra vez la misma al perder.
    ...(campaign
      ? {
          action: (outcome: Outcome) => {
            const id = campaign.loaded.campaign.id;
            const index = outcome === 'victoria' ? campaign.index + 1 : campaign.index;
            const more = index < campaign.loaded.campaign.nodes.length;
            // Una misión con "Aldea al ganarla": antes de la siguiente, la aldea.
            if (
              outcome === 'victoria' &&
              campaignNode?.type === 'mision' &&
              campaignNode.aldea &&
              options.villageAllowed
            ) {
              return {
                label: 'Ir a la aldea',
                run: () =>
                  location.assign(villageUrl(location.href, more ? { campaign: id, index } : null)),
              };
            }
            if (!more) return null;
            return {
              label: outcome === 'victoria' ? 'Siguiente misión' : 'Reintentar',
              run: () => location.assign(campaignUrl(location.href, { campaign: id, index })),
            };
          },
        }
      : {}),
  });
  let outcomeShown = false;
  let sceneDone = false;
  /** Al acabar una escena: queda vista y se va al paso siguiente (o, si era el último, se sale). */
  const leaveScene = (): void => {
    if (!campaign || !campaignNode) return;
    const id = campaign.loaded.campaign.id;
    saveProgress(browserStorage(), markWon(loadProgress(browserStorage()), id, campaignNode.map));
    host.dataset.escena = 'vista';
    const index = campaign.index + 1;
    location.assign(
      index < campaign.loaded.campaign.nodes.length
        ? campaignUrl(location.href, { campaign: id, index })
        : back
          ? back.url()
          : campaignUrl(location.href, null),
    );
  };
  // Misión: avisos al cumplir un objetivo y, en una partida nueva, su pantalla al empezar.
  const notice = new Notice(messages.center);
  let noticed = session.world.mission?.done.length ?? 0;
  // Triggers: sus mensajes y los objetivos que enseñan, también como avisos.
  let messagesSeen = session.world.script?.messages.length ?? 0;
  // Y sus diálogos, arriba a la izquierda, con la voz si está grabada.
  let voiceVolume = sliderGain(volumes.general) * sliderGain(volumes.effects);
  // Mientras habla alguien, la música baja mucho.
  const dialogBox = new DialogBox(
    messages.root,
    () => voiceVolume,
    readingTime,
    (on) => sound?.voice('dialog', on),
  );
  let saidSeen = session.world.script?.said.length ?? 0;
  // Las voces y retratos de las misiones importadas en paquete (o subidos en
  // el editor) están en el navegador; los demás, en public/.
  const startScript = session.world.script;
  const wanted = [
    ...(startScript
      ? mediaPaths(
          [
            ...startScript.dialogs,
            ...startScript.cinematics.map((c) => ({ lines: cinematicLines(c) })),
          ],
          startScript.characters,
        )
      : []),
    // Y la música: la que suena ahora, la que pueden poner los triggers y la de las cinemáticas.
    ...[
      ...new Set([
        ...tracksIn([
          session.world.music.choice,
          ...(startScript?.triggers ?? []).flatMap((t) =>
            t.actions.flatMap((a) => (a.type === 'music' ? [a.music] : [])),
          ),
        ]),
        ...(startScript?.cinematics ?? []).flatMap(cinematicTracks),
      ]),
    ].map(musicUrl),
    // Y las ilustraciones de las cinemáticas.
    ...[...new Set((startScript?.cinematics ?? []).flatMap(cinematicImages))].map(illustrationUrl),
  ];
  const localMedia =
    wanted.length > 0
      ? await localMediaUrls(await openIndexedDbMedia().catch(() => null), wanted)
      : new Map<string, string>();
  const media = (path: string | null): string | null => (path && localMedia.get(path)) || path;
  const portraitUrl = (p: Portrait): string | null => {
    if (!p) return null;
    if ('image' in p) return media(portraitImageUrl(p.image));
    return spritePortrait(p.unit, teamColor[p.team] ?? '#ffffff');
  };
  // En una escena, negro mientras no se ve su cinemática: antes de que empiece
  // y al acabar, mientras se va al paso siguiente (no se ve la partida).
  const curtain = scene ? document.createElement('div') : null;
  if (curtain) {
    curtain.className = 'scene-curtain';
    byIdOrThrow('menu').append(curtain);
    host.dataset.escena = 'viendo';
  }
  // Cinemáticas: con la partida parada; sus actores van en la capa de las unidades.
  const cinematicActors = new CinematicActors(objects, sheets, spriteOf, teamColor, requestSheet);
  /** Las tropas que hacen los actores de la cinemática de ahora: no se dibujan mientras dura. */
  let offstage: ReadonlySet<number> | undefined;
  const cinematics = new CinematicPlayer(
    byIdOrThrow('menu'),
    {
      camera,
      toWorld: (x, y) => mapToWorld(x, y, heightAt(session.world.map, x, y)),
      actors: {
        sync: (actors) => cinematicActors.sync(actors, session.world.map),
        clear: () => cinematicActors.clear(),
      },
      sound,
      speaker: (id) => {
        const who = findCharacter(id, session.world.script?.characters ?? []);
        return { name: who?.name ?? id, portrait: who ? portraitUrl(who.portrait) : null };
      },
      look: (id) => {
        const who = findCharacter(id, session.world.script?.characters ?? [])?.portrait;
        return who && 'unit' in who ? who : null;
      },
      voice: (audio) => media(voiceUrl(audio)),
      image: (image) => media(illustrationUrl(image)) ?? illustrationUrl(image),
      volume: () => voiceVolume,
      explode: (x, y, size) => {
        const p = mapToWorld(x, y, heightAt(session.world.map, x, y));
        effects.explode(p.x, p.y, size);
      },
    },
    (playing) => {
      host.dataset.cinematic = playing?.id ?? '';
      offstage = playing ? new Set(standIns(playing, session.world.units).values()) : undefined;
      host.dataset.offstage = String(offstage?.size ?? 0);
      document.body.classList.toggle('in-cinematic', playing !== null);
      if (curtain) curtain.hidden = playing !== null;
      // La niebla se quita al empezar y vuelve al acabar.
      refreshFog();
    },
  );
  let playedSeen = session.world.script?.played.length ?? 0;
  let objectivesSeen = new Set(objectiveLines(session.world.mission).map((o) => o.id));
  const brief = briefing
    ? new MissionBrief(
        byIdOrThrow('menu'),
        {
          ...briefing,
          objectives: objectiveLines(session.world.mission),
          defeat: defeatLines(session.world.mission, CATALOG),
        },
        () => {
          session.paused = menu.isOpen;
          host.dataset.paused = String(session.paused);
        },
      )
    : null;
  if (brief) {
    session.paused = true;
    host.dataset.paused = 'true';
    brief.open();
  }

  const minimap = new Minimap(byIdOrThrow('hud'), map.width, map.height, {
    onCenter: (wx, wy) => camera.centerOn(wx, wy),
    onOrder: (wx, wy) => {
      // El minimapa es la proyección a altura 0.
      const p = worldToMap(wx, wy, 0);
      controller.orderMoveTo({ x: clampToMap(p.x, map.width), y: clampToMap(p.y, map.height) });
    },
  });
  const quick = new QuickBar(
    byIdOrThrow('hud'),
    {
      onSaveGroup: (n) => controller.saveGroup(n),
      onRecallGroup: (n) => controller.recallGroup(n, performance.now()),
      onArmy: () => controller.selectArmy(),
      onIdle: () => controller.selectIdle(),
    },
    hud.help,
  );
  const groupSizes = new Map<number, number>();
  // Las bases, cuando hay más de una: saltar de una a otra y ver cuál atacan.
  const bases = new BaseWatcher(viewer);
  const goToBase = (base: BaseView | null): void => {
    if (!base) return;
    const { x, y } = base.at;
    const p = mapToWorld(x, y, heightAt(session.world.map, x, y));
    camera.centerOn(p.x, p.y);
  };
  const baseBar = new BaseBar(
    byIdOrThrow('hud'),
    (n) => goToBase(bases.visit(n)),
    (kind) => hudPortraitOf(kind, viewer),
    hud.help,
  );
  const terrainRgb = Object.fromEntries(
    Object.values(CATALOG.terrains).map((t) => [
      t.char,
      hexToRgb(t.color).map((c) => c * 255) as [number, number, number],
    ]),
  );
  const minimapPixels = new Uint8ClampedArray(map.width * map.height * 4);
  const tileHeight = (i: number, j: number): number => {
    const m = session.world.map;
    return (
      (vertexHeight(m, i, j) +
        vertexHeight(m, i + 1, j) +
        vertexHeight(m, i, j + 1) +
        vertexHeight(m, i + 1, j + 1)) /
      4
    );
  };
  // Casillas de los recursos con su color en el minimapa; se rehace al cambiar los nodos.
  let nodeColors = new Map<number, readonly [number, number, number]>();
  let nodeRevision = -1;
  const refreshNodeColors = (): void => {
    if (nodeRevision === session.world.obstacleRevision) return;
    nodeRevision = session.world.obstacleRevision;
    nodeColors = new Map();
    for (const node of session.world.nodes) {
      const color = CATALOG.nodes[node.kind]?.color;
      if (!color) continue;
      const rgb = hexToRgb(color).map((c) => c * 255) as [number, number, number];
      const f = nodeFootprint(rules, node);
      for (let j = f.y; j < f.y + f.h; j++) {
        for (let i = f.x; i < f.x + f.w; i++) nodeColors.set(i + j * map.width, rgb);
      }
    }
  };
  const minimapDots: MinimapDot[] = [];
  const gestures = new GestureRecognizer(settings.oneFingerPan);
  const input = attachDomInput(
    app.canvas,
    (event) => {
      for (const action of gestures.handle(event)) controller.handle(action);
    },
    (key, mods) => {
      // Atajos de docs/CONTROLS.md.
      if (key === 'F10') {
        // Con la pantalla de la misión abierta, primero hay que empezar.
        if (!brief?.isOpen && !ageUp.isOpen) menu.toggle();
        return true;
      }
      // Con el menú o el final abiertos, las teclas son del diálogo (Esc lo cierra él solo).
      if (menu.isOpen || gameOver.isOpen || brief?.isOpen || ageUp.isOpen) return false;
      if (key === 'Escape') {
        // Primero deja de colocar o de elegir un sitio; si no, quita la selección.
        if (controller.placing || controller.targeting) controller.cancelPlacing();
        else controller.selection.clear();
        return true;
      }
      if (/^[1-9]$/.test(key)) {
        const n = Number(key);
        if (mods.ctrl || mods.meta) controller.saveGroup(n);
        else controller.recallGroup(n, performance.now());
        return true;
      }
      if (key === ' ') {
        controller.centerOnSelection();
        return true;
      }
      if (key === ',') {
        controller.selectArmy();
        return true;
      }
      if (key === '.') {
        controller.selectIdle();
        return true;
      }
      if (key === '-') {
        goToBase(bases.next());
        return true;
      }
      if (mods.ctrl || mods.meta || mods.alt) return false;
      // Las letras son las teclas de la botonera.
      const command = key.length === 1 ? hud.commandForKey(key) : null;
      if (command) runCommand(command);
      return command !== null;
    },
  );

  const footprintExplored = (f: { x: number; y: number; w: number; h: number }): boolean => {
    for (let j = f.y; j < f.y + f.h; j++) {
      for (let i = f.x; i < f.x + f.w; i++) {
        if (visibilityAt(session.world, viewer, i, j) !== HIDDEN) return true;
      }
    }
    return false;
  };

  // La niebla se repinta 5 veces por segundo.
  const levels = new Uint8Array(map.width * map.height);
  let fogTimer = 0;
  // El terreno que se ve: si un trigger lo cambia (un puente que cae), se rehace lo cambiado.
  let shownTerrain = [...session.world.map.terrain];
  const refreshFog = (): void => {
    const changed = changedArea(shownTerrain, session.world.map.terrain);
    if (changed) {
      terrain.update(session.world.map, changed.i0, changed.j0, changed.i1, changed.j1);
      shownTerrain = [...session.world.map.terrain];
    }
    for (let j = 0; j < map.height; j++) {
      for (let i = 0; i < map.width; i++) {
        // Durante una cinemática se ve todo el mapa (la cámara la decide el mapa).
        levels[j * map.width + i] = cinematics.playing
          ? VISIBLE
          : visibilityAt(session.world, viewer, i, j);
      }
    }
    terrain.applyFog(levels);
    refreshNodeColors();
    minimap.setTerrain(
      terrainPixels(
        map.width,
        map.height,
        (i, j) =>
          nodeColors.get(i + j * map.width) ??
          terrainRgb[tileAt(session.world.map, i, j)] ?? [0, 0, 0],
        tileHeight,
        levels,
        minimapPixels,
      ),
    );
  };

  // Sin órdenes de demostración salvo en el modo de estrés.
  const demo = stress > 0 ? new DemoOrders(7, 30) : null;
  let shownCamera = '';
  let alpha = 0;
  let waterTime = 0;
  app.ticker.add((ticker) => {
    for (const action of gestures.tick(performance.now())) controller.handle(action);
    const seconds = ticker.deltaMS / 1000;
    if (!stillWater) {
      waterTime += seconds;
      terrain.animate(waterTime);
    }
    let sx = 0;
    let sy = 0;
    const dialogOpen =
      menu.isOpen || gameOver.isOpen || ageUp.isOpen || Boolean(brief?.isOpen) || cinematics.active;
    // El borde se mira con el ratón en toda la ventana: también encima de la interfaz.
    if (input.edgeMouse.inside && !dialogOpen) {
      const edge = edgePan(
        input.edgeMouse.x,
        input.edgeMouse.y,
        app.screen.width,
        app.screen.height,
      );
      sx += edge.dx;
      sy += edge.dy;
    }
    for (const key of dialogOpen ? [] : input.keys) {
      const dir = ARROWS[key];
      if (dir) {
        sx += dir[0];
        sy += dir[1];
      }
    }
    if (sx !== 0 || sy !== 0)
      camera.pan(-sx * SCROLL_SPEED * seconds, -sy * SCROLL_SPEED * seconds);

    // Colocando un edificio con ratón: el fantasma sigue al puntero.
    if (controller.placing && input.mouse.inside) controller.hover(input.mouse.x, input.mouse.y);

    const order = demo?.update(ticker.deltaMS, session.world, session.rules);
    if (order) session.queue(order);
    // Durante una cinemática la partida no avanza.
    if (!cinematics.active) alpha = session.advance(ticker.deltaMS);
    cinematics.update(ticker.deltaMS);
    const played = session.world.script?.played ?? [];
    for (const p of played.slice(playedSeen)) {
      const c = session.world.script?.cinematics.find((x) => x.id === p.cinematic);
      if (c) cinematics.play(c);
    }
    playedSeen = played.length;
    // La escena se ha visto (o saltado): queda vista y sigue la campaña.
    if (scene && !sceneDone && !cinematics.active && played.length > 0) {
      sceneDone = true;
      leaveScene();
    }
    controller.update(ticker.deltaMS);
    const seer = cinematics.playing ? undefined : viewer;
    units.sync(session.world, alpha, seer, controller.selection, ticker.deltaMS, offstage);
    structures.sync(session.world, rules, seer, controller.selection, ticker.deltaMS);
    arrows.update(
      session.world,
      rules,
      ticker.deltaMS,
      (x, y) => heightAt(session.world.map, x, y),
      (x, y) => isVisibleTo(session.world, viewer, x, y),
    );
    ambient.update(ticker.deltaMS, (x, y) => isVisibleTo(session.world, viewer, x, y));
    effects.watch(
      session.world,
      rules,
      ticker.deltaMS,
      (x, y) => heightAt(session.world.map, x, y),
      // Durante una cinemática se ve todo el mapa: también lo que arde.
      (x, y) => cinematics.playing !== null || isVisibleTo(session.world, viewer, x, y),
    );
    markers.draw(controller.markers, (x, y) => heightAt(session.world.map, x, y));
    sound?.update(session.world, rules, audioView, controller.selection.list(), controller.markers);
    if (sound && host.dataset.music !== sound.musicNow) host.dataset.music = sound.musicNow;
    if (sound && host.dataset.cinematicMusic !== sound.cinematicMusicNow) {
      host.dataset.cinematicMusic = sound.cinematicMusicNow;
    }
    const ducked = sound?.musicDucked ? 'si' : 'no';
    if (sound && host.dataset.musicDucked !== ducked) host.dataset.musicDucked = ducked;
    const placing = controller.placingState();
    ghost.update(
      session.world,
      rules,
      controller.placing,
      placing?.problem === null,
      viewer,
      controller.lineTiles(),
    );
    const flags: RallyFlag[] = [];
    for (const b of session.world.buildings) {
      if (b.owner !== viewer || !b.rally || !controller.selection.has(b.id)) continue;
      flags.push({ x: b.rally.x, y: b.rally.y, color: colorOf[b.owner] ?? '#ffffff' });
    }
    rallies.update(flags, (x, y) => heightAt(session.world.map, x, y));
    if (controller.box) {
      const b = controller.box;
      box.show(b.x0, b.y0, b.x1, b.y1);
    } else {
      box.hide();
    }
    fogTimer += ticker.deltaMS;
    if (fogTimer >= FOG_REFRESH_MS) {
      fogTimer = 0;
      refreshFog();
      for (const line of newlyDone(session.world.mission, noticed)) {
        notice.show(`Objetivo cumplido: ${line.text}`);
        sound?.objective();
      }
      noticed = session.world.mission?.done.length ?? 0;
      const messages = session.world.script?.messages ?? [];
      for (const m of messages.slice(messagesSeen)) notice.show(m.text);
      messagesSeen = messages.length;
      const script = session.world.script;
      for (const said of script?.said.slice(saidSeen) ?? []) {
        dialogBox.play(
          dialogLines(script!, said.dialog).map((line) => ({
            name: line.name,
            portrait: portraitUrl(line.portrait),
            text: line.text,
            audio: media(voiceUrl(line.audio)),
          })),
        );
      }
      saidSeen = script?.said.length ?? 0;
      const lines = objectiveLines(session.world.mission);
      for (const line of lines) {
        if (!objectivesSeen.has(line.id)) notice.show(`Objetivo nuevo: ${line.text}`);
      }
      objectivesSeen = new Set(lines.map((o) => o.id));
      // El final, después de la cinemática que lo cuente (si la hay).
      const result =
        outcomeShown || cinematics.active || scene
          ? null
          : outcomeFor(session.world, rules, viewer);
      if (result) {
        outcomeShown = true;
        ageUp.close();
        host.dataset.outcome = result;
        session.paused = true;
        host.dataset.paused = 'true';
        let detail = endDetail(session.world, rules, CATALOG, result);
        if (campaign && campaignNode && result === 'victoria') {
          // La campaña sigue: esta queda ganada y se abre la siguiente.
          const id = campaign.loaded.campaign.id;
          saveProgress(
            browserStorage(),
            markWon(loadProgress(browserStorage()), id, campaignNode.map),
          );
          if (campaign.index === campaign.loaded.campaign.nodes.length - 1) {
            detail = `${detail} Has terminado la campaña.`;
          }
        }
        gameOver.show(result, detail);
        sound?.end(result);
      }
    }

    minimapDots.length = 0;
    for (const b of session.world.buildings) {
      const f = buildingFootprint(rules, b);
      if (b.owner !== viewer && !footprintExplored(f)) continue;
      const c = footprintCenter(f);
      const p = mapToWorld(c.x, c.y);
      minimapDots.push({
        wx: p.x,
        wy: p.y,
        color: colorOf[b.owner] ?? '#ffffff',
        selected: controller.selection.has(b.id),
        size: f.w + 2,
      });
    }
    for (const u of session.world.units) {
      // Los animales salvajes no salen en el minimapa; el ganado, con el color de su dueño.
      if (u.owner === 0) continue;
      if (u.owner !== viewer && (!isVisibleTo(session.world, viewer, u.x, u.y) || isHidden(u))) {
        continue;
      }
      const p = mapToWorld(u.x, u.y);
      minimapDots.push({
        wx: p.x,
        wy: p.y,
        color: colorOf[u.owner] ?? '#ffffff',
        selected: controller.selection.has(u.id),
      });
    }
    const corner0 = camera.screenToWorld(0, 0);
    const corner1 = camera.screenToWorld(camera.viewWidth, camera.viewHeight);
    minimap.draw(minimapDots, { x0: corner0.x, y0: corner0.y, x1: corner1.x, y1: corner1.y });
    for (const n of QUICK_GROUPS) groupSizes.set(n, controller.groupSize(n));
    quick.render(groupSizes, controller.idleGatherers().length);
    baseBar.render(bases.update(session.world, rules));
    ageUp.update();
    hud.render(
      hudModel(
        session.world,
        CATALOG,
        rules,
        viewer,
        controller.selection.list(),
        (id) => controller.supports(id),
        placing,
        controller.targetingState(),
        controller.page,
      ),
    );
    debug.update(ticker.deltaMS, {
      fps: ticker.FPS,
      tickMs: session.tickMs,
      units: session.world.units.length,
      tick: session.world.tick,
      waitingPaths: session.world.pathQueue.reduce((n, r) => n + r.units.length, 0),
    });

    const t = camera.transform();
    world.scale.set(t.scale);
    world.position.set(t.x, t.y);
    // Estado visible para los tests e2e.
    const label = `${Math.round(camera.x)},${Math.round(camera.y)},${camera.zoom}`;
    if (label !== shownCamera) {
      shownCamera = label;
      host.dataset.camera = label;
    }
    const selected = String(controller.selection.size);
    if (host.dataset.selection !== selected) host.dataset.selection = selected;
    let moving = 0;
    let gathering = 0;
    for (const u of session.world.units) {
      if (u.owner !== viewer) continue;
      if (u.target) moving++;
      if (u.task?.phase === 'gathering') gathering++;
    }
    let built = 0;
    let sites = 0;
    for (const b of session.world.buildings) {
      if (b.owner !== viewer) continue;
      if (b.built) built++;
      else sites++;
    }
    const states: Record<string, string> = {
      moving: String(moving),
      gathering: String(gathering),
      buildings: String(built),
      sites: String(sites),
      placing: controller.placing?.kind ?? controller.targeting ?? '',
      sounds: String(sound?.played ?? 0),
      objectives: session.world.mission ? objectiveCount(session.world.mission) : '',
      messages: String(session.world.script?.messages.length ?? 0),
      dialogs: String(dialogBox.shown),
      cinematics: String(cinematics.played),
    };
    for (const [key, value] of Object.entries(states)) {
      if (host.dataset[key] !== value) host.dataset[key] = value;
    }
  });
  units.sync(session.world, 0, viewer, controller.selection);
  structures.sync(session.world, rules, viewer, controller.selection);
  refreshFog();

  return session;
}

/** "cumplidos/total" de los objetivos que se ven (los escondidos no cuentan). */
function objectiveCount(mission: MissionState): string {
  const lines = objectiveLines(mission);
  return `${lines.filter((l) => l.done).length}/${lines.length}`;
}
