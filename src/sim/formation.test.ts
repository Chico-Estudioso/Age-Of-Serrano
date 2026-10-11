import { describe, expect, it } from 'vitest';
import { formationSlots, marchDirection } from './formation';

const RIGHT = { x: 1, y: 0 };

function units(points: [number, number][]) {
  return points.map(([x, y], k) => ({ id: k + 1, x, y }));
}

describe('formación', () => {
  it('una unidad va justo al destino', () => {
    const slots = formationSlots(units([[0, 0]]), { x: 5, y: 5 }, 0.75, RIGHT);
    expect(slots.get(1)).toEqual({ x: 5, y: 5 });
  });

  it('los huecos son distintos y están centrados en el destino', () => {
    const group = units([
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 2],
    ]);
    const slots = [...formationSlots(group, { x: 10, y: 10 }, 1, RIGHT).values()];
    expect(new Set(slots.map((s) => `${s.x},${s.y}`)).size).toBe(5);
    const cx = slots.reduce((sum, s) => sum + s.x, 0) / slots.length;
    const cy = slots.reduce((sum, s) => sum + s.y, 0) / slots.length;
    expect(cx).toBeCloseTo(10, 0);
    expect(cy).toBeCloseTo(10);
  });

  it('las primeras en llegar van a la primera fila', () => {
    // Marchan hacia la derecha: la primera fila es la de x mayor.
    const group = units([
      [3, 0],
      [3, 1],
      [0, 0],
      [0, 1],
    ]);
    const slots = formationSlots(group, { x: 10, y: 10 }, 1, RIGHT);
    expect(slots.get(1)!.x).toBeGreaterThan(slots.get(3)!.x);
    expect(slots.get(2)!.x).toBeGreaterThan(slots.get(4)!.x);
  });

  it('dentro de una fila se respeta el lado de cada unidad', () => {
    // Hacia la derecha, el lado "derecho" de la marcha es y creciente.
    const group = units([
      [0, 5],
      [0, 0],
    ]);
    const slots = formationSlots(group, { x: 10, y: 10 }, 1, RIGHT);
    expect(slots.get(1)!.y).toBeGreaterThan(slots.get(2)!.y);
  });

  it('la formación se orienta según la marcha', () => {
    const down = marchDirection({ x: 0, y: 0 }, { x: 0, y: 8 });
    expect(down).toEqual({ x: 0, y: 1 });
    const group = units([
      [0, 0],
      [0, -2],
    ]);
    // Dos unidades, una por fila no: caben en una fila perpendicular a la marcha (eje x).
    const slots = formationSlots(group, { x: 0, y: 8 }, 1, down);
    expect(slots.get(1)!.y).toBe(8);
    expect(slots.get(2)!.y).toBe(8);
    expect(Math.abs(slots.get(1)!.x - slots.get(2)!.x)).toBe(1);
  });

  it('sin distancia que recorrer usa una dirección fija', () => {
    expect(marchDirection({ x: 3, y: 3 }, { x: 3, y: 3 })).toEqual({ x: 0, y: 1 });
  });
});
