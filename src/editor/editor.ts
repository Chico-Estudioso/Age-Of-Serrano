import { Application, Assets, Container, Graphics, type Spritesheet } from 'pixi.js';
import { buildingSprite, CATALOG, rulesFrom } from '../data/catalog';
import {
  MapError,
  type MapFile,
  type ObjectRef,
  parseMap,
  readMap,
  toMapState,
} from '../data/map-format';
import { MAPS } from '../data/maps';
import { browserStorage } from '../audio/volume';
import { adminUrl, readFromAdmin } from '../game/admin-link';
import { campaignUrl } from '../game/campaign';
import { legendOf } from '../game/legend';
import {
  type CampaignTest,
  clearCampaignTest,
  clearEditorTest,
  readEditorTest,
  saveCampaignTest,
  saveEditorTest,
  sessionStore,
  testUrl,
} from '../game/editor-test';
import { mediaKey, mediaType } from '../game/media-store';
import { TEAMS } from '../data/teams';
import { attachDomInput } from '../input/dom-input';
import type { PointerInput, WheelInput } from '../input/types';
import { Camera, mapBounds } from '../render/camera';
import { mapToWorld, pickMap } from '../render/iso';
import { SCATTER_SPRITE } from '../render/scatter-mesh';
import { type TerrainLook, terrainLook } from '../render/terrain-geometry';
import { atlasMeta, LayeredSprite } from '../render/layered-sprite';
import { TerrainView } from '../render/terrain-view';
import { heightAt } from '../sim/terrain';
import {
  addObject,
  type Area,
  blankMap,
  brushArea,
  cornerFor,
  cornerLevel,
  flattenCorners,
  formationSpots,
  type MapMargins,
  moveObject,
  type NewObject,
  objectOf,
  objectProblem,
  objectsNear,
  paintTerrain,
  raiseCorners,
  removeObject,
  resizeMap,
  unitSpot,
} from './map-doc';
import { askToKeepStorage, openAuthorStores } from './author-stores';
import { CampaignDialog } from './campaign-dialog';
import type { EditorView } from './cinematic-doc';
import { cinematicFromScreen } from './cinematic-panel';
import { button, download, element, field, radio, select } from './dom';
import { History } from './history';
import { addRegion } from './mission-doc';
import { type MapInfo, mapDetail, mapFileName, newMapId, packageFileName } from './map-store';
import { buildPackage, readPackage } from './mission-package';
import { MissionPanel } from './mission-panel';
import { ObjectCatalog } from './object-catalog';
import { type Ghost, ObjectsLayer } from './objects-layer';
import { RegionsLayer } from './regions-layer';
import { campaignMission, placePrefab, PREFABS, prefabPieces } from './prefabs';
import { ResizeDialog } from './resize-dialog';
import { Timeline } from './timeline';
import { isZip } from './zip';

const BACKGROUND = 0x15110d;
/** Velocidad de la cámara con las flechas (px de pantalla/s). */
const SCROLL_SPEED = 900;
const BRUSH_SIZES = [1, 3, 5, 7] as const;
/** Lo más que se pone de una vez con "Cuántas". */
const MAX_COUNT = 50;
const SIZES = [32, 48, 64, 96, 128, 160, 192, 256] as const;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * Qué hace el ratón: pintar un terreno o cambiar las alturas con el pincel, o
 * poner, mover y borrar unidades, edificios y recursos.
 */
type Tool =
  | { kind: 'terrain'; char: string }
  | { kind: 'raise' }
  | { kind: 'lower' }
  | { kind: 'flatten' }
  | { kind: 'place' }
  | { kind: 'move' }
  | { kind: 'erase' }
  | { kind: 'region' }
  | { kind: 'prefab'; id: string };

/** Lo que se pone con la herramienta de poner. */
interface Item {
  list: 'units' | 'buildings' | 'nodes';
  kind: string;
}

interface Stroke {
  /** Casilla del último toque del pincel (para no repetir en la misma). */
  last: string;
  /** Al allanar, la altura de la esquina donde empezó el trazo. */
  level: number;
}

/** Algo que se está llevando a otro sitio. */
interface Drag {
  ref: ObjectRef;
  /** Del punto por donde se cogió a su posición (para que no salte al cogerlo). */
  dx: number;
  dy: number;
  /** Adónde iría ahora y si se puede. */
  to: { x: number; y: number } | null;
  ok: boolean;
}

/** Lo que dura un aviso abajo (ms). */
const NOTE_MS = 6000;

const isObjectTool = (tool: Tool): boolean =>
  tool.kind === 'place' || tool.kind === 'move' || tool.kind === 'erase' || tool.kind === 'prefab';

/** ¿Pinta con el pincel (terreno o alturas)? */
const usesBrush = (tool: Tool): boolean => !isObjectTool(tool) && tool.kind !== 'region';

/** ¿Se está escribiendo en un campo o eligiendo en una lista? Entonces las teclas no son atajos. */
function typing(): boolean {
  const el = document.activeElement;
  return (
    el instanceof HTMLSelectElement ||
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement && el.type !== 'radio')
  );
}

/**
 * El editor de niveles libre, o el de campaña: el mismo editor, con las misiones
 * de la campaña a mano, las zonas prefabricadas arriba y misiones nuevas que ya
 * traen bandos, bases y objetivo.
 */
export type EditorMode = 'libre' | 'campana';

/**
 * Editor de niveles (solo escritorio, ratón y teclado): terreno, agua y alturas,
 * y las unidades, edificios y recursos con los que empieza el mapa.
 */
