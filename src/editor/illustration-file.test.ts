import { describe, expect, it } from 'vitest';
import { illustrationUrl } from '../data/illustrations';
import { fitInside } from './illustration-file';

describe('ilustraciones subidas', () => {
  it('se achican para caber en 1920 × 1080 sin deformarse, y nunca se agrandan', () => {
    expect(fitInside(3840, 2160)).toEqual({ width: 1920, height: 1080 });
    expect(fitInside(4000, 2000)).toEqual({ width: 1920, height: 960 });
    expect(fitInside(1000, 2000)).toEqual({ width: 540, height: 1080 });
    expect(fitInside(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitInside(1, 1, { width: 0.1, height: 0.1 })).toEqual({ width: 1, height: 1 });
  });

  it('su ruta, como la de las voces y los retratos', () => {
    expect(illustrationUrl('llegada-01')).toBe('ilustraciones/llegada-01.jpg');
  });
});
