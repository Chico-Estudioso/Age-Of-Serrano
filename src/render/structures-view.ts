import { Container, Graphics, type Sprite, type Spritesheet } from 'pixi.js';
import { buildingMaxHp } from '../sim/combat';
import { workNeeded } from '../sim/construction';
import { EXPLORED, HIDDEN, VISIBLE, visibilityAt } from '../sim/fog';
import type { Rules } from '../sim/rules';
import {
  buildingFootprint,
  type Footprint,
  footprintCenter,
  nodeFootprint,
} from '../sim/structures';
import { heightAt } from '../sim/terrain';
import type { World } from '../sim/world';
import { HealthBar } from './health-bar';
import { depthOf, mapToWorld, TILE_WIDTH } from './iso';
import { atlasMeta, LayeredSprite } from './layered-sprite';
import { selectionPulse, WARM_TINT } from './light';
import { makeShadow, placeShadow, SHADOW_ALPHA } from './shadows';
import { FOG_BRIGHTNESS } from './terrain-geometry';

export interface StructureLooks {
  /** Atlas por id de sprite. */
  sheets: Readonly<Record<string, Spritesheet>>;
  /** Id de sprite por tipo de edificio o nodo. */
  spriteOf: Readonly<Record<string, string>>;
  /** Color de equipo (#rrggbb) por jugador. */
  colorOf: Readonly<Record<number, string>>;
  /** Tipos que no echan sombra: lo que es plano o está bajo el agua (la granja, los peces…). */
  flat?: ReadonlySet<string>;
}

const RING_COLOR = 0xf1e6c4;
/** Tierra removida bajo unos cimientos. */
const SITE_COLOR = 0x7a5a3a;
/** Lo que tarda en desvanecerse un edificio destruido o un nodo agotado, en ms. */
const FADE_MS = 600;
/** Lo explorado que no se ve ahora, oscurecido como el terreno. */
const FOGGED = Math.round(FOG_BRIGHTNESS[EXPLORED] * 255) * 0x010101;
/** Radio de la sombra respecto a la mitad del ancho de sus casillas: un edificio y un recurso. */
const SHADOW_SIZE = { building: 1.05, node: 0.8 };
/** Lo lejos que cae la sombra de un edificio (es alto) respecto a la de un recurso. */
const BUILDING_REACH = 2.2;

interface Tracked {
  node: Container;
  /** Su sombra, en la capa de las sombras (debajo de todo); null si no echa o no hay esa capa. */
  shadow: Sprite | null;
  ring: Graphics;
  sprite: LayeredSprite;
  bar: HealthBar;
  /** Mientras son cimientos: el edificio en transparente y lo construido que va subiendo. */
  site: Site | null;
}

interface Site {
  ground: Graphics;
  faded: LayeredSprite;
  mask: Graphics;
  /** Lo que se ve del sprite respecto a sus pies (px). */
  bounds: { x: number; y: number; w: number; h: number };
  progress: number;
}

/**
 * Dibuja edificios y nodos de recursos en la misma capa ordenada que las
 * unidades (`layer`), para que se tapen bien entre ellos. Con `shadows`, cada
 * uno echa su sombra en esa capa, debajo de todo.
 */
export class StructuresView {
  private readonly tracked = new Map<number, Tracked>();
  /** Tiempo que lleva dibujando (ms): para el brillo de lo elegido. */
  private clock = 0;
  /** Lo que ya no está, desvaneciéndose (con su sombra): lo que le queda (ms). */
  private readonly fading = new Map<Pick<Tracked, 'node' | 'shadow'>, number>();

  constructor(
    private readonly looks: StructureLooks,
    private readonly layer: Container,
    private readonly shadows?: Container,
  ) {}

