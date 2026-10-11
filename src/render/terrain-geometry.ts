import { type MapState, tileAt, vertexHeight } from '../sim/terrain';
import { mapToWorld } from './iso';

/** Casillas por lado de cada trozo de terreno (una malla por trozo). */
export const CHUNK_SIZE = 32;

/** Cuánto mide un nivel de altura en casillas, para calcular pendientes. */
const LEVEL_IN_TILES = 0.31;
/** Dirección hacia el sol: arriba a la izquierda de la pantalla y por encima. */
const LIGHT = normalize([-0.55, -0.25, 0.8]);

export type Rgb = readonly [number, number, number];

export interface TerrainLook {
  /** Color base (0-1). */
  color: Rgb;
  /** El agua no se sombrea por pendiente. */
  water: boolean;
}

export interface TerrainGeometryData {
  /** x, y por vértice (píxeles de mundo). */
  positions: Float32Array;
  /** r, g, b por vértice (0-1), sin niebla. */
  colors: Float32Array;
  /** Esquina de la rejilla (i, j) de cada vértice, para aplicar la niebla. */
  corners: Uint16Array;
  indices: Uint16Array;
}

/**
 * Construye los triángulos de un trozo de terreno: dos por casilla, con la
 * altura de cada esquina y un tono plano por triángulo según su pendiente.
 */
export function buildTerrainChunk(
  map: MapState,
  looks: Readonly<Record<string, TerrainLook>>,
  i0: number,
  j0: number,
  size = CHUNK_SIZE,
): TerrainGeometryData {
  const i1 = Math.min(i0 + size, map.width);
  const j1 = Math.min(j0 + size, map.height);
  const tiles = Math.max(0, i1 - i0) * Math.max(0, j1 - j0);
  const positions = new Float32Array(tiles * 6 * 2);
  const colors = new Float32Array(tiles * 6 * 3);
  const cornerIds = new Uint16Array(tiles * 6 * 2);
  let v = 0;

  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const look = looks[tileAt(map, i, j)] ?? { color: [1, 0, 1], water: false };
      // Esquinas: arriba (i, j), derecha (i+1, j), abajo (i+1, j+1), izquierda (i, j+1).
      const corners: Corner[] = [
        [i, j, vertexHeight(map, i, j)],
        [i + 1, j, vertexHeight(map, i + 1, j)],
        [i + 1, j + 1, vertexHeight(map, i + 1, j + 1)],
        [i, j + 1, vertexHeight(map, i, j + 1)],
      ];
      const [a, b, c, d] = corners as [Corner, Corner, Corner, Corner];
      // Se corta por la diagonal más llana para que la casilla no se doble de forma rara.
      const triangles: [Corner, Corner, Corner][] =
        Math.abs(a[2] - c[2]) <= Math.abs(b[2] - d[2])
          ? [
              [a, b, c],
              [a, c, d],
            ]
          : [
              [a, b, d],
              [b, c, d],
            ];
      const variation = 1 + ((hash(i, j) & 3) - 1.5) * 0.015;
      for (const tri of triangles) {
        const shade = (look.water ? 1 : shadeOf(tri)) * variation;
        for (const [x, y, h] of tri) {
          const p = mapToWorld(x, y, h);
          positions[v * 2] = p.x;
          positions[v * 2 + 1] = p.y;
          cornerIds[v * 2] = x;
          cornerIds[v * 2 + 1] = y;
          colors[v * 3] = Math.min(1, look.color[0] * shade);
          colors[v * 3 + 1] = Math.min(1, look.color[1] * shade);
          colors[v * 3 + 2] = Math.min(1, look.color[2] * shade);
          v++;
        }
      }
    }
  }

  const indices = new Uint16Array(v);
  for (let k = 0; k < v; k++) indices[k] = k;
  return { positions, colors, corners: cornerIds, indices };
}

/** Brillo según la visibilidad: oculto, explorado, visible. */
export const FOG_BRIGHTNESS = [0, 0.42, 1] as const;

/**
 * Brillo de la niebla en la esquina (ci, cj): media de las cuatro casillas que la
 * comparten, para que el borde de la niebla sea un degradado suave.
 * `levels` tiene la visibilidad (0, 1 o 2) de cada casilla, fila a fila.
 */
export function fogAtCorner(
  levels: Uint8Array,
  width: number,
  height: number,
  ci: number,
  cj: number,
): number {
  let sum = 0;
  let count = 0;
  for (let j = cj - 1; j <= cj; j++) {
    for (let i = ci - 1; i <= ci; i++) {
      if (i < 0 || j < 0 || i >= width || j >= height) continue;
      sum += FOG_BRIGHTNESS[levels[j * width + i] as 0 | 1 | 2] ?? 0;
      count++;
    }
  }
  return count === 0 ? 0 : sum / count;
}

type Corner = [number, number, number];

/** Luz de un triángulo: 1 en llano, más claro de cara al sol, más oscuro de espaldas. */
export function shadeOf([p0, p1, p2]: [Corner, Corner, Corner]): number {
  const u = [p1[0] - p0[0], p1[1] - p0[1], (p1[2] - p0[2]) * LEVEL_IN_TILES];
  const w = [p2[0] - p0[0], p2[1] - p0[1], (p2[2] - p0[2]) * LEVEL_IN_TILES];
  let n = [
    u[1]! * w[2]! - u[2]! * w[1]!,
    u[2]! * w[0]! - u[0]! * w[2]!,
    u[0]! * w[1]! - u[1]! * w[0]!,
  ];
  if (n[2]! < 0) n = n.map((c) => -c);
  const [nx, ny, nz] = normalize(n as [number, number, number]);
  const lit = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LIGHT[2];
  // Tonos en escalones, como en el arte de las unidades.
  return Math.round(Math.min(1.3, Math.max(0.55, lit)) * 10) / 10;
}

export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function normalize([x, y, z]: [number, number, number]): [number, number, number] {
  const len = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / len, y / len, z / len];
}

/** Ruido estable por casilla para que el suelo no sea totalmente liso. */
function hash(i: number, j: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
