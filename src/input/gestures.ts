import type { InputAction, PointerInput, WheelInput } from './types';

/** Distancia (px) a partir de la cual pulsar y mover deja de ser un clic. */
export const DRAG_THRESHOLD = 8;
export const LONG_PRESS_MS = 450;
export const DOUBLE_TAP_MS = 300;
export const DOUBLE_TAP_DISTANCE = 24;
/** Zoom por cada paso de rueda. */
export const WHEEL_ZOOM = 2;

type Mode =
  | 'idle'
  | 'mousePending'
  | 'mouseBox'
  | 'mousePan'
  | 'mouseRight'
  | 'ignore'
  | 'touchPending'
  | 'touchBox'
  | 'touchHeld'
  | 'touchPan'
  | 'twoFingers';

interface Point {
  x: number;
  y: number;
}

/**
 * Convierte eventos de puntero en acciones abstractas (docs/CONTROLS.md).
 * - Ratón: clic izquierdo = toque, arrastrar = caja, derecho = orden, central = cámara, rueda = zoom.
 * - Táctil: toque (orden contextual), doble toque, mantener pulsado, un dedo = caja,
 *   dos dedos = cámara y pellizco = zoom. Con `oneFingerPan` (el esquema
 *   alternativo), un dedo mueve la cámara y la caja se dibuja manteniendo
 *   pulsado y arrastrando después.
 * Es puro: el tiempo llega en los eventos y en `tick`, para poder probarlo sin navegador.
 */
export class GestureRecognizer {
  private mode: Mode = 'idle';
  private start = { x: 0, y: 0, t: 0, id: -1, shift: false };
  private last: Point = { x: 0, y: 0 };
  private readonly touches = new Map<number, Point>();
  private pinch = { distance: 0, mid: { x: 0, y: 0 } };
  private lastTap: { x: number; y: number; t: number } | null = null;

  /** `oneFingerPan`: un dedo mueve la cámara (y la caja, mantener pulsado y arrastrar). */
  constructor(public oneFingerPan = false) {}

  handle(event: PointerInput | WheelInput): InputAction[] {
    if (event.kind === 'wheel') {
      if (event.deltaY === 0) return [];
      const factor = event.deltaY < 0 ? WHEEL_ZOOM : 1 / WHEEL_ZOOM;
      return [{ type: 'zoom', factor, x: event.x, y: event.y }];
    }
    return event.pointerType === 'mouse' ? this.mouse(event) : this.touch(event);
  }

  /** Llamar cada fotograma: detecta "mantener pulsado" aunque no lleguen eventos. */
  tick(now: number): InputAction[] {
    if (this.mode === 'touchPending' && now - this.start.t >= LONG_PRESS_MS) {
      this.mode = 'touchHeld';
      return [{ type: 'longPress', x: this.start.x, y: this.start.y }];
    }
    return [];
  }

  private mouse(e: PointerInput): InputAction[] {
    switch (e.kind) {
      case 'down':
        if (this.mode !== 'idle') return [];
        this.start = { x: e.x, y: e.y, t: e.t, id: e.id, shift: e.shift };
        this.last = { x: e.x, y: e.y };
        this.mode = e.button === 0 ? 'mousePending' : e.button === 1 ? 'mousePan' : 'mouseRight';
        return [];
      case 'move': {
        const out: InputAction[] = [];
        if (this.mode === 'mousePan') {
          out.push({ type: 'pan', dx: e.x - this.last.x, dy: e.y - this.last.y });
        } else if (this.mode === 'mousePending' && this.movedFromStart(e)) {
          this.mode = 'mouseBox';
        } else if (this.mode === 'mouseRight' && this.movedFromStart(e)) {
          this.mode = 'ignore';
        }
        if (this.mode === 'mouseBox') out.push(this.box(e, false));
        this.last = { x: e.x, y: e.y };
        return out;
      }
      case 'up':
      case 'cancel': {
        const mode = this.mode;
        this.mode = 'idle';
        if (e.kind === 'cancel') return mode === 'mouseBox' ? [{ type: 'boxCancel' }] : [];
        if (mode === 'mousePending') return this.tap(e, false);
        if (mode === 'mouseBox') return [this.box(e, true)];
        if (mode === 'mouseRight') return [{ type: 'command', x: e.x, y: e.y }];
        return [];
      }
    }
  }

