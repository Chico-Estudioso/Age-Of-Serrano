/**
 * El Yacimiento del 4 (M17): el terreno que comparten la misión 16 («Tierra
 * extraña») y la 17 («Los escudos»), cada una en su zona.
 *
 * Un desierto de arena de 128 x 128 con roca, ceniza y los cristales del
 * Yacimiento:
 * - al suroeste, el asentamiento abandonado (donde funda la avanzadilla), con un
 *   oasis, oro y árboles secos, y el camino por el que llega;
 * - la Sierra, una pared de roca de norte a sur que parte el sur del mapa en dos
 *   (el oeste y el este solo se juntan por el norte);
 * - los cuatro lugares raros, en vuelta: el cráter (al este del asentamiento),
 *   las piedras que zumban (al noroeste), la arena de cristal (al norte) y el
 *   pozo del Yacimiento (al este, detrás de la Sierra), unidos por un rastro de
 *   ceniza.
 *
 * Uso: lo pintan tierra-extrana.ts y los-escudos.ts.
 */
import { distanceToPath, type Point, type Rect, type Sketch } from './sketch.ts';

export const W = 128;
export const H = 128;

/** La esquina de arriba a la izquierda del asentamiento abandonado (3 x 3). */
export const SETTLEMENT: Point = [21, 100];

/** Los cuatro lugares raros (centro y radios de la elipse). */
export const PLACES = {
  crater: { at: [48, 80], r: [7, 6] },
  piedras: { at: [24, 30], r: [6, 6] },
  cristal: { at: [80, 20], r: [10, 6] },
  pozo: { at: [102, 90], r: [12, 10] },
} as const satisfies Record<string, { at: Point; r: Point }>;

/** El camino por el que llega la avanzadilla, del borde sur al asentamiento. */
export const ROAD: readonly Point[] = [
  [17, 127],
  [19, 118],
  [22, 110],
  [22.5, 103.5],
];

/** El rastro de ceniza de un lugar al siguiente («cada uno descubre el siguiente»). */
export const TRAILS: readonly (readonly Point[])[] = [
  [
    [48, 74],
    [44, 64],
    [36, 56],
    [30, 46],
    [26, 37],
  ],
  [
    [30, 28],
    [44, 22],
    [58, 24],
    [70, 21],
  ],
  [
    [86, 26],
    [92, 36],
    [96, 48],
    [100, 62],
    [101, 78],
  ],
];

/** La Sierra: la pared de roca que baja del centro al borde sur. */
const SIERRA_TOP = 46;
const sierraX = (y: number) => 68 + 3 * Math.sin(y / 9) + 2 * Math.sin(y / 4.3);
const sierraHalf = (y: number) => 3 + 1.5 * Math.sin(y / 7);
export function isSierra(x: number, y: number): boolean {
  if (y < SIERRA_TOP - 3) return false;
  const half = sierraHalf(y);
  const dx = Math.abs(x - sierraX(y));
  // La punta del norte, redondeada.
  if (y < SIERRA_TOP) return Math.hypot(dx, SIERRA_TOP - y) < half;
  return dx < half;
}

/** Rocas sueltas: [centro x, centro y, radio x, radio y]. */
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [10, 62, 5, 8],
  [38, 52, 6, 3],
  [56, 98, 4, 6],
  [86, 58, 6, 4],
  [112, 48, 7, 5],
  [100, 118, 8, 4],
  [118, 18, 5, 8],
  [50, 8, 7, 3],
  [8, 10, 5, 5],
  [40, 120, 4, 3],
  [6, 82, 3, 5],
  [62, 40, 4, 3],
  [118, 76, 4, 6],
  [28, 76, 3, 4],
];

/** El oasis junto al asentamiento: hierba alrededor de una charca. */
export const OASIS = { at: [8, 112] as Point, r: [6, 5] as Point };

/** ¿Está (x, y) dentro de la elipse de un lugar (con un margen)? */
export function inPlace(place: { at: Point; r: Point }, x: number, y: number, scale = 1): boolean {
  const [cx, cy] = place.at;
  const [rx, ry] = place.r;
  return ((x - cx) / (rx * scale)) ** 2 + ((y - cy) / (ry * scale)) ** 2 <= 1;
}

/** Las piedras que zumban: un círculo de pilares de roca, con un hueco al sur. */
export const STONES: readonly Point[] = Array.from({ length: 10 }, (_, k) => {
  const a = (k / 10) * 2 * Math.PI + Math.PI / 10;
  const [cx, cy] = PLACES.piedras.at;
  return [Math.round(cx + 5 * Math.cos(a)), Math.round(cy + 5 * Math.sin(a))] as Point;
}).filter(([x, y]) => !(y > PLACES.piedras.at[1] + 3 && Math.abs(x - PLACES.piedras.at[0]) < 3));

/** El borde del pozo: un anillo de roca con dos bocas, al norte y al oeste. */
const POZO_RING = [1, 1.25] as const;
const pozoRho = (x: number, y: number) => {
  const [cx, cy] = PLACES.pozo.at;
  const [rx, ry] = PLACES.pozo.r;
  return Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
};
export const POZO_MOUTHS: readonly Point[] = [
  [PLACES.pozo.at[0], PLACES.pozo.at[1] - PLACES.pozo.r[1] - 1.2],
  [PLACES.pozo.at[0] - PLACES.pozo.r[0] - 1.5, PLACES.pozo.at[1]],
];
const nearMouth = (x: number, y: number, radius: number) =>
  POZO_MOUTHS.some(([mx, my]) => Math.hypot(x - mx, y - my) < radius);

