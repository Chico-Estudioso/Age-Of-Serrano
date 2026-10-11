import { describe, expect, it } from 'vitest';
import { mapToWorld } from './iso';
import { MinimapGeometry, terrainPixels } from './minimap';

describe('geometría del minimapa', () => {
  const geo = new MinimapGeometry(32, 32, 224, 112);

  it('el rombo del mapa llena el minimapa', () => {
    const top = geo.toMinimap(mapToWorld(0, 0).x, mapToWorld(0, 0).y);
    const right = geo.toMinimap(mapToWorld(32, 0).x, mapToWorld(32, 0).y);
    const bottom = geo.toMinimap(mapToWorld(32, 32).x, mapToWorld(32, 32).y);
    const left = geo.toMinimap(mapToWorld(0, 32).x, mapToWorld(0, 32).y);
    expect(top).toEqual({ x: 112, y: 0 });
    expect(right.x).toBeCloseTo(224);
    expect(bottom.y).toBeCloseTo(112);
    expect(left.x).toBeCloseTo(0);
  });

  it('ida y vuelta entre mundo y minimapa', () => {
    const p = geo.toWorld(...(Object.values(geo.toMinimap(300, 500)) as [number, number]));
    expect(p.x).toBeCloseTo(300);
    expect(p.y).toBeCloseTo(500);
  });

  it('en un mapa rectangular se centra sin deformar', () => {
    const wide = new MinimapGeometry(64, 16, 224, 112);
    const a = wide.toMinimap(mapToWorld(0, 0).x, 0);
    const b = wide.toMinimap(mapToWorld(64, 16).x, mapToWorld(64, 16).y);
    expect(a.y).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeLessThanOrEqual(112);
  });

  it('la transformación de casillas coincide con la proyección', () => {
    const [a, b, c, d, e, f] = geo.tileTransform();
    // El centro de la casilla (3, 5) en la imagen es (3.5, 5.5).
    const mx = a * 3.5 + c * 5.5 + e;
    const my = b * 3.5 + d * 5.5 + f;
    const w = mapToWorld(3.5, 5.5);
    const expected = geo.toMinimap(w.x, w.y);
    expect(mx).toBeCloseTo(expected.x);
    expect(my).toBeCloseTo(expected.y);
  });
});

describe('píxeles del terreno', () => {
  const green = [100, 200, 50] as const;

  it('usa el color de cada casilla y la niebla', () => {
    const levels = new Uint8Array([2, 1, 0, 2]);
    const px = terrainPixels(
      2,
      2,
      () => green,
      () => 0,
      levels,
    );
    expect([...px.slice(0, 4)]).toEqual([90, 180, 45, 255]);
    expect(px[4]).toBeCloseTo(100 * 0.9 * 0.42, 0);
    expect([...px.slice(8, 12)]).toEqual([0, 0, 0, 255]);
  });

  it('lo alto se ve más claro', () => {
    const px = terrainPixels(
      2,
      1,
      () => green,
      (i) => (i === 0 ? 0 : 5),
      null,
    );
    expect(px[4]!).toBeGreaterThan(px[0]!);
  });
});