  /**
   * `viewer`: jugador que mira. Sus edificios se ven siempre; lo demás, si ha
   * explorado alguna de sus casillas (oscurecido si ahora no lo ve).
   * `selected`: lo que lleva el rombo de selección.
   * `deltaMs`: tiempo desde el último dibujo (para desvanecer lo destruido).
   */
  sync(
    world: World,
    rules: Rules,
    viewer?: number,
    selected?: { has(id: number): boolean },
    deltaMs = 0,
  ): void {
    this.clock += deltaMs;
    const pulse = selectionPulse(this.clock);
    for (const [gone, left] of this.fading) {
      const next = left - deltaMs;
      if (next <= 0) {
        gone.node.destroy({ children: true });
        gone.shadow?.destroy();
        this.fading.delete(gone);
      } else {
        gone.node.alpha = next / FADE_MS;
        if (gone.shadow) gone.shadow.alpha = (SHADOW_ALPHA * next) / FADE_MS;
        this.fading.set(gone, next);
      }
    }
    const alive = new Set<number>();
    const walkable = new Set(
      Object.values(rules.buildings ?? {})
        .filter((b) => b.blocking === false)
        .map((b) => b.id),
    );
    /**
     * `progress`: de 0 a 1 mientras son cimientos; undefined si está acabado o es un nodo.
     * `life`: vida que le queda (0 a 1) a un edificio que se puede atacar; undefined si no.
     */
    const show = (
      id: number,
      kind: string,
      owner: number,
      f: Footprint,
      progress?: number,
      life?: number,
    ): void => {
      alive.add(id);
      let entry = this.tracked.get(id);
      if (!entry) {
        const created = this.create(kind, owner, f, rules.buildings?.[kind] !== undefined);
        if (!created) return;
        entry = created;
        this.tracked.set(id, entry);
        const center = footprintCenter(f);
        const p = mapToWorld(center.x, center.y, heightAt(world.map, center.x, center.y));
        entry.node.position.set(Math.round(p.x), Math.round(p.y));
        // Lo que se pisa (la granja) va por debajo de quien está encima: profundidad de su esquina de arriba.
        entry.node.zIndex = walkable.has(kind) ? depthOf(f.x, f.y) : depthOf(center.x, center.y);
        this.layer.addChild(entry.node);
        if (entry.shadow) {
          placeShadow(entry.shadow, p.x, p.y, rules.buildings?.[kind] ? BUILDING_REACH : 1);
          this.shadows?.addChild(entry.shadow);
        }
      }
      const seen =
        viewer === undefined || owner === viewer ? VISIBLE : bestVisibility(world, viewer, f);
      entry.node.visible = seen !== HIDDEN;
      entry.node.tint = seen === EXPLORED ? FOGGED : WARM_TINT;
      if (entry.shadow) {
        entry.shadow.visible = entry.node.visible;
        // Unos cimientos echan más sombra según suben.
        entry.shadow.alpha = SHADOW_ALPHA * Math.min(1, progress ?? 1);
      }
      entry.ring.visible = selected?.has(id) ?? false;
      if (entry.ring.visible) entry.ring.alpha = pulse;
      entry.bar.update(
        life ?? 1,
        life !== undefined && seen !== HIDDEN && (life < 1 || entry.ring.visible),
      );
      this.updateSite(entry, kind, owner, f, progress);
    };
    for (const b of world.buildings) {
      const progress = b.built ? undefined : b.work / workNeeded(rules, b.kind);
      const hp = buildingMaxHp(rules, b, world);
      const life = hp > 0 ? 1 - b.damage / hp : undefined;
      show(b.id, b.kind, b.owner, buildingFootprint(rules, b), progress, life);
    }
    for (const n of world.nodes) show(n.id, n.kind, 0, nodeFootprint(rules, n));

    for (const [id, entry] of this.tracked) {
      if (alive.has(id)) continue;
      // Destruido o agotado: se desvanece, sin rombo ni barra.
      entry.ring.visible = false;
      entry.bar.visible = false;
      this.fading.set(entry, FADE_MS);
      this.tracked.delete(id);
    }
  }

