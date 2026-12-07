import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { type MapState, tileAt } from '../sim/terrain';
import { mapToWorld } from './iso';
import type { TerrainLook } from './terrain-geometry';

/** Viento de las nubes (px de mundo por segundo): hacia la derecha y un poco abajo. */
const WIND = { x: 14, y: 5 };
/** Lo oscura que es la sombra de una nube. */
const CLOUD_ALPHA = 0.15;
/**
 * Casillas de mapa por nube (entre 3 y 8). Pocas y no muy grandes: cada píxel que
 * tapa una sombra se dibuja dos veces, y eso es lo que más cuesta en el iPad.
 */
const TILES_PER_CLOUD = 700;
/** Cada cuánto pasa una bandada (s) y lo deprisa que va (px/s). */
const FLOCK_EVERY: [number, number] = [18, 36];
const BIRD_SPEED = 70;
/** Cada cuánto salta un pez (s), si hay agua profunda a la vista. */
const FISH_EVERY: [number, number] = [2.5, 6];
const BIRD_COLOR = 0x2a2420;
const FISH_COLOR = 0xc8d4dc;
const RIPPLE_COLOR = 0xe8f4ff;

const between = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a);

let soft: Texture | null = null;

/** Una elipse difuminada para las sombras de las nubes (como la de las unidades, más suave). */
function softTexture(): Texture {
  if (soft) return soft;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.75)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  soft = Texture.from(canvas);
  return soft;
}

interface Bird {
  g: Graphics;
  /** Desfase del aleteo (para que no aleteen a la vez). */
  phase: number;
  dx: number;
  dy: number;
}

interface Flock {
  birds: Bird[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Segundos que le quedan cruzando. */
  left: number;
}

interface Jump {
  fish: Graphics;
  rings: Graphics;
  x: number;
  y: number;
  /** Tiempo que lleva y el que dura (s). */
  t: number;
  duration: number;
}

/** Los límites del mapa en px de mundo, con margen. */
interface Bounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * Ambiente que no cambia la partida: sombras de nubes que pasan con el viento,
 * alguna bandada de pájaros y peces que saltan en el agua profunda que se ve.
 * `ground` va encima del terreno y debajo de las unidades (los peces); `sky`,
 * encima de todo (nubes y pájaros). Con `still` (el sistema pide menos
 * movimiento), las nubes se quedan quietas y no hay pájaros ni peces.
 */
export class AmbientView {
  readonly ground = new Container();
  readonly sky = new Container();
  private readonly clouds: Sprite[] = [];
  private flocks: Flock[] = [];
  private jumps: Jump[] = [];
  private readonly water: { x: number; y: number }[] = [];
  private readonly bounds: Bounds;
  private nextFlock: number;
  private nextFish: number;

  constructor(
    map: MapState,
    looks: Readonly<Record<string, TerrainLook>>,
    private readonly still = false,
    texture?: Texture,
  ) {
    const margin = 400;
    this.bounds = {
      x0: -map.height * 48 - margin,
      x1: map.width * 48 + margin,
      y0: -margin,
      y1: (map.width + map.height) * 24 + margin,
    };
    for (let j = 0; j < map.height; j++) {
      for (let i = 0; i < map.width; i++) {
        const look = looks[tileAt(map, i, j)];
        // En el agua hirviendo y en la lava no saltan peces.
        if (look?.water && !look.hot) this.water.push({ x: i + 0.5, y: j + 0.5 });
      }
    }
    const count = Math.max(3, Math.min(8, Math.round((map.width * map.height) / TILES_PER_CLOUD)));
    const tex = texture ?? softTexture();
    for (let k = 0; k < count; k++) {
      const cloud = new Sprite(tex);
      cloud.anchor.set(0.5);
      const rx = 200 + Math.random() * 180;
      cloud.width = rx * 2;
      cloud.height = rx * (0.55 + Math.random() * 0.25);
      cloud.alpha = CLOUD_ALPHA * (0.8 + Math.random() * 0.4);
      cloud.position.set(
        this.bounds.x0 + Math.random() * (this.bounds.x1 - this.bounds.x0),
        this.bounds.y0 + Math.random() * (this.bounds.y1 - this.bounds.y0),
      );
      this.clouds.push(cloud);
      this.sky.addChild(cloud);
    }
    this.nextFlock = between([4, 12]);
    this.nextFish = between(FISH_EVERY);
  }

  /** Lo que se ve ahora: nubes, bandadas y saltos en marcha. */
  get busy(): { clouds: number; flocks: number; jumps: number } {
    return { clouds: this.clouds.length, flocks: this.flocks.length, jumps: this.jumps.length };
  }

