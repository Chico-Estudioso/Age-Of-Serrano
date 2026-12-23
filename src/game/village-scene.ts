import { Application, Assets, Container, Graphics, type Spritesheet } from 'pixi.js';
import { CATALOG } from '../data/catalog';
import { VILLAGE, type VillageData } from '../data/village';
import { Camera, mapBounds } from '../render/camera';
import { depthOf, mapToWorld, worldToMap } from '../render/iso';
import { atlasMeta, LayeredSprite } from '../render/layered-sprite';
import { SCATTER_SPRITE } from '../render/scatter-mesh';
import { type TerrainLook, terrainLook } from '../render/terrain-geometry';
import { TerrainView } from '../render/terrain-view';
import type { MapState } from '../sim/terrain';
import { VillagePanel } from '../ui/village-panel';
import {
  addWins,
  build,
  choose,
  collect,
  move,
  newVillage,
  upgrade,
  type VillageState,
} from './village';
import { harvestText, placementOk, villageView } from './village-model';
import type { VillageStore } from './village-store';

const BACKGROUND = 0x14100c;
/** Lo que se mueve el dedo antes de que un toque pase a ser arrastrar la vista (px). */
const DRAG_SLOP = 8;
const RING = 0xf1e6c4;
const GOOD = 0x6fdc6f;
const BAD = 0xe06a5a;

export interface VillageOptions {
  store: VillageStore;
  /** Misiones ganadas en todas las campañas: las nuevas son jornadas por recoger. */
  wins: number;
  /** El botón de abajo: "Seguir con la campaña" o "Volver a la portada". */
  exitLabel: string;
  onExit(): void;
  data?: VillageData;
}

/** Qué se está haciendo con el siguiente toque en el mapa. */
type Mode = { type: 'select' } | { type: 'build'; kind: string } | { type: 'move'; id: number };

/** El suelo de la aldea: hierba, con un poco de tierra delante de la casa. */
function villageMap(size: number): MapState {
  const terrain = Array.from({ length: size }, () => 'h'.repeat(size));
  const heights = Array.from({ length: size + 1 }, () => '0'.repeat(size + 1));
  return { width: size, height: size, terrain, heights };
}

/**
 * La pantalla de la aldea (docs/VILLAGE_DESIGN.md): el mapa con sus edificios,
 * que se tocan para elegirlos, y el panel para construir, mejorar, mover y
 * elegir personajes. Cada cambio se guarda al momento.
 */
