import { Container, Graphics } from 'pixi.js';
import { depthOf, mapToWorld } from './iso';

/** Punto de reunión que se dibuja: sitio del mapa y color del dueño (#rrggbb). */
export interface RallyFlag {
  x: number;
  y: number;
  color: string;
}

const POLE = 0x3b2416;

/**
 * Banderas de los puntos de reunión de los edificios elegidos, en la capa
 * ordenada de unidades y edificios (`layer`) para que se tapen bien.
 */
export class RallyFlags {
  private readonly flags = new Map<string, Container>();

  constructor(private readonly layer: Container) {}

  update(flags: readonly RallyFlag[], heightAt: (x: number, y: number) => number): void {
    const alive = new Set<string>();
    for (const flag of flags) {
      const key = `${flag.x},${flag.y},${flag.color}`;
      alive.add(key);
      if (this.flags.has(key)) continue;
      const p = mapToWorld(flag.x, flag.y, heightAt(flag.x, flag.y));
      const node = new Container();
      node.addChild(
        new Graphics()
          .ellipse(0, 0, 10, 5)
          .fill({ color: 0x000000, alpha: 0.35 })
          .rect(-1, -46, 4, 46)
          .fill(POLE)
          .poly([3, -46, 31, -37, 3, -28])
          .fill(flag.color)
          .stroke({ width: 1, color: 0x0f1218 }),
      );
      node.position.set(Math.round(p.x), Math.round(p.y));
      node.zIndex = depthOf(flag.x, flag.y);
      this.layer.addChild(node);
      this.flags.set(key, node);
    }
    for (const [key, node] of this.flags) {
      if (alive.has(key)) continue;
      node.destroy({ children: true });
      this.flags.delete(key);
    }
  }
}
