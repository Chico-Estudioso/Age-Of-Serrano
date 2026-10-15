import { Container, Graphics, type Spritesheet } from 'pixi.js';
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
/** Lo explorado que no se ve ahora, oscurecido como el terreno. */
const FOGGED = Math.round(FOG_BRIGHTNESS[EXPLORED] * 255) * 0x010101;

interface Tracked {
  node: Container;
  ring: Graphics;
}

/**
 * Dibuja edificios y nodos de recursos en la misma capa ordenada que las
 * unidades (`layer`), para que se tapen bien entre ellos.
 */
export class StructuresView {
  private readonly tracked = new Map<number, Tracked>();

  constructor(
    private readonly looks: StructureLooks,
    private readonly layer: Container,
  ) {}

  /**
   * `viewer`: jugador que mira. Sus edificios se ven siempre; lo demás, si ha
   * explorado alguna de sus casillas (oscurecido si ahora no lo ve).
   * `selected`: lo que lleva el rombo de selección.
   */
  sync(world: World, rules: Rules, viewer?: number, selected?: { has(id: number): boolean }): void {
    const alive = new Set<number>();
    const show = (id: number, kind: string, owner: number, f: Footprint): void => {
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
        entry.node.zIndex = depthOf(center.x, center.y);
        this.layer.addChild(entry.node);
      }
      const seen =
        viewer === undefined || owner === viewer ? VISIBLE : bestVisibility(world, viewer, f);
      entry.node.visible = seen !== HIDDEN;
      entry.node.tint = seen === EXPLORED ? FOGGED : 0xffffff;
      entry.ring.visible = selected?.has(id) ?? false;
    };
    for (const b of world.buildings) show(b.id, b.kind, b.owner, buildingFootprint(rules, b));
    for (const n of world.nodes) show(n.id, n.kind, 0, nodeFootprint(rules, n));

    for (const [id, entry] of this.tracked) {
      if (alive.has(id)) continue;
      entry.node.destroy({ children: true });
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
      .stroke({ width: 1.5, color: RING_COLOR });
    ring.visible = false;
    const node = new Container();
    node.addChild(ring, sprite);
    return { node, ring };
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
