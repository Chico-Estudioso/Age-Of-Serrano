import { Application, Container, Graphics } from 'pixi.js';
import { CATALOG } from '../data/catalog';
import { MapError, type MapFile, parseMap, toMapState } from '../data/map-format';
import { attachDomInput } from '../input/dom-input';
import type { PointerInput, WheelInput } from '../input/types';
import { Camera, mapBounds } from '../render/camera';
import { mapToWorld, pickMap } from '../render/iso';
import { hexToRgb, type TerrainLook } from '../render/terrain-geometry';
import { TerrainView } from '../render/terrain-view';
import { heightAt } from '../sim/terrain';
import {
  blankMap,
  brushArea,
  cornerLevel,
  flattenCorners,
  paintTerrain,
  raiseCorners,
} from './map-doc';

const BACKGROUND = 0x1b1f2a;
/** Velocidad de la cámara con las flechas (px de pantalla/s). */
const SCROLL_SPEED = 900;
const BRUSH_SIZES = [1, 3, 5, 7] as const;
const SIZES = [32, 48, 64, 96, 128] as const;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Qué hace el pincel: pintar un terreno o cambiar las alturas. */
type Tool =
  { kind: 'terrain'; char: string } | { kind: 'raise' } | { kind: 'lower' } | { kind: 'flatten' };

interface Stroke {
  /** Casilla del último toque del pincel (para no repetir en la misma). */
  last: string;
  /** Al allanar, la altura de la esquina donde empezó el trazo. */
  level: number;
}

/**
 * Editor de niveles (solo escritorio, ratón y teclado). Esta primera parte pinta
 * el terreno, el agua y las alturas de un mapa nuevo.
 */
