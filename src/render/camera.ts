import type { MapState } from '../sim/terrain';
import { MAX_HEIGHT } from '../sim/terrain';
import { HEIGHT_STEP, mapToWorld, type WorldPoint } from './iso';

/**
 * Niveles de zoom (píxeles de pantalla CSS por píxel de mundo). Con pixel art solo
 * se ven nítidos los múltiplos exactos; 0,5 sirve de vista general.
 */
export const ZOOM_LEVELS = [0.5, 1, 2, 3, 4] as const;

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Rectángulo del mundo (en píxeles) que ocupa el mapa, incluido el relieve máximo. */
export function mapBounds(map: Pick<MapState, 'width' | 'height'>): Bounds {
  const left = mapToWorld(0, map.height);
  const right = mapToWorld(map.width, 0);
  const bottom = mapToWorld(map.width, map.height);
  return { minX: left.x, maxX: right.x, minY: -MAX_HEIGHT * HEIGHT_STEP, maxY: bottom.y };
}

/** Cámara 2D: qué punto del mundo está en el centro de la pantalla y con qué zoom. */
export class Camera {
  /** Punto del mundo en el centro de la pantalla. */
  x = 0;
  y = 0;
  private level: number;
  /** Zoom acumulado de un pellizco que aún no llega al siguiente nivel. */
  private pending = 1;

  constructor(
    public viewWidth: number,
    public viewHeight: number,
    private readonly bounds: Bounds,
    private readonly levels: readonly number[] = ZOOM_LEVELS,
    startZoom = 1,
  ) {
    const index = levels.indexOf(startZoom);
    this.level = index >= 0 ? index : 0;
  }

  get zoom(): number {
    return this.levels[this.level] ?? 1;
  }

  resize(width: number, height: number): void {
    this.viewWidth = width;
    this.viewHeight = height;
  }

  /** Pone el nivel de zoom más cercano a `zoom` (lo usan las cinemáticas). */
  setZoom(zoom: number): void {
    let best = 0;
    this.levels.forEach((z, k) => {
      if (Math.abs(z - zoom) < Math.abs((this.levels[best] ?? 1) - zoom)) best = k;
    });
    this.level = best;
    this.pending = 1;
    this.clamp();
  }

  centerOn(wx: number, wy: number): void {
    this.x = wx;
    this.y = wy;
    this.clamp();
  }

  /** Desplaza la vista (dx, dy píxeles de pantalla): el mundo sigue al dedo. */
  pan(dx: number, dy: number): void {
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.clamp();
  }

  /**
   * Acumula un factor de zoom y cambia como mucho un nivel por llamada, manteniendo
   * quieto el punto del mundo que hay bajo (sx, sy). Devuelve si ha cambiado.
   */
  zoomBy(factor: number, sx: number, sy: number): boolean {
    this.pending *= factor;
    const current = this.zoom;
    const up = this.levels[this.level + 1];
    const down = this.levels[this.level - 1];
    let next = this.level;
    if (up !== undefined && this.pending >= Math.sqrt(up / current)) next++;
    else if (down !== undefined && this.pending <= Math.sqrt(down / current)) next--;
    else {
      // En los extremos no se acumula más allá del límite.
      if (up === undefined) this.pending = Math.min(this.pending, 1);
      if (down === undefined) this.pending = Math.max(this.pending, 1);
      return false;
    }
    const anchor = this.screenToWorld(sx, sy);
    this.level = next;
    this.pending = 1;
    const moved = this.screenToWorld(sx, sy);
    this.x += anchor.x - moved.x;
    this.y += anchor.y - moved.y;
    this.clamp();
    return true;
  }

  screenToWorld(sx: number, sy: number): WorldPoint {
    return {
      x: this.x + (sx - this.viewWidth / 2) / this.zoom,
      y: this.y + (sy - this.viewHeight / 2) / this.zoom,
    };
  }

  worldToScreen(wx: number, wy: number): WorldPoint {
    return {
      x: (wx - this.x) * this.zoom + this.viewWidth / 2,
      y: (wy - this.y) * this.zoom + this.viewHeight / 2,
    };
  }

  /** Escala y posición (redondeada a píxel) que hay que dar al contenedor del mundo. */
  transform(): { scale: number; x: number; y: number } {
    return {
      scale: this.zoom,
      x: Math.round(this.viewWidth / 2 - this.x * this.zoom),
      y: Math.round(this.viewHeight / 2 - this.y * this.zoom),
    };
  }

  private clamp(): void {
    const b = this.bounds;
    this.x = Math.min(b.maxX, Math.max(b.minX, this.x));
    this.y = Math.min(b.maxY, Math.max(b.minY, this.y));
  }
}