export async function startEditor(
  host: HTMLElement,
  root: HTMLElement,
  mode: EditorMode = 'libre',
): Promise<void> {
  const terrains = Object.values(CATALOG.terrains);
  const looks: Record<string, TerrainLook> = Object.fromEntries(
    terrains.map((t) => [t.char, terrainLook(t)]),
  );
  const rules = rulesFrom(CATALOG);

  let doc: MapFile =
    mode === 'campana'
      ? campaignMission('Misión nueva')
      : blankMap({ name: 'Mapa nuevo', width: 48, height: 48, terrain: 'h', level: 1 });
  let tool: Tool = { kind: 'terrain', char: terrains[0]?.char ?? 'h' };
  let brush: number = BRUSH_SIZES[1];
  let item: Item = { list: 'units', kind: 'aldeano' };
  let owner = doc.players[0]?.id ?? 1;
  /** Cuántas unidades se ponen de una vez (en formación). */
  let count = 1;
  let stroke: Stroke | null = null;
  let panning: { x: number; y: number } | null = null;
  let hover: { i: number; j: number } | null = null;
  /** Punto del mapa bajo el ratón (con decimales), o null fuera. */
  let point: { x: number; y: number } | null = null;
  /** Lo que hay bajo el ratón (para mover o borrar). */
  let hovered: ObjectRef | null = null;
  let drag: Drag | null = null;
  /** Poniendo o borrando con el botón pulsado: lo último que se tocó. */
  let sweep: { last: string } | null = null;
  /** La región que se está dibujando: la casilla donde empezó y lo que cubre. */
  let regionDraft: { i: number; j: number; area: Area } | null = null;
  const history = new History(doc);
  /** Con qué id está guardado en el navegador (null: aún no se ha guardado). */
  let mapId: string | null = null;
  /**
   * El mapa tal como se guardó, se abrió o se empezó: si `doc` es otro, hay
   * cambios sin guardar (null: los hay seguro, como al volver de probarlo sin guardar).
   */
  let savedDoc: MapFile | null = doc;
  /** Saliendo a propósito (a la portada o a probar): el navegador no tiene que preguntar. */
  let leaving = false;
  // Si el navegador no deja guardar (modo privado de algunos), el resto del editor sigue.
  // Lo que se borra o se sustituye va a la papelera (se recupera en el panel).
  const author = openAuthorStores();
  const store = author.maps;
  // Y las voces y retratos que se suben o llegan en un paquete.
  const media = author.media;
  void askToKeepStorage();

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
  const world = new Container();
  const outline = new Graphics();
  app.stage.addChild(world);

  // Los mismos sprites que en el juego.
  const spriteIds = [
    ...new Set(
      [
        ...Object.values(CATALOG.units),
        ...Object.values(CATALOG.buildings),
        ...Object.values(CATALOG.nodes),
      ].map((k) => k.sprite),
    ),
    // Y los edificios de cada raza.
    ...new Set(CATALOG.races.flatMap((r) => Object.values(r.buildings))),
    SCATTER_SPRITE,
  ];
  const sheets: Record<string, Spritesheet> = {};
  await Promise.all(
    spriteIds.map(async (id) => {
      const sheet = await Assets.load<Spritesheet>(`art/${id}.json`);
      sheet.textureSource.scaleMode = 'nearest';
      sheets[id] = sheet;
    }),
  );
  const objects = new ObjectsLayer(sheets, rules);
  const regions = new RegionsLayer();

  let terrain: TerrainView;
  let camera: Camera;
  const ui = buildUi(
    root,
    terrains,
    {
      onTool: (t) => {
        tool = t;
        drag = null;
        sweep = null;
        regionDraft = null;
        regions.showDraft(doc, null);
        refresh();
      },
      onBrush: (size) => {
        brush = size;
      },
      onItem: (next) => {
        item = next;
        refresh();
      },
      onOwner: (id) => {
        owner = id;
        refresh();
      },
      onCount: (n) => {
        count = n;
        refresh();
      },
      onName: (name) => {
        doc = { ...doc, name };
        history.commit(doc, 'nombre');
        report();
      },
      onNew: (options) => {
        if (!discardChanges()) return;
        // En el de campaña, una misión ya lista: bandos, bases, recursos y objetivo.
        load(
          mode === 'campana'
            ? campaignMission(options.name, options.width, options.height)
            : blankMap(options),
        );
      },
      onMissionStep: (delta) => void stepMission(delta),
      onCinematicHere: () => {
        // Una cinemática con la cámara de ahora y las tropas que se ven, con su panel abierto.
        cinematicFromScreen((change) => {
          setDoc(change(doc));
          commit();
        }, cinematicTools);
        showPanel(true);
        panel.render(doc);
        panel.reveal('cinematicas');
      },
      onMission: () => showPanel(!panel.visible),
      onUndo: () => step(history.undo()),
      onRedo: () => step(history.redo()),
      onSave: () => void save(),
      onOpen: () => void showOpen(),
      onExport: exportMap,
      onExportPackage: () => void exportPackage(),
      onImport: (file) => void importMap(file),
      onCampaigns: () => void campaigns.open(),
      onResize: () => resizer.open(doc),
      onExit: () => {
        if (!discardChanges()) return;
        leaving = true;
        // Abierto desde el panel de administrador, se vuelve a él; si no, a la portada.
        const panel = readFromAdmin(sessionStore());
        if (panel) {
          location.assign(adminUrl(location.href, panel));
          return;
        }
        const url = new URL(location.href);
        url.searchParams.delete('editor');
        location.assign(url.href);
      },
      onTest: () => testMap(),
    },
    mode,
  );
  item = ui.item();
  // Las tarjetas del catálogo: el dibujo de cada cosa en reposo, pintado una vez.
  const pictures = new Map<string, string | null>();
  // Los edificios, del estilo de la raza de su dueño.
  ui.setPictures((kind, race) => {
    const spriteId = buildingSprite(CATALOG, kind, race);
    if (!pictures.has(spriteId)) {
      const sheet = sheets[spriteId];
      let url: string | null = null;
      if (sheet) {
        const sprite = new LayeredSprite(sheet, spriteId, TEAMS[0]?.color ?? '#3a6fd8');
        const anims = Object.keys(atlasMeta(sheet).fps);
        sprite.play(anims.includes('reposo') ? 'reposo' : (anims[0] ?? 'reposo'), 'S');
        url = (app.renderer.extract.canvas(sprite) as HTMLCanvasElement).toDataURL();
        sprite.destroy({ children: true });
      }
      pictures.set(spriteId, url);
    }
    return pictures.get(spriteId) ?? null;
  });
  const cinematicTools = {
    timeline: (id: string) => timeline.open(id),
    preview: (id: string) => testMap(id),
    pick: (done: (x: number, y: number) => void) => {
      picking = done;
      ui.showHint('Toca el mapa para elegir el punto (Esc: no elegir).');
    },
    view: (): EditorView => {
      const state = toMapState(doc);
      const height = (x: number, y: number) => heightAt(state, x, y);
      const middle = camera.screenToWorld(camera.viewWidth / 2, camera.viewHeight / 2);
      const at = pickMap(middle.x, middle.y, height);
      const onScreen = (x: number, y: number): boolean => {
        const w = mapToWorld(x, y, height(x, y));
        const s = camera.worldToScreen(w.x, w.y);
        return s.x >= 0 && s.y >= 0 && s.x <= camera.viewWidth && s.y <= camera.viewHeight;
      };
      return {
        x: at.x,
        y: at.y,
        zoom: camera.zoom,
        units: doc.units.filter((u) => onScreen(u.x, u.y)),
      };
    },
    hint: (text: string) => {
      // Un aviso que dura unos segundos aunque se mueva el ratón.
      note = text;
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        note = '';
        refresh();
      }, NOTE_MS);
      ui.showHint(text);
    },
  };
  const panel = new MissionPanel({
    current: () => doc,
    media: () => media,
    change: (next, key) => {
      setDoc(next);
      commit(key);
      timeline.render();
    },
    cinematics: cinematicTools,
    forces: {
      place: (id, kind) => {
        ui.selectTool('poner');
        if (kind) {
          ui.selectItem({ list: CATALOG.buildings[kind] ? 'buildings' : 'units', kind });
        } else if (item.list === 'nodes' || CATALOG.units[item.kind]?.animal) {
          ui.selectItem({ list: 'units', kind: 'aldeano' });
        }
        ui.selectOwner(id);
      },
      show: (x, y) => {
        const p = mapToWorld(x, y, heightAt(toMapState(doc), x, y));
        camera.centerOn(p.x, p.y);
      },
    },
  });
  root.append(panel.root);
  // La línea de tiempo de una cinemática, abajo.
  const timeline = new Timeline({
    current: () => doc,
    change: (next) => {
      setDoc(next);
      commit();
      if (panel.visible) panel.render(doc);
    },
    pick: cinematicTools.pick,
    preview: cinematicTools.preview,
    media: () => media,
  });
  root.append(timeline.root);
  // Campañas: misiones en orden (mapas guardados), para jugarlas y exportarlas.
  const campaigns = new CampaignDialog(root, {
    storage: browserStorage(),
    maps: store,
    media,
    safe: author.safe,
    play: playCampaign,
    find: findMedia,
    closed: () => showCampaign(),
    currentName: () => doc.name,
    saveCurrent: async () => {
      await save();
      return doc === savedDoc ? mapId : null;
    },
    edit: openSavedMap,
    create: async (name) => {
      if (!discardChanges()) return null;
      load(
        mode === 'campana'
          ? campaignMission(name)
          : blankMap({ name, width: 48, height: 48, terrain: terrains[0]?.char ?? 'h', level: 1 }),
      );
      await save();
      if (doc !== savedDoc) return null;
      // Lo primero de una misión: su texto y sus objetivos.
      panel.openSections('mapa', 'objetivos');
      showPanel(true);
      return mapId;
    },
  });
  // Cambiar el tamaño: casillas de más o de menos por cada lado.
  const resizer = new ResizeDialog(root, terrains, (margins, fill) => resize(margins, fill));
  /** ¿Hay un diálogo abierto? Entonces las teclas no son atajos del editor. */
  const dialogOpen = (): boolean => ui.dialogOpen() || campaigns.isOpen || resizer.isOpen;
  /** Elegir un punto con el siguiente clic en el mapa (para las cinemáticas), o null. */
  let picking: ((x: number, y: number) => void) | null = null;
  /** Un aviso que se queda abajo un rato (si no hay otro): el de la cinemática con lo que se ve. */
  let note = '';
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  function showPanel(visible: boolean): void {
    if (visible && !panel.visible) panel.render(doc);
    panel.visible = visible;
    ui.showMission(visible);
  }

  /**
   * Empieza a editar otro mapa (nuevo, abierto o importado): rehace el terreno,
   * lo que hay en él y la cámara, y empieza el historial de cero.
   */
  function load(next: MapFile, id: string | null = null): void {
    doc = next;
    mapId = id;
    savedDoc = next;
    history.reset(next);
    ui.showHistory(false, false);
    world.removeChildren();
    terrain = new TerrainView(toMapState(doc), looks, sheets[SCATTER_SPRITE]);
    objects.show(doc);
    regions.show(doc);
    regions.showDraft(doc, null);
    world.addChild(terrain, regions, objects, outline);
    camera = new Camera(app.screen.width, app.screen.height, mapBounds(doc), undefined, 1);
    const c = mapToWorld(doc.width / 2, doc.height / 2, 0);
    camera.centerOn(c.x, c.y);
    owner = doc.players[0]?.id ?? 1;
    ui.showMap(doc, owner);
    if (panel.visible) panel.render(doc);
    timeline.render();
    report();
    showCampaign();
  }

  /** En el editor de campaña, la campaña con la que se trabaja y qué misión es esta. */
  function showCampaign(): void {
    if (mode !== 'campana') return;
    const active = campaigns.active();
    ui.showCampaign(
      active
        ? {
            name: active.name,
            index: mapId ? active.missions.indexOf(mapId) : -1,
            count: active.missions.length,
            scene: mapId !== null && active.scenes.includes(mapId),
          }
        : null,
    );
  }

  /** Abre la misión anterior (-1) o la siguiente (+1) de la campaña. */
  async function stepMission(delta: -1 | 1): Promise<void> {
    const active = campaigns.active();
    if (!active) return;
    const index = mapId ? active.missions.indexOf(mapId) : -1;
    const target = index < 0 ? active.missions[0] : active.missions[index + delta];
    if (target) await openSavedMap(target);
  }
  /** Rehace el terreno y la cámara para el tamaño de ahora, con el mismo zoom. */
  function showSize(): void {
    const old = terrain;
    terrain = new TerrainView(toMapState(doc), looks, sheets[SCATTER_SPRITE]);
    world.addChildAt(terrain, world.getChildIndex(old));
    world.removeChild(old);
    old.destroy({ children: true });
    camera = new Camera(
      app.screen.width,
      app.screen.height,
      mapBounds(doc),
      undefined,
      camera.zoom,
    );
  }

  /**
   * Añade (o quita) casillas por los lados del mapa. La cámara sigue mirando lo
   * mismo; se deshace como todo lo demás.
   */
  function resize(margins: MapMargins, fill: string | null): void {
    const center = camera.screenToWorld(app.screen.width / 2, app.screen.height / 2);
    const shift = mapToWorld(margins.topLeft, margins.topRight, 0);
    doc = resizeMap(doc, margins, fill).doc;
    showSize();
    camera.centerOn(center.x + shift.x, center.y + shift.y);
    objects.show(doc);
    regions.show(doc);
    ui.showMap(doc, owner);
    if (panel.visible) panel.render(doc);
    timeline.render();
    commit();
    report();
    refresh();
  }

  // Al volver de probarlo, el mapa sigue como estaba (también lo que no se había guardado).
  const storage = sessionStore();
  const back = readEditorTest(storage);
  if (storage && back) clearEditorTest(storage);
  // Y la campaña que se estaba jugando, si se volvía de una.
  if (storage) clearCampaignTest(storage);
  let restored = false;
  if (back) {
    try {
      load(readMap(back.map), back.mapId);
      if (!back.saved) {
        savedDoc = null;
        report();
      }
      restored = true;
    } catch {
      // Si no se entiende, se empieza con uno nuevo.
    }
  }
  if (!restored) load(doc);
  // El de campaña empieza con el panel de la misión abierto y, si no se volvía de
  // probar, eligiendo la campaña.
  if (mode === 'campana') {
    panel.openSections('mapa', 'jugadores', 'objetivos');
    showPanel(true);
    if (!restored) void campaigns.open();
  }
  app.renderer.on('resize', (width: number, height: number) => camera.resize(width, height));

  /** Punto del mapa bajo un punto de la pantalla, o null fuera del mapa. */
  const pointAt = (sx: number, sy: number): { x: number; y: number } | null => {
    const w = camera.screenToWorld(sx, sy);
    const state = toMapState(doc);
    const p = pickMap(w.x, w.y, (x, y) => heightAt(state, x, y));
    return p.x >= 0 && p.y >= 0 && p.x < doc.width && p.y < doc.height ? p : null;
  };

  /** Aplica el pincel en (i, j) y repinta lo que haya cambiado. */
  const apply = (i: number, j: number): void => {
    const area = brushArea(doc, i, j, brush);
    if (!area) return;
    const next =
      tool.kind === 'terrain'
        ? paintTerrain(doc, area, tool.char)
        : tool.kind === 'raise'
          ? raiseCorners(doc, area, 1)
          : tool.kind === 'lower'
            ? raiseCorners(doc, area, -1)
            : flattenCorners(doc, area, stroke?.level ?? 0);
    if (next === doc) return;
    const heights = next.heights !== doc.heights;
    doc = next;
    terrain.update(toMapState(doc), area.i0, area.j0, area.i1, area.j1);
    // Lo que está encima sube o baja con el suelo.
    if (heights && objectsNear(doc, area)) objects.show(doc);
    if (heights && doc.regions.length > 0) regions.show(doc);
  };

  /** Lo que se pondría con la herramienta de poner en el punto `p`. */
  const objectAt = (p: { x: number; y: number }): NewObject => {
    if (item.list === 'units') return { ...item, list: 'units', owner, ...unitSpot(doc, p.x, p.y) };
    const [w, h] = objects.sizeOf(item.kind) ?? [1, 1];
    const corner = cornerFor(w, h, p.x, p.y);
    return item.list === 'nodes'
      ? { list: 'nodes', kind: item.kind, ...corner }
      : { list: 'buildings', kind: item.kind, owner, ...corner };
  };

  /** Adónde iría lo que se lleva si se suelta en el punto `p`. */
  const dragTarget = (d: Drag, p: { x: number; y: number }): { x: number; y: number } => {
    const x = p.x + d.dx;
    const y = p.y + d.dy;
    return d.ref.list === 'units' ? unitSpot(doc, x, y) : { x: Math.round(x), y: Math.round(y) };
  };

  /** Vuelve a mirar qué hay bajo el ratón: el fantasma, lo marcado y el aviso. */
  function refresh(): void {
    const state = toMapState(doc);
    let ghost: Ghost | null = null;
    let ok = true;
    let hint = '';
    let marked: ObjectRef | null = null;
    if (tool.kind === 'place' && point) {
      const object = objectAt(point);
      const added = addObject(doc, object);
      const problem = objectProblem(added.doc, added.ref, CATALOG, rules);
      ghost = {
        kind: object.kind,
        owner: object.list === 'nodes' ? null : object.owner,
        x: object.x,
        y: object.y,
      };
      ok = problem === null;
      if (problem) hint = `No se puede poner ahí: ${problem}`;
    } else if (tool.kind === 'prefab' && point) {
      // De una zona se ve su primera pieza (el centro urbano, la mina, un árbol…).
      const first = prefabPieces(tool.id, point.x, point.y, owner)[0];
      if (first) {
        ghost = {
          kind: first.kind,
          owner: first.list === 'nodes' ? null : first.owner,
          x: first.x,
          y: first.y,
        };
      }
    } else if (tool.kind === 'move' && drag) {
      const placed = objectOf(doc, drag.ref);
      marked = drag.ref;
      if (placed && drag.to) {
        ghost = { kind: placed.kind, owner: placed.owner, ...drag.to };
        ok = drag.ok;
        if (!ok) {
          const moved = moveObject(doc, drag.ref, drag.to.x, drag.to.y);
          const problem = objectProblem(moved, drag.ref, CATALOG, rules);
          hint = `No se puede llevar ahí: ${problem}`;
        }
      }
    } else if (tool.kind === 'move' || tool.kind === 'erase') {
      marked = hovered;
    }
    objects.showGhost(state, ghost, ok);
    objects.highlight(marked);
    ui.showHint(hint || note);
  }

  /** Poner, mover y borrar con el botón izquierdo. */
  const handleObjects = (e: PointerInput): void => {
    const w = camera.screenToWorld(e.x, e.y);
    hovered = point ? objects.pick(doc, w.x, w.y) : null;
    const pressed = e.kind === 'down' && e.button === 0;
    const released = e.kind === 'up' || e.kind === 'cancel';
    if (tool.kind === 'prefab') {
      // Una zona prefabricada de un clic: lo que no cabe se queda fuera.
      if (pressed && point)
        setDoc(placePrefab(doc, tool.id, point.x, point.y, owner, CATALOG, rules).doc);
    } else if (tool.kind === 'place' && item.list === 'units' && count > 1) {
      // Varias a la vez: en formación alrededor del ratón, solo al pulsar.
      if (pressed && point) {
        let next = doc;
        for (const spot of formationSpots(doc, point.x, point.y, count)) {
          const added = addObject(next, { ...item, list: 'units', owner, ...spot });
          if (objectProblem(added.doc, added.ref, CATALOG, rules) === null) next = added.doc;
        }
        setDoc(next);
      }
    } else if (tool.kind === 'place') {
      if (pressed) sweep = { last: '' };
      if (sweep && point && (pressed || e.kind === 'move')) {
        // Arrastrando se pone uno en cada casilla nueva (para plantar un bosque).
        const object = objectAt(point);
        const key = `${Math.floor(object.x)},${Math.floor(object.y)}`;
        const added = addObject(doc, object);
        if (key !== sweep.last && objectProblem(added.doc, added.ref, CATALOG, rules) === null) {
          sweep.last = key;
          setDoc(added.doc);
        }
      }
    } else if (tool.kind === 'erase') {
      if (pressed) sweep = { last: '' };
      if (sweep && hovered && (pressed || e.kind === 'move')) {
        setDoc(removeObject(doc, hovered));
        hovered = null;
      }
    } else if (tool.kind === 'move') {
      if (pressed && hovered && point) {
        const placed = objectOf(doc, hovered);
        if (placed) {
          drag = {
            ref: hovered,
            dx: placed.x - point.x,
            dy: placed.y - point.y,
            to: null,
            ok: true,
          };
        }
      }
      if (drag && point && e.kind === 'move') {
        const to = dragTarget(drag, point);
        const moved = moveObject(doc, drag.ref, to.x, to.y);
        drag.to = to;
        drag.ok = objectProblem(moved, drag.ref, CATALOG, rules) === null;
      }
      if (drag && released) {
        if (drag.to && drag.ok) setDoc(moveObject(doc, drag.ref, drag.to.x, drag.to.y));
        drag = null;
      }
    }
    if (released) sweep = null;
    refresh();
  };

  /** Apunta en el historial lo hecho (al acabar un trazo, al poner algo, al escribir…). */
  function commit(key?: string): void {
    history.commit(doc, key);
    ui.showHistory(history.canUndo, history.canRedo);
  }

  /** Deshacer o rehacer: vuelve a un mapa del historial y lo enseña entero. */
  function step(next: MapFile | null): void {
    if (!next) return;
    const before = doc;
    doc = next;
    drag = null;
    sweep = null;
    stroke = null;
    regionDraft = null;
    regions.showDraft(doc, null);
    if (next.width !== before.width || next.height !== before.height) {
      // Otro tamaño (deshacer un cambio de tamaño): terreno y cámara nuevos, mirando al centro.
      showSize();
      const c = mapToWorld(doc.width / 2, doc.height / 2, 0);
      camera.centerOn(c.x, c.y);
    } else if (next.terrain !== before.terrain || next.heights !== before.heights) {
      terrain.update(toMapState(doc), 0, 0, doc.width - 1, doc.height - 1);
    }
    objects.show(doc);
    regions.show(doc);
    if (owner !== 0 && !doc.players.some((p) => p.id === owner)) owner = doc.players[0]?.id ?? 1;
    ui.showMap(doc, owner);
    if (panel.visible) panel.render(doc);
    timeline.render();
    ui.showHistory(history.canUndo, history.canRedo);
    report();
    refresh();
  }

  /** Si hay cambios sin guardar, pregunta antes de tirarlos. */
  function discardChanges(): boolean {
    return doc === savedDoc || confirm('Hay cambios sin guardar. ¿Seguir sin guardarlos?');
  }

  /** Guarda el mapa en el navegador (con el mismo id si ya estaba guardado). */
  async function save(): Promise<void> {
    const maps = await store;
    if (!maps) {
      ui.showHint('Este navegador no deja guardar mapas: usa Exportar JSON.');
      return;
    }
    const snapshot = doc;
    mapId ??= newMapId(Date.now(), Math.random());
    try {
      await maps.put(mapId, snapshot, Date.now());
      savedDoc = snapshot;
      report();
      showCampaign();
    } catch (error) {
      ui.showHint(`No se ha podido guardar: ${(error as Error).message}`);
    }
  }

  /** El diálogo de abrir: lo guardado en el navegador y los mapas del juego. */
  async function showOpen(): Promise<void> {
    const maps = await store;
    const mine = maps ? await maps.list() : [];
    const game = Object.entries(MAPS).map(([id, raw]) => ({
      id,
      name: (raw as { name?: string }).name ?? id,
    }));
    ui.showOpen(mine, game, {
      open: (id) => void openSavedMap(id),
      remove: (info) => void removeSaved(info),
      openGame: (id) => {
        if (discardChanges()) openRaw(MAPS[id], null, id);
      },
    });
  }

  /** Abre un mapa guardado (si no hay cambios que perder o se aceptan); false si no se abre. */
  async function openSavedMap(id: string): Promise<boolean> {
    if (!discardChanges()) return false;
    const raw = await (await store)?.get(id);
    return openRaw(raw, id, id);
  }

  async function removeSaved(info: MapInfo): Promise<void> {
    const after = (await author.safe)
      ? 'Se queda 30 días en la papelera del panel de administrador.'
      : 'No se puede deshacer.';
    if (!confirm(`¿Borrar "${info.name}"? ${after}`)) return;
    try {
      await (await store)?.remove(info.id);
    } catch (error) {
      alert(`No se ha borrado: ${(error as Error).message}`);
      return;
    }
    if (mapId === info.id) mapId = null;
    await showOpen();
  }

  /** Abre un mapa sin validar (guardado, del juego o de un archivo); si no se puede leer, dice por qué. */
  function openRaw(raw: unknown, id: string | null, label: string): boolean {
    try {
      load(readMap(raw), id);
      return true;
    } catch (error) {
      const problems = error instanceof MapError ? error.problems : [String(error)];
      alert(`No se puede abrir "${label}":\n- ${problems.join('\n- ')}`);
      return false;
    }
  }

  /** Descarga el mapa como archivo JSON (el mismo formato que lee el juego). */
  function exportMap(): void {
    const blob = new Blob([`${JSON.stringify(doc, null, 2)}\n`], { type: 'application/json' });
    download(blob, mapFileName(doc.name));
  }

  /**
   * Descarga el paquete de la misión: un ZIP con el mapa y las voces y
   * retratos que use, de los subidos al navegador o de los del juego.
   */
  async function exportPackage(): Promise<void> {
    const { zip, missing } = await buildPackage(doc, findMedia);
    download(new Blob([zip as BlobPart], { type: 'application/zip' }), packageFileName(doc.name));
    if (missing.length > 0) {
      alert(
        `El paquete va sin estos archivos (no están ni en el navegador ni en el juego):\n- ${missing.join('\n- ')}`,
      );
    }
  }

  /** Una voz o un retrato para un paquete: el subido al navegador o, si no, el del juego. */
  async function findMedia(path: string): Promise<Uint8Array | null> {
    const blob = await (await media)?.get(path);
    if (blob) return new Uint8Array(await blob.arrayBuffer());
    const response = await fetch(path).catch(() => null);
    return response?.ok ? new Uint8Array(await response.arrayBuffer()) : null;
  }

  /**
   * Jugar una campaña desde la misión `index`: se deja en la sesión del navegador
   * con el mapa de ahora (al volver, sigue como estaba) y se abre esa misión.
   */
  function playCampaign(test: CampaignTest, index: number): void {
    const session = sessionStore();
    if (!session) {
      alert('Este navegador no deja probar la campaña.');
      return;
    }
    saveEditorTest(session, { map: doc, mapId, saved: doc === savedDoc });
    saveCampaignTest(session, test);
    leaving = true;
    const url = new URL(location.href);
    url.searchParams.delete('editor');
    const id = String((test.campaign as { id?: unknown }).id);
    location.assign(campaignUrl(url.href, { campaign: id, index }));
  }

  /** Abre un mapa en JSON o un paquete (ZIP), cuyas voces y retratos se guardan en el navegador. */
  async function importMap(file: File): Promise<void> {
    if (!discardChanges()) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (isZip(bytes)) {
      let pack: Awaited<ReturnType<typeof readPackage>>;
      try {
        pack = await readPackage(bytes);
      } catch (error) {
        alert(
          `No se puede abrir "${file.name}": ${error instanceof Error ? error.message : error}.`,
        );
        return;
      }
      if (!openRaw(pack.map, null, file.name)) return;
      const local = await media;
      if (pack.media.length > 0 && !local) {
        alert('Este navegador no deja guardar las voces y retratos del paquete: saldrá sin ellos.');
        return;
      }
      for (const entry of pack.media) {
        await local?.put(
          mediaKey(entry.name),
          new Blob([entry.data as BlobPart], { type: mediaType(entry.name) }),
        );
      }
      if (pack.ignored.length > 0) {
        alert(`Del paquete se han dejado fuera:\n- ${pack.ignored.join('\n- ')}`);
      }
      return;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      alert(`No se puede abrir "${file.name}": no es un mapa (JSON) ni un paquete (ZIP).`);
      return;
    }
    openRaw(raw, null, file.name);
  }

  // Cerrar la pestaña con cambios sin guardar: el navegador pregunta.
  window.addEventListener('beforeunload', (e) => {
    if (!leaving && doc !== savedDoc) e.preventDefault();
  });

  /**
   * Probar el mapa: si el juego lo acepta, se deja en la sesión del navegador y
   * se abre la portada para jugarlo; al salir de la partida se vuelve aquí con él.
   */
  function testMap(preview?: string): void {
    try {
      parseMap(doc);
    } catch (error) {
      const problems = error instanceof MapError ? error.problems : [String(error)];
      alert(`Para probarlo, antes hay que arreglar:\n- ${problems.join('\n- ')}`);
      return;
    }
    const session = sessionStore();
    if (!session) {
      alert('Este navegador no deja probar el mapa.');
      return;
    }
    saveEditorTest(session, {
      map: doc,
      mapId,
      saved: doc === savedDoc,
      preview: preview ?? null,
    });
    leaving = true;
    location.assign(testUrl(location.href));
  }

  /** Cambia el mapa (no el terreno): redibuja lo que haya cambiado y lo vuelve a comprobar. */
  function setDoc(next: MapFile): void {
    if (next === doc) return;
    const before = doc;
    doc = next;
    const players = next.players !== before.players;
    if (
      players ||
      next.units !== before.units ||
      next.buildings !== before.buildings ||
      next.nodes !== before.nodes
    ) {
      objects.show(doc);
    }
    if (next.regions !== before.regions) regions.show(doc);
    // Con qué empieza cada jugador, en el panel: al poner, mover o quitar algo en el mapa.
    if (panel.visible && (next.units !== before.units || next.buildings !== before.buildings)) {
      panel.render(doc);
    }
    if (players) {
      // Si se ha quitado el dueño elegido, pasa a ser el primero.
      if (owner !== 0 && !doc.players.some((p) => p.id === owner)) owner = doc.players[0]?.id ?? 1;
      ui.showPlayers(doc, owner);
    }
    report();
  }

  /** Dibujar una región arrastrando de una esquina a la otra. */
  const handleRegion = (e: PointerInput): void => {
    if (e.kind === 'down' && e.button === 0 && hover) {
      regionDraft = { ...hover, area: { i0: hover.i, j0: hover.j, i1: hover.i, j1: hover.j } };
    }
    if (regionDraft && hover && e.kind === 'move') {
      const { i, j } = regionDraft;
      regionDraft.area = {
        i0: Math.min(i, hover.i),
        j0: Math.min(j, hover.j),
        i1: Math.max(i, hover.i),
        j1: Math.max(j, hover.j),
      };
    }
    if (regionDraft && e.kind === 'up') {
      const added = addRegion(doc, regionDraft.area);
      regionDraft = null;
      setDoc(added.doc);
      // Se le pone nombre en el panel.
      showPanel(true);
      panel.render(doc);
      panel.focus(`region-${added.id}`, true);
    } else if (e.kind === 'cancel') {
      regionDraft = null;
    }
    regions.showDraft(doc, regionDraft?.area ?? null);
  };

  const onPointer = (e: PointerInput | WheelInput): void => {
    handlePointer(e);
    // Al soltar acaba el gesto (un trazo, un bosque, mover algo, una región): un paso del historial.
    if (e.kind === 'up' || e.kind === 'cancel') commit();
  };

  const handlePointer = (e: PointerInput | WheelInput): void => {
    if (e.kind === 'wheel') {
      camera.zoomBy(e.deltaY < 0 ? 1.5 : 1 / 1.5, e.x, e.y);
      return;
    }
    if (e.kind === 'down' && (e.button === 1 || e.button === 2)) {
      panning = { x: e.x, y: e.y };
      return;
    }
    if (panning) {
      if (e.kind === 'move') {
        camera.pan(e.x - panning.x, e.y - panning.y);
        panning = { x: e.x, y: e.y };
      } else if (e.kind === 'up' || e.kind === 'cancel') {
        panning = null;
      }
      return;
    }
    // Al volver al mapa, las teclas vuelven a ser atajos (no escriben en el nombre ni eligen en la lista).
    if (e.kind === 'down' && typing()) (document.activeElement as HTMLElement).blur();
    point = pointAt(e.x, e.y);
    hover = point ? { i: Math.floor(point.x), j: Math.floor(point.y) } : null;
    ui.showCursor(hover, hover ? cornerLevel(doc, hover.i, hover.j) : null);
    // Eligiendo un punto para una cinemática: el clic es para eso (de media en media casilla).
    if (picking) {
      if (e.kind === 'down' && e.button === 0 && point) {
        const done = picking;
        picking = null;
        ui.showHint('');
        done(Math.round(point.x * 2) / 2, Math.round(point.y * 2) / 2);
      }
      return;
    }
    if (isObjectTool(tool)) {
      handleObjects(e);
      return;
    }
    if (tool.kind === 'region') {
      handleRegion(e);
      return;
    }
    if (e.kind === 'down' && e.button === 0 && hover) {
      stroke = { last: '', level: cornerLevel(doc, hover.i, hover.j) };
    }
    if (stroke && hover && (e.kind === 'down' || e.kind === 'move')) {
      const key = `${hover.i},${hover.j}`;
      if (key !== stroke.last) {
        stroke.last = key;
        apply(hover.i, hover.j);
      }
    }
    if (e.kind === 'up' || e.kind === 'cancel') {
      if (stroke) report();
      stroke = null;
    }
  };

  const input = attachDomInput(app.canvas, onPointer, (key, mods) => {
    const ctrl = mods.ctrl || mods.meta;
    const k = key.toLowerCase();
    // Ctrl+S guarda aunque se esté escribiendo (si no, el navegador guardaría la página).
    if (ctrl && k === 's') {
      if (!dialogOpen()) void save();
      return true;
    }
    if (dialogOpen() || typing()) return false;
    if (picking && k === 'escape') {
      picking = null;
      ui.showHint('');
      return true;
    }
    if (ctrl && (k === 'z' || k === 'y')) {
      step(k === 'y' || mods.shift ? history.redo() : history.undo());
      return true;
    }
    if (ctrl || mods.alt) return false;
    if (key === 'Escape' && (drag || regionDraft)) {
      drag = null;
      regionDraft = null;
      regions.showDraft(doc, null);
      refresh();
      return true;
    }
    if (key === '[' || key === ']') {
      const k = BRUSH_SIZES.indexOf(brush as (typeof BRUSH_SIZES)[number]);
      const next =
        BRUSH_SIZES[Math.min(BRUSH_SIZES.length - 1, Math.max(0, k + (key === ']' ? 1 : -1)))];
      if (next) ui.selectBrush(next);
      return true;
    }
    const shortcut = ui.toolForKey(key);
    if (shortcut) ui.selectTool(shortcut);
    return shortcut !== null;
  });

  // El agua se mueve salvo si el sistema pide menos movimiento.
  const stillWater = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  app.ticker.add((ticker) => {
    let sx = 0;
    let sy = 0;
    for (const key of dialogOpen() || typing() ? [] : input.keys) {
      const dir = ARROWS[key];
      if (dir) {
        sx += dir[0];
        sy += dir[1];
      }
    }
    const seconds = ticker.deltaMS / 1000;
    if (sx !== 0 || sy !== 0)
      camera.pan(-sx * SCROLL_SPEED * seconds, -sy * SCROLL_SPEED * seconds);
    if (!stillWater) terrain.animate(ticker.lastTime / 1000);
    drawOutline();
    const t = camera.transform();
    world.scale.set(t.scale);
    world.position.set(t.x, t.y);
  });

  /** El contorno del pincel sobre la casilla del ratón, a la altura del suelo. */
  function drawOutline(): void {
    outline.clear();
    const area = hover && usesBrush(tool) ? brushArea(doc, hover.i, hover.j, brush) : null;
    if (!area) return;
    const corner = (ci: number, cj: number) => mapToWorld(ci, cj, cornerLevel(doc, ci, cj));
    const points = [
      corner(area.i0, area.j0),
      corner(area.i1 + 1, area.j0),
      corner(area.i1 + 1, area.j1 + 1),
      corner(area.i0, area.j1 + 1),
    ];
    outline
      .poly(points.flatMap((p) => [p.x, p.y]))
      .stroke({ width: 2, color: 0xffffff, alpha: 0.9 });
  }

  /** Comprueba el mapa con las mismas reglas que el juego y dice lo que falla. */
  function report(): void {
    let problems: string[] = [];
    try {
      parseMap(doc);
    } catch (error) {
      problems = error instanceof MapError ? error.problems : [String(error)];
    }
    ui.showProblems(problems);
    ui.showSummary(doc);
    ui.showSaved(doc !== savedDoc ? 'unsaved' : mapId ? 'saved' : 'new');
  }
}

