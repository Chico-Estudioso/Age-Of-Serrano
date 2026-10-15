import { Container, Graphics, type Spritesheet } from 'pixi.js';
import { isVisibleTo } from '../sim/fog';
import { heightAt } from '../sim/terrain';
import type { Unit, World } from '../sim/world';
import { type Direction, directionFromVector } from './directions';
import { depthOf, mapToWorld } from './iso';
import { LayeredSprite } from './layered-sprite';

export interface UnitLooks {
  /** Atlas por id de sprite. */
  sheets: Readonly<Record<string, Spritesheet>>;
  /** Id de sprite por tipo de unidad. */
  spriteOf: Readonly<Record<string, string>>;
  /** Color de equipo (#rrggbb) por jugador. */
  colorOf: Readonly<Record<number, string>>;
}

const RING_COLOR = 0xf1e6c4;

interface Tracked {
  node: Container;
  ring: Graphics;
  sprite: LayeredSprite;
  facing: Direction;
  /** Dueño con el que se pintó (el ganado puede cambiar de dueño). */
  owner: number;
}

/**
 * Dibuja las unidades de la simulación, interpolando entre el tick anterior y
 * el actual, en una capa ordenada por profundidad (`layer`) que pueden
 * compartir con los edificios.
 */
export class UnitsView {
  private readonly tracked = new Map<number, Tracked>();

  constructor(
    private readonly looks: UnitLooks,
    private readonly layer: Container,
  ) {}

  /**
   * `alpha` en [0, 1): fracción del tick actual ya transcurrida.
   * `viewer`: jugador que mira; las unidades ajenas que no ve no se dibujan.
   * `selected`: unidades con anillo de selección.
   */
  sync(
    world: World,
    alpha: number,
    viewer?: number,
    selected?: { has(id: number): boolean },
  ): void {
    const alive = new Set<number>();
    for (const unit of world.units) {
      alive.add(unit.id);
      let entry = this.tracked.get(unit.id);
      if (entry && entry.owner !== unit.owner) {
        entry.node.destroy({ children: true });
        this.tracked.delete(unit.id);
        entry = undefined;
      }
      if (!entry) {
        const spriteId = this.looks.spriteOf[unit.kind] ?? unit.kind;
        const sheet = this.looks.sheets[spriteId];
        if (!sheet) continue;
        const sprite = new LayeredSprite(
          sheet,
          spriteId,
          this.looks.colorOf[unit.owner] ?? '#ffffff',
        );
        // Anillo de selección: una elipse isométrica a los pies, debajo del sprite.
        const ring = new Graphics().ellipse(0, 0, 20, 10).stroke({ width: 2, color: RING_COLOR });
        ring.visible = false;
        const node = new Container();
        node.addChild(ring, sprite);
        // Al principio, de medio lado (unas a cada lado): de frente, un animal es solo un palo.
        const facing: Direction = unit.id % 2 === 0 ? 'SO' : 'SE';
        entry = { node, ring, sprite, facing, owner: unit.owner };
        this.tracked.set(unit.id, entry);
        this.layer.addChild(node);
      }

      const x = unit.px + (unit.x - unit.px) * alpha;
      const y = unit.py + (unit.y - unit.py) * alpha;
      entry.node.visible =
        viewer === undefined || unit.owner === viewer || isVisibleTo(world, viewer, x, y);
      const p = mapToWorld(x, y, heightAt(world.map, x, y));
      entry.node.position.set(Math.round(p.x), Math.round(p.y));
      entry.node.zIndex = depthOf(x, y);
      entry.ring.visible = selected?.has(unit.id) ?? false;

      const dx = unit.x - unit.px;
      const dy = unit.y - unit.py;
      if (dx !== 0 || dy !== 0) {
        const screen = mapToWorld(dx, dy);
        entry.facing = directionFromVector(screen.x, screen.y);
        entry.sprite.play('andar', entry.facing);
      } else if (working(unit) && entry.sprite.has('trabajar')) {
        // Recogiendo o construyendo: mirando al recurso o al edificio.
        const screen = mapToWorld(unit.task!.x - unit.x, unit.task!.y - unit.y);
        entry.facing = directionFromVector(screen.x, screen.y);
        entry.sprite.play('trabajar', entry.facing);
      } else {
        entry.sprite.play('reposo', entry.facing);
      }
    }

    for (const [id, entry] of this.tracked) {
      if (alive.has(id)) continue;
      entry.node.destroy({ children: true });
      this.tracked.delete(id);
    }
  }
}

/** ¿Está trabajando en su sitio (recogiendo o construyendo)? */
function working(unit: Unit): boolean {
  const task = unit.task;
  return task?.type === 'gather' ? task.phase === 'gathering' : task?.phase === 'building';
}
