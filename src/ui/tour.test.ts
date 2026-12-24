import { describe, expect, it } from 'vitest';
import { stepInSight, tipPlace } from './tour';

const view = { width: 400, height: 800 };
const tip = { width: 300, height: 120 };

describe('la guía con flechas', () => {
  it('el cartel, debajo si cabe y si no encima, sin salirse de la pantalla', () => {
    const top = tipPlace({ left: 20, top: 100, width: 100, height: 40 }, tip, view);
    expect(top).toMatchObject({ side: 'abajo', left: 8 });
    expect(top.top).toBeGreaterThan(140);
    const bottom = tipPlace({ left: 280, top: 700, width: 100, height: 40 }, tip, view);
    expect(bottom.side).toBe('arriba');
    expect(bottom.top + tip.height).toBeLessThan(700);
    expect(bottom.left + tip.width).toBeLessThanOrEqual(view.width - 8);
  });

  it('la flecha cae sobre lo señalado', () => {
    const place = tipPlace({ left: 280, top: 100, width: 80, height: 40 }, tip, view);
    expect(place.left + place.arrow).toBe(320);
    // Si está pegado al borde, dentro del cartel.
    const edge = tipPlace({ left: 0, top: 100, width: 20, height: 40 }, tip, view);
    expect(edge.arrow).toBeGreaterThanOrEqual(24);
  });

  it('si no cabe ni encima ni debajo, dentro de la pantalla donde haya más sitio', () => {
    const place = tipPlace({ left: 0, top: 60, width: 400, height: 700 }, tip, view);
    expect(place.side).toBe('arriba');
    expect(place.top).toBeGreaterThanOrEqual(8);
    expect(place.top + tip.height).toBeLessThanOrEqual(view.height - 8);
  });

  it('si lo señalado ya no está, al paso anterior que se vea; si no, al siguiente', () => {
    expect(stepInSight(1, [true, true, true])).toBe(1);
    // Se ha cerrado el estudio: a «Grabar», no al final.
    expect(stepInSight(4, [true, true, true, false, false, false, true])).toBe(2);
    expect(stepInSight(0, [false, false, true])).toBe(2);
    expect(stepInSight(0, [false, false])).toBeNull();
  });
});
