import { Application, Graphics } from 'pixi.js';
import { diamondPoints, TILE_WIDTH } from './iso';

const BACKGROUND = 0x1b1f2a;
const GRASS = 0x6fae4f;
const GRASS_EDGE = 0xf1e6c4;
const SCALE = 4;

/** Pantalla de título provisional: un rombo isométrico para comprobar la cadena de render. */
export async function startTitleScene(host: HTMLElement): Promise<Application> {
  const app = new Application();
  await app.init({
    resizeTo: window,
    background: BACKGROUND,
    antialias: false,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    preference: 'webgl',
  });
  host.appendChild(app.canvas);

  const tile = new Graphics()
    .poly(diamondPoints(TILE_WIDTH * SCALE))
    .fill(GRASS)
    .stroke({ width: 3, color: GRASS_EDGE });
  app.stage.addChild(tile);

  const center = (): void => {
    tile.position.set(app.screen.width / 2, app.screen.height / 2);
  };
  center();
  app.renderer.on('resize', center);

  return app;
}