/** Pinta el terreno del Yacimiento (sobre arena). */
export function paintYacimiento(s: Sketch): void {
  // La Sierra y las rocas sueltas.
  s.paint((x, y) => (isSierra(x + 0.5, y + 0.5) ? 'r' : null));
  for (const [x, y, rx, ry] of ROCKS) s.ellipse(x, y, rx, ry, 'r', 'a');

  // El oasis: hierba y una charca en medio.
  const [ox, oy] = OASIS.at;
  s.ellipse(ox, oy, OASIS.r[0], OASIS.r[1], 'h', 'a');
  s.ellipse(ox, oy, 2.5, 1.8, 's', 'h');

  // El cráter: el suelo quemado (ceniza) y tierra en el fondo.
  const crater = PLACES.crater;
  s.ellipse(crater.at[0], crater.at[1], crater.r[0], crater.r[1], 'c', 'a');
  s.ellipse(crater.at[0], crater.at[1], 3, 2.5, 't', 'c');

  // La arena de cristal: quemada, con vetas de tierra.
  const cristal = PLACES.cristal;
  s.ellipse(cristal.at[0], cristal.at[1], cristal.r[0], cristal.r[1], 'c', 'a');

  // El pozo: el anillo de roca con sus dos bocas y el fondo de tierra.
  s.paint((x, y, now) => {
    if (now !== 'a') return null;
    const r = pozoRho(x + 0.5, y + 0.5);
    if (r < POZO_RING[0]) return 't';
    if (r <= POZO_RING[1] && !nearMouth(x + 0.5, y + 0.5, 3)) return 'r';
    return null;
  });

  // Las piedras que zumban: los pilares, sobre tierra.
  s.ellipse(PLACES.piedras.at[0], PLACES.piedras.at[1], 6, 6, 't', 'a');
  for (const [x, y] of STONES) s.set(x, y, 'r');

  // El camino de la avanzadilla y el rastro de ceniza entre los lugares.
  s.band(ROAD, [[1.3, 't', 'ah']]);
  for (const trail of TRAILS) s.band(trail, [[0.7, 'c', 'a']]);
}

/** Los cristales del Yacimiento: alrededor de cada lugar y sueltos por la arena. */
export function placeCrystals(s: Sketch, random: () => number, keep: readonly Rect[]): void {
  const kept = (x: number, y: number) =>
    keep.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const put = (x: number, y: number) => {
    if (!kept(x, y)) s.node('cristales', x, y, { strict: false });
  };
  // En el borde del cráter y del pozo, en corro.
  for (const [place, n, scale] of [
    [PLACES.crater, 14, 1.05],
    [PLACES.pozo, 8, 0.45],
  ] as const) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * Math.PI;
      put(
        Math.round(place.at[0] + place.r[0] * scale * Math.cos(a)),
        Math.round(place.at[1] + place.r[1] * scale * Math.sin(a)),
      );
    }
  }
  // En medio de las piedras y por la arena de cristal.
  put(PLACES.piedras.at[0], PLACES.piedras.at[1]);
  put(PLACES.piedras.at[0] + 1, PLACES.piedras.at[1]);
  for (let k = 0; k < 18; k++) {
    const [cx, cy] = PLACES.cristal.at;
    put(Math.round(cx + (random() - 0.5) * 18), Math.round(cy + (random() - 0.5) * 10));
  }
  // Sueltos por el desierto, lejos de los caminos.
  for (let k = 0; k < 70; k++) {
    const x = Math.floor(random() * W);
    const y = Math.floor(random() * H);
    if (s.at(x, y) !== 'a') continue;
    if (distanceToPath(x + 0.5, y + 0.5, ROAD) < 4) continue;
    if (TRAILS.some((t) => distanceToPath(x + 0.5, y + 0.5, t) < 3)) continue;
    put(x, y);
  }
}

/** Las alturas: el desierto a 1, el fondo del cráter y del pozo a 0, la roca arriba. */
export function yacimientoHeights(s: Sketch): string[] {
  return s.heights((x, y) => {
    const t = s.inside(x, y) ? s.at(x, y) : s.at(Math.min(x, W - 1), Math.min(y, H - 1));
    if (inPlace(PLACES.crater, x, y, 0.8)) return 0;
    if (pozoRho(x, y) < POZO_RING[0] - 0.1) return 0;
    if (t === 'r') return isSierra(x, y) ? 4 : 3;
    return 1 + (Math.sin(x / 11) + Math.sin(y / 13) > 1.2 ? 1 : 0);
  });
}

const OFFSETS: readonly Point[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
  [2, 0],
  [0, 2],
  [-2, 0],
  [0, -2],
];

/**
 * Poner unidades sin miedo a los cristales: `stand` pone una en (x, y) o, si está
 * ocupada, en la casilla libre más cercana; `squad`, varias en fila.
 */
export function placer(s: Sketch) {
  const stand = (owner: number, kind: string, x: number, y: number) => {
    for (const [dx, dy] of OFFSETS) {
      try {
        s.unit(owner, kind, x + dx, y + dy);
        return;
      } catch {
        // Ocupada: la siguiente.
      }
    }
    throw new Error(`No cabe ${kind} cerca de ${x},${y}`);
  };
  const squad = (
    owner: number,
    kind: string,
    x: number,
    y: number,
    n: number,
    [sx, sy]: Point = [1, 0],
  ) => {
    for (let k = 0; k < n; k++) stand(owner, kind, x + k * sx, y + k * sy);
  };
  return { stand, squad };
}