  /** `building`: es un edificio (echa más sombra, y más lejos, que un recurso). */
  private create(kind: string, owner: number, f: Footprint, building: boolean): Tracked | null {
    const spriteId = this.looks.spriteOf[kind] ?? kind;
    const sheet = this.looks.sheets[spriteId];
    if (!sheet) return null;
    const sprite = new LayeredSprite(sheet, spriteId, this.looks.colorOf[owner] ?? '#ffffff');
    sprite.play(Object.keys(atlasMeta(sheet).fps)[0] ?? 'quieto', 'S');
    // Rombo de selección: el contorno de sus casillas en el suelo, debajo del sprite.
    const corner = (x: number, y: number) => mapToWorld(x - f.w / 2, y - f.h / 2);
    const points = [corner(0, 0), corner(f.w, 0), corner(f.w, f.h), corner(0, f.h)];
    const ring = new Graphics()
      .poly(points.flatMap((p) => [p.x, p.y]))
      .fill({ color: RING_COLOR, alpha: 0.12 })
      .poly(points.flatMap((p) => [p.x, p.y]))
      .stroke({ width: 2, color: RING_COLOR });
    ring.visible = false;
    // Barra de vida encima de lo que se ve del edificio, más ancha cuanto más grande.
    const bar = new HealthBar(Math.min(72, 24 * Math.max(f.w, f.h)));
    bar.y = (atlasMeta(sheet).bounds?.y ?? -80) - 8;
    const node = new Container();
    node.addChild(ring, sprite, bar);
    const size = building ? SHADOW_SIZE.building : SHADOW_SIZE.node;
    const shadow =
      this.shadows && !this.looks.flat?.has(kind)
        ? makeShadow(((f.w + f.h) / 2) * (TILE_WIDTH / 2) * size)
        : null;
    return { node, shadow, ring, sprite, bar, site: null };
  }

  /**
   * Cimientos: tierra en sus casillas, el edificio en transparente y la parte
   * construida en color, que sube desde el suelo con el trabajo hecho.
   */
  private updateSite(
    entry: Tracked,
    kind: string,
    owner: number,
    f: Footprint,
    progress: number | undefined,
  ): void {
    if (progress === undefined) {
      if (entry.site) {
        entry.sprite.mask = null;
        entry.sprite.visible = true;
        entry.site.ground.destroy();
        entry.site.faded.destroy({ children: true });
        entry.site.mask.destroy();
        entry.site = null;
      }
      return;
    }
    if (!entry.site) {
      const spriteId = this.looks.spriteOf[kind] ?? kind;
      const sheet = this.looks.sheets[spriteId]!;
      const corner = (x: number, y: number) => mapToWorld(x - f.w / 2, y - f.h / 2);
      const points = [corner(0, 0), corner(f.w, 0), corner(f.w, f.h), corner(0, f.h)];
      const ground = new Graphics()
        .poly(points.flatMap((p) => [p.x, p.y]))
        .fill({ color: SITE_COLOR, alpha: 0.55 });
      const faded = new LayeredSprite(sheet, spriteId, this.looks.colorOf[owner] ?? '#ffffff');
      faded.play(Object.keys(atlasMeta(sheet).fps)[0] ?? 'quieto', 'S');
      faded.alpha = 0.3;
      const mask = new Graphics();
      const local = entry.sprite.getLocalBounds();
      const bounds = atlasMeta(sheet).bounds ?? {
        x: local.x,
        y: local.y,
        w: local.width,
        h: local.height,
      };
      entry.node.addChildAt(ground, 0);
      entry.node.addChildAt(faded, entry.node.getChildIndex(entry.sprite));
      entry.node.addChild(mask);
      entry.sprite.mask = mask;
      entry.site = { ground, faded, mask, bounds, progress: -1 };
    }
    const site = entry.site;
    // A centésimas: no hace falta redibujar la máscara en cada tick.
    const shown = Math.floor(Math.min(progress, 1) * 100) / 100;
    if (shown === site.progress) return;
    site.progress = shown;
    const b = site.bounds;
    const h = Math.max(1, Math.round(b.h * shown));
    site.mask
      .clear()
      .rect(b.x - 1, b.y + b.h - h, b.w + 2, h + 1)
      .fill(0xffffff);
    entry.sprite.visible = shown > 0;
  }
}

/** Lo mejor que ve `viewer` de alguna de las casillas. */
function bestVisibility(world: World, viewer: number, f: Footprint): number {
  let best: number = HIDDEN;
  for (let j = f.y; j < f.y + f.h; j++) {
    for (let i = f.x; i < f.x + f.w; i++) {
      best = Math.max(best, visibilityAt(world, viewer, i, j));
      if (best === VISIBLE) return best;
    }
  }
  return best;
}
