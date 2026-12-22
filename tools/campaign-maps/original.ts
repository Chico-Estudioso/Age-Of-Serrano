/**
 * Los mapas M04 y M05 los dibujó a mano, en el editor, el hermano del autor. En
 * `originales/` está lo suyo tal cual (terreno, alturas, recursos y animales); los
 * scripts de sus misiones lo cargan, retocan lo que hace falta para que la misión
 * funcione y ponen encima las tropas, los objetivos y lo demás.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, Sketch, type Placed, type Rect } from './sketch.ts';

export interface Original {
  width: number;
  height: number;
  terrain: string[];
  heights: string[];
  nodes: Placed[];
  animals: Placed[];
}

export function loadOriginal(name: string): Original {
  const file = join(ROOT, `tools/campaign-maps/originales/${name}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Original;
}

/** El borrador con el terreno del original, sin recursos ni animales todavía. */
export function sketchOf(original: Original, seed: number): Sketch {
  const s = new Sketch(original.width, original.height, 'c', seed);
  s.paint((x, y) => original.terrain[y]![x]!);
  return s;
}

/** Cuánto sube una casilla de su esquina más baja a la más alta. */
export function slope(heights: readonly string[], x: number, y: number): number {
  const corners = [heights[y]![x], heights[y]![x + 1], heights[y + 1]![x], heights[y + 1]![x + 1]];
  const levels = corners.map(Number);
  return Math.max(...levels) - Math.min(...levels);
}

/**
 * Las paredes de los montes, en roca: por una casilla que sube `steep` niveles o
 * más no se pasa. En el juego lo que corta el paso es el terreno, no la altura, y
 * sin esto la tropa subía por los acantilados.
 */
export function cliffs(s: Sketch, heights: readonly string[], steep: number, area?: Rect): void {
  s.paint((x, y, now) => {
    if (area && (x < area[0] || y < area[1] || x > area[2] || y > area[3])) return null;
    return 'ct'.includes(now) && slope(heights, x, y) >= steep ? 'r' : null;
  });
}

const BIG: Record<string, number> = { 'mina-oro': 2, asentamiento: 3 };

/** Pone los recursos y los animales del original (los que caben tras los retoques), sin dueño. */
export function placeOriginal(
  s: Sketch,
  original: Original,
  keep: (thing: Placed) => boolean = () => true,
): void {
  for (const node of original.nodes.filter(keep)) {
    const size = BIG[node.kind] ?? 1;
    // Lo que ha quedado encima de una pared pasa a tener suelo: no se pierde nada de lo suyo.
    if (node.kind !== 'pez') {
      for (let j = node.y; j < node.y + size; j++)
        for (let i = node.x; i < node.x + size; i++) s.set(i, j, 'c', 'r');
    }
    s.node(node.kind, node.x, node.y, node.amount ? { amount: node.amount } : {});
  }
  for (const animal of original.animals.filter(keep)) s.unit(0, animal.kind, animal.x, animal.y);
}

/** Levanta un cerro (elipse) hasta `top` niveles sobre las alturas que hay, sin bajar ninguna. */
export function hill(
  heights: readonly string[],
  [cx, cy, rx, ry]: readonly [number, number, number, number],
  top: number,
): string[] {
  return heights.map((row, y) =>
    [...row]
      .map((level, x) => {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        return String(Math.max(Number(level), d >= 1 ? 0 : Math.round(1 + (top - 1) * (1 - d))));
      })
      .join(''),
  );
}

/**
 * Una rampa hacia el sur dentro del rectángulo: las alturas de sus esquinas van de
 * `from` (en la fila de arriba) a `to` (en la de abajo), poco a poco.
 */
export function ramp(
  heights: readonly string[],
  [x0, y0, x1, y1]: Rect,
  from: number,
  to: number,
): string[] {
  return heights.map((row, y) => {
    if (y < y0 || y > y1 + 1) return row;
    const level = String(Math.round(from + ((to - from) * (y - y0)) / (y1 + 1 - y0)));
    return row.slice(0, x0) + level.repeat(x1 - x0 + 2) + row.slice(x1 + 2);
  });
}
