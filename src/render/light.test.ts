import { Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import {
  fitVignette,
  makeVignette,
  selectionPulse,
  VIGNETTE_ALPHA,
  WARM,
  WARM_TINT,
} from './light';

describe('luz y color', () => {
  it('el tono cálido sube el rojo y baja el azul, sin pasarse', () => {
    expect(WARM[0]).toBeGreaterThan(1);
    expect(WARM[2]).toBeLessThan(1);
    expect(WARM[0] - 1).toBeLessThan(0.1);
    // El tinte de los dibujos: rojo entero, azul algo menos.
    expect(WARM_TINT >> 16).toBe(0xff);
    expect(WARM_TINT & 0xff).toBeLessThan(0xff);
  });

  it('la viñeta tapa toda la pantalla y se ajusta al cambiar de tamaño', () => {
    const v = makeVignette(1180, 820, Texture.WHITE);
    expect([v.x, v.y, v.width, v.height]).toEqual([0, 0, 1180, 820]);
    expect(v.alpha).toBe(VIGNETTE_ALPHA);
    fitVignette(v, 820, 1180);
    expect([v.width, v.height]).toEqual([820, 1180]);
  });

  it('el brillo de lo elegido va y viene entre 0,7 y 1', () => {
    const values = Array.from({ length: 50 }, (_, k) => selectionPulse(k * 37));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0.7);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.2);
  });
});
