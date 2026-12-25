import { Container, Sprite, Texture } from 'pixi.js';
import { buildingMaxHp } from '../sim/combat';
import type { Rules } from '../sim/rules';
import { buildingFootprint, footprintCenter, nodeFootprint } from '../sim/structures';
import type { World } from '../sim/world';
import { mapToWorld } from './iso';

/** Partículas como mucho a la vez: lo que se pase no sale (el iPad manda). */
export const MAX_PARTICLES = 500;
/** Altura del golpe sobre los pies de una unidad (px de mundo). */
const HIT_LIFT = 22;
/** Altura de una explosión sobre el suelo, por cada punto de tamaño (px de mundo). */
const EXPLOSION_LIFT = 10;
/** Desde qué daño un edificio echa humo, y desde cuál además arde. */
const SMOKE_FROM = 0.33;
const FIRE_FROM = 0.66;
/** Cada cuánto echa humo o fuego un edificio dañado, por casilla de lado (ms). */
const BURN_EVERY = 260;
/** Cada cuánto levanta polvo una obra en marcha (ms). */
const DUST_EVERY = 320;
/** Cuánto arde un árbol quemado (ms) y cada cuánto echa llamas. */
const TREE_FIRE_MS: readonly [number, number] = [3500, 6500];
const TREE_FLAME_EVERY = 240;
/**
 * Un árbol que se acaba con alguien así de cerca (casillas) lo han talado; si
 * no hay nadie, lo ha quemado un trigger ("Quemar el bosque").
 */
const CHOPPER_REACH = 1.8;
/**
 * Si arden más árboles que estos a la vez (un bosque entero), arden por zonas
 * de `FIRE_CELL` x `FIRE_CELL` casillas: una llamarada más ancha por zona. Así
 * las partículas llegan a todo el bosque y no solo a los primeros árboles.
 */
const MANY_TREES = 40;
const FIRE_CELL = 3;
/** Cada cuánto echa llamas el fuego del suelo (ms). */
const GROUND_FLAME_EVERY = 150;
/** Lo ancho que se ve en pantalla cada casilla de radio de un fuego del suelo (px de mundo). */
const GROUND_FIRE_SPREAD = 30;

interface Particle {
  /** La capa en la que está (la de su forma de mezclar). */
  layer: Container;
  sprite: Sprite;
  vx: number;
  vy: number;
  /** Lo que tira hacia abajo (px/s²); negativo, sube (el humo). */
  gravity: number;
  /** Lo que crece por segundo (en escala). */
  grow: number;
  life: number;
  maxLife: number;
  alpha: number;
}

/** Las dos texturas de las partículas: un círculo difuminado y un cuadradito. */
export interface EffectTextures {
  soft: Texture;
  chip: Texture;
}

/** Un tipo de partícula: su color, cuánto dura y cómo se mueve. */
interface Kind {
  texture: keyof EffectTextures;
  tint: number;
  life: [number, number];
  speed: [number, number];
  /** Hacia dónde salen: ángulo (radianes, 0 a la derecha) y abertura. */
  angle: number;
  spread: number;
  gravity: number;
  scale: [number, number];
  grow: number;
  alpha: number;
  add?: boolean;
}

let soft: Texture | null = null;
let chip: Texture | null = null;

/** Un círculo difuminado: humo, polvo y fuego. */
function softTexture(): Texture {
  if (soft) return soft;
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  soft = Texture.from(canvas);
  return soft;
}

/** Un cuadradito: chispas y escombros (pixel art). */
function chipTexture(): Texture {
  if (chip) return chip;
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 4;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 4, 4);
  chip = Texture.from(canvas);
  return chip;
}

const UP = -Math.PI / 2;

