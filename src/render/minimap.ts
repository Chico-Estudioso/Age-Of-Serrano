import { FOG_BRIGHTNESS } from './terrain-geometry';
import { TILE_HEIGHT, TILE_WIDTH, type WorldPoint } from './iso';

/**
 * Conversión entre píxeles de mundo y píxeles del minimapa. El minimapa es la
 * vista isométrica entera en pequeño (un rombo 2:1), así el rectángulo de la
 * cámara también es un rectángulo en el minimapa.
 */
export class MinimapGeometry {
  readonly scale: number;
  private readonly minX: number;
  private readonly minY: number;
  private readonly offsetX: number;
  private readonly offsetY: number;

  constructor(mapWidth: number, mapHeight: number, width: number, height: number) {
    // Rombo del mapa a altura 0: de (-alto, 0) a (ancho, ancho + alto) en medias casillas.
    this.minX = (-mapHeight * TILE_WIDTH) / 2;
    const maxX = (mapWidth * TILE_WIDTH) / 2;
    this.minY = 0;
    const maxY = ((mapWidth + mapHeight) * TILE_HEIGHT) / 2;
    this.scale = Math.min(width / (maxX - this.minX), height / (maxY - this.minY));
    this.offsetX = (width - (maxX - this.minX) * this.scale) / 2;
    this.offsetY = (height - (maxY - this.minY) * this.scale) / 2;
  }

  toMinimap(wx: number, wy: number): WorldPoint {
    return {
      x: (wx - this.minX) * this.scale + this.offsetX,
      y: (wy - this.minY) * this.scale + this.offsetY,
    };
  }

  toWorld(mx: number, my: number): WorldPoint {
    return {
      x: (mx - this.offsetX) / this.scale + this.minX,
      y: (my - this.offsetY) / this.scale + this.minY,
    };
  }

  /**
   * Transformación (para `setTransform` de un lienzo 2D) que lleva una imagen
   * de una casilla por píxel, con la casilla (i, j) en el píxel (i, j), a su
   * rombo en el minimapa.
   */
  tileTransform(): [number, number, number, number, number, number] {
    const s = this.scale;
    return [
      (TILE_WIDTH / 2) * s,
      (TILE_HEIGHT / 2) * s,
      (-TILE_WIDTH / 2) * s,
      (TILE_HEIGHT / 2) * s,
      -this.minX * s + this.offsetX,
      -this.minY * s + this.offsetY,
    ];
  }
}

/**
 * Píxeles RGBA del terreno, una casilla por píxel: el color del terreno, algo
 * más claro cuanto más alto, y oscurecido por la niebla (`levels`: 0 oculto,
 * 1 explorado, 2 visible).
 */
export function terrainPixels(
  width: number,
  height: number,
  colorAt: (i: number, j: number) => readonly [number, number, number],
  heightAt: (i: number, j: number) => number,
  levels: Uint8Array | null,
  out = new Uint8ClampedArray(width * height * 4),
): Uint8ClampedArray {
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const n = j * width + i;
      const fog = levels ? FOG_BRIGHTNESS[levels[n] as 0 | 1 | 2] : 1;
      const shade = (0.9 + 0.03 * heightAt(i, j)) * fog;
      const [r, g, b] = colorAt(i, j);
      out[n * 4] = r * shade;
      out[n * 4 + 1] = g * shade;
      out[n * 4 + 2] = b * shade;
      out[n * 4 + 3] = 255;
    }
  }
  return out;
}
