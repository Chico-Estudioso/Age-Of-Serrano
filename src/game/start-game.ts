import { Application, Assets, Container, type Spritesheet } from 'pixi.js';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import prueba from '../data/maps/prueba.json';
import { TEAMS } from '../data/teams';
import { mapToWorld } from '../render/iso';
import { hexToRgb, type TerrainLook } from '../render/terrain-geometry';
import { TerrainView } from '../render/terrain-view';
import { UnitsView } from '../render/units-view';
import { createWorld } from '../sim/world';
import { DemoOrders } from './demo-orders';
import { GameSession } from './session';

const BACKGROUND = 0x1b1f2a;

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
  const session = new GameSession(createWorld(mapToWorldOptions(map, 2026), rules), rules);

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
  app.stage.addChild(world);

  // Cámara provisional: centrada en el mapa (la cámara de verdad llega con la capa de entrada).
  const layout = (): void => {
    const center = mapToWorld(map.width / 2, map.height / 2, 1);
    world.position.set(
      Math.round(app.screen.width / 2 - center.x),
      Math.round(app.screen.height / 2 - center.y),
    );
  };
  layout();
  app.renderer.on('resize', layout);

  const demo = new DemoOrders(7);
  app.ticker.add((ticker) => {
    const order = demo.update(ticker.deltaMS, session.world, session.rules);
    if (order) session.queue(order);
    const alpha = session.advance(ticker.deltaMS);
    units.sync(session.world, alpha);
  });
  units.sync(session.world, 0);

  return session;
}
