import { MinimapGeometry } from '../render/minimap';

export interface MinimapCallbacks {
  /** Llevar la cámara a este punto (píxeles de mundo). */
  onCenter(wx: number, wy: number): void;
  /** Mandar la selección a este punto (píxeles de mundo). */
  onOrder(wx: number, wy: number): void;
}

/** Un punto del minimapa: una unidad o un edificio, en píxeles de mundo. */
export interface MinimapDot {
  wx: number;
  wy: number;
  color: string;
  selected: boolean;
  /** Lado en puntos (3 si no se da; más grande para los edificios). */
  size?: number;
}

/** Rectángulo que ve la cámara, en píxeles de mundo. */
export interface MinimapView {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Tamaño en puntos CSS: un rombo 2:1 como el mapa isométrico. */
export const MINIMAP_WIDTH = 224;
export const MINIMAP_HEIGHT = 112;
const LONG_PRESS_MS = 500;
/** Lo que se puede mover el dedo sin que deje de ser un toque (puntos CSS). */
const TAP_SLOP = 8;

/**
 * Minimapa: terreno con niebla, unidades y el rectángulo de la cámara.
 * Ratón: clic o arrastrar lleva la cámara; clic derecho manda la selección.
 * Dedo: tocar lleva la cámara, arrastrar la va moviendo y mantener pulsado
 * manda la selección (docs/CONTROLS.md).
 */
export class Minimap {
  readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly terrain: HTMLCanvasElement;
  private readonly geometry: MinimapGeometry;
  private readonly dpr: number;
  private press: {
    id: number;
    x: number;
    y: number;
    touch: boolean;
    dragging: boolean;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;

  constructor(
    parent: HTMLElement,
    private readonly mapWidth: number,
    private readonly mapHeight: number,
    private readonly callbacks: MinimapCallbacks,
  ) {
    const panel = document.createElement('div');
    panel.className = 'hud-minimap';
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Minimapa');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = MINIMAP_WIDTH * this.dpr;
    this.canvas.height = MINIMAP_HEIGHT * this.dpr;
    this.canvas.style.width = `${MINIMAP_WIDTH}px`;
    this.canvas.style.height = `${MINIMAP_HEIGHT}px`;
    panel.append(this.canvas);
    parent.append(panel);

    const context = this.canvas.getContext('2d');
    if (!context) throw new Error('El navegador no permite dibujar el minimapa');
    this.context = context;
    this.terrain = document.createElement('canvas');
    this.terrain.width = mapWidth;
    this.terrain.height = mapHeight;
    this.geometry = new MinimapGeometry(mapWidth, mapHeight, MINIMAP_WIDTH, MINIMAP_HEIGHT);
    this.listen();
  }

  /** Píxeles RGBA del terreno con la niebla, una casilla por píxel. */
  setTerrain(pixels: Uint8ClampedArray): void {
    const image = new ImageData(new Uint8ClampedArray(pixels), this.mapWidth, this.mapHeight);
    this.terrain.getContext('2d')?.putImageData(image, 0, 0);
  }

  draw(dots: readonly MinimapDot[], view: MinimapView): void {
    const ctx = this.context;
    const d = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = false;
    const [a, b, c, e, f, g] = this.geometry.tileTransform();
    ctx.setTransform(a * d, b * d, c * d, e * d, f * d, g * d);
    ctx.drawImage(this.terrain, 0, 0);

    ctx.setTransform(d, 0, 0, d, 0, 0);
    for (const dot of dots) {
      const p = this.geometry.toMinimap(dot.wx, dot.wy);
      const size = dot.size ?? 3;
      const half = Math.floor(size / 2);
      ctx.fillStyle = dot.selected ? '#ffffff' : dot.color;
      ctx.fillRect(Math.round(p.x) - half, Math.round(p.y) - half, size, size);
    }
    const p0 = this.geometry.toMinimap(view.x0, view.y0);
    const p1 = this.geometry.toMinimap(view.x1, view.y1);
    ctx.strokeStyle = '#f1e6c4';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.round(p0.x) + 0.5,
      Math.round(p0.y) + 0.5,
      Math.round(p1.x - p0.x),
      Math.round(p1.y - p0.y),
    );
  }

  private listen(): void {
    const canvas = this.canvas;
    const local = (e: PointerEvent): { x: number; y: number } => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * MINIMAP_WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * MINIMAP_HEIGHT,
      };
    };
    const world = (p: { x: number; y: number }) => this.geometry.toWorld(p.x, p.y);

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = local(e);
      if (e.pointerType === 'mouse' && e.button === 2) {
        const w = world(p);
        this.callbacks.onOrder(w.x, w.y);
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Los eventos sintéticos de los tests no se pueden capturar.
      }
      this.cancelPress();
      const touch = e.pointerType !== 'mouse';
      this.press = { id: e.pointerId, ...p, touch, dragging: !touch, timer: null };
      if (!touch) {
        // Con ratón, la cámara salta en cuanto se pulsa.
        const w = world(p);
        this.callbacks.onCenter(w.x, w.y);
        return;
      }
      this.press.timer = setTimeout(() => {
        const press = this.press;
        if (!press || press.dragging) return;
        const w = world(press);
        this.callbacks.onOrder(w.x, w.y);
        this.press = null;
      }, LONG_PRESS_MS);
    });

    canvas.addEventListener('pointermove', (e) => {
      const press = this.press;
      if (!press || press.id !== e.pointerId) return;
      const p = local(e);
      if (!press.dragging && Math.abs(p.x - press.x) + Math.abs(p.y - press.y) > TAP_SLOP) {
        press.dragging = true;
        if (press.timer) clearTimeout(press.timer);
      }
      if (press.dragging) {
        const w = world(p);
        this.callbacks.onCenter(w.x, w.y);
      }
    });

    const end = (e: PointerEvent): void => {
      const press = this.press;
      if (!press || press.id !== e.pointerId) return;
      // Un toque corto con el dedo lleva la cámara al soltar.
      if (press.touch && !press.dragging && e.type === 'pointerup') {
        const w = world(local(e));
        this.callbacks.onCenter(w.x, w.y);
      }
      this.cancelPress();
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  }

  private cancelPress(): void {
    if (this.press?.timer) clearTimeout(this.press.timer);
    this.press = null;
  }
}
