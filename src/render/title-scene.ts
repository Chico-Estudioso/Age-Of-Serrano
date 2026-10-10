import { Application } from 'pixi.js';
import { buildArtDemo } from './art-demo';

const BACKGROUND = 0x1b1f2a;

/** Pantalla de título provisional: muestra la prueba de concepto de arte. */
export async function startTitleScene(host: HTMLElement): Promise<Application> {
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
  await buildArtDemo(app);
  return app;
}
