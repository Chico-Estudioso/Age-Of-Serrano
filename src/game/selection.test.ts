import { describe, expect, it } from 'vitest';
import { Selection, structureAt, UNIT_HIT, unitAt, type UnitPick, unitsInRect } from './selection';

function pick(id: number, wx: number, wy: number, extra: Partial<UnitPick> = {}): UnitPick {
  return { id, owner: 1, kind: 'soldado', wx, wy, depth: wy, visible: true, ...extra };
}

describe('unitAt', () => {
  const units = [pick(1, 0, 0), pick(2, 100, 50), pick(3, 5, 10)];

  it('encuentra la unidad bajo el punto, incluido su cuerpo por encima de los pies', () => {
    expect(unitAt(units, 100, 50)?.id).toBe(2);
    expect(unitAt(units, 100, 50 - UNIT_HIT.height + 1)?.id).toBe(2);
    expect(unitAt(units, 300, 300)).toBeNull();
  });

  it('si se solapan, elige la de delante (más profundidad)', () => {
    expect(unitAt(units, 3, 2)?.id).toBe(3);
  });

  it('ignora las unidades que no se ven', () => {
    expect(unitAt([pick(1, 0, 0, { visible: false })], 0, 0)).toBeNull();
  });
});

describe('unitsInRect', () => {
  it('selecciona las unidades cuyos pies caen en la caja, sea cual sea la esquina de inicio', () => {
    const units = [pick(1, 10, 10), pick(2, 50, 50), pick(3, 200, 200)];
    expect(unitsInRect(units, 0, 0, 60, 60).map((u) => u.id)).toEqual([1, 2]);
    expect(unitsInRect(units, 60, 60, 0, 0).map((u) => u.id)).toEqual([1, 2]);
  });

  it('no incluye unidades ocultas por la niebla', () => {
    expect(unitsInRect([pick(1, 10, 10, { visible: false })], 0, 0, 60, 60)).toEqual([]);
  });
});

describe('Selection', () => {
  it('sustituye, añade, alterna, vacía y limpia las muertas', () => {
    const s = new Selection();
    s.set([3, 1]);
    expect(s.list()).toEqual([1, 3]);
    s.add([2]);
    s.toggle(3);
    expect(s.list()).toEqual([1, 2]);
    s.toggle(3);
    s.prune(new Set([1, 3]));
    expect(s.list()).toEqual([1, 3]);
    s.clear();
    expect(s.size).toBe(0);
  });
});

describe('tocar edificios y recursos', () => {
  const pick = (id: number, wx: number, wy: number, depth: number, bounds = true) => ({
    id,
    wx,
    wy,
    depth,
    bounds: bounds ? { x: -20, y: -60, w: 40, h: 70 } : null,
    halfWidth: 32,
    halfHeight: 16,
  });

  it('se toca donde se ve el dibujo y, si se solapan, gana el de delante', () => {
    const picks = [pick(1, 0, 0, 5), pick(2, 10, 20, 6)];
    expect(structureAt(picks, 0, -50)?.id).toBe(1);
    expect(structureAt(picks, 5, 5)?.id).toBe(2);
    expect(structureAt(picks, 100, 0)).toBeNull();
  });

  it('sin dibujo, se toca el rombo de sus casillas', () => {
    const picks = [pick(3, 0, 0, 1, false)];
    expect(structureAt(picks, 20, 0)?.id).toBe(3);
    expect(structureAt(picks, 20, 10)).toBeNull();
  });
});
