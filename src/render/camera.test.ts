import { describe, expect, it } from 'vitest';
import { CINEMATIC_ZOOMS } from '../sim/cinematics';
import { Camera, mapBounds, ZOOM_LEVELS } from './camera';

const BOUNDS = { minX: -1000, maxX: 1000, minY: -500, maxY: 500 };

describe('cámara', () => {
  it('pan: el mundo sigue al dedo, más despacio con más zoom', () => {
    const cam = new Camera(800, 600, BOUNDS, [1, 2], 1);
    cam.pan(100, -50);
    expect([cam.x, cam.y]).toEqual([-100, 50]);
    cam.zoomBy(2, 400, 300);
    cam.pan(100, 0);
    expect(cam.x).toBe(-150);
  });

  it('no sale de los límites del mapa', () => {
    const cam = new Camera(800, 600, BOUNDS);
    cam.pan(-1e6, 1e6);
    expect([cam.x, cam.y]).toEqual([1000, -500]);
  });

  it('screenToWorld y worldToScreen son inversas', () => {
    const cam = new Camera(800, 600, BOUNDS, [0.5, 1, 2], 2);
    cam.centerOn(123, -45);
    const w = cam.screenToWorld(10, 590);
    expect(cam.worldToScreen(w.x, w.y)).toEqual({ x: 10, y: 590 });
    expect(cam.screenToWorld(400, 300)).toEqual({ x: 123, y: -45 });
  });

  it('un paso de rueda (x2) sube un nivel', () => {
    const cam = new Camera(800, 600, BOUNDS);
    expect(cam.zoom).toBe(1);
    expect(cam.zoomBy(2, 400, 300)).toBe(true);
    expect(cam.zoom).toBe(2);
    cam.zoomBy(0.5, 400, 300);
    expect(cam.zoom).toBe(1);
  });

  it('las cinemáticas ponen el nivel de zoom más cercano al que piden', () => {
    // Los zooms que dejan pedir los mapas son los de la cámara.
    expect([...CINEMATIC_ZOOMS]).toEqual([...ZOOM_LEVELS]);
    const cam = new Camera(800, 600, BOUNDS);
    cam.setZoom(3);
    expect(cam.zoom).toBe(3);
    cam.setZoom(0.7);
    expect(cam.zoom).toBe(0.5);
    cam.setZoom(100);
    expect(cam.zoom).toBe(4);
  });

  it('el pellizco acumula hasta llegar al siguiente nivel, de uno en uno', () => {
    const cam = new Camera(800, 600, BOUNDS);
    expect(cam.zoomBy(1.1, 400, 300)).toBe(false);
    expect(cam.zoomBy(1.1, 400, 300)).toBe(false);
    expect(cam.zoomBy(1.2, 400, 300)).toBe(true);
    expect(cam.zoom).toBe(2);
    cam.zoomBy(100, 400, 300);
    expect(cam.zoom).toBe(3);
  });

  it('el punto bajo el dedo no se mueve al hacer zoom', () => {
    const cam = new Camera(800, 600, BOUNDS);
    cam.centerOn(0, 0);
    const before = cam.screenToWorld(600, 100);
    cam.zoomBy(2, 600, 100);
    const after = cam.screenToWorld(600, 100);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('en el zoom máximo no acumula más', () => {
    const cam = new Camera(800, 600, BOUNDS, [1, 2], 2);
    cam.zoomBy(10, 400, 300);
    expect(cam.zoomBy(0.7, 400, 300)).toBe(true);
    expect(cam.zoom).toBe(1);
  });

  it('transform da posición redondeada al píxel', () => {
    const cam = new Camera(801, 600, BOUNDS);
    cam.centerOn(10.3, 0);
    expect(cam.transform()).toEqual({ scale: 1, x: 390, y: 300 });
  });

  it('los límites del mapa cubren todo el rombo y el relieve', () => {
    const b = mapBounds({ width: 32, height: 32 });
    // 32 casillas de 48 píxeles (medio ancho) a cada lado; 32 de 24 (medio alto) por cada eje hacia abajo.
    expect(b.minX).toBe(-32 * 48);
    expect(b.maxX).toBe(32 * 48);
    expect(b.maxY).toBe(32 * 48);
    expect(b.minY).toBeLessThan(0);
  });
});
