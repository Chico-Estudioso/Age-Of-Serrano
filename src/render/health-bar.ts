import { Graphics } from 'pixi.js';

const HEIGHT = 4;
const BACK = 0x5a1e1e;
const EDGE = 0x000000;

/** Color de lo que queda: verde, amarillo cuando baja de la mitad y rojo al final. */
function lifeColor(fraction: number): number {
  if (fraction > 0.5) return 0x6fae4f;
  if (fraction > 0.25) return 0xe0b040;
  return 0xd0503a;
}

/**
 * Barra de vida sobre una unidad o un edificio: se ve si está herido o elegido.
 * Solo se redibuja cuando cambia lo que muestra.
 */
export class HealthBar extends Graphics {
  private shown = -1;

  constructor(private readonly barWidth: number) {
    super();
    this.visible = false;
  }

  /** `fraction`: vida que le queda (0 a 1). */
  update(fraction: number, visible: boolean): void {
    this.visible = visible;
    if (!visible) return;
    // A trozos de 1/32: no hace falta redibujar por cada décima de daño.
    const f = Math.max(0, Math.min(1, Math.ceil(fraction * 32) / 32));
    if (f === this.shown) return;
    this.shown = f;
    const w = this.barWidth;
    this.clear()
      .rect(-w / 2 - 1, -1, w + 2, HEIGHT + 2)
      .fill(EDGE)
      .rect(-w / 2, 0, w, HEIGHT)
      .fill(BACK)
      .rect(-w / 2, 0, Math.round(w * f), HEIGHT)
      .fill(lifeColor(f));
  }
}
