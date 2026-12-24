import { describe, expect, it } from 'vitest';
import { startPoint } from './start-point';

const at = (owner: number, x: number, y: number) => ({ owner, x, y });

describe('a dónde mira la cámara al empezar', () => {
  it('al centro de la tropa de quien juega', () => {
    expect(startPoint([at(1, 10, 10), at(1, 14, 20), at(2, 90, 90)], 1)).toEqual({ x: 12, y: 15 });
    expect(startPoint([at(2, 90, 90)], 1)).toBeNull();
  });

  it('si está repartida y en el centro no hay nadie, a la primera', () => {
    const apart = [at(1, 40, 88), at(1, 42, 88), at(1, 150, 90)];
    expect(startPoint(apart, 1)).toEqual({ x: 40, y: 88 });
    // Con alguien en medio, el centro vale.
    expect(startPoint([...apart, at(1, 80, 88)], 1)!.x).toBeCloseTo(78);
  });
});
