/**
 * El bosque del Khan (M12): el terreno que comparten la misión 10 («Los tótems
 * de RolCa») y la 14 («El festín de RolCa»), cada una en su zona.
 *
 * Un bosque cerrado de 128 x 128 con claros unidos por caminos de tierra:
 * - al norte, los tres claros de los tótems (oeste, norte y este), unidos entre
 *   sí por un camino en arco y con el cruce del centro;
 * - al sur, el claro grande donde acampa Durotan en la misión 10;
 * - dos caminos largos por los lados, del claro grande a los claros del oeste y
 *   del este, para llegar a ellos sin pasar por el cruce;
 * - y cinco rincones escondidos al final de una vereda (las despensas de la
 *   misión 14), al sur y a los lados.
 *
 * Lo que no es claro, camino ni rincón es bosque (forest.ts): el bosque entero se
 * queda en unos 4500 árboles.
 */
import { type Clearing, isOpenIn, paintWoods, type Woods } from './forest.ts';
import type { Point, Sketch } from './sketch.ts';

export const W = 128;
export const H = 128;

/** Los claros: el campamento, el cruce y los tres de los tótems. */
export const CLEARINGS = {
  campamento: { at: [64, 106], r: 13 },
  cruce: { at: [64, 64], r: 6 },
  'claro-1': { at: [24, 36], r: 9 },
  'claro-2': { at: [64, 18], r: 9 },
  'claro-3': { at: [104, 36], r: 9 },
} as const satisfies Record<string, Clearing>;

/** Los caminos de tierra entre los claros. */
export const PATHS: readonly (readonly Point[])[] = [
  // Del campamento al cruce y del cruce a cada claro.
  [
    [64, 94],
    [61, 82],
    [66, 72],
    [64, 64],
  ],
  [
    [64, 64],
    [52, 57],
    [36, 47],
    [24, 36],
  ],
  [
    [64, 64],
    [67, 48],
    [61, 32],
    [64, 18],
  ],
  [
    [64, 64],
    [76, 57],
    [92, 47],
    [104, 36],
  ],
  // El arco del norte, de claro en claro (la ronda de RolCa).
  [
    [24, 36],
    [32, 22],
    [48, 14],
    [64, 18],
  ],
  [
    [64, 18],
    [80, 14],
    [96, 22],
    [104, 36],
  ],
  // Los caminos largos de los lados.
  [
    [52, 110],
    [34, 104],
    [20, 88],
    [14, 66],
    [18, 48],
    [24, 36],
  ],
  [
    [76, 110],
    [94, 104],
    [108, 88],
    [114, 66],
    [110, 48],
    [104, 36],
  ],
];

/** Las cinco despensas (misión 14): un rincón al final de una vereda. */
export const PANTRIES: readonly { at: Point; trail: readonly Point[] }[] = [
  {
    at: [8, 118],
    trail: [
      [22, 92],
      [12, 104],
      [8, 118],
    ],
  },
  {
    at: [36, 122],
    trail: [
      [44, 108],
      [38, 116],
      [36, 122],
    ],
  },
  {
    at: [96, 122],
    trail: [
      [84, 108],
      [92, 116],
      [96, 122],
    ],
  },
  {
    at: [120, 108],
    trail: [
      [108, 90],
      [118, 98],
      [120, 108],
    ],
  },
  {
    at: [6, 56],
    trail: [
      [15, 60],
      [9, 58],
      [6, 56],
    ],
  },
];

/** Lo grande que es cada despensa al final de su vereda. */
const POCKET = 2.6;

/** El bosque como lo pinta forest.ts. */
const WOODS: Woods = {
  width: W,
  height: H,
  clearings: Object.values(CLEARINGS),
  paths: PATHS,
  trails: PANTRIES.map((p) => p.trail),
  pockets: PANTRIES.map((p) => ({ at: p.at, r: POCKET })),
};

/** Si (x, y) es claro, camino o rincón: lo que no es bosque. */
export function isOpen(x: number, y: number): boolean {
  return isOpenIn(WOODS, x, y);
}

/** Pinta el bosque: los caminos de tierra, los claros de hierba y los árboles. */
export function paintForest(s: Sketch, random: () => number): void {
  paintWoods(s, random, WOODS);
}
