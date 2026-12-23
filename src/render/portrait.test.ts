import { describe, expect, it } from 'vitest';

import { contentBox } from './portrait';

/** Imagen RGBA vacía con esos píxeles opacos. */
function image(width: number, height: number, ...pixels: [number, number][]): number[] {
  const data = new Array<number>(width * height * 4).fill(0);
  for (const [x, y] of pixels) data[(y * width + x) * 4 + 3] = 255;
  return data;
}

describe('recorte de los retratos', () => {
  it('deja solo lo dibujado, hasta el último píxel de cada lado', () => {
    expect(contentBox(image(10, 8, [2, 6], [7, 1], [4, 4]), 10, 8)).toEqual({
      x: 2,
      y: 1,
      w: 6,
      h: 6,
    });
    expect(contentBox(image(3, 3, [0, 0], [2, 2]), 3, 3)).toEqual({ x: 0, y: 0, w: 3, h: 3 });
  });

  it('sin nada dibujado no hay recorte', () => {
    expect(contentBox(image(4, 4), 4, 4)).toBeNull();
  });
});