const KINDS = {
  spark: {
    texture: 'chip',
    tint: 0xffe08a,
    life: [220, 380],
    speed: [60, 140],
    angle: UP,
    spread: Math.PI,
    gravity: 260,
    scale: [1, 1.6],
    grow: 0,
    alpha: 1,
    add: true,
  },
  blood: {
    texture: 'chip',
    tint: 0x9a1c1c,
    life: [260, 420],
    speed: [30, 80],
    angle: UP,
    spread: Math.PI * 0.8,
    gravity: 320,
    scale: [0.8, 1.2],
    grow: 0,
    alpha: 0.9,
  },
  smoke: {
    texture: 'soft',
    tint: 0x4a4440,
    life: [1400, 2200],
    speed: [8, 18],
    angle: UP,
    spread: 0.6,
    gravity: -6,
    scale: [0.7, 1],
    grow: 0.8,
    alpha: 0.42,
  },
  fire: {
    texture: 'soft',
    tint: 0xff8a2a,
    life: [380, 620],
    speed: [14, 30],
    angle: UP,
    spread: 0.5,
    gravity: -30,
    scale: [0.6, 0.9],
    grow: -0.25,
    alpha: 0.85,
    add: true,
  },
  /** Un árbol que arde: llamas más grandes y más altas que las de un edificio. */
  blaze: {
    texture: 'soft',
    tint: 0xff6a1a,
    life: [520, 900],
    speed: [22, 44],
    angle: UP,
    spread: 0.45,
    gravity: -40,
    scale: [1, 1.5],
    grow: -0.45,
    alpha: 0.9,
    add: true,
  },
  /** El fogonazo de una explosión: amarillo, grande y muy corto. */
  flash: {
    texture: 'soft',
    tint: 0xffc860,
    life: [90, 160],
    speed: [0, 10],
    angle: UP,
    spread: Math.PI * 2,
    gravity: 0,
    scale: [1.4, 1.8],
    grow: 2,
    alpha: 0.9,
    add: true,
  },
  /** La bola de fuego de una explosión: sale hacia todos lados y sube. */
  blast: {
    texture: 'soft',
    tint: 0xff6a1a,
    life: [500, 900],
    speed: [30, 90],
    angle: UP,
    spread: Math.PI * 2,
    gravity: -50,
    scale: [1.1, 1.7],
    grow: 0.5,
    alpha: 0.9,
    add: true,
  },
  /** El humo de una explosión: oscuro, se abre hacia arriba y tarda en irse. */
  plume: {
    texture: 'soft',
    tint: 0x3a3430,
    life: [1600, 2600],
    speed: [18, 46],
    angle: UP,
    spread: Math.PI * 0.9,
    gravity: -8,
    scale: [0.8, 1.2],
    grow: 0.9,
    alpha: 0.5,
  },
  dust: {
    texture: 'soft',
    tint: 0xb59a74,
    life: [600, 950],
    speed: [10, 26],
    angle: UP,
    spread: Math.PI * 0.9,
    gravity: 0,
    scale: [0.6, 0.9],
    grow: 0.9,
    alpha: 0.45,
  },
  debris: {
    texture: 'chip',
    tint: 0x6b5a48,
    life: [450, 800],
    speed: [60, 140],
    angle: UP,
    spread: Math.PI * 0.7,
    gravity: 380,
    scale: [1.2, 2.2],
    grow: 0,
    alpha: 1,
  },
} satisfies Record<string, Kind>;

export type EffectKind = keyof typeof KINDS;

const between = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a);

/**
 * Un árbol (o una zona del bosque) que arde: dónde (px de mundo), cuánto le
 * queda, cuándo echa la próxima llama y lo ancha que es (1, un árbol).
 */
interface TreeFire {
  x: number;
  y: number;
  left: number;
  next: number;
  size: number;
}

/** Lo que hacía falta recordar de cada edificio para ver qué ha cambiado. */
interface Seen {
  damage: number;
  work: number;
  x: number;
  y: number;
  size: number;
  /** Ms que faltan para su próxima bocanada de humo, fuego o polvo. */
  burn: number;
  dust: number;
}

/**
 * Efectos de combate y de obra, solo para que se vea (la simulación no sabe de
 * ellos): chispas y salpicaduras al golpear, humo y fuego en los edificios
 * dañados, polvo en las obras en marcha y escombros al caer un edificio. Mira lo
 * que ha cambiado en la partida desde el dibujo anterior. Las partículas se
 * reutilizan y nunca pasan de `MAX_PARTICLES`.
 */