  /** Avanza `deltaMs`. `visible` dice si el jugador ve ahora ese punto del mapa (casillas). */
  update(deltaMs: number, visible: (x: number, y: number) => boolean): void {
    if (this.still) return;
    const dt = deltaMs / 1000;
    const { x0, x1, y0, y1 } = this.bounds;
    for (const cloud of this.clouds) {
      cloud.x += WIND.x * dt;
      cloud.y += WIND.y * dt;
      // Al salir por un lado, vuelve a entrar por el de enfrente.
      if (cloud.x > x1) cloud.x = x0;
      if (cloud.y > y1) cloud.y = y0;
    }
    this.updateFlocks(dt);
    this.updateFish(dt, visible);
  }

  private updateFlocks(dt: number): void {
    this.nextFlock -= dt;
    if (this.nextFlock <= 0) {
      this.flocks.push(this.newFlock());
      this.nextFlock = between(FLOCK_EVERY);
    }
    for (const flock of this.flocks) {
      flock.left -= dt;
      flock.x += flock.vx * dt;
      flock.y += flock.vy * dt;
      for (const bird of flock.birds) {
        bird.phase += dt * 9;
        bird.g.position.set(flock.x + bird.dx, flock.y + bird.dy);
        // Aletea: las alas suben y bajan.
        bird.g.scale.y = 0.4 + 0.6 * Math.abs(Math.sin(bird.phase));
      }
    }
    this.flocks = this.flocks.filter((flock) => {
      if (flock.left > 0) return true;
      for (const bird of flock.birds) bird.g.destroy();
      return false;
    });
  }

  /** Una bandada que cruza el mapa de un lado al otro, en una dirección al azar. */
  private newFlock(): Flock {
    const { x0, x1, y0, y1 } = this.bounds;
    const angle = Math.random() * Math.PI * 2;
    const vx = Math.cos(angle) * BIRD_SPEED;
    const vy = Math.sin(angle) * BIRD_SPEED * 0.6;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const reach = Math.max(x1 - x0, y1 - y0) / 2;
    const birds: Bird[] = [];
    const n = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const g = new Graphics()
        .moveTo(-5, -2)
        .lineTo(0, 1)
        .lineTo(5, -2)
        .stroke({ width: 1.6, color: BIRD_COLOR, cap: 'round', join: 'round' });
      this.sky.addChild(g);
      // En cuña, detrás de la primera.
      const side = k === 0 ? 0 : (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2);
      birds.push({
        g,
        phase: Math.random() * 6,
        dx: side * 12 - Math.abs(side) * vx * 0.12,
        dy: Math.abs(side) * -vy * 0.12 + side * 4,
      });
    }
    return {
      birds,
      x: cx - Math.cos(angle) * reach,
      y: cy - Math.sin(angle) * reach * 0.6,
      vx,
      vy,
      left: (2 * reach) / BIRD_SPEED,
    };
  }

  private updateFish(dt: number, visible: (x: number, y: number) => boolean): void {
    this.nextFish -= dt;
    if (this.nextFish <= 0 && this.water.length > 0) {
      this.nextFish = between(FISH_EVERY);
      const spot = this.water[Math.floor(Math.random() * this.water.length)]!;
      if (visible(spot.x, spot.y)) {
        const p = mapToWorld(spot.x + Math.random() - 0.5, spot.y + Math.random() - 0.5);
        const fish = new Graphics().ellipse(0, 0, 4, 1.6).fill(FISH_COLOR);
        const rings = new Graphics();
        this.ground.addChild(rings, fish);
        this.jumps.push({ fish, rings, x: p.x, y: p.y, t: 0, duration: 0.7 });
      }
    }
    for (const jump of this.jumps) {
      jump.t += dt;
      const k = Math.min(1, jump.t / jump.duration);
      // Salta en arco 14 px hacia un lado y vuelve a caer.
      jump.fish.position.set(jump.x - 7 + 14 * k, jump.y - 16 * 4 * k * (1 - k));
      jump.fish.rotation = (k - 0.5) * 1.6;
      jump.fish.visible = k < 1;
      // Ondas donde sale y donde cae, que se abren y se apagan.
      jump.rings.clear();
      const ripple = (x: number, age: number) => {
        if (age < 0 || age > 0.9) return;
        const r = 3 + age * 14;
        jump.rings.ellipse(x, jump.y, r, r / 2).stroke({
          width: 1,
          color: RIPPLE_COLOR,
          alpha: 0.7 * (1 - age / 0.9),
        });
      };
      ripple(jump.x - 7, jump.t);
      ripple(jump.x + 7, jump.t - jump.duration);
    }
    this.jumps = this.jumps.filter((jump) => {
      if (jump.t < jump.duration + 0.9) return true;
      jump.fish.destroy();
      jump.rings.destroy();
      return false;
    });
  }
}
