import { Graphics } from 'pixi.js';
import { mapToWorld } from './iso';

const COLOR = 0xa5d16e;
/** Las órdenes de atacar se marcan en rojo. */
const ATTACK_COLOR = 0xe0533c;

export interface Marker {
  /** Punto del mapa (casillas). */
  x: number;
  y: number;
  /** Edad en ms. */
  age: number;
  /** Orden de atacar: en rojo. */
  attack?: boolean;
}

/** Marca de destino de una orden: un rombo que se encoge y se apaga. */
export class MoveMarkers extends Graphics {
  constructor(private readonly lifetimeMs: number) {
    super();
  }

  draw(markers: readonly Marker[], heightAt: (x: number, y: number) => number): void {
    this.clear();
    for (const m of markers) {
      const t = Math.min(1, m.age / this.lifetimeMs);
      const p = mapToWorld(m.x, m.y, heightAt(m.x, m.y));
      const rx = 21 - 13 * t;
      this.poly([p.x, p.y - rx / 2, p.x + rx, p.y, p.x, p.y + rx / 2, p.x - rx, p.y]).stroke({
        width: 3,
        color: m.attack ? ATTACK_COLOR : COLOR,
        alpha: 1 - t,
      });
    }
  }
}
