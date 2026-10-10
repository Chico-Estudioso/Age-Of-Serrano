/** Tamaño de una casilla isométrica 2:1 en píxeles de mundo. */
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = TILE_WIDTH / 2;

/**
 * Vértices (x, y alternados) de un rombo 2:1 centrado en el origen:
 * arriba, derecha, abajo, izquierda.
 */
export function diamondPoints(width: number, height = width / 2): number[] {
  const hw = width / 2;
  const hh = height / 2;
  return [0, -hh, hw, 0, 0, hh, -hw, 0];
}
