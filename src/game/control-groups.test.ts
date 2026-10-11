import { describe, expect, it } from 'vitest';
import { ControlGroups } from './control-groups';

describe('grupos de control', () => {
  it('guarda y recupera, olvidando las unidades que ya no existen', () => {
    const groups = new ControlGroups();
    groups.save(1, [5, 2, 9]);
    expect(groups.get(1, new Set([2, 5, 9]))).toEqual([2, 5, 9]);
    expect(groups.get(1, new Set([2, 9]))).toEqual([2, 9]);
    expect(groups.get(1, new Set([2, 5, 9]))).toEqual([2, 9]);
  });

  it('guardar una selección vacía vacía el grupo', () => {
    const groups = new ControlGroups();
    groups.save(3, [1]);
    groups.save(3, []);
    expect(groups.get(3, new Set([1]))).toEqual([]);
  });
});
