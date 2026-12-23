import { describe, expect, it } from 'vitest';
import { strikePhase } from './strike';

describe('strikePhase', () => {
  it('el golpe del dibujo cae cuando la simulación hace el daño', () => {
    expect(strikePhase(0, 1.5, 1, 0.5)).toBeCloseTo(0.5);
    expect(strikePhase(1.5, 1.5, 1, 0.5)).toBeCloseTo(0.5);
  });

  it('coge impulso antes y remata después, a su velocidad', () => {
    expect(strikePhase(0.2, 1.5, 1, 0.5)).toBeCloseTo(0.3);
    expect(strikePhase(1.3, 1.5, 1, 0.5)).toBeCloseTo(0.7);
  });

  it('si sobra recarga, espera en guardia', () => {
    expect(strikePhase(0.75, 1.5, 1, 0.5)).toBe(0);
  });

  it('si la recarga es más corta que la animación, va más deprisa y no se corta', () => {
    expect(strikePhase(0.25, 0.5, 1, 0.5)).toBeCloseTo(0);
    expect(strikePhase(0.125, 0.5, 1, 0.5)).toBeCloseTo(0.25);
    expect(strikePhase(0.375, 0.5, 1, 0.5)).toBeCloseTo(0.75);
  });

  it('siempre da una parte de la animación, aunque los datos vengan raros', () => {
    for (const [toHit, reload] of [
      [-1, 1.5],
      [9, 1.5],
      [0, 0],
    ] as const) {
      const phase = strikePhase(toHit, reload, 1, 0.4);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
    }
  });
});
