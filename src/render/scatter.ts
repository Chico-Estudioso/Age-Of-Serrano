import { heightAt, type MapState, tileAt } from '../sim/terrain';
import { mapToWorld } from './iso';
import { CHUNK_SIZE, hash, smoothNoise, type TerrainLook } from './terrain-geometry';

/** Una clase de detalle dibujado que sale en un terreno (src/data/terrains.json). */
export interface ScatterRule {
  /** Animación de la hoja `detalles-suelo`; cada fotograma es una variante. */
  sprite: string;
  /** En qué parte de las casillas sale, de media (0-1). */
  chance: number;
  /** Sale a rodales: mucho en unas zonas y nada en otras. */
  patchy?: boolean | undefined;
}

export interface ScatterItem {
  sprite: string;
  /** Número al azar, siempre el mismo, para elegir la variante. */
  roll: number;
  /** Se dibuja reflejado: con la mitad de dibujos parece que hay el doble. */
  flip: boolean;
  /** Casilla de la que toma la niebla. */
  i: number;
  j: number;
  /** Punto de apoyo, en píxeles de mundo. */
  x: number;
  y: number;
}

/** Casillas que mide de media un rodal. */
const CLUMP_TILES = 4;
/** Lo que se aparta un detalle del borde de su casilla, para no pisar el terreno de al lado. */
const MARGIN = 0.18;

/**
 * Los detalles dibujados (matas, flores, matorrales, piedras…) de un trozo del mapa,
 * de atrás a delante. Salen siempre en el mismo sitio y son solo un adorno: la
 * simulación no sabe que existen. Como mucho uno por casilla.
 */
export function scatterChunk(
  map: MapState,
  looks: Readonly<Record<string, TerrainLook>>,
  i0: number,
  j0: number,
  size = CHUNK_SIZE,
): ScatterItem[] {
  const out: ScatterItem[] = [];
  const i1 = Math.min(i0 + size, map.width);
  const j1 = Math.min(j0 + size, map.height);
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const rules = looks[tileAt(map, i, j)]?.scatter;
      if (!rules) continue;
      const rule = pick(rules, i, j);
      if (!rule) continue;
      const spot = hash(i, j, 21);
      const u = MARGIN + ((spot & 255) / 255) * (1 - 2 * MARGIN);
      const v = MARGIN + (((spot >>> 8) & 255) / 255) * (1 - 2 * MARGIN);
      const p = mapToWorld(i + u, j + v, heightAt(map, i + u, j + v));
      out.push({
        sprite: rule.sprite,
        roll: (spot >>> 16) & 255,
        flip: spot >>> 31 === 1,
        i,
        j,
        x: p.x,
        y: p.y,
      });
    }
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Qué detalle le toca a la casilla (i, j), si le toca alguno. */
function pick(rules: readonly ScatterRule[], i: number, j: number): ScatterRule | null {
  let left = (hash(i, j, 20) & 0xffff) / 0x10000;
  for (const [k, rule] of rules.entries()) {
    const chance = rule.patchy ? rule.chance * clump(i, j, k) : rule.chance;
    if (left < chance) return rule;
    left -= chance;
  }
  return null;
}

/** Cuánto abunda en la casilla lo que sale a rodales: 0 fuera de ellos, y hasta 3 dentro. */
function clump(i: number, j: number, k: number): number {
  const n = smoothNoise(i / CLUMP_TILES + 37 * k, j / CLUMP_TILES - 53 * k);
  return Math.min(3, Math.max(0, (n - 0.5) * 12));
}
