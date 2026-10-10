import { describe, expect, it } from 'vitest';
import { nextFloat, nextInt, nextU32, seedRng } from './rng';

describe('rng', () => {
  it('la misma semilla produce la misma secuencia', () => {
    const a = seedRng(1234);
    const b = seedRng(1234);
    const seqA = Array.from({ length: 100 }, () => nextU32(a));
    const seqB = Array.from({ length: 100 }, () => nextU32(b));
    expect(seqA).toEqual(seqB);
  });

  it('semillas distintas producen secuencias distintas', () => {
    const a = seedRng(1);
    const b = seedRng(2);
    expect(nextU32(a)).not.toBe(nextU32(b));
  });

  it('la secuencia es estable entre versiones (valores de referencia)', () => {
    const s = seedRng(42);
    expect([nextU32(s), nextU32(s), nextU32(s)]).toMatchInlineSnapshot(`
      [
        1028872839,
        2516511472,
        400437680,
      ]
    `);
  });

  it('el estado se puede copiar y continuar igual', () => {
    const a = seedRng(99);
    for (let i = 0; i < 10; i++) nextU32(a);
    const copy = [...a] as typeof a;
    expect(nextU32(a)).toBe(nextU32(copy));
  });

  it('nextFloat está en [0, 1) y nextInt en [0, n)', () => {
    const s = seedRng(7);
    for (let i = 0; i < 10_000; i++) {
      const f = nextFloat(s);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
      const n = nextInt(s, 6);
      expect(Number.isInteger(n) && n >= 0 && n < 6).toBe(true);
    }
  });

  it('nextInt reparte de forma razonablemente uniforme', () => {
    const s = seedRng(2024);
    const counts = new Array(4).fill(0);
    for (let i = 0; i < 40_000; i++) counts[nextInt(s, 4)]++;
    for (const c of counts) expect(Math.abs(c - 10_000)).toBeLessThan(500);
  });
});
