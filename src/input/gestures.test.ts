import { describe, expect, it } from 'vitest';
import { DOUBLE_TAP_MS, edgePan, GestureRecognizer, LONG_PRESS_MS, WHEEL_ZOOM } from './gestures';
import type { PointerInput } from './types';

function ev(
  kind: PointerInput['kind'],
  x: number,
  y: number,
  t: number,
  extra: Partial<PointerInput> = {},
): PointerInput {
  return { kind, x, y, t, id: 1, pointerType: 'mouse', button: 0, shift: false, ...extra };
}

const touch = (kind: PointerInput['kind'], id: number, x: number, y: number, t = 0) =>
  ev(kind, x, y, t, { id, pointerType: 'touch' });

describe('ratón', () => {
  it('clic izquierdo = toque no contextual', () => {
    const g = new GestureRecognizer();
    g.handle(ev('down', 10, 10, 0));
    expect(g.handle(ev('up', 11, 10, 50))).toEqual([
      { type: 'tap', x: 11, y: 10, additive: false, contextual: false },
    ]);
  });

  it('mayúsculas + clic añade a la selección', () => {
    const g = new GestureRecognizer();
    g.handle(ev('down', 10, 10, 0, { shift: true }));
    expect(g.handle(ev('up', 10, 10, 50))[0]).toMatchObject({ additive: true });
  });

  it('arrastrar con el izquierdo dibuja una caja y la cierra al soltar', () => {
    const g = new GestureRecognizer();
    g.handle(ev('down', 10, 10, 0));
    expect(g.handle(ev('move', 14, 12, 10))).toEqual([]);
    expect(g.handle(ev('move', 60, 40, 20))).toEqual([
      { type: 'box', x0: 10, y0: 10, x1: 60, y1: 40, additive: false, final: false },
    ]);
    expect(g.handle(ev('up', 80, 50, 30))).toEqual([
      { type: 'box', x0: 10, y0: 10, x1: 80, y1: 50, additive: false, final: true },
    ]);
  });

  it('doble clic', () => {
    const g = new GestureRecognizer();
    g.handle(ev('down', 10, 10, 0));
    g.handle(ev('up', 10, 10, 20));
    g.handle(ev('down', 12, 10, 100));
    const out = g.handle(ev('up', 12, 10, 120));
    expect(out.map((a) => a.type)).toEqual(['tap', 'doubleTap']);
  });

  it('dos clics separados no son doble clic', () => {
    const g = new GestureRecognizer();
    g.handle(ev('down', 10, 10, 0));
    g.handle(ev('up', 10, 10, 20));
    g.handle(ev('down', 10, 10, 20 + DOUBLE_TAP_MS + 50));
    expect(g.handle(ev('up', 10, 10, 30 + DOUBLE_TAP_MS + 50)).map((a) => a.type)).toEqual(['tap']);
  });

  it('clic derecho = orden; si se arrastra, nada', () => {
    const g = new GestureRecognizer();
    g.handle(ev('down', 30, 30, 0, { button: 2 }));
    expect(g.handle(ev('up', 30, 31, 50, { button: 2 }))).toEqual([
      { type: 'command', x: 30, y: 31 },
    ]);
    g.handle(ev('down', 30, 30, 100, { button: 2 }));
    g.handle(ev('move', 80, 30, 110, { button: 2 }));
    expect(g.handle(ev('up', 80, 30, 120, { button: 2 }))).toEqual([]);
  });

  it('arrastrar con el botón central mueve la cámara', () => {
    const g = new GestureRecognizer();
    g.handle(ev('down', 100, 100, 0, { button: 1 }));
    expect(g.handle(ev('move', 90, 120, 10, { button: 1 }))).toEqual([
      { type: 'pan', dx: -10, dy: 20 },
    ]);
  });

  it('mover el ratón sin pulsar no produce acciones', () => {
    expect(new GestureRecognizer().handle(ev('move', 50, 50, 0))).toEqual([]);
  });

  it('la rueda hace zoom por pasos', () => {
    const g = new GestureRecognizer();
    expect(g.handle({ kind: 'wheel', x: 5, y: 6, deltaY: -100 })).toEqual([
      { type: 'zoom', factor: WHEEL_ZOOM, x: 5, y: 6 },
    ]);
    expect(g.handle({ kind: 'wheel', x: 5, y: 6, deltaY: 3 })[0]).toMatchObject({
      factor: 1 / WHEEL_ZOOM,
    });
  });
});

