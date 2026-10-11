import { Application, Assets, Container, type Spritesheet } from 'pixi.js';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import prueba from '../data/maps/prueba.json';
import { TEAMS } from '../data/teams';
import { attachDomInput } from '../input/dom-input';
import { edgePan, GestureRecognizer } from '../input/gestures';
import type { InputAction } from '../input/types';
import { Camera, mapBounds } from '../render/camera';
import { mapToWorld } from '../render/iso';
import { SelectionBox } from '../render/selection-box';
import { hexToRgb, type TerrainLook } from '../render/terrain-geometry';
import { TerrainView } from '../render/terrain-view';
import { UnitsView } from '../render/units-view';
import { visibilityAt } from '../sim/fog';
import { heightAt } from '../sim/terrain';
import { createWorld } from '../sim/world';
import { DebugOverlay } from '../ui/debug-overlay';
import { DemoOrders } from './demo-orders';
import { GameSession } from './session';
import { stressCountFrom, stressSpawns } from './stress';

const BACKGROUND = 0x1b1f2a;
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

/** Arranca una partida en el mapa de prueba y la dibuja en `host`. */
export async function startGame(host: HTMLElement): Promise<GameSession> {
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

  const map = parseMap(prueba);
  const rules = rulesFrom(CATALOG);
  const options = mapToWorldOptions(map, 2026);
  // ?estres=N añade N unidades para medir el rendimiento (docs/IPAD_CHECKLIST.md).
  const stress = stressCountFrom(location.search);
  if (stress > 0) {
    const players = options.players.map((p) => p.id);
    options.units = [
      ...(options.units ?? []),
      ...stressSpawns(options.map, rules, players, stress),
    ];
  }
  const session = new GameSession(createWorld(options, rules), rules);
  const debug = new DebugOverlay(
    byIdOrThrow('debug'),
    stress > 0 || new URLSearchParams(location.search).has('debug'),
  );

  const spriteIds = [...new Set(Object.values(CATALOG.units).map((u) => u.sprite))];
  const sheets: Record<string, Spritesheet> = {};
  for (const id of spriteIds) {
    const sheet = await Assets.load<Spritesheet>(`art/${id}.json`);
    sheet.textureSource.scaleMode = 'nearest';
    sheets[id] = sheet;
  }

  const looks: Record<string, TerrainLook> = Object.fromEntries(
    Object.values(CATALOG.terrains).map((t) => [
      t.char,
      { color: hexToRgb(t.color), water: t.water && !t.land },
    ]),
  );
  const teamColor = Object.fromEntries(TEAMS.map((t) => [t.id, t.color]));

  const world = new Container();
  const terrain = new TerrainView(session.world.map, looks);
  const units = new UnitsView({
    sheets,
    spriteOf: Object.fromEntries(Object.values(CATALOG.units).map((u) => [u.id, u.sprite])),
    colorOf: Object.fromEntries(
      session.world.players.map((p) => [p.id, teamColor[p.team] ?? '#ffffff']),
    ),
  });
  world.addChild(terrain, units);
  const box = new SelectionBox();
  box.hide();
  app.stage.addChild(world, box);

  // Misma escala en píxeles físicos en iPad (x2) y en pantallas normales.
  const dpr = window.devicePixelRatio || 1;
  const camera = new Camera(
    app.screen.width,
    app.screen.height,
    mapBounds(map),
    undefined,
    dpr >= 2 ? 1 : 2,
  );
  const home = session.world.units.filter((u) => u.owner === session.world.players[0]?.id);
  if (home.length > 0) {
    const cx = home.reduce((sum, u) => sum + u.x, 0) / home.length;
    const cy = home.reduce((sum, u) => sum + u.y, 0) / home.length;
    const p = mapToWorld(cx, cy, heightAt(session.world.map, cx, cy));
    camera.centerOn(p.x, p.y);
  }
  app.renderer.on('resize', (width: number, height: number) => camera.resize(width, height));

  const handle = (actions: InputAction[]): void => {
    for (const action of actions) {
      switch (action.type) {
        case 'pan':
          camera.pan(action.dx, action.dy);
          break;
        case 'zoom':
          camera.zoomBy(action.factor, action.x, action.y);
          break;
        case 'box':
          if (action.final) box.hide();
          else box.show(action.x0, action.y0, action.x1, action.y1);
          break;
        case 'boxCancel':
          box.hide();
          break;
        // Seleccionar y dar órdenes llega en la Fase 2.
      }
    }
  };
  const gestures = new GestureRecognizer();
  const input = attachDomInput(app.canvas, (event) => handle(gestures.handle(event)));

  // El jugador que mira es el primero del mapa; la niebla se repinta 5 veces por segundo.
  const viewer = session.world.players[0]?.id ?? 1;
  const levels = new Uint8Array(map.width * map.height);
  let fogTimer = 0;
  const refreshFog = (): void => {
    for (let j = 0; j < map.height; j++) {
      for (let i = 0; i < map.width; i++) {
        levels[j * map.width + i] = visibilityAt(session.world, viewer, i, j);
      }
    }
    terrain.applyFog(levels);
  };

  const demo = new DemoOrders(7, stress > 0 ? 30 : 1500);
  let shownCamera = '';
  app.ticker.add((ticker) => {
    handle(gestures.tick(performance.now()));
    const seconds = ticker.deltaMS / 1000;
    let sx = 0;
    let sy = 0;
    if (input.mouse.inside) {
      const edge = edgePan(input.mouse.x, input.mouse.y, app.screen.width, app.screen.height);
      sx += edge.dx;
      sy += edge.dy;
    }
    for (const key of input.keys) {
      const dir = ARROWS[key];
      if (dir) {
        sx += dir[0];
        sy += dir[1];
      }
    }
    if (sx !== 0 || sy !== 0)
      camera.pan(-sx * SCROLL_SPEED * seconds, -sy * SCROLL_SPEED * seconds);

    const order = demo.update(ticker.deltaMS, session.world, session.rules);
    if (order) session.queue(order);
    const alpha = session.advance(ticker.deltaMS);
    units.sync(session.world, alpha, viewer);
    fogTimer += ticker.deltaMS;
    if (fogTimer >= FOG_REFRESH_MS) {
      fogTimer = 0;
      refreshFog();
    }

    debug.update(ticker.deltaMS, {
      fps: ticker.FPS,
      tickMs: session.tickMs,
      units: session.world.units.length,
      tick: session.world.tick,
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
  });
  units.sync(session.world, 0, viewer);
  refreshFog();

  return session;
}
