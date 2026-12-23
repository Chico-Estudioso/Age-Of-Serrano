export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** El trozo con dibujo de una imagen RGBA (lo que no es transparente), o null si no hay nada. */
export function contentBox(data: ArrayLike<number>, width: number, height: number): Box | null {
  let [x0, y0, x1, y1] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** El mismo dibujo sin el margen transparente de alrededor. */
export function cropToContent(canvas: HTMLCanvasElement): HTMLCanvasElement {
  // Una copia en 2D: el lienzo que da PixiJS puede no dejar leer sus píxeles.
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const from = copy.getContext('2d', { willReadFrequently: true });
  if (!from) return canvas;
  from.drawImage(canvas, 0, 0);
  const { data } = from.getImageData(0, 0, copy.width, copy.height);
  const box = contentBox(data, copy.width, copy.height);
  if (!box) return canvas;
  const out = document.createElement('canvas');
  out.width = box.w;
  out.height = box.h;
  out.getContext('2d')?.drawImage(copy, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  return out;
}
