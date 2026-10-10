import { describe, expect, it } from 'vitest';
import { directionFromVector, resolveDirection } from './directions';

describe('directionFromVector', () => {
  it.each([
    [1, 0, 'E'],
    [1, 1, 'SE'],
    [0, 1, 'S'],
    [-1, 1, 'SO'],
    [-1, 0, 'O'],
    [-1, -1, 'NO'],
    [0, -1, 'N'],
    [1, -1, 'NE'],
    [10, 3, 'E'],
  ] as const)('(%d, %d) -> %s', (dx, dy, expected) => {
    expect(directionFromVector(dx, dy)).toBe(expected);
  });
});

describe('resolveDirection', () => {
  const available = ['S', 'SO', 'O', 'NO', 'N'];
  const mirrored = { SE: 'SO', E: 'O', NE: 'NO' };

  it('usa la dirección guardada si existe', () => {
    expect(resolveDirection('SO', available, mirrored)).toEqual({ direction: 'SO', flip: false });
  });

  it('refleja las direcciones que faltan', () => {
    expect(resolveDirection('E', available, mirrored)).toEqual({ direction: 'O', flip: true });
    expect(resolveDirection('SE', available, mirrored)).toEqual({ direction: 'SO', flip: true });
    expect(resolveDirection('NE', available, mirrored)).toEqual({ direction: 'NO', flip: true });
  });

  it('con una sola dirección (edificios) siempre usa esa', () => {
    expect(resolveDirection('NE', ['S'], {})).toEqual({ direction: 'S', flip: false });
  });
});