export async function startVillage(
  host: HTMLElement,
  panelRoot: HTMLElement,
  options: VillageOptions,
): Promise<void> {
  const data = options.data ?? VILLAGE;
  let state: VillageState = addWins((await options.store.load()) ?? newVillage(data), options.wins);
  await options.store.save(state);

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

  const sheets: Record<string, Spritesheet> = {};
  await Promise.all(
    [...new Set([...data.buildings.map((b) => b.sprite), SCATTER_SPRITE])].map(async (id) => {
      try {
        const sheet = await Assets.load<Spritesheet>(`art/${id}.json`);
        sheet.textureSource.scaleMode = 'nearest';
        sheets[id] = sheet;
      } catch {
        // Sin dibujo, se ve su rombo.
      }
    }),
  );

  const map = villageMap(data.size);
  const looks: Record<string, TerrainLook> = Object.fromEntries(
    Object.values(CATALOG.terrains).map((t) => [t.char, terrainLook(t)]),
  );
  const world = new Container();
  const terrain = new TerrainView(map, looks, sheets[SCATTER_SPRITE]);
  const marks = new Graphics();
  const objects = new Container({ sortableChildren: true });
  world.addChild(terrain, marks, objects);
  app.stage.addChild(world);

  const dpr = window.devicePixelRatio || 1;
  const camera = new Camera(
    app.screen.width,
    app.screen.height,
    mapBounds(map),
    undefined,
    dpr >= 2 ? 0.5 : 1,
  );
  const centre = mapToWorld(data.size / 2, data.size / 2);
  camera.centerOn(centre.x, centre.y);
  app.renderer.on('resize', (w: number, h: number) => camera.resize(w, h));

  let selected: number | null = null;
  let mode: Mode = { type: 'select' };
  let hover: { x: number; y: number } | null = null;
  const typeOf = (kind: string) => data.buildings.find((b) => b.id === kind)!;

  const save = (next: VillageState): void => {
    if (next === state) return;
    state = next;
    void options.store.save(state);
  };

  const footprint = (x: number, y: number, w: number, h: number) =>
    [
      mapToWorld(x, y),
      mapToWorld(x + w, y),
      mapToWorld(x + w, y + h),
      mapToWorld(x, y + h),
    ].flatMap((p) => [p.x, p.y]);

  /** Vuelve a dibujar los edificios, el elegido y el fantasma (son pocos). */
  const draw = (): void => {
    objects.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const b of state.buildings) {
      const type = typeOf(b.kind);
      const [w, h] = type.size;
      const centerX = b.x + w / 2;
      const centerY = b.y + h / 2;
      const p = mapToWorld(centerX, centerY);
      const sheet = sheets[type.sprite];
      const node = new Container();
      if (sheet) {
        const sprite = new LayeredSprite(sheet, type.sprite, '#d9a441');
        sprite.play(Object.keys(atlasMeta(sheet).fps)[0] ?? 'quieto', 'S');
        node.addChild(sprite);
      } else {
        node.addChild(new Graphics().poly(footprint(-w / 2, -h / 2, w, h)).fill(0x6b5330));
      }
      node.position.set(p.x, p.y);
      node.zIndex = depthOf(centerX, centerY);
      objects.addChild(node);
    }
    marks.clear();
    const chosen = state.buildings.find((b) => b.id === selected);
    if (chosen) {
      const [w, h] = typeOf(chosen.kind).size;
      marks
        .poly(footprint(chosen.x, chosen.y, w, h))
        .fill({ color: RING, alpha: 0.15 })
        .poly(footprint(chosen.x, chosen.y, w, h))
        .stroke({ width: 2, color: RING });
    }
    const ghostKind =
      mode.type === 'build'
        ? mode.kind
        : mode.type === 'move'
          ? state.buildings.find((b) => b.id === (mode as { id: number }).id)?.kind
          : undefined;
    if (ghostKind && hover) {
      const [w, h] = typeOf(ghostKind).size;
      const ok = placementOk(
        state,
        data,
        ghostKind,
        hover.x,
        hover.y,
        mode.type === 'move' ? mode.id : 0,
      );
      marks
        .poly(footprint(hover.x, hover.y, w, h))
        .fill({ color: ok ? GOOD : BAD, alpha: 0.35 })
        .poly(footprint(hover.x, hover.y, w, h))
        .stroke({ width: 2, color: ok ? GOOD : BAD });
    }
    host.dataset.buildings = String(state.buildings.length);
    host.dataset.mode = mode.type;
  };

  const panel = new VillagePanel(
    panelRoot,
    {
      collect: () => {
        const result = collect(state, data);
        save(result.state);
        panel.showHarvest(harvestText(result.harvest, CATALOG));
        refresh();
      },
      build: (kind) => {
        mode = { type: 'build', kind };
        selected = null;
        panel.showHint(`Toca dónde poner: ${typeOf(kind).name}`);
        refresh();
      },
      select: (id) => {
        selected = id;
        refresh();
      },
      upgrade: (id) => {
        save(upgrade(state, data, id));
        refresh();
      },
      move: (id) => {
        mode = { type: 'move', id };
        panel.showHint('Toca dónde moverlo');
        refresh();
      },
      choose: (replaces, unit) => {
        save(choose(state, data, replaces, unit));
        refresh();
      },
      cancel: () => {
        mode = { type: 'select' };
        hover = null;
        panel.showHint(null);
        refresh();
      },
      exit: () => options.onExit(),
    },
    options.exitLabel,
  );

  const refresh = (): void => {
    panel.render(villageView(state, data, CATALOG, selected));
    draw();
  };

  /** La casilla del mapa bajo un punto de la pantalla, para la esquina de un edificio de ese tamaño. */
  const cornerAt = (sx: number, sy: number, size: readonly [number, number]) => {
    const w = camera.screenToWorld(sx, sy);
    const m = worldToMap(w.x, w.y);
    return { x: Math.floor(m.x - size[0] / 2 + 0.5), y: Math.floor(m.y - size[1] / 2 + 0.5) };
  };

  const tap = (sx: number, sy: number): void => {
    if (mode.type === 'build') {
      const spot = cornerAt(sx, sy, typeOf(mode.kind).size);
      const next = build(state, data, mode.kind, spot.x, spot.y);
      if (next !== state) {
        save(next);
        selected = next.buildings.at(-1)!.id;
        mode = { type: 'select' };
        hover = null;
        panel.showHint(null);
      }
      refresh();
      return;
    }
    if (mode.type === 'move') {
      const id = mode.id;
      const kind = state.buildings.find((b) => b.id === id)?.kind;
      if (kind) {
        const spot = cornerAt(sx, sy, typeOf(kind).size);
        const next = move(state, data, id, spot.x, spot.y);
        if (next !== state) {
          save(next);
          mode = { type: 'select' };
          hover = null;
          panel.showHint(null);
        }
      }
      refresh();
      return;
    }
    const w = camera.screenToWorld(sx, sy);
    const m = worldToMap(w.x, w.y);
    // El de más delante si se tocan varios.
    const hit = [...state.buildings].reverse().find((b) => {
      const [bw, bh] = typeOf(b.kind).size;
      return m.x >= b.x && m.x < b.x + bw && m.y >= b.y && m.y < b.y + bh;
    });
    selected = hit?.id ?? null;
    refresh();
  };

  // Un dedo o el ratón: arrastrar mueve la vista; tocar sin moverse, elige o pone.
  const canvas = app.canvas;
  canvas.style.touchAction = 'none';
  let down: { x: number; y: number; id: number; dragging: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (mode.type !== 'select') {
      const kind =
        mode.type === 'build'
          ? mode.kind
          : state.buildings.find((b) => b.id === (mode as { id: number }).id)?.kind;
      if (kind) {
        const spot = cornerAt(e.clientX, e.clientY, typeOf(kind).size);
        if (!hover || spot.x !== hover.x || spot.y !== hover.y) {
          hover = spot;
          draw();
        }
      }
    }
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (!down.dragging && Math.hypot(dx, dy) > DRAG_SLOP) down.dragging = true;
    if (down.dragging) {
      camera.pan(dx, dy);
      down.x = e.clientX;
      down.y = e.clientY;
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return;
    if (!down.dragging) tap(e.clientX, e.clientY);
    down = null;
  });
  canvas.addEventListener('pointercancel', () => {
    down = null;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camera.zoomBy(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY);
    },
    { passive: false },
  );

  app.ticker.add(() => {
    const t = camera.transform();
    world.scale.set(t.scale);
    world.position.set(t.x, t.y);
  });

  refresh();
  host.dataset.village = 'lista';
}