export class EffectsView extends Container {
  private readonly live: Particle[] = [];
  private readonly spare: Sprite[] = [];
  private readonly unitDamage = new Map<number, number>();
  private readonly buildings = new Map<number, Seen>();
  /** Los árboles del mapa (centro, en casillas), mirados cuando cambian los obstáculos. */
  private readonly trees = new Map<number, { x: number; y: number }>();
  private treesRevision = -1;
  private readonly fires: TreeFire[] = [];
  /** Por qué fuego se sigue echando llamas (por turnos: todos se reparten las partículas). */
  private fireTurn = 0;
  /** Ms que faltan para la próxima llamarada de los fuegos del suelo. */
  private groundNext = 0;
  private textures: EffectTextures | null;
  /**
   * Una capa por forma de mezclar: las normales (humo, polvo, escombros) y,
   * encima, las que suman luz (chispas, fuego). Mezcladas en una sola, cada
   * cambio de una a otra rompe el lote y la tarjeta gráfica dibuja de una en una.
   */
  private readonly normal = new Container();
  private readonly glow = new Container();

  /** Sin `textures`, las hace en un canvas la primera vez que hacen falta. */
  constructor(textures?: EffectTextures) {
    super();
    this.textures = textures ?? null;
    this.glow.blendMode = 'add';
    this.addChild(this.normal, this.glow);
  }

  /** Árboles que están ardiendo ahora (para los tests). */
  get burning(): number {
    return this.fires.length;
  }

  /** Partículas que se están viendo ahora (para los tests y el modo de depuración). */
  get count(): number {
    return this.live.length;
  }

  /** Echa `n` partículas de un tipo en (x, y), en px de mundo; `grow` las hace más grandes. */
  burst(kind: EffectKind, x: number, y: number, n: number, spreadX = 0, grow = 1): void {
    const k: Kind = KINDS[kind];
    for (let i = 0; i < n && this.live.length < MAX_PARTICLES; i++) {
      const sprite = this.spare.pop() ?? new Sprite();
      this.textures ??= { soft: softTexture(), chip: chipTexture() };
      sprite.texture = this.textures[k.texture];
      sprite.anchor.set(0.5);
      sprite.tint = k.tint;

      const scale = between(k.scale) * grow;
      sprite.scale.set(scale);
      sprite.position.set(x + (Math.random() - 0.5) * 2 * spreadX, y);
      sprite.alpha = k.alpha;
      sprite.visible = true;
      const angle = k.angle + (Math.random() - 0.5) * k.spread;
      const speed = between(k.speed);
      const life = between(k.life);
      this.live.push({
        layer: k.add ? this.glow : this.normal,
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: k.gravity,
        grow: k.grow,
        life,
        maxLife: life,
        alpha: k.alpha,
      });
      (k.add ? this.glow : this.normal).addChild(sprite);
    }
  }

  /**
   * Una explosión en (x, y), en px de mundo, de tamaño `size` (1, la de un
   * barco): un fogonazo, la bola de fuego que sube, chispas, escombros y el humo
   * que se queda. Para las cinemáticas.
   */
  explode(x: number, y: number, size = 1): void {
    const n = (base: number) => Math.max(1, Math.round(base * size));
    const top = y - EXPLOSION_LIFT * size;
    this.burst('flash', x, top, n(2), 4 * size, size);
    this.burst('blast', x, top, n(24), 10 * size, size);
    this.burst('spark', x, top, n(20), 6 * size);
    // Los escombros, como mucho la mitad más grandes: si no, parecen ladrillos.
    this.burst('debris', x, top, n(12), 6 * size, Math.min(size, 1.5));
    this.burst('plume', x, top, n(14), 14 * size, size);
  }

