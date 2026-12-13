import { describe, expect, it } from 'vitest';
import { convexHull, flatKinds } from './shadows';

describe('sombras', () => {
  it('no echan sombra los edificios que se pisan ni los recursos llanos o del agua', () => {
    const flat = flatKinds(
      [{ id: 'casa' }, { id: 'granja', blocking: false }, { id: 'muralla', blocking: true }],
      [{ id: 'arbol' }, { id: 'carne', blocking: false }, { id: 'peces', water: true }],
    );
    expect([...flat].sort()).toEqual(['carne', 'granja', 'peces']);
  });

  it('la envolvente convexa deja fuera los puntos de dentro y va en orden', () => {
    const hull = convexHull([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 2, y: 1 },
      { x: 4, y: 4 },
      { x: 0, y: 4 },
      { x: 2, y: 2 },
    ]);
    expect(hull).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 0, y: 4 },
    ]);
  });

  it('la sombra de un edificio es su planta alargada hacia abajo a la derecha', () => {
    // La planta de una casilla (un rombo) y el mismo rombo desplazado: seis esquinas.
    const diamond = [
      { x: 0, y: -24 },
      { x: 48, y: 0 },
      { x: 0, y: 24 },
      { x: -48, y: 0 },
    ];
    const shifted = diamond.map((p) => ({ x: p.x + 30, y: p.y + 20 }));
    const hull = convexHull([...diamond, ...shifted]);
    expect(hull).toHaveLength(6);
    expect(Math.max(...hull.map((p) => p.x))).toBe(78);
    expect(Math.max(...hull.map((p) => p.y))).toBe(44);
  });
});
