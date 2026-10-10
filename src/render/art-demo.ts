import { type Application, Assets, Container, Graphics, type Spritesheet } from 'pixi.js';
import { TEAMS } from '../data/teams';
import { directionFromVector } from './directions';
import { diamondPoints, TILE_WIDTH, tileToWorld } from './iso';
import { LayeredSprite } from './layered-sprite';

const MAP_SIZE = 12;
const GRASS = 0x4a7f3a;
const GRASS_LINE = 0x2f5a2e;

interface Walker {
  sprite: LayeredSprite;
  radius: number;
  speed: number;
  angle: number;
}

/**
 * Escena de la prueba de concepto de arte: suelo isométrico, casas y soldados
 * de tres equipos. Solo dibujo: no hay simulación todavía (Fase 1).
 */
export async function buildArtDemo(app: Application): Promise<void> {
  const [soldier, house] = await Promise.all([
    Assets.load<Spritesheet>('art/soldado.json'),
    Assets.load<Spritesheet>('art/casa.json'),
  ]);
  for (const sheet of [soldier, house]) sheet.textureSource.scaleMode = 'nearest';

  const world = new Container({ sortableChildren: true });
  app.stage.addChild(world);

  const ground = new Graphics();
  for (let i = 0; i < MAP_SIZE; i++) {
    for (let j = 0; j < MAP_SIZE; j++) {
      const { x, y } = tileToWorld(i, j);
      ground.poly(diamondPoints(TILE_WIDTH).map((v, k) => v + (k % 2 === 0 ? x : y))).fill(GRASS);
    }
  }
  for (let k = 0; k <= MAP_SIZE; k++) {
    const a = tileToWorld(k - 0.5, -0.5);
    const b = tileToWorld(k - 0.5, MAP_SIZE - 0.5);
    const c = tileToWorld(-0.5, k - 0.5);
    const d = tileToWorld(MAP_SIZE - 0.5, k - 0.5);
    ground.moveTo(a.x, a.y).lineTo(b.x, b.y).moveTo(c.x, c.y).lineTo(d.x, d.y);
  }
  ground.stroke({ width: 1, color: GRASS_LINE, alpha: 0.35 });
  ground.zIndex = -Infinity;
  world.addChild(ground);

  const teams = TEAMS.slice(0, 3);
  const homes: [number, number][] = [
    [2.5, 2.5],
    [8.5, 3.5],
    [4.5, 8.5],
  ];
  const walkers: Walker[] = [];
  teams.forEach((team, t) => {
    const [hi, hj] = homes[t] ?? [0, 0];
    const home = new LayeredSprite(house, 'casa', team.color);
    home.play('quieto', 'S');
    place(home, hi, hj);
    world.addChild(home);

    const guard = new LayeredSprite(soldier, 'soldado', team.color);
    guard.play('reposo', 'SO');
    place(guard, hi + 1.6, hj + 0.4);
    world.addChild(guard);

    const walker = new LayeredSprite(soldier, 'soldado', team.color);
    world.addChild(walker);
    walkers.push({ sprite: walker, radius: 2 + t * 0.9, speed: 0.5 - t * 0.08, angle: t * 2.1 });
  });

  app.ticker.add((ticker) => {
    for (const w of walkers) {
      const prev = walkerTile(w);
      w.angle += (w.speed * ticker.deltaMS) / 1000;
      const next = walkerTile(w);
      place(w.sprite, next.i, next.j);
      const a = tileToWorld(prev.i, prev.j);
      const b = tileToWorld(next.i, next.j);
      w.sprite.play('andar', directionFromVector(b.x - a.x, b.y - a.y));
    }
  });

  const layout = (): void => {
    const zoom = Math.max(1, Math.floor(Math.min(app.screen.width / 820, app.screen.height / 520)));
    world.scale.set(zoom);
    const center = tileToWorld(MAP_SIZE / 2 - 0.5, MAP_SIZE / 2 - 0.5);
    world.position.set(
      Math.round(app.screen.width / 2 - center.x * zoom),
      Math.round(app.screen.height / 2 - center.y * zoom + 40),
    );
  };
  layout();
  app.renderer.on('resize', layout);
}

function walkerTile(w: Walker): { i: number; j: number } {
  const c = MAP_SIZE / 2 - 0.5;
  return { i: c + Math.cos(w.angle) * w.radius, j: c + Math.sin(w.angle) * w.radius };
}

function place(sprite: Container, i: number, j: number): void {
  const { x, y } = tileToWorld(i, j);
  sprite.position.set(Math.round(x), Math.round(y));
  sprite.zIndex = y;
}