  private touch(e: PointerInput): InputAction[] {
    switch (e.kind) {
      case 'down': {
        this.touches.set(e.id, { x: e.x, y: e.y });
        if (this.touches.size === 1) {
          this.mode = 'touchPending';
          this.start = { x: e.x, y: e.y, t: e.t, id: e.id, shift: false };
          return [];
        }
        // Segundo dedo: pasa a mover la cámara y anula la caja si la había.
        const cancel: InputAction[] = this.mode === 'touchBox' ? [{ type: 'boxCancel' }] : [];
        this.mode = 'twoFingers';
        this.resetPinch();
        return cancel;
      }
      case 'move': {
        if (!this.touches.has(e.id)) return [];
        this.touches.set(e.id, { x: e.x, y: e.y });
        if (this.mode === 'twoFingers') return this.pinchStep();
        if (e.id !== this.start.id) return [];
        const out: InputAction[] = [];
        if (this.mode === 'touchPending' && this.movedFromStart(e)) {
          // Arrastrar enseguida: caja o, en el esquema alternativo, cámara.
          this.mode = this.oneFingerPan ? 'touchPan' : 'touchBox';
          if (this.oneFingerPan) this.last = { x: this.start.x, y: this.start.y };
        } else if (this.mode === 'touchHeld' && this.oneFingerPan && this.movedFromStart(e)) {
          // Mantener pulsado y arrastrar: la caja del esquema alternativo.
          this.mode = 'touchBox';
        }
        if (this.mode === 'touchPan') {
          out.push({ type: 'pan', dx: e.x - this.last.x, dy: e.y - this.last.y });
          this.last = { x: e.x, y: e.y };
        }
        if (this.mode === 'touchBox') out.push(this.box(e, false));
        return out;
      }
      case 'up':
      case 'cancel': {
        this.touches.delete(e.id);
        const mode = this.mode;
        if (mode === 'twoFingers') {
          if (this.touches.size === 0) this.mode = 'idle';
          else if (this.touches.size >= 2) this.resetPinch();
          // Con un dedo restante no se hace nada hasta levantar todos.
          return [];
        }
        if (e.id !== this.start.id) return [];
        this.mode = 'idle';
        if (e.kind === 'cancel') return mode === 'touchBox' ? [{ type: 'boxCancel' }] : [];
        if (mode === 'touchPending') return this.tap(e, true);
        if (mode === 'touchBox') return [this.box(e, true)];
        return [];
      }
    }
  }

  private tap(e: PointerInput, contextual: boolean): InputAction[] {
    const out: InputAction[] = [
      { type: 'tap', x: e.x, y: e.y, additive: this.start.shift, contextual },
    ];
    const prev = this.lastTap;
    if (
      prev &&
      e.t - prev.t <= DOUBLE_TAP_MS &&
      Math.abs(e.x - prev.x) + Math.abs(e.y - prev.y) <= DOUBLE_TAP_DISTANCE
    ) {
      out.push({ type: 'doubleTap', x: e.x, y: e.y });
      this.lastTap = null;
    } else {
      this.lastTap = { x: e.x, y: e.y, t: e.t };
    }
    return out;
  }

  private box(e: PointerInput, final: boolean): InputAction {
    return {
      type: 'box',
      x0: this.start.x,
      y0: this.start.y,
      x1: e.x,
      y1: e.y,
      additive: this.start.shift,
      final,
    };
  }

  private movedFromStart(e: PointerInput): boolean {
    return Math.abs(e.x - this.start.x) + Math.abs(e.y - this.start.y) > DRAG_THRESHOLD;
  }

  private firstTwo(): [Point, Point] | null {
    const [a, b] = [...this.touches.values()];
    return a && b ? [a, b] : null;
  }

  private resetPinch(): void {
    const pair = this.firstTwo();
    if (!pair) return;
    this.pinch = { distance: distance(pair[0], pair[1]), mid: midpoint(pair[0], pair[1]) };
  }

  private pinchStep(): InputAction[] {
    const pair = this.firstTwo();
    if (!pair) return [];
    const mid = midpoint(pair[0], pair[1]);
    const dist = distance(pair[0], pair[1]);
    const out: InputAction[] = [];
    const dx = mid.x - this.pinch.mid.x;
    const dy = mid.y - this.pinch.mid.y;
    if (dx !== 0 || dy !== 0) out.push({ type: 'pan', dx, dy });
    if (this.pinch.distance > 0 && dist > 0 && dist !== this.pinch.distance) {
      out.push({ type: 'zoom', factor: dist / this.pinch.distance, x: mid.x, y: mid.y });
    }
    this.pinch = { distance: dist, mid };
    return out;
  }
}

/** Dirección de desplazamiento al acercar el ratón al borde de la pantalla (-1, 0 o 1 por eje). */
export function edgePan(
  x: number,
  y: number,
  width: number,
  height: number,
  margin = 12,
): { dx: number; dy: number } {
  const dx = x <= margin ? -1 : x >= width - margin ? 1 : 0;
  const dy = y <= margin ? -1 : y >= height - margin ? 1 : 0;
  return { dx, dy };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