/** Lo que se elige en el diálogo de mapa nuevo. */
interface NewMap {
  name: string;
  width: number;
  height: number;
  terrain: string;
  level: number;
}

interface UiCallbacks {
  onTool(tool: Tool): void;
  onBrush(size: number): void;
  onItem(item: Item): void;
  onOwner(owner: number): void;
  onCount(count: number): void;
  onName(name: string): void;
  onNew(options: NewMap): void;
  onMission(): void;
  onUndo(): void;
  onRedo(): void;
  onSave(): void;
  onOpen(): void;
  onExport(): void;
  onExportPackage(): void;
  onImport(file: File): void;
  onCampaigns(): void;
  /** En el de campaña: abrir la misión anterior (-1) o la siguiente (+1). */
  onMissionStep(delta: -1 | 1): void;
  /** En el de campaña: una cinemática con lo que se ve en pantalla. */
  onCinematicHere(): void;
  onResize(): void;
  onExit(): void;
  onTest(): void;
}

/** Lo que se puede poner, en grupos: [título, [lista, id, nombre][]]. */
/** Paneles del editor: barra de arriba, herramientas, barra de estado y mapa nuevo. */
function buildUi(
  root: HTMLElement,
  terrains: readonly { char: string; name: string; color: string }[],
  callbacks: UiCallbacks,
  mode: EditorMode,
) {
  root.replaceChildren();
  root.hidden = false;
  root.dataset.mode = mode;

  const bar = element('header', 'editor-bar');
  const title = element('h2');
  title.textContent = mode === 'campana' ? 'Editor de campaña' : 'Editor de niveles';
  // En el de campaña: con qué campaña se trabaja y qué misión es, con la anterior y la siguiente.
  const campaignBar = element('div', 'editor-campaign-bar');
  campaignBar.hidden = mode !== 'campana';
  const campaignButton = button('Elegir campaña');
  campaignButton.title = 'Campañas: misiones en orden, añadir, jugar y exportar';
  campaignButton.addEventListener('click', () => callbacks.onCampaigns());
  const previousMission = button('◀');
  previousMission.setAttribute('aria-label', 'Misión anterior');
  previousMission.addEventListener('click', () => callbacks.onMissionStep(-1));
  const missionLabel = element('span', 'editor-campaign-mission-label');
  const nextMission = button('▶');
  nextMission.setAttribute('aria-label', 'Misión siguiente');
  nextMission.addEventListener('click', () => callbacks.onMissionStep(1));
  const cinematicHere = button('🎬 Cinemática con lo que se ve');
  cinematicHere.title =
    'Una cinemática con la cámara donde está y, de actores, las tropas que se ven en pantalla';
  cinematicHere.addEventListener('click', () => callbacks.onCinematicHere());
  campaignBar.append(campaignButton, previousMission, missionLabel, nextMission, cinematicHere);
  const nameLabel = element('label', 'editor-name');
  nameLabel.textContent = 'Nombre ';
  const name = element('input');
  name.type = 'text';
  name.maxLength = 60;
  name.addEventListener('input', () => callbacks.onName(name.value.trim() || 'Sin nombre'));
  // Intro o Escape: listo, las teclas vuelven a ser atajos.
  name.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === 'Escape') name.blur();
  });
  nameLabel.append(name);
  // El tamaño, que se pulsa para cambiarlo.
  const size = button('');
  size.className = 'editor-size';
  size.title = 'Cambiar el tamaño del mapa (añadir o quitar casillas por los lados)';
  size.addEventListener('click', () => callbacks.onResize());
  const saved = element('span', 'editor-saved');
  saved.setAttribute('aria-live', 'polite');
  const undo = button('↶');
  undo.className = 'editor-undo';
  undo.setAttribute('aria-label', 'Deshacer');
  undo.title = 'Deshacer (Ctrl+Z)';
  undo.disabled = true;
  undo.addEventListener('click', () => callbacks.onUndo());
  const redo = button('↷');
  redo.setAttribute('aria-label', 'Rehacer');
  redo.title = 'Rehacer (Ctrl+Y)';
  redo.disabled = true;
  redo.addEventListener('click', () => callbacks.onRedo());

  // Archivo: guardar en el navegador, abrir, exportar e importar (JSON o paquete) y mapa nuevo.
  const fileMenu = element('details', 'editor-menu');
  const fileSummary = element('summary');
  fileSummary.textContent = 'Archivo';
  const menu = element('div', 'editor-menu-items');
  const menuItem = (text: string, hint: string, action: () => void): void => {
    const b = button(text);
    b.title = hint;
    b.addEventListener('click', () => {
      fileMenu.open = false;
      action();
    });
    menu.append(b);
  };
  const importInput = element('input');
  importInput.type = 'file';
  importInput.accept = '.json,.zip,application/json,application/zip';
  importInput.hidden = true;
  importInput.addEventListener('change', () => {
    const file = importInput.files?.[0];
    importInput.value = '';
    if (file) callbacks.onImport(file);
  });
  menuItem('Guardar', 'En este navegador (Ctrl+S)', () => callbacks.onSave());
  menuItem('Abrir…', 'Un mapa guardado o uno del juego', () => callbacks.onOpen());
  menuItem('Exportar JSON', 'Descargar el mapa como archivo', () => callbacks.onExport());
  menuItem('Exportar paquete (ZIP)', 'El mapa con sus voces y retratos', () =>
    callbacks.onExportPackage(),
  );
  menuItem('Importar…', 'Abrir un mapa (JSON) o un paquete (ZIP)', () => importInput.click());
  menuItem('Campañas…', 'Tus campañas: misiones en orden, jugarlas y exportarlas', () =>
    callbacks.onCampaigns(),
  );
  menuItem('Cambiar tamaño…', 'Añadir o quitar casillas por los lados del mapa', () =>
    callbacks.onResize(),
  );
  menuItem('Mapa nuevo', 'Empezar otro mapa', () => dialog.showModal());
  fileMenu.append(fileSummary, menu, importInput);
  // Un clic fuera cierra el menú.
  document.addEventListener('pointerdown', (e) => {
    if (fileMenu.open && !fileMenu.contains(e.target as Node)) fileMenu.open = false;
  });

  const testButton = button('▶ Probar');
  testButton.setAttribute('aria-label', 'Probar el mapa');
  testButton.title = 'Jugar una partida en este mapa y volver al editor';
  testButton.addEventListener('click', () => callbacks.onTest());
  const missionButton = button('Jugadores y misión');
  missionButton.setAttribute('aria-pressed', 'false');
  missionButton.addEventListener('click', () => callbacks.onMission());
  const exit = button('Salir');
  exit.title = readFromAdmin(sessionStore())
    ? 'Volver al panel de administrador'
    : 'Volver a la portada';
  exit.addEventListener('click', () => callbacks.onExit());
  bar.append(
    title,
    campaignBar,
    nameLabel,
    size,
    saved,
    undo,
    redo,
    fileMenu,
    missionButton,
    testButton,
    exit,
  );

  // Herramientas: un botón por terreno y los de alturas, con su tecla.
  const tools = element('aside', 'editor-tools');
  tools.setAttribute('aria-label', 'Herramientas');
  const toolKeys = new Map<string, string>();
  const toolGroup = element('fieldset', 'editor-group');
  const toolLegend = element('legend');
  toolLegend.textContent = 'Pincel';
  toolGroup.append(toolLegend);
  const objectGroup = element('fieldset', 'editor-group editor-row');
  const objectLegend = element('legend');
  objectLegend.textContent = 'Objetos';
  objectGroup.append(objectLegend);
  const missionGroup = element('fieldset', 'editor-group');
  const missionLegend = element('legend');
  missionLegend.textContent = 'Misión';
  missionGroup.append(missionLegend);
  // Zonas prefabricadas: de un clic, con el dueño de "Qué poner" para las bases y campamentos.
  const prefabGroup = element('fieldset', 'editor-group editor-prefabs');
  const prefabLegend = element('legend');
  prefabLegend.textContent = 'Zonas prefabricadas';
  prefabGroup.append(prefabLegend);
  const toolOptions: [string, string, Tool, HTMLElement, string?][] = [
    ...terrains.map((t): [string, string, Tool, HTMLElement, string?] => [
      `terreno-${t.char}`,
      t.name,
      { kind: 'terrain', char: t.char },
      toolGroup,
      t.color,
    ]),
    ['subir', 'Subir', { kind: 'raise' }, toolGroup],
    ['bajar', 'Bajar', { kind: 'lower' }, toolGroup],
    ['allanar', 'Allanar', { kind: 'flatten' }, toolGroup],
    ['poner', 'Poner', { kind: 'place' }, objectGroup],
    ['mover', 'Mover', { kind: 'move' }, objectGroup],
    ['borrar', 'Borrar', { kind: 'erase' }, objectGroup],
    ['region', 'Región', { kind: 'region' }, missionGroup],
    ...PREFABS.map((z): [string, string, Tool, HTMLElement, string?] => [
      `zona-${z.id}`,
      z.name,
      { kind: 'prefab', id: z.id },
      prefabGroup,
    ]),
  ];
  // Los terrenos van del 1 al 9 y el décimo, al 0.
  const keys = [
    ...terrains.map((_, k) => (k < 9 ? String(k + 1) : k === 9 ? '0' : '')),
    's',
    'b',
    'a',
    'p',
    'm',
    'x',
    'r',
  ];
  const toolInputs = new Map<string, HTMLInputElement>();
  const brushGroup = element('fieldset', 'editor-group editor-row');
  const itemGroup = element('fieldset', 'editor-group editor-item');
  toolOptions.forEach(([id, label, value, group, color], k) => {
    const key = keys[k] ?? '';
    if (key) toolKeys.set(key, id);
    const option = radio(
      'herramienta',
      id,
      key ? `${label} (${key.toUpperCase()})` : label,
      k === 0,
      color,
    );
    if (value.kind === 'prefab') {
      const prefab = PREFABS.find((z) => z.id === value.id);
      option.label.title = prefab?.owned
        ? `${prefab.description}. Del dueño elegido en "Qué poner".`
        : (prefab?.description ?? '');
    }
    option.input.addEventListener('change', () => {
      // El tamaño es del pincel; qué poner y de quién, de la herramienta de poner.
      brushGroup.disabled = !usesBrush(value);
      itemGroup.disabled = value.kind !== 'place' && value.kind !== 'prefab';
      callbacks.onTool(value);
    });
    toolInputs.set(id, option.input);
    group.append(option.label);
  });
  const brushLegend = element('legend');
  brushLegend.textContent = 'Tamaño ([ y ])';
  brushGroup.append(brushLegend);
  const brushInputs = new Map<number, HTMLInputElement>();
  for (const n of BRUSH_SIZES) {
    const option = radio('pincel', String(n), `${n} x ${n}`, n === 3);
    option.input.addEventListener('change', () => callbacks.onBrush(n));
    brushInputs.set(n, option.input);
    brushGroup.append(option.label);
  }

  // Qué se pone y de quién es.
  const itemLegend = element('legend');
  itemLegend.textContent = 'Qué poner';
  itemGroup.append(itemLegend);
  itemGroup.disabled = true;
  // El catálogo de objetos, con la ficha de lo elegido (con la raza de su dueño).
  const catalogGroup = element('fieldset', 'editor-group editor-catalog');
  const catalogLegend = element('legend');
  catalogLegend.textContent = 'Catálogo';
  catalogGroup.append(catalogLegend);
  const ownerRaces = new Map<number, string>();
  const ownerSelect = field(itemGroup, 'Dueño', element('select'));
  const catalog = new ObjectCatalog({
    catalog: CATALOG,
    legend: (kind) => legendOf(CATALOG, kind, ownerRaces.get(Number(ownerSelect.value))),
    onPick: (picked) => {
      syncOwner();
      callbacks.onItem(picked);
      // Elegir algo del catálogo es para ponerlo.
      const placing = [...toolInputs].some(
        ([id, input]) => input.checked && (id === 'poner' || id.startsWith('zona-')),
      );
      const place = toolInputs.get('poner');
      if (!placing && place) {
        place.checked = true;
        place.dispatchEvent(new Event('change'));
      }
    },
  });
  catalogGroup.append(catalog.root);
  const currentItem = (): Item => catalog.item;
  // Varias unidades de una vez, en formación.
  const countInput = field(itemGroup, 'Cuántas', element('input'));
  countInput.type = 'number';
  countInput.min = '1';
  countInput.max = String(MAX_COUNT);
  countInput.value = '1';
  countInput.title = 'Unidades que se ponen de una vez, en formación';
  countInput.addEventListener('change', () => {
    const n = Math.min(MAX_COUNT, Math.max(1, Math.round(Number(countInput.value)) || 1));
    countInput.value = String(n);
    callbacks.onCount(n);
  });
  // Los recursos no son de nadie; y en grupo solo se ponen unidades.
  const syncOwner = () => {
    ownerSelect.disabled = currentItem().list === 'nodes';
    countInput.disabled = currentItem().list !== 'units';
  };
  ownerSelect.addEventListener('change', () => {
    catalog.refreshOwner();
    callbacks.onOwner(Number(ownerSelect.value));
  });

  const help = element('p', 'editor-help');
  help.textContent =
    'Clic izquierdo: pintar, poner, mover o borrar; arrastrando, dibujar una región. Clic derecho o central y arrastrar, o las flechas: mover la vista. Rueda: zoom.';
  // En el editor de campaña, las zonas van arriba: es lo primero que se usa.
  if (mode === 'campana') {
    tools.append(
      prefabGroup,
      objectGroup,
      catalogGroup,
      itemGroup,
      toolGroup,
      brushGroup,
      missionGroup,
      help,
    );
  } else {
    tools.append(
      toolGroup,
      brushGroup,
      objectGroup,
      catalogGroup,
      itemGroup,
      missionGroup,
      prefabGroup,
      help,
    );
  }

  // Barra de estado: casilla bajo el ratón y problemas del mapa.
  const status = element('footer', 'editor-status');
  const cursor = element('span', 'editor-cursor');
  const problemsBox = element('details', 'editor-problems');
  const problemsTitle = element('summary');
  const problemsList = element('ul');
  problemsBox.append(problemsTitle, problemsList);
  problemsTitle.setAttribute('role', 'status');
  const hint = element('span', 'editor-hint');
  status.append(cursor, hint, problemsBox);

  // Mapa nuevo: nombre, tamaño, terreno y altura.
  const dialog = element('dialog', 'menu-dialog editor-new');
  dialog.setAttribute('aria-labelledby', 'editor-new-title');
  const newTitle = element('h2');
  newTitle.id = 'editor-new-title';
  newTitle.textContent = 'Mapa nuevo';
  const form = element('form');
  form.method = 'dialog';
  const fields = element('div', 'editor-fields');
  const newName = field(fields, 'Nombre', element('input'));
  newName.value = 'Mapa nuevo';
  const width = field(
    fields,
    'Ancho',
    select(
      SIZES.map((s) => [String(s), `${s} casillas`]),
      '48',
    ),
  );
  const height = field(
    fields,
    'Alto',
    select(
      SIZES.map((s) => [String(s), `${s} casillas`]),
      '48',
    ),
  );
  const base = field(
    fields,
    'Terreno',
    select(
      terrains.map((t) => [t.char, t.name]),
      terrains[0]?.char ?? 'h',
    ),
  );
  const level = field(fields, 'Altura', element('input'));
  level.type = 'number';
  level.min = '0';
  level.max = '9';
  level.value = '1';
  const create = button('Crear');
  create.type = 'submit';
  const cancel = button('Cancelar');
  cancel.addEventListener('click', () => dialog.close());
  const actions = element('div', 'menu-actions');
  actions.append(create, cancel);
  form.append(fields, actions);
  form.addEventListener('submit', () => {
    callbacks.onNew({
      name: newName.value.trim() || 'Mapa nuevo',
      width: Number(width.value),
      height: Number(height.value),
      terrain: base.value,
      level: Math.min(9, Math.max(0, Number.parseInt(level.value, 10) || 0)),
    });
  });
  dialog.append(newTitle, form);

  // Abrir: los mapas guardados en el navegador y los del juego.
  const openDialog = element('dialog', 'menu-dialog editor-open');
  openDialog.setAttribute('aria-labelledby', 'editor-open-title');
  const openTitle = element('h2');
  openTitle.id = 'editor-open-title';
  openTitle.textContent = 'Abrir mapa';
  const yoursTitle = element('h3');
  yoursTitle.textContent = 'Tus mapas';
  const yours = element('ul', 'editor-maps');
  yours.setAttribute('aria-label', 'Tus mapas');
  const gameTitle = element('h3');
  gameTitle.textContent = 'Mapas del juego (se abre una copia)';
  const games = element('ul', 'editor-maps');
  games.setAttribute('aria-label', 'Mapas del juego');
  const closeOpen = button('Cerrar');
  closeOpen.addEventListener('click', () => openDialog.close());
  const openActions = element('div', 'menu-actions');
  openActions.append(closeOpen);
  openDialog.append(openTitle, yoursTitle, yours, gameTitle, games, openActions);

  root.append(bar, tools, status, dialog, openDialog);

  return {
    dialogOpen: () => dialog.open || openDialog.open,
    /** Lo que se puede deshacer y rehacer ahora. */
    showHistory(canUndo: boolean, canRedo: boolean): void {
      undo.disabled = !canUndo;
      redo.disabled = !canRedo;
    },
    /** "Guardado" o "Sin guardar" junto al nombre (nada si es nuevo y no se ha tocado). */
    showSaved(state: 'saved' | 'unsaved' | 'new'): void {
      saved.textContent = state === 'saved' ? 'Guardado' : state === 'unsaved' ? 'Sin guardar' : '';
      saved.classList.toggle('editor-unsaved', state === 'unsaved');
    },
    /** El diálogo de abrir con los mapas guardados y los del juego. */
    showOpen(
      mine: readonly MapInfo[],
      game: readonly { id: string; name: string }[],
      actions: { open(id: string): void; remove(info: MapInfo): void; openGame(id: string): void },
    ): void {
      const row = (text: string, detail: string, buttons: HTMLButtonElement[]) => {
        const li = element('li');
        const label = element('div');
        const strong = element('strong');
        strong.textContent = text;
        const small = element('small');
        small.textContent = detail;
        label.append(strong, small);
        li.append(label, ...buttons);
        return li;
      };
      const action = (text: string, run: () => void, name: string) => {
        const b = button(text);
        b.setAttribute('aria-label', `${text} ${name}`);
        b.addEventListener('click', run);
        return b;
      };
      yours.replaceChildren(
        ...(mine.length === 0
          ? [row('Todavía no has guardado ninguno.', 'Archivo → Guardar (Ctrl+S).', [])]
          : mine.map((info) =>
              row(info.name, mapDetail(info), [
                action(
                  'Abrir',
                  () => {
                    openDialog.close();
                    actions.open(info.id);
                  },
                  info.name,
                ),
                action('Borrar', () => actions.remove(info), info.name),
              ]),
            )),
      );
      games.replaceChildren(
        ...game.map((g) =>
          row(g.name, '', [
            action(
              'Abrir',
              () => {
                openDialog.close();
                actions.openGame(g.id);
              },
              g.name,
            ),
          ]),
        ),
      );
      if (!openDialog.open) openDialog.showModal();
    },
    item: currentItem,
    /** Un mapa nuevo: su nombre, su tamaño y sus jugadores. */
    showMap(doc: MapFile, owner: number): void {
      name.value = doc.name;
      size.textContent = `${doc.width} x ${doc.height}`;
      size.setAttribute('aria-label', `Tamaño: ${doc.width} x ${doc.height}. Cambiar tamaño`);
      this.showPlayers(doc, owner);
    },
    /** Los jugadores (y la naturaleza) para elegir de quién es lo que se pone. */
    showPlayers(doc: MapFile, owner: number): void {
      const teamName = Object.fromEntries(TEAMS.map((t) => [t.id, t.name]));
      ownerRaces.clear();
      for (const p of doc.players) ownerRaces.set(p.id, p.race);
      ownerSelect.replaceChildren(
        ...[
          ...doc.players.map((p): [number, string] => [
            p.id,
            `${p.name} (${teamName[p.team] ?? p.team})`,
          ]),
          [0, 'Naturaleza'] as [number, string],
        ].map(([id, text]) => {
          const option = element('option');
          option.value = String(id);
          option.textContent = text;
          return option;
        }),
      );
      ownerSelect.value = String(owner);
      syncOwner();
      catalog.refreshOwner();
    },
    /** La campaña con la que se trabaja y qué misión es la abierta (-1: no es de ella). */
    showCampaign(
      campaign: { name: string; index: number; count: number; scene?: boolean } | null,
    ): void {
      if (!campaign) {
        campaignButton.textContent = 'Elegir campaña';
        missionLabel.textContent = '';
        previousMission.disabled = true;
        nextMission.disabled = true;
        return;
      }
      campaignButton.textContent = `Campaña: ${campaign.name}`;
      missionLabel.textContent =
        campaign.index >= 0
          ? `${campaign.scene ? 'Escena' : 'Misión'} ${campaign.index + 1} de ${campaign.count}`
          : campaign.count > 0
            ? 'Esta no es de la campaña'
            : 'Sin misiones';
      previousMission.disabled = campaign.index <= 0;
      nextMission.disabled = campaign.count === 0 || campaign.index >= campaign.count - 1;
    },
    showMission(visible: boolean): void {
      missionButton.setAttribute('aria-pressed', String(visible));
    },
    showHint(text: string): void {
      hint.textContent = text;
    },
    showCursor(tile: { i: number; j: number } | null, h: number | null): void {
      cursor.textContent = tile ? `Casilla (${tile.i}, ${tile.j}) · altura ${h}` : '';
    },
    showProblems(problems: readonly string[]): void {
      problemsTitle.textContent =
        problems.length === 0
          ? 'El mapa está bien.'
          : `El mapa tiene ${problems.length} problema${problems.length === 1 ? '' : 's'}`;
      problemsList.replaceChildren(
        ...problems.map((p) => {
          const item = element('li');
          item.textContent = p;
          return item;
        }),
      );
      problemsBox.classList.toggle('editor-problems-bad', problems.length > 0);
    },
    /** Estado visible para los tests e2e: casillas de cada terreno, altura máxima, tamaño y objetos. */
    showSummary(doc: MapFile): void {
      const counts = new Map<string, number>();
      for (const row of doc.terrain) for (const c of row) counts.set(c, (counts.get(c) ?? 0) + 1);
      root.dataset.terrain = [...counts].map(([c, n]) => `${c}:${n}`).join(',');
      root.dataset.maxHeight = String(Math.max(...doc.heights.join('').split('').map(Number)));
      root.dataset.size = `${doc.width}x${doc.height}`;
      root.dataset.objects = `unidades:${doc.units.length},edificios:${doc.buildings.length},recursos:${doc.nodes.length}`;
      root.dataset.mission = `jugadores:${doc.players.length},regiones:${doc.regions.length},objetivos:${doc.objectives.length},derrota:${doc.defeat.length}`;
      root.dataset.triggers = `triggers:${doc.triggers.length},variables:${Object.keys(doc.variables).length}`;
      root.dataset.dialogs = `personajes:${doc.characters.length},dialogos:${doc.dialogs.length}`;
    },
    toolForKey(key: string): string | null {
      return toolKeys.get(key.toLowerCase()) ?? null;
    },
    selectTool(id: string): void {
      const input = toolInputs.get(id);
      if (input) {
        input.checked = true;
        input.dispatchEvent(new Event('change'));
      }
    },
    /** Elige qué poner (si existe). */
    selectItem(next: Item): void {
      if (!catalog.select(next)) return;
      syncOwner();
      callbacks.onItem(currentItem());
    },
    /** Cómo se dibuja cada tarjeta del catálogo, en cuanto se puede. */
    setPictures(picture: (kind: string, race?: string) => string | null): void {
      catalog.setPictures((kind) => picture(kind, ownerRaces.get(Number(ownerSelect.value))));
    },
    /** Elige de quién es lo que se pone. */
    selectOwner(id: number): void {
      ownerSelect.value = String(id);
      callbacks.onOwner(id);
    },
    selectBrush(n: number): void {
      const input = brushInputs.get(n);
      if (input) {
        input.checked = true;
        input.dispatchEvent(new Event('change'));
      }
    },
  };
}