export async function startEditor(host: HTMLElement, root: HTMLElement): Promise<void> {
  const terrains = Object.values(CATALOG.terrains);
  const looks: Record<string, TerrainLook> = Object.fromEntries(
    terrains.map((t) => [t.char, { color: hexToRgb(t.color), water: t.water && !t.land }]),
  );

  let doc: MapFile = blankMap({
    name: 'Mapa nuevo',
    width: 48,
    height: 48,
    terrain: 'h',
    level: 1,
  });
  let tool: Tool = { kind: 'terrain', char: terrains[0]?.char ?? 'h' };
  let brush: number = BRUSH_SIZES[1];
  let stroke: Stroke | null = null;
  let panning: { x: number; y: number } | null = null;
  let hover: { i: number; j: number } | null = null;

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

  let terrain: TerrainView;
  let camera: Camera;
  const ui = buildUi(root, terrains, {
    onTool: (t) => {
      tool = t;
    },
    onBrush: (size) => {
      brush = size;
    },
    onName: (name) => {
      doc = { ...doc, name };
    },
    onNew: (options) => load(blankMap(options)),
  });

  /** Empieza a editar otro mapa: rehace el terreno y la cámara. */
  function load(next: MapFile): void {
    doc = next;
    world.removeChildren();
    terrain = new TerrainView(toMapState(doc), looks);
    world.addChild(terrain, outline);
    camera = new Camera(app.screen.width, app.screen.height, mapBounds(doc), undefined, 1);
    const c = mapToWorld(doc.width / 2, doc.height / 2, 0);
    camera.centerOn(c.x, c.y);
    ui.showMap(doc);
    report();
  }
  load(doc);
  app.renderer.on('resize', (width: number, height: number) => camera.resize(width, height));

  /** Casilla bajo un punto de la pantalla, o null fuera del mapa. */
  const tileAt = (sx: number, sy: number): { i: number; j: number } | null => {
    const w = camera.screenToWorld(sx, sy);
    const state = toMapState(doc);
    const p = pickMap(w.x, w.y, (x, y) => heightAt(state, x, y));
    const i = Math.floor(p.x);
    const j = Math.floor(p.y);
    return i >= 0 && j >= 0 && i < doc.width && j < doc.height ? { i, j } : null;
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
    doc = next;
    terrain.update(toMapState(doc), area.i0, area.j0, area.i1, area.j1);
  };

  const onPointer = (e: PointerInput | WheelInput): void => {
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
    hover = tileAt(e.x, e.y);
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
    ui.showCursor(hover, hover ? cornerLevel(doc, hover.i, hover.j) : null);
  };

  const input = attachDomInput(app.canvas, onPointer, (key, mods) => {
    if (ui.dialogOpen() || mods.ctrl || mods.meta || mods.alt) return false;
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

  app.ticker.add((ticker) => {
    let sx = 0;
    let sy = 0;
    for (const key of ui.dialogOpen() ? [] : input.keys) {
      const dir = ARROWS[key];
      if (dir) {
        sx += dir[0];
        sy += dir[1];
      }
    }
    const seconds = ticker.deltaMS / 1000;
    if (sx !== 0 || sy !== 0)
      camera.pan(-sx * SCROLL_SPEED * seconds, -sy * SCROLL_SPEED * seconds);
    drawOutline();
    const t = camera.transform();
    world.scale.set(t.scale);
    world.position.set(t.x, t.y);
  });

  /** El contorno del pincel sobre la casilla del ratón, a la altura del suelo. */
  function drawOutline(): void {
    outline.clear();
    const area = hover ? brushArea(doc, hover.i, hover.j, brush) : null;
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
  onName(name: string): void;
  onNew(options: NewMap): void;
}

/** Paneles del editor: barra de arriba, herramientas, barra de estado y mapa nuevo. */
function buildUi(
  root: HTMLElement,
  terrains: readonly { char: string; name: string; color: string }[],
  callbacks: UiCallbacks,
) {
  root.replaceChildren();
  root.hidden = false;

  const bar = element('header', 'editor-bar');
  const title = element('h2');
  title.textContent = 'Editor de niveles';
  const nameLabel = element('label', 'editor-name');
  nameLabel.textContent = 'Nombre ';
  const name = element('input');
  name.type = 'text';
  name.maxLength = 60;
  name.addEventListener('input', () => callbacks.onName(name.value.trim() || 'Sin nombre'));
  nameLabel.append(name);
  const size = element('span', 'editor-size');
  const newButton = button('Mapa nuevo');
  const exit = button('Salir');
  exit.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.delete('editor');
    location.assign(url.href);
  });
  bar.append(title, nameLabel, size, newButton, exit);

  // Herramientas: un botón por terreno y los de alturas, con su tecla.
  const tools = element('aside', 'editor-tools');
  tools.setAttribute('aria-label', 'Herramientas');
  const toolKeys = new Map<string, string>();
  const toolGroup = element('fieldset', 'editor-group');
  const toolLegend = element('legend');
  toolLegend.textContent = 'Pincel';
  toolGroup.append(toolLegend);
  const toolOptions: [string, string, Tool, string?][] = [
    ...terrains.map((t): [string, string, Tool, string?] => [
      `terreno-${t.char}`,
      t.name,
      { kind: 'terrain', char: t.char },
      t.color,
    ]),
    ['subir', 'Subir', { kind: 'raise' }],
    ['bajar', 'Bajar', { kind: 'lower' }],
    ['allanar', 'Allanar', { kind: 'flatten' }],
  ];
  const keys = [...terrains.map((_, k) => String(k + 1)), 's', 'b', 'a'];
  const toolInputs = new Map<string, HTMLInputElement>();
  toolOptions.forEach(([id, label, value, color], k) => {
    const key = keys[k] ?? '';
    toolKeys.set(key, id);
    const option = radio('herramienta', id, `${label} (${key.toUpperCase()})`, k === 0, color);
    option.input.addEventListener('change', () => callbacks.onTool(value));
    toolInputs.set(id, option.input);
    toolGroup.append(option.label);
  });
  const brushGroup = element('fieldset', 'editor-group');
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
  const help = element('p', 'editor-help');
  help.textContent =
    'Clic izquierdo: pintar. Clic derecho o central y arrastrar, o las flechas: mover la vista. Rueda: zoom.';
  tools.append(toolGroup, brushGroup, help);

  // Barra de estado: casilla bajo el ratón y problemas del mapa.
  const status = element('footer', 'editor-status');
  const cursor = element('span', 'editor-cursor');
  const problemsBox = element('details', 'editor-problems');
  const problemsTitle = element('summary');
  const problemsList = element('ul');
  problemsBox.append(problemsTitle, problemsList);
  problemsTitle.setAttribute('role', 'status');
  status.append(cursor, problemsBox);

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
  newButton.addEventListener('click', () => dialog.showModal());

  root.append(bar, tools, status, dialog);

  return {
    dialogOpen: () => dialog.open,
    showMap(doc: MapFile): void {
      name.value = doc.name;
      size.textContent = `${doc.width} x ${doc.height}`;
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
    /** Estado visible para los tests e2e: cuántas casillas hay de cada terreno y la altura máxima. */
    showSummary(doc: MapFile): void {
      const counts = new Map<string, number>();
      for (const row of doc.terrain) for (const c of row) counts.set(c, (counts.get(c) ?? 0) + 1);
      root.dataset.terrain = [...counts].map(([c, n]) => `${c}:${n}`).join(',');
      root.dataset.maxHeight = String(Math.max(...doc.heights.join('').split('').map(Number)));
      root.dataset.size = `${doc.width}x${doc.height}`;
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
    selectBrush(n: number): void {
      const input = brushInputs.get(n);
      if (input) {
        input.checked = true;
        input.dispatchEvent(new Event('change'));
      }
    },
  };
}

function radio(
  name: string,
  value: string,
  text: string,
  checked: boolean,
  color?: string,
): { label: HTMLLabelElement; input: HTMLInputElement } {
  const label = element('label');
  const input = element('input');
  input.type = 'radio';
  input.name = name;
  input.value = value;
  input.checked = checked;
  label.append(input);
  if (color) {
    const swatch = element('span', 'editor-swatch');
    swatch.style.background = color;
    label.append(swatch);
  }
  label.append(document.createTextNode(text));
  return { label, input };
}

function select(options: readonly (readonly [string, string])[], value: string): HTMLSelectElement {
  const el = element('select');
  for (const [v, text] of options) {
    const option = element('option');
    option.value = v;
    option.textContent = text;
    el.append(option);
  }
  el.value = value;
  return el;
}

function field<T extends HTMLElement>(parent: HTMLElement, text: string, control: T): T {
  const label = element('label');
  const span = element('span');
  span.textContent = text;
  label.append(span, control);
  parent.append(label);
  return control;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

function button(text: string): HTMLButtonElement {
  const el = element('button');
  el.type = 'button';
  el.textContent = text;
  return el;
}
