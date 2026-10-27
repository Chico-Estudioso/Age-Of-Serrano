import { Container, Graphics, type Spritesheet } from 'pixi.js';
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
import { depthOf, mapToWorld } from './iso';
import { atlasMeta, LayeredSprite } from './layered-sprite';
import { FOG_BRIGHTNESS } from './terrain-geometry';

export interface StructureLooks {
  /** Atlas por id de sprite. */
  sheets: Readonly<Record<string, Spritesheet>>;
  /** Id de sprite por tipo de edificio o nodo. */
  spriteOf: Readonly<Record<string, string>>;
  /** Color de equipo (#rrggbb) por jugador. */
  colorOf: Readonly<Record<number, string>>;
}

const RING_COLOR = 0xf1e6c4;
/** Tierra removida bajo unos cimientos. */
const SITE_COLOR = 0x7a5a3a;
/** Lo que tarda en desvanecerse un edificio destruido o un nodo agotado, en ms. */
const FADE_MS = 600;
/** Lo explorado que no se ve ahora, oscurecido como el terreno. */
const FOGGED = Math.round(FOG_BRIGHTNESS[EXPLORED] * 255) * 0x010101;

interface Tracked {
  node: Container;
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
 * unidades (`layer`), para que se tapen bien entre ellos.
 */
export class StructuresView {
  private readonly tracked = new Map<number, Tracked>();
  /** Lo que ya no está, desvaneciéndose: lo que le queda (ms). */
  private readonly fading = new Map<Container, number>();

  constructor(
    private readonly looks: StructureLooks,
    private readonly layer: Container,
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
    for (const [node, left] of this.fading) {
      const next = left - deltaMs;
      if (next <= 0) {
        node.destroy({ children: true });
        this.fading.delete(node);
      } else {
        node.alpha = next / FADE_MS;
        this.fading.set(node, next);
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
        const created = this.create(kind, owner, f);
        if (!created) return;
        entry = created;
        this.tracked.set(id, entry);
        const center = footprintCenter(f);
        const p = mapToWorld(center.x, center.y, heightAt(world.map, center.x, center.y));
        entry.node.position.set(Math.round(p.x), Math.round(p.y));
        // Lo que se pisa (la granja) va por debajo de quien está encima: profundidad de su esquina de arriba.
        entry.node.zIndex = walkable.has(kind) ? depthOf(f.x, f.y) : depthOf(center.x, center.y);
        this.layer.addChild(entry.node);
      }
      const seen =
        viewer === undefined || owner === viewer ? VISIBLE : bestVisibility(world, viewer, f);
      entry.node.visible = seen !== HIDDEN;
      entry.node.tint = seen === EXPLORED ? FOGGED : 0xffffff;
      entry.ring.visible = selected?.has(id) ?? false;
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
      this.fading.set(entry.node, FADE_MS);
      this.tracked.delete(id);
    }
  }

  private create(kind: string, owner: number, f: Footprint): Tracked | null {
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
      .stroke({ width: 2, color: RING_COLOR });
    ring.visible = false;
    // Barra de vida encima de lo que se ve del edificio, más ancha cuanto más grande.
    const bar = new HealthBar(Math.min(72, 24 * Math.max(f.w, f.h)));
    bar.y = (atlasMeta(sheet).bounds?.y ?? -80) - 8;
    const node = new Container();
    node.addChild(ring, sprite, bar);
    return { node, ring, sprite, bar, site: null };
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
