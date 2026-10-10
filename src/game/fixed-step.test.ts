import { describe, expect, it } from 'vitest';
import { advanceClock } from './fixed-step';

describe('advanceClock', () => {
  it('ejecuta un tick cada 50 ms y guarda el resto', () => {
    expect(advanceClock(0, 16, 50)).toEqual({ steps: 0, accumulator: 16, alpha: 0.32 });
    expect(advanceClock(40, 16, 50)).toEqual({ steps: 1, accumulator: 6, alpha: 0.12 });
    expect(advanceClock(0, 120, 50)).toEqual({ steps: 2, accumulator: 20, alpha: 0.4 });
  });

  it('a 60 fps salen 20 ticks por segundo de media', () => {
    let acc = 0;
    let total = 0;
    for (let frame = 0; frame < 600; frame++) {
      const r = advanceClock(acc, 1000 / 60, 50);
      acc = r.accumulator;
      total += r.steps;
    }
    expect(total).toBe(200);
  });

  it('tras una pausa larga no ejecuta más del máximo de ticks', () => {
    expect(advanceClock(0, 10_000, 50, 5)).toEqual({ steps: 5, accumulator: 0, alpha: 0 });
  });

  it('ignora tiempos negativos', () => {
    expect(advanceClock(10, -5, 50).accumulator).toBe(10);
  });
});
