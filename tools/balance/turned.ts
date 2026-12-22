import type { Rules } from '../../src/sim/rules';

interface Placed {
  kind: string;
  x: number;
  y: number;
}

/** Lo que hace falta de un mapa (el JSON) para girarlo. */
interface TurnableMap {
  width: number;
  height: number;
  terrain: string[];
  heights: string[];
  units: Placed[];
  buildings: Placed[];
  nodes: Placed[];
}

/** Cuántas versiones giradas hay de un mapa (la 0 es la de siempre). */
export const TURNS = 4;

/**
 * El mismo mapa reflejado de izquierda a derecha (`turn` 1 y 3) y con filas y columnas
 * cambiadas (2 y 3). Se juega igual, pero no es la misma partida: en un solo mapa, las de
 * la IA contra la IA empiezan casi calcadas y un detalle las inclina todas hacia el mismo
 * lado. Solo sirve con mapas y huellas cuadrados.
 */
export function turnedMap<M extends TurnableMap>(map: M, rules: Rules, turn: number): M {
  const mirror = turn % 2 === 1;
  const swap = turn % TURNS >= 2;
  const turned = structuredClone(map);
  if (map.width !== map.height) throw new Error('Solo se giran mapas cuadrados');

  const place = (item: Placed, size: number) => {
    const x = mirror ? map.width - item.x - size : item.x;
    [item.x, item.y] = swap ? [item.y, x] : [x, item.y];
  };
  for (const unit of turned.units) place(unit, 0);
  for (const item of [...turned.buildings, ...turned.nodes]) {
    const [w, h] = (rules.buildings?.[item.kind] ?? rules.nodes?.[item.kind])?.size ?? [1, 1];
    if (w !== h) throw new Error(`Solo se giran huellas cuadradas: ${item.kind}`);
    place(item, w);
  }

  const grid = (rows: readonly string[]): string[] => {
    const cells = rows.map((row) => (mirror ? [...row].reverse() : [...row]));
    return swap
      ? cells.map((_, y) => cells.map((row) => row[y]).join(''))
      : cells.map((row) => row.join(''));
  };
  turned.terrain = grid(map.terrain);
  turned.heights = grid(map.heights);
  return turned;
}
