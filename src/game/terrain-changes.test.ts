import { describe, expect, it } from 'vitest';

import { changedArea } from './terrain-changes';

describe('changedArea', () => {
  it('sin cambios, null', () => {
    const rows = ['hhh', 'hph'];
    expect(changedArea(rows, [...rows])).toBeNull();
  });

  it('el rectángulo que abarca todo lo cambiado', () => {
    expect(changedArea(['hhhh', 'hbbh', 'hhhh'], ['hhhh', 'hpph', 'hhhh'])).toEqual({
      i0: 1,
      j0: 1,
      i1: 2,
      j1: 1,
    });
    expect(changedArea(['hhhh', 'hhhh', 'hhhh'], ['hhhp', 'hhhh', 'phhh'])).toEqual({
      i0: 0,
      j0: 0,
      i1: 3,
      j1: 2,
    });
  });
});
