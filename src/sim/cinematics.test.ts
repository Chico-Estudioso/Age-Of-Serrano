import { describe, expect, it } from 'vitest';
import { cinematicLength } from './cinematics';

describe('datos de las cinemáticas', () => {
  it('duran hasta que acaba su último evento', () => {
    expect(cinematicLength({ events: [] })).toBe(0);
    expect(
      cinematicLength({
        events: [
          { type: 'fade', at: 1, duration: 4, to: 1 },
          { type: 'sound', at: 6, sound: 'espada' },
        ],
      }),
    ).toBe(6);
  });
});
