import type { Domain, Rules } from './rules';

/**
 * Mapa de la simulación. Coordenadas continuas: la casilla (i, j) ocupa
 * [i, i+1) x [j, j+1). Se guarda igual que en el archivo de mapa:
 * - `terrain`: `height` filas de `width` caracteres (un carácter por tipo de terreno).
 * - `heights`: `height + 1` filas de `width + 1` dígitos (altura de cada esquina, 0-9).
 */
export interface MapState {
  width: number;
  height: number;
  terrain: string[];
  heights: string[];
}

export const MAX_HEIGHT = 9;

/** Las coordenadas válidas van de 0 a justo antes del borde (la última casilla es size - 1). */
export const MAP_EDGE = 1e-3;

/** Ajusta una coordenada al mapa (`size` es el ancho o el alto). */
export function clampToMap(value: number, size: number): number {
  const max = size - MAP_EDGE;
  return value < 0 ? 0 : value > max ? max : value;
}

/** Mapa plano de un único terreno (útil para tests y escenas de prueba). */
export function flatMap(width: number, height: number, terrainChar = 'h', level = 0): MapState {
  return {
    width,
    height,
    terrain: Array.from({ length: height }, () => terrainChar.repeat(width)),
    heights: Array.from({ length: height + 1 }, () => String(level).repeat(width + 1)),
  };
}

/** Carácter de terreno de la casilla (i, j); fuera del mapa devuelve el borde más cercano. */
export function tileAt(map: MapState, i: number, j: number): string {
  const ci = clampIndex(i, map.width - 1);
  const cj = clampIndex(j, map.height - 1);
  return map.terrain[cj]?.[ci] ?? '';
}

/** Altura de la esquina (i, j) de la rejilla de vértices. */
export function vertexHeight(map: MapState, i: number, j: number): number {
  const ci = clampIndex(i, map.width);
  const cj = clampIndex(j, map.height);
  const code = map.heights[cj]?.charCodeAt(ci) ?? 48;
  return code - 48;
}

/** Altura del terreno en un punto continuo, interpolando las cuatro esquinas de su casilla. */
export function heightAt(map: MapState, x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const h00 = vertexHeight(map, i, j);
  const h10 = vertexHeight(map, i + 1, j);
  const h01 = vertexHeight(map, i, j + 1);
  const h11 = vertexHeight(map, i + 1, j + 1);
  const top = h00 + (h10 - h00) * fx;
  const bottom = h01 + (h11 - h01) * fx;
  return top + (bottom - top) * fy;
}

/** ¿Puede una unidad de ese dominio estar en el punto (x, y)? */
export function isPassable(
  map: MapState,
  rules: Rules,
  domain: Domain,
  x: number,
  y: number,
): boolean {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
  const terrain = rules.terrains[tileAt(map, Math.floor(x), Math.floor(y))];
  if (!terrain) return false;
  return domain === 'land' ? terrain.land : terrain.water;
}

function clampIndex(value: number, max: number): number {
  return value < 0 ? 0 : value > max ? max : value;
}
