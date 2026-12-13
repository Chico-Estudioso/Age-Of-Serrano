/**
 * Bosques cerrados con claros, caminos y veredas: lo que comparten los mapas de
 * los bosques del Khan (M12 a M16).
 *
 * Lo que no es claro, camino, vereda ni rincón es bosque: una franja maciza de
 * árboles junto a lo abierto (y en el borde del mapa), que ya lo cierra todo, y
 * más adentro árboles sueltos, que se ven al asomarse pero no hacen falta para
 * cerrar el paso (así no se dispara el número de árboles).
 */
import { distanceToPath, type Point, type Sketch } from './sketch.ts';

export interface Clearing {
  at: Point;
  r: number;
}

export interface Woods {
  width: number;
  height: number;
  /** Claros de hierba, con el borde un poco irregular. */
  clearings: readonly Clearing[];
  /** Caminos de tierra anchos (unas tres casillas). */
  paths: readonly (readonly Point[])[];
  /** Veredas de tierra estrechas (una o dos casillas). */
  trails?: readonly (readonly Point[])[];
  /** Rincones de hierba al final de una vereda. */
  pockets?: readonly Clearing[];
}

/** Lo ancha que es la franja maciza del bosque, y cuántos árboles hay más adentro. */
const DEPTH = 2;
const INSIDE = 0.1;
const PATH_WIDTH = 1.4;
const TRAIL_WIDTH = 0.8;

/** Si (x, y) es claro, camino, vereda o rincón: lo que no es bosque. */
export function isOpenIn(woods: Woods, x: number, y: number): boolean {
  const cx = x + 0.5;
  const cy = y + 0.5;
  // Los bordes de los claros, irregulares (sin Math.sin: datos de un script, pero igual de fijos).
  for (const { at, r } of woods.clearings) {
    const wobble = ((x * 7 + y * 13) % 5) / 5 - 0.4;
    if (Math.hypot(cx - at[0], cy - at[1]) < r + wobble) return true;
  }
  for (const path of woods.paths) if (distanceToPath(cx, cy, path) < PATH_WIDTH) return true;
  for (const { at, r } of woods.pockets ?? []) {
    if (Math.hypot(cx - at[0], cy - at[1]) < r) return true;
  }
  for (const trail of woods.trails ?? []) {
    if (distanceToPath(cx, cy, trail) < TRAIL_WIDTH) return true;
  }
  return false;
}

/** Pinta el bosque: los caminos y las veredas de tierra, los claros de hierba y los árboles. */
export function paintWoods(s: Sketch, random: () => number, woods: Woods): void {
  const { width: W, height: H } = woods;
  const open = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) => isOpenIn(woods, x, y)),
  );
  s.paint((x, y) => {
    if (!open[y]![x]) return null;
    const cx = x + 0.5;
    const cy = y + 0.5;
    const onPath =
      woods.paths.some((p) => distanceToPath(cx, cy, p) < PATH_WIDTH) ||
      (woods.trails ?? []).some((t) => distanceToPath(cx, cy, t) < TRAIL_WIDTH);
    return onPath ? 't' : 'h';
  });
  // Si hay algo abierto a DEPTH casillas o menos.
  const near = (x: number, y: number) => {
    for (let d = 1; d <= DEPTH; d++) {
      for (let j = y - d; j <= y + d; j++) {
        for (let i = x - d; i <= x + d; i++) {
          if (i >= 0 && j >= 0 && i < W && j < H && open[j]![i]) return true;
        }
      }
    }
    return false;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (open[y]![x]) continue;
      // Macizo junto a lo abierto y en el borde del mapa; dentro, sueltos.
      const edge = near(x, y) || x === 0 || y === 0 || x === W - 1 || y === H - 1;
      if (edge || random() < INSIDE) s.node('arbol', x, y, { strict: false });
    }
  }
}