  /**
   * Mira la partida: quién ha recibido un golpe, qué edificios están dañados o en
   * obra y cuáles han caído. `visible` dice si el jugador ve ese punto del mapa.
   */
  watch(
    world: World,
    rules: Rules,
    deltaMs: number,
    heightAt: (x: number, y: number) => number,
    visible: (x: number, y: number) => boolean,
  ): void {
    const units = new Set<number>();
    for (const unit of world.units) {
      units.add(unit.id);
      // Lo que se lleva el escudo también es un golpe.
      const taken = unit.damage + unit.shieldLost;
      const before = this.unitDamage.get(unit.id);
      this.unitDamage.set(unit.id, taken);
      if (before === undefined || taken <= before || !visible(unit.x, unit.y)) continue;
      const p = mapToWorld(unit.x, unit.y, heightAt(unit.x, unit.y));
      const animal = Boolean(rules.units[unit.kind]?.animal);
      this.burst('spark', p.x, p.y - HIT_LIFT, animal ? 2 : 5);
      this.burst('blood', p.x, p.y - HIT_LIFT, animal ? 4 : 2);
    }
    for (const id of this.unitDamage.keys()) if (!units.has(id)) this.unitDamage.delete(id);

    const alive = new Set<number>();
    for (const b of world.buildings) {
      alive.add(b.id);
      const f = buildingFootprint(rules, b);
      const c = footprintCenter(f);
      const p = mapToWorld(c.x, c.y, heightAt(c.x, c.y));
      let seen = this.buildings.get(b.id);
      if (!seen) {
        seen = { damage: b.damage, work: b.work, x: p.x, y: p.y, size: f.w, burn: 0, dust: 0 };
        this.buildings.set(b.id, seen);
      }
      const shown = visible(c.x, c.y);
      // Un golpe a un edificio: astillas.
      if (b.damage > seen.damage && shown) this.burst('debris', p.x, p.y - 18 * f.w, 2, 8 * f.w);
      // La obra avanza: polvo a sus pies, de vez en cuando.
      seen.dust -= deltaMs;
      if (!b.built && b.work > seen.work && seen.dust <= 0 && shown) {
        this.burst('dust', p.x, p.y, 2, 14 * f.w);
        seen.dust = DUST_EVERY;
      }
      // Dañado: humo y, si lo está mucho, fuego, más cuanto más grande es.
      const max = buildingMaxHp(rules, b, world);
      const hurt = max > 0 && b.built ? b.damage / max : 0;
      seen.burn -= deltaMs;
      if (hurt >= SMOKE_FROM && seen.burn <= 0 && shown) {
        const top = p.y - 26 * f.w;
        this.burst('smoke', p.x, top, 1, 10 * f.w);
        if (hurt >= FIRE_FROM) this.burst('fire', p.x, top + 6, 2, 10 * f.w);
        seen.burn = BURN_EVERY / f.w;
      }
      seen.damage = b.damage;
      seen.work = b.work;
      seen.x = p.x;
      seen.y = p.y;
      seen.size = f.w;
    }
    // Lo que ya no está: si estaba dañado, ha caído; escombros y una nube de polvo.
    for (const [id, seen] of this.buildings) {
      if (alive.has(id)) continue;
      if (seen.damage > 0) {
        this.burst('debris', seen.x, seen.y - 10 * seen.size, 6 * seen.size, 12 * seen.size);
        this.burst('dust', seen.x, seen.y, 4 * seen.size, 16 * seen.size);
      }
      this.buildings.delete(id);
    }
    this.watchTrees(world, rules, deltaMs, heightAt, visible);
    this.watchGround(world, deltaMs, heightAt, visible);
    this.step(deltaMs);
  }

  /** El fuego que han dejado en el suelo: llamas bajas por todo él mientras arde. */
  private watchGround(
    world: World,
    deltaMs: number,
    heightAt: (x: number, y: number) => number,
    visible: (x: number, y: number) => boolean,
  ): void {
    this.groundNext -= deltaMs;
    if (this.groundNext > 0) return;
    this.groundNext = GROUND_FLAME_EVERY;
    for (const fire of world.fires) {
      if (!visible(fire.x, fire.y)) continue;
      const p = mapToWorld(fire.x, fire.y, heightAt(fire.x, fire.y));
      const wide = fire.radius * GROUND_FIRE_SPREAD;
      this.burst('fire', p.x, p.y - 4, 2, wide);
      // Atrás y delante, más estrecho: así se ve redondo y no como una raya.
      this.burst('fire', p.x, p.y - 4 - wide / 3, 1, wide * 0.6);
      this.burst('fire', p.x, p.y - 4 + wide / 3, 1, wide * 0.6);
    }
  }

