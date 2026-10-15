/**
 * Tamaño de una casilla isométrica 2:1 en píxeles de mundo: el del arte
 * (tools/art/config.json, `tileWidth`). Un píxel de mundo es un píxel del arte.
 */
export const TILE_WIDTH = 96;
export const TILE_HEIGHT = TILE_WIDTH / 2;
/** Píxeles que sube en pantalla cada nivel de altura del terreno. */
export const HEIGHT_STEP = 18;

export interface WorldPoint {
  x: number;
  y: number;
}

/**
 * Punto continuo del mapa (x, y) a altura `h` (niveles) a píxeles de mundo.
 * La casilla (i, j) ocupa [i, i+1) x [j, j+1): su centro es (i + 0.5, j + 0.5).
 */
export function mapToWorld(x: number, y: number, h = 0): WorldPoint {
  return {
    x: ((x - y) * TILE_WIDTH) / 2,
    y: ((x + y) * TILE_HEIGHT) / 2 - h * HEIGHT_STEP,
  };
}

/** Inversa de `mapToWorld` suponiendo que el punto está a altura `h`. */
export function worldToMap(wx: number, wy: number, h = 0): WorldPoint {
  const diff = wx / (TILE_WIDTH / 2); // x - y
  const sum = (wy + h * HEIGHT_STEP) / (TILE_HEIGHT / 2); // x + y
  return { x: (sum + diff) / 2, y: (sum - diff) / 2 };
}

/**
 * Punto del mapa que se ve bajo un punto de pantalla, teniendo en cuenta el relieve:
 * se parte del suelo a altura 0 y se corrige con la altura real hasta que converge.
 */
export function pickMap(
  wx: number,
  wy: number,
  heightAt: (x: number, y: number) => number,
  iterations = 10,
): WorldPoint {
  let point = worldToMap(wx, wy, 0);
  for (let k = 0; k < iterations; k++) {
    const next = worldToMap(wx, wy, heightAt(point.x, point.y));
    const moved = Math.abs(next.x - point.x) + Math.abs(next.y - point.y);
    point = next;
    if (moved < 1e-4) break;
  }
  return point;
}

/** Orden de dibujo (pintor): lo que está más abajo en el suelo se dibuja encima. */
export function depthOf(x: number, y: number): number {
  return x + y;
}
