import { describe, expect, it } from 'vitest';
import { selectionPulse, VIGNETTE_ALPHA, vignetteShade, WARM, WARM_TINT } from './light';

describe('luz y color', () => {
  it('el tono cálido sube el rojo y baja el azul, sin pasarse', () => {
    expect(WARM[0]).toBeGreaterThan(1);
    expect(WARM[2]).toBeLessThan(1);
    expect(WARM[0] - 1).toBeLessThan(0.1);
    // El tinte de los dibujos: rojo entero, azul algo menos.
    expect(WARM_TINT >> 16).toBe(0xff);
    expect(WARM_TINT & 0xff).toBeLessThan(0xff);
  });

  it('la viñeta deja el centro como está y oscurece hacia las esquinas', () => {
    expect(vignetteShade(0, 0)).toBe(1);
    expect(vignetteShade(0.3, -0.3)).toBe(1);
    // Más oscuro cuanto más lejos, y lo justo en la esquina.
    expect(vignetteShade(1, 0)).toBeLessThan(1);
    expect(vignetteShade(1, 1)).toBeLessThan(vignetteShade(1, 0));
    expect(vignetteShade(1.1, 1.1)).toBeCloseTo(1 - VIGNETTE_ALPHA);
    expect(vignetteShade(1, 1, 0)).toBe(1);
  });

  it('el brillo de lo elegido va y viene entre 0,7 y 1', () => {
    const values = Array.from({ length: 50 }, (_, k) => selectionPulse(k * 37));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0.7);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.2);
  });
});