  /**
   * Los árboles que desaparecen sin nadie talándolos al lado (los quema un
   * trigger) arden unos segundos. Solo se miran cuando cambian los obstáculos.
   */
  private watchTrees(
    world: World,
    rules: Rules,
    deltaMs: number,
    heightAt: (x: number, y: number) => number,
    visible: (x: number, y: number) => boolean,
  ): void {
    if (world.obstacleRevision !== this.treesRevision) {
      this.treesRevision = world.obstacleRevision;
      const now = new Set<number>();
      for (const node of world.nodes) {
        if (rules.nodes?.[node.kind]?.resource !== 'madera') continue;
        now.add(node.id);
        if (!this.trees.has(node.id)) {
          this.trees.set(node.id, footprintCenter(nodeFootprint(rules, node)));
        }
      }
      const burnt: { x: number; y: number }[] = [];
      for (const [id, c] of this.trees) {
        if (now.has(id)) continue;
        this.trees.delete(id);
        const chopped = world.units.some(
          (u) => Math.abs(u.x - c.x) < CHOPPER_REACH && Math.abs(u.y - c.y) < CHOPPER_REACH,
        );
        if (!chopped && visible(c.x, c.y)) burnt.push(c);
      }
      for (const { x, y, n } of fireSpots(burnt)) {
        const p = mapToWorld(x, y, heightAt(x, y));
        this.fires.push({
          x: p.x,
          y: p.y,
          left: between(TREE_FIRE_MS),
          next: Math.random() * TREE_FLAME_EVERY,
          size: Math.min(FIRE_CELL, Math.sqrt(n)),
        });
      }
    }
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const fire = this.fires[i]!;
      fire.left -= deltaMs;
      fire.next -= deltaMs;
      if (fire.left <= 0) this.fires.splice(i, 1);
    }
    // Por turnos: si se acaban las partículas, el próximo dibujo sigue por el que se quedó sin llamas.
    const n = this.fires.length;
    const start = n > 0 ? this.fireTurn % n : 0;
    for (let k = 0; k < n; k++) {
      if (this.live.length >= MAX_PARTICLES) {
        this.fireTurn = start + k;
        break;
      }
      const fire = this.fires[(start + k) % n]!;
      if (fire.next > 0) continue;
      // Una zona del bosque: llamas más anchas y más grandes (con las mismas partículas).
      const s = fire.size;
      const big = 1 + (s - 1) * 0.45;
      this.burst('blaze', fire.x, fire.y - 10, s > 1 ? 3 : 2, 7 * s, big);
      this.burst('fire', fire.x, fire.y - 26 * big, 1, 5 * s, big);
      if (Math.random() < 0.5) this.burst('smoke', fire.x, fire.y - 34 * big, 1, 6 * s, big);
      fire.next = TREE_FLAME_EVERY;
    }
  }

  /** Mueve y apaga las partículas; las que acaban vuelven a la reserva. */
  step(deltaMs: number): void {
    const dt = deltaMs / 1000;
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i]!;
      p.life -= deltaMs;
      if (p.life <= 0) {
        p.sprite.visible = false;
        p.layer.removeChild(p.sprite);
        this.spare.push(p.sprite);
        this.live.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      const s = Math.max(0.05, p.sprite.scale.x + p.grow * dt);
      p.sprite.scale.set(s);
      p.sprite.alpha = p.alpha * Math.min(1, (p.life / p.maxLife) * 1.5);
    }
  }
}

/**
 * Dónde arde lo quemado: un fuego por árbol o, si son muchos a la vez, uno por
 * zona de `FIRE_CELL` casillas (en el centro de sus árboles, con cuántos son).
 */
export function fireSpots(
  trees: readonly { x: number; y: number }[],
): { x: number; y: number; n: number }[] {
  if (trees.length <= MANY_TREES) return trees.map((t) => ({ x: t.x, y: t.y, n: 1 }));
  const cells = new Map<string, { x: number; y: number; n: number }>();
  for (const t of trees) {
    const key = `${Math.floor(t.x / FIRE_CELL)},${Math.floor(t.y / FIRE_CELL)}`;
    const cell = cells.get(key);
    if (cell) {
      cell.x += t.x;
      cell.y += t.y;
      cell.n++;
    } else cells.set(key, { x: t.x, y: t.y, n: 1 });
  }
  return [...cells.values()].map((c) => ({ x: c.x / c.n, y: c.y / c.n, n: c.n }));
}