describe('táctil', () => {
  it('toque = acción contextual (seleccionar u ordenar)', () => {
    const g = new GestureRecognizer();
    g.handle(touch('down', 1, 50, 50));
    expect(g.handle(touch('up', 1, 52, 51, 80))).toEqual([
      { type: 'tap', x: 52, y: 51, additive: false, contextual: true },
    ]);
  });

  it('doble toque', () => {
    const g = new GestureRecognizer();
    g.handle(touch('down', 1, 50, 50, 0));
    g.handle(touch('up', 1, 50, 50, 60));
    g.handle(touch('down', 2, 55, 52, 150));
    expect(g.handle(touch('up', 2, 55, 52, 200)).map((a) => a.type)).toEqual(['tap', 'doubleTap']);
  });

  it('mantener pulsado sin moverse', () => {
    const g = new GestureRecognizer();
    g.handle(touch('down', 1, 50, 50, 1000));
    expect(g.tick(1000 + LONG_PRESS_MS - 1)).toEqual([]);
    expect(g.tick(1000 + LONG_PRESS_MS)).toEqual([{ type: 'longPress', x: 50, y: 50 }]);
    expect(g.tick(1000 + LONG_PRESS_MS + 100)).toEqual([]);
    // Al soltar después no hay toque.
    expect(g.handle(touch('up', 1, 50, 50, 2000))).toEqual([]);
  });

  it('un dedo arrastrando dibuja la caja de selección', () => {
    const g = new GestureRecognizer();
    g.handle(touch('down', 1, 100, 100));
    expect(g.handle(touch('move', 1, 160, 150, 50))).toEqual([
      { type: 'box', x0: 100, y0: 100, x1: 160, y1: 150, additive: false, final: false },
    ]);
    expect(g.handle(touch('up', 1, 170, 160, 90))[0]).toMatchObject({ type: 'box', final: true });
    // Arrastrar no cuenta como mantener pulsado.
    expect(g.tick(5000)).toEqual([]);
  });

  it('dos dedos mueven la cámara y anulan la caja', () => {
    const g = new GestureRecognizer();
    g.handle(touch('down', 1, 100, 100));
    g.handle(touch('move', 1, 140, 130));
    expect(g.handle(touch('down', 2, 200, 100))).toEqual([{ type: 'boxCancel' }]);
    // Ambos dedos se desplazan 10 px a la derecha.
    g.handle(touch('move', 1, 150, 130));
    const out = g.handle(touch('move', 2, 210, 100));
    expect(out.find((a) => a.type === 'pan')).toEqual({ type: 'pan', dx: 5, dy: 0 });
  });

  it('pellizcar hace zoom alrededor del punto medio', () => {
    const g = new GestureRecognizer();
    g.handle(touch('down', 1, 100, 100));
    g.handle(touch('down', 2, 200, 100));
    g.handle(touch('move', 1, 50, 100));
    const out = g.handle(touch('move', 2, 250, 100));
    const zoom = out.find((a) => a.type === 'zoom');
    expect(zoom).toMatchObject({ type: 'zoom', x: 150, y: 100 });
    expect(zoom && 'factor' in zoom ? zoom.factor : 0).toBeCloseTo(200 / 150);
  });

  it('al levantar un dedo de dos no se selecciona nada hasta soltar todos', () => {
    const g = new GestureRecognizer();
    g.handle(touch('down', 1, 100, 100));
    g.handle(touch('down', 2, 200, 100));
    expect(g.handle(touch('up', 2, 200, 100))).toEqual([]);
    expect(g.handle(touch('move', 1, 300, 300))).toEqual([]);
    expect(g.handle(touch('up', 1, 300, 300))).toEqual([]);
    // Y después todo vuelve a la normalidad.
    g.handle(touch('down', 3, 10, 10, 1000));
    expect(g.handle(touch('up', 3, 10, 10, 1050))[0]).toMatchObject({ type: 'tap' });
  });
});

describe('edgePan', () => {
  it('mueve la cámara al acercar el ratón al borde', () => {
    expect(edgePan(5, 300, 800, 600)).toEqual({ dx: -1, dy: 0 });
    expect(edgePan(795, 595, 800, 600)).toEqual({ dx: 1, dy: 1 });
    expect(edgePan(400, 300, 800, 600)).toEqual({ dx: 0, dy: 0 });
  });
});

describe('esquema táctil alternativo: un dedo mueve la cámara', () => {
  it('arrastrar con un dedo mueve la cámara y no hace caja ni toque', () => {
    const g = new GestureRecognizer(true);
    g.handle(touch('down', 1, 100, 100, 0));
    expect(g.handle(touch('move', 1, 104, 100, 10))).toEqual([]);
    expect(g.handle(touch('move', 1, 130, 110, 20))).toEqual([{ type: 'pan', dx: 30, dy: 10 }]);
    expect(g.handle(touch('move', 1, 140, 120, 30))).toEqual([{ type: 'pan', dx: 10, dy: 10 }]);
    expect(g.handle(touch('up', 1, 140, 120, 40))).toEqual([]);
  });

  it('mantener pulsado y arrastrar dibuja la caja', () => {
    const g = new GestureRecognizer(true);
    g.handle(touch('down', 1, 100, 100, 1000));
    expect(g.tick(1000 + LONG_PRESS_MS)).toEqual([{ type: 'longPress', x: 100, y: 100 }]);
    expect(g.handle(touch('move', 1, 200, 160, 1600))).toEqual([
      { type: 'box', x0: 100, y0: 100, x1: 200, y1: 160, additive: false, final: false },
    ]);
    expect(g.handle(touch('up', 1, 210, 170, 1700))).toEqual([
      { type: 'box', x0: 100, y0: 100, x1: 210, y1: 170, additive: false, final: true },
    ]);
  });

  it('tocar sigue siendo tocar, y se puede cambiar de esquema en marcha', () => {
    const g = new GestureRecognizer(true);
    g.handle(touch('down', 1, 50, 50, 0));
    expect(g.handle(touch('up', 1, 51, 50, 50))).toEqual([
      { type: 'tap', x: 51, y: 50, additive: false, contextual: true },
    ]);
    g.oneFingerPan = false;
    g.handle(touch('down', 1, 50, 50, 1000));
    g.handle(touch('move', 1, 80, 50, 1010));
    expect(g.handle(touch('up', 1, 80, 50, 1020))).toEqual([
      { type: 'box', x0: 50, y0: 50, x1: 80, y1: 50, additive: false, final: true },
    ]);
  });
});
