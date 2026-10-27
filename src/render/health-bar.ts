import { Graphics } from 'pixi.js';

const HEIGHT = 4;
const BACK = 0x5a1e1e;
const EDGE = 0x000000;
/** El escudo (los Sevix): una franja azul debajo. */
const SHIELD_HEIGHT = 2;
const SHIELD_BACK = 0x1e2c5a;
const SHIELD_COLOR = 0x5ab4ff;

/** Color de lo que queda: verde, amarillo cuando baja de la mitad y rojo al final. */
function lifeColor(fraction: number): number {
  if (fraction > 0.5) return 0x6fae4f;
  if (fraction > 0.25) return 0xe0b040;
  return 0xd0503a;
}

/**
 * Barra de vida sobre una unidad o un edificio: se ve si está herido o elegido.
 * Si tiene escudo, lleva debajo una franja azul con lo que le queda.
 * Solo se redibuja cuando cambia lo que muestra.
 */
export class HealthBar extends Graphics {
  private shown = -1;
  private shownShield = -1;

  constructor(private readonly barWidth: number) {
    super();
    this.visible = false;
  }

  /** `fraction`: vida que le queda (0 a 1); `shield`, el escudo que le queda (0 a 1), si tiene. */
  update(fraction: number, visible: boolean, shield?: number): void {
    this.visible = visible;
    if (!visible) return;
    // A trozos de 1/32: no hace falta redibujar por cada décima de daño.
    const step = (value: number) => Math.max(0, Math.min(1, Math.ceil(value * 32) / 32));
    const f = step(fraction);
    const s = shield === undefined ? -1 : step(shield);
    if (f === this.shown && s === this.shownShield) return;
    this.shown = f;
    this.shownShield = s;
    const w = this.barWidth;
    const extra = s < 0 ? 0 : SHIELD_HEIGHT + 1;
    this.clear()
      .rect(-w / 2 - 1, -1, w + 2, HEIGHT + 2 + extra)
      .fill(EDGE)
      .rect(-w / 2, 0, w, HEIGHT)
      .fill(BACK)
      .rect(-w / 2, 0, Math.round(w * f), HEIGHT)
      .fill(lifeColor(f));
    if (s >= 0) {
      this.rect(-w / 2, HEIGHT + 1, w, SHIELD_HEIGHT)
        .fill(SHIELD_BACK)
        .rect(-w / 2, HEIGHT + 1, Math.round(w * s), SHIELD_HEIGHT)
        .fill(SHIELD_COLOR);
    }
  }
}
