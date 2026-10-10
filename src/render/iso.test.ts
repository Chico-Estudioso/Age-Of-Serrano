import { describe, expect, it } from 'vitest';
import { diamondPoints, TILE_HEIGHT, TILE_WIDTH } from './iso';

describe('diamondPoints', () => {
  it('genera un rombo 2:1 centrado en el origen', () => {
    expect(diamondPoints(64)).toEqual([0, -16, 32, 0, 0, 16, -32, 0]);
  });

  it('respeta una altura explícita', () => {
    expect(diamondPoints(10, 4)).toEqual([0, -2, 5, 0, 0, 2, -5, 0]);
  });

  it('la casilla mantiene la proporción 2:1', () => {
    expect(TILE_WIDTH / TILE_HEIGHT).toBe(2);
  });
});
