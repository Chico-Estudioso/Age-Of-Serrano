import { Graphics } from 'pixi.js';

const COLOR = 0xf1e6c4;

/** Rectángulo de la caja de selección, en coordenadas de pantalla. */
export class SelectionBox extends Graphics {
  show(x0: number, y0: number, x1: number, y1: number): void {
    const x = Math.min(x0, x1);
    const y = Math.min(y0, y1);
    this.clear()
      .rect(x, y, Math.abs(x1 - x0), Math.abs(y1 - y0))
      .fill({ color: COLOR, alpha: 0.12 })
      .stroke({ width: 1, color: COLOR, alpha: 0.9 });
    this.visible = true;
  }

  hide(): void {
    if (!this.visible) return;
    this.clear();
    this.visible = false;
  }
}
