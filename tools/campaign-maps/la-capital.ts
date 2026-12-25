/**
 * M31 «El asedio de Gonzard, segunda parte» (acto 3, misión 31): la última del juego base.
 *
 * Uso: node tools/campaign-maps/la-capital.ts && npm test
 *
 * Es el mapa de la 28 con la cámara más al norte: las mismas cuatro plazas, y la capital
 * entera en vez de solo su muralla. A Gonzard le queda el Patio de Armas; los lobos han
 * puesto su aldea en la Fuente (la lleva quien juega, y entrena lobos); en la Muralla hay
 * Sevix, y el Mercado es del Carterista (jugador 6).
 *
 * Cada WOLVES_EVERY segundos suben unos lobos más del sur, mientras la Fuente aguante.
 *
 * 1. Las plazas. Hay que destruir el centro urbano del Carterista y recuperar la Muralla.
 *    Mientras, el Carterista y la capital mandan columnas por turnos.
 * 2. La capital. Por la puerta oeste se entra con arietes. La del este la abren los
 *    vecinos si oyen a los lobos: Titoh y una docena más, delante y sin enemigos.
 * 3. Las dos luces. En cada barrio hay un teletransportador: manda gente a quien entre en
 *    el barrio y a las columnas de su puerta. Mientras quede uno, el Carterista se levanta
 *    cada vez que cae: en el Mercado si aún es suyo y, si no, en el Alcázar.
 * 4. El Alcázar. Sin luces, el Carterista ya no se levanta. Hay que tumbarlo y destruir el
 *    centro urbano de la capital.
 *
 * Quién manda en la capital no se dice, y lo que le pasa al Carterista queda abierto: son
 * las preguntas 1 y 2 de docs/ACTO_3.md. Todo lo que depende de eso está en la escena final.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 176;
const H = 132;
const s = new Sketch(W, H, 'h', 31);
const random = seeded(3131);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** La fila de la muralla de la capital y la columna del centro de sus dos puertas. */
const WALL = 46;
const GATES = { oeste: 60, este: 116 } as const;
type Side = keyof typeof GATES;
const SIDES = Object.keys(GATES) as Side[];
/** La última fila de la parte alta, y las columnas de sus tres rampas. */
const EDGE = 128;
const RAMPS = [36, 88, 140] as const;
/** La fila de la calle larga, del Mercado a la Fuente. */
const STREET = 91;
/** El recinto del Alcázar (sus murallas) y la columna del centro de su puerta. */
const CASTLE: Rect = [70, 0, 106, 30];
const CASTLE_GATE = 88;
/** El jardín cerrado del Alcázar, donde acaba la historia: ahí no llega la tropa. */
const GARDEN: Rect = [95, 0, 106, 10];
/** El recinto de la aldea del Carterista y las columnas y filas de sus dos puertas. */
const CAMP: Rect = [16, 79, 48, 106];
const CAMP_GATES = { norte: 32, este: STREET } as const;
/** El teletransportador de cada barrio (su esquina de arriba a la izquierda). */
const LIGHTS = { oeste: [30, 13], este: [143, 13] } as const satisfies Record<Side, Point>;
/** Las casas de cada barrio donde tienen encerrados a los vecinos. */
const JAILS = { oeste: [42, 27], este: [134, 27] } as const satisfies Record<Side, Point>;

/** El centro de cada plaza. */
const PLAZAS = {
  armas: { name: 'El Patio de Armas', at: [88, 108] },
  fuente: { name: 'La plaza de la Fuente', at: [144, 90] },
  muralla: { name: 'La plaza de la Muralla', at: [88, 69] },
  mercado: { name: 'La plaza del Mercado', at: [32, 92] },
} as const satisfies Record<string, { name: string; at: Point }>;
type Plaza = keyof typeof PLAZAS;
const PLAZA_IDS = Object.keys(PLAZAS) as Plaza[];
/** Las dos aldeas de quien juega. */
const TOWNS = ['armas', 'fuente'] as const;

const inside = ([x0, y0, x1, y1]: Rect, x: number, y: number) =>
  x >= x0 && x <= x1 && y >= y0 && y <= y1;

// --- Terreno --------------------------------------------------------------------

const gateColumn = (x: number) => SIDES.some((side) => Math.abs(x - GATES[side]) <= 1);
const inRamp = (x: number) => RAMPS.some((r) => Math.abs(x - r) <= 2);
s.paint((x, y) => {
  if (y >= WALL - 1 && y <= WALL + 1) return 't';
  if (y > WALL && y <= WALL + 5) return gateColumn(x) ? 'b' : 'p';
  if (y <= EDGE && (x < 8 || x >= W - 8)) return 'r';
  if (y > EDGE) return inRamp(x) ? 't' : 'r';
  return null;
});
// El Alcázar, empedrado; y su jardín.
s.rect(CASTLE, 't');
s.rect(GARDEN, 'h');
const STREETS: readonly (readonly Point[])[] = [
  // La calle larga y las que bajan de la capital.
  [
    [32, STREET],
    [144, STREET],
  ],
  [
    [GATES.oeste, WALL + 6],
    [GATES.oeste, STREET],
  ],
  [
    [GATES.este, WALL + 6],
    [GATES.este, STREET],
  ],
  [
    [GATES.oeste, 69],
    [GATES.este, 69],
  ],
  // Las de las rampas.
  [
    [36, H],
    [36, STREET],
  ],
  [
    [88, H],
    [88, 69],
  ],
  [
    [140, H],
    [140, STREET],
  ],
  // Las de la capital: la de detrás de la muralla, la del Alcázar y las de los barrios.
  [
    [12, 40],
    [164, 40],
  ],
  [
    [CASTLE_GATE, 40],
    [CASTLE_GATE, 12],
  ],
  [
    [GATES.oeste, WALL],
    [GATES.oeste, 20],
    [14, 20],
  ],
  [
    [GATES.este, WALL],
    [GATES.este, 20],
    [162, 20],
  ],
];
for (const path of STREETS) s.band(path, [[1.6, 't', 'h']]);
for (const { at } of Object.values(PLAZAS)) s.ellipse(at[0], at[1], 14, 10, 't', 'h');
for (const [x, y] of Object.values(LIGHTS)) s.ellipse(x + 1.5, y + 1.5, 10, 7, 't', 'h');
s.ellipse(CASTLE_GATE, 37, 15, 5, 't', 'h');

// --- Las dos aldeas de quien juega -----------------------------------------------------

/** Lo que tiene cada aldea, desde su centro. Las dos tienen además centro, casas y granjas. */
const BASES: Record<
  (typeof TOWNS)[number],
  {
    race?: string;
    buildings: readonly (readonly [string, number, number])[];
    troops: readonly (readonly [string, number])[];
    mines: readonly Point[];
  }
> = {
  armas: {
    buildings: [
      ['cuartel', -8, -7],
      ['herreria', 6, -7],
      ['campo-de-tiro', -14, -11],
      ['taller-de-asedio', 11, -11],
      ['templo', 13, 4],
      ['torre', -13, -5],
      ['torre', 12, -5],
    ],
    troops: [
      ['soldado', 5],
      ['escudero', 2],
      ['lancero', 5],
      ['arquero', 3],
      ['bombardero', 1],
      ['sanitas', 2],
    ],
    mines: [
      [72, 114],
      [70, 103],
    ],
  },
  // La aldea de los lobos: lo que entrena es suyo.
  fuente: {
    race: 'lohloboh',
    buildings: [
      ['cuartel', -8, -7],
      ['campo-de-tiro', 5, -8],
      ['establo', 11, 4],
      ['torre', -13, 3],
      ['torre', -1, -10],
    ],
    troops: [
      ['can', 7],
      ['aullador', 1],
      ['colmillo-alto', 5],
      ['colmillar', 5],
      ['jinete-de-caos', 1],
      ['rompehuesos', 1],
      ['unguentista', 1],
    ],
    mines: [
      [158, 98],
      [158, 82],
    ],
  },
};
/** Donde empieza cada héroe: a la derecha del centro urbano. */
const nextTo = (id: Plaza): Point => [PLAZAS[id].at[0] + 4.5, PLAZAS[id].at[1] + 0.5];
const HEROES = [
  ['durotan', nextTo('armas')],
  ['trofollo', [PLAZAS.armas.at[0] + 3.5, PLAZAS.armas.at[1] - 2.5]],
  ['gominolo', [PLAZAS.armas.at[0] + 5.5, PLAZAS.armas.at[1] - 1.5]],
  ['titoh', nextTo('fuente')],
] as const satisfies readonly (readonly [string, Point])[];
for (const [kind, [x, y]] of HEROES) s.unit(1, kind, x, y);
for (const id of TOWNS) {
  const [x, y] = PLAZAS[id].at;
  const { race, buildings, troops, mines } = BASES[id];
  s.building(1, 'centro-urbano', x - 1, y - 1, race);
  for (const [kind, dx, dy] of buildings) s.building(1, kind, x + dx, y + dy, race);
  s.building(1, 'almacen', x - 12, y + 1);
  s.building(1, 'granero', x + 5, y + 5);
  for (const [dx, dy] of [
    [-12, -2],
    [9, -2],
    [9, 1],
    [-9, 4],
  ] as const) {
    s.building(1, 'casa', x + dx, y + dy);
  }
  for (const [dx, dy] of [
    [-5, 5],
    [-1, 6],
    [-5, 8],
    [2, 8],
  ] as const) {
    s.building(1, 'granja', x + dx, y + dy);
  }
  squad(1, 'aldeano', x - 5.5, y + 2.5, 10);
  troops.forEach(([kind, n], row) => squad(1, kind, x - 4.5, y - 3.5 + row * 0.9, n));
  for (const [mx, my] of mines) s.node('mina-oro', mx, my, { amount: 4000 });
}

// --- La Muralla: un puesto de los Sevix ---------------------------------------------------

{
  const [x, y] = PLAZAS.muralla.at;
  // Donde estuvo el centro urbano de Trofollo.
  s.node('asentamiento', x - 1, y - 1);
  for (const [dx, dy] of [
    [-12, -3],
    [11, -3],
    [-1, 7],
  ] as const) {
    s.building(2, 'torre', x + dx, y + dy);
  }
  s.building(2, 'cuartel', x - 8, y - 7);
  s.node('mina-oro', x + 14, y + 6, { amount: 3500 });
  squad(2, 'sixseven', x - 4.5, y + 3.5, 8);
  squad(2, 'punta-asteroidal', x - 3.5, y + 5, 4);
  squad(2, 'orbital', x - 3.5, y - 3.5, 6);
}

// --- El Mercado: la aldea del Carterista ------------------------------------------------------

{
  const [x0, y0, x1, y1] = CAMP;
  const gate = (x: number, y: number) =>
    (y === y0 && Math.abs(x - CAMP_GATES.norte) <= 1) ||
    (x === x1 && Math.abs(y - CAMP_GATES.este) <= 1);
  for (let x = x0; x <= x1; x++) {
    for (const y of [y0, y1]) s.building(6, gate(x, y) ? 'puerta' : 'muralla', x, y);
  }
  for (let y = y0 + 1; y < y1; y++) {
    for (const x of [x0, x1]) s.building(6, gate(x, y) ? 'puerta' : 'muralla', x, y);
  }
  const [x, y] = PLAZAS.mercado.at;
  s.building(6, 'centro-urbano', x - 1, y - 1);
  for (const [kind, dx, dy] of [
    ['mercado', -8, -7],
    ['cuartel', 5, -8],
    ['templo', -9, 5],
    ['torre', 12, -5],
    ['torre', 12, 3],
    ['torre', -5, -10],
    ['torre', 3, -11],
    ['casa', -12, -1],
    ['casa', 4, 8],
    ['casa', 7, 6],
  ] as const) {
    s.building(6, kind, x + dx, y + dy);
  }
  s.unit(6, 'carterista-transformado', ...nextTo('mercado'));
  squad(6, 'acolito-despertado', x + 3.5, y - 3.5, 7);
  squad(6, 'sixseven', x + 6.5, y + 2.5, 5);
  squad(6, 'orbital', x + 2.5, y + 4.5, 6);
  squad(6, 'portaplagas', x - 5.5, y - 3.5, 3);
}

// --- La capital: la muralla, el Alcázar y los dos barrios --------------------------------------

for (let x = 0; x < W; x++) s.building(2, gateColumn(x) ? 'puerta' : 'muralla', x, WALL);
for (const side of SIDES) {
  const g = GATES[side];
  for (const x of [g - 5, g + 4]) s.building(2, 'torre', x, WALL - 3);
  squad(2, 'sixseven', g - 3.5, WALL - 6.5, 7);
  squad(2, 'orbital', g - 2.5, WALL - 5.5, 5);
}
for (const x of [20, 80, 96, 154]) s.building(2, 'torre', x, WALL - 3);

{
  const [x0, , x1, y1] = CASTLE;
  for (let x = x0; x <= x1; x++) {
    s.building(2, Math.abs(x - CASTLE_GATE) <= 1 ? 'puerta' : 'muralla', x, y1);
  }
  for (let y = 0; y < y1; y++) for (const x of [x0, x1]) s.building(2, 'muralla', x, y);
  for (let y = 0; y <= GARDEN[3]; y++) s.building(2, 'muralla', GARDEN[0], y);
  for (let x = GARDEN[0] + 1; x < x1; x++) s.building(2, 'muralla', x, GARDEN[3]);
  s.building(2, 'centro-urbano', CASTLE_GATE - 1, 5);
  s.building(2, 'fortaleza', 77, 11);
  s.building(2, 'templo', 98, 14);
  for (const [x, y] of [
    [82, 26],
    [93, 26],
    [73, 24],
    [102, 24],
  ] as const) {
    s.building(2, 'torre', x, y);
  }
  for (const [x, y] of [
    [73, 3],
    [77, 3],
    [73, 18],
    [102, 19],
  ] as const) {
    s.building(2, 'casa', x, y);
  }
  squad(2, 'sixseven', CASTLE_GATE - 4.5, 16.5, 8);
  squad(2, 'orbital', CASTLE_GATE - 3.5, 14.5, 5);
  // Quien manda en la capital, con su guardia: canta si tiene cerca a los suyos.
  squad(3, 'antropomorfo', CASTLE_GATE - 2.5, 12.5, 2, [5, 0]);
  squad(3, 'layahyah', CASTLE_GATE + 0.5, 11.5, 1);
}

// El barrio del oeste, de los Sevix; el del este, de los refuerzos querberos.
s.building(2, 'teletransportador', ...LIGHTS.oeste);
s.building(2, 'teletransportador', ...LIGHTS.este);
for (const [kind, x, y] of [
  ['torre', 38, 15],
  ['torre', 26, 23],
  ['cuartel', 20, 8],
  ['establo', 48, 12],
  ['torre', 137, 15],
  ['torre', 149, 23],
  ['templo', 153, 8],
  ['cuartel', 125, 12],
] as const) {
  s.building(2, kind, x, y);
}
squad(2, 'sixseven', LIGHTS.oeste[0] - 2.5, LIGHTS.oeste[1] + 5.5, 7);
squad(2, 'orbital', LIGHTS.oeste[0] - 1.5, LIGHTS.oeste[1] + 4.5, 5);
squad(2, 'ocno', LIGHTS.oeste[0] + 5.5, LIGHTS.oeste[1] + 2.5, 3, [0, 1]);
squad(3, 'acolito-despertado', LIGHTS.este[0] - 2.5, LIGHTS.este[1] + 5.5, 8);
squad(3, 'blodpum', LIGHTS.este[0] - 1.5, LIGHTS.este[1] + 4.5, 5);
squad(3, 'sevillista', LIGHTS.este[0] - 3.5, LIGHTS.este[1] + 2.5, 1);
// Los que guardan a los vecinos.
for (const side of SIDES) {
  const [x, y] = JAILS[side];
  for (const dx of [-4, 0, 4]) s.building(2, 'casa', x + dx, y);
  squad(
    side === 'oeste' ? 2 : 3,
    side === 'oeste' ? 'sixseven' : 'sangriento',
    x - 2.5,
    y + 3.5,
    5,
  );
}

// --- Las casas de los vecinos ----------------------------------------------------------------

/** Las calles por donde van las columnas: a UNSEEN casillas ya no se ve una casa desde ellas. */
const ROUTES: readonly Rect[] = [
  [GATES.oeste, WALL, GATES.oeste, STREET],
  [GATES.este, WALL, GATES.este, STREET],
  [32, STREET, 144, STREET],
  [GATES.oeste, 52, 88, 69],
  [GATES.este, 52, 88, 69],
  [GATES.oeste, 56, 88, 108],
  [GATES.este, 52, 144, 90],
  [48, STREET, 88, 108],
  [48, STREET, 88, 69],
  [32, 79, GATES.oeste, 52],
  [144, 90, 88, 108],
  [144, 90, 88, 69],
  [88, 69, 88, 108],
];
const UNSEEN = 10;
/** Una casa de vecinos, si cabe: en hierba y donde no la vean las columnas. */
const home = (x: number, y: number, owner: number) => {
  if (owner === 5) {
    for (const { at } of Object.values(PLAZAS))
      if (Math.hypot(x + 1 - at[0], y + 1 - at[1]) < 20) return;
    const seen = ROUTES.some(([x0, y0, x1, y1]) => {
      const [dx, dy] = [x1 - x0, y1 - y0];
      const along = ((x + 1 - x0) * dx + (y + 1 - y0) * dy) / (dx * dx + dy * dy);
      const k = Math.max(0, Math.min(1, along));
      return Math.hypot(x + 1 - x0 - k * dx, y + 1 - y0 - k * dy) < UNSEEN;
    });
    if (seen) return;
  } else if (inside(CASTLE, x, y)) return;
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    if (s.at(x + i, y + j) !== 'h') return;
  }
  try {
    s.building(owner, 'casa', x, y);
  } catch {
    // Ocupada por otra cosa: se queda el hueco.
  }
};
// Las de fuera, de los vecinos; las de la capital, tomadas.
for (const y of [56, 62, 76, 112, 118, 124]) for (let x = 12; x < W - 12; x += 5) home(x, y, 5);
for (const y of [3, 26, 32, 36]) for (let x = 12; x < W - 12; x += 7) home(x, y, 2);

// --- Árboles ----------------------------------------------------------------------

// Un bosque al lado de cada plaza.
s.forest(66, 119, 9, 5, 0.65);
s.forest(108, 116, 8, 6, 0.65);
s.forest(158, 110, 7, 6, 0.65);
s.forest(158, 74, 6, 5, 0.6);
s.forest(68, 77, 5, 5, 0.6);
s.forest(108, 62, 3, 4, 0.5);
s.forest(16, 66, 6, 6, 0.55);
s.forest(162, 62, 6, 5, 0.55);
s.forest(18, 118, 8, 5, 0.6);
s.forest(124, 122, 6, 4, 0.6);
// Los jardines de los barrios.
s.forest(54, 28, 4, 3, 0.4);
s.forest(122, 29, 4, 3, 0.4);
s.forest(14, 30, 5, 5, 0.5);
s.forest(162, 30, 5, 5, 0.5);
// El del Alcázar: los árboles, pegados a los muros.
for (const [x, y] of [
  [97, 1],
  [99, 1],
  [102, 1],
  [104, 2],
  [97, 4],
] as const) {
  s.node('arbol', x, y);
}
for (let k = 0; k < 80; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'h' || inside(CASTLE, x, y) || inside(CAMP, x, y)) continue;
  if (y > WALL - 8 && y < WALL + 10) continue;
  if (Object.values(PLAZAS).some(({ at }) => Math.hypot(x - at[0], y - at[1]) < 15)) continue;
  s.node('arbol', x, y, { strict: false });
}

const heights = s.heights((x, y) => {
  if (inside([CASTLE[0] - 1, CASTLE[1], CASTLE[2] + 2, CASTLE[3] + 1], x, y)) return 6;
  if (y <= WALL + 1) return 5;
  return y <= EDGE + 1 ? 4 : 1;
});

// --- Misión -----------------------------------------------------------------------

/** Cada cuánto sale una columna, y a partir de qué número crecen. */
const COLUMN_EVERY = 150;
const GROWS = [5, 11] as const;
/** Cada cuánto manda gente un teletransportador si hay HELP_FROM o más tropas en su barrio. */
const HELP_EVERY = 60;
const HELP_FROM = 6;
/** Los que tienen que ser, con Titoh, para que los vecinos abran la puerta este. */
const PACK = 13;
/** Cada cuánto llegan más lobos del sur, mientras la Fuente tenga centro urbano. */
const WOLVES_EVERY = 240;
/** Lo que tarda en levantarse el Carterista cuando cae. */
const RISE = 75;

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});
const around = ([x, y]: Point, rx: number, ry = rx): Rect => [
  Math.round(x - rx),
  Math.round(y - ry),
  Math.round(x + rx) - 1,
  Math.round(y + ry) - 1,
];

const SIDE_NAMES = { oeste: 'oeste', este: 'este' } as const satisfies Record<Side, string>;
const regions = [
  ...PLAZA_IDS.map((id) => region(id, PLAZAS[id].name, around(PLAZAS[id].at, 15, 12))),
  region('llegada', 'La rampa del este', [RAMPS[2] - 3, 121, RAMPS[2] + 3, 126]),
  region('salida-mercado', 'La puerta del Mercado', [42, 89, 46, 92]),
  region('patio', 'El patio del Alcázar', [CASTLE_GATE - 9, 13, CASTLE_GATE + 9, 23]),
  ...SIDES.flatMap((side) => {
    const g = GATES[side];
    const [lx, ly] = LIGHTS[side];
    const name = SIDE_NAMES[side];
    return [
      region(`puerta-${side}`, `La puerta ${name}`, [g - 1, WALL, g + 1, WALL]),
      region(`delante-${side}`, `Delante de la puerta ${name}`, [
        g - 9,
        WALL + 6,
        g + 9,
        WALL + 14,
      ]),
      region(`salida-${side}`, `Detrás de la puerta ${name}`, [g - 1, 24, g + 2, 31]),
      region(`luz-${side}`, `La luz del ${name}`, around([lx + 1.5, ly + 1.5], 8, 7)),
      region(
        `barrio-${side}`,
        `El barrio del ${name}`,
        side === 'oeste' ? [8, 6, 68, 43] : [108, 6, 168, 43],
      ),
      region(`calle-${side}`, `La calle del barrio del ${name}`, [g - 4, 32, g + 4, 40]),
      region(`encerrados-${side}`, `Los vecinos del ${name}`, around(JAILS[side], 9, 7)),
    ];
  }),
];

const goal = (
  id: string,
  text: string,
  name: string,
  value: number,
  extra: Record<string, unknown> = {},
) => ({ id, text, type: 'variable', name, op: '>=', value, ...extra });
const objectives = [
  goal('mercado', 'Destruye el centro urbano del Carterista, en el Mercado', 'mercado', 1),
  goal('muralla', 'Recupera la plaza de la Muralla: ni Sevix ni torres', 'muralla', 1),
  goal(
    'entrar',
    'Entra en la capital: derriba una puerta, o lleva a Titoh y 12 más delante de la del este',
    'abierta',
    1,
    { hidden: true },
  ),
  goal('luces', 'Destruye los dos teletransportadores, uno en cada barrio', 'luces', 2, {
    hidden: true,
  }),
  goal('primo', 'Sin las dos luces, tumba al Carterista', 'primo', 1, { hidden: true }),
  goal('alcazar', 'Destruye el centro urbano del Alcázar', 'alcazar', 1, { hidden: true }),
  goal('vecinos', 'Libera a los vecinos encerrados en los dos barrios', 'vecinos', 2, {
    optional: true,
    hidden: true,
  }),
  goal('en-pie', 'Apaga las dos luces sin haber perdido ninguna de tus dos aldeas', 'en-pie', 1, {
    optional: true,
  }),
];

const SEVIX_TEAM = 'morado';
const TRAITOR_TEAM = 'verde';
const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  {
    id: 'carterista-transformado',
    name: 'Carterista',
    portrait: { unit: 'carterista-transformado', team: TRAITOR_TEAM },
  },
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'titoh', name: 'Titoh', portrait: { unit: 'titoh', team: 'azul' } },
  { id: 'layahyah', name: 'LaYahYah', portrait: { unit: 'layahyah', team: 'rojo' } },
  { id: 'vigia', name: 'Vigía', portrait: { unit: 'arquero', team: 'azul' } },
  { id: 'vecina', name: 'Vecina', portrait: { unit: 'aldeano', team: 'amarillo' } },
  { id: 'vecino', name: 'Vecino', portrait: { unit: 'aldeano', team: 'amarillo' } },
];

const dialogs = [
  dialog(
    'inicio',
    'Dos aldeas',
    ['durotan', 'Trofollo y Gominolo, conmigo en el Patio. Titoh, la Fuente es tuya.'],
    ['titoh', 'De la manada.'],
    ['durotan', 'Pues de la manada.'],
  ),
  dialog(
    'querberos',
    'De la capital',
    ['vigia', '¡Querberos! ¡Y salen de la capital!'],
    ['gominolo', '¿No venían por el sur?'],
    ['titoh', 'Por el sur ya no viene nadie.'],
  ),
  dialog(
    'se-levanta',
    'Con la luz encendida',
    ['trofollo', '¡Que se levanta otra vez!'],
    ['gominolo', 'Siempre ha sido de poco dormir.'],
    ['carterista-transformado', 'Mientras haya luz en la capital, hay Carterista.'],
  ),
  dialog(
    'muralla',
    'La pared otra vez',
    ['trofollo', '¡Buenas tardes, pared!'],
    ['gominolo', 'Te ha echado de menos.'],
    ['durotan', 'Las puertas las han arreglado. Traed arietes.'],
  ),
  dialog(
    'rendija',
    'Por la rendija',
    ['vecina', '¡Eh! ¡Los de fuera! ¿Habéis traído a los lobos?'],
    ['gominolo', '¿Los lobos?'],
    ['vecina', 'Cuando los oigamos aullar, abrimos. El último que silbó era un Sevix.'],
  ),
  dialog(
    'abren',
    'Abrid, que son ellos',
    ['titoh', 'Manada. Que os oigan.'],
    ['vecina', '¡Son ellos! ¡Abrid, abrid!'],
    ['trofollo', 'Con un ariete también se abría.'],
    ['titoh', 'Así hace menos frío luego.'],
  ),
  dialog(
    'primera-luz',
    'Una luz menos',
    ['gominolo', 'Una luz menos.'],
    ['carterista-transformado', '¡Eh! ¡Que la estaba usando!'],
  ),
  dialog(
    'segunda-luz',
    'A oscuras',
    ['trofollo', '¡Y la otra! ¡Ahora, si cae, se queda en el suelo!'],
    ['titoh', '¿Y eso es bueno?'],
    ['durotan', 'No lo sé. Al Alcázar.'],
  ),
  dialog(
    'vecinos-oeste',
    'Contando baldosas',
    ['vecino', '¡Tres semanas encerrado! ¡He contado todas las baldosas!'],
    ['gominolo', '¿Cuántas hay?'],
    ['vecino', 'Me perdí. Dadme una lanza.'],
  ),
  dialog(
    'vecinos-este',
    'La de la rendija',
    ['vecina', 'Ya era hora. Que se me enfría la casa.'],
    ['trofollo', '¿Hay sitio para todos?'],
    ['vecina', 'Hay hambre para todos. Vamos.'],
  ),
  dialog(
    'pasa',
    'Pasa, que te la enseño',
    ['carterista-transformado', 'Pasa, primo, que te enseño la casa.'],
    ['durotan', 'Ya la conozco. Era de todos.'],
    ['carterista-transformado', 'Pues ahora tiene dueño. Medio.'],
    ['layahyah', 'La casa es mía. Tú solo cuidas la puerta.'],
  ),
  dialog(
    'se-calla',
    'Sin música',
    ['titoh', 'Se ha callado.'],
    ['trofollo', 'Qué bien se oye ahora.'],
  ),
  dialog(
    'cae-alcazar',
    'Sin techo',
    ['trofollo', '¡El Alcázar es nuestro! ¿Y ahora quién barre esto?'],
    ['gominolo', 'El que lo ha tirado.'],
  ),
];

// --- Cinemáticas ------------------------------------------------------------------------

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});
const camera = (at: number, duration: number, [x, y]: Point, zoom: number) => ({
  type: 'camera',
  at,
  duration,
  x,
  y,
  zoom,
});
const fade = (at: number, duration: number, to: number) => ({ type: 'fade', at, duration, to });
const show = (at: number, actor: string) => ({ type: 'show', at, actor });
const hide = (at: number, actor: string) => ({ type: 'hide', at, actor });
const actor = (id: string, kind: string, team: string, [x, y]: Point) => ({ id, kind, team, x, y });
const move = (at: number, duration: number, id: string, [x, y]: Point) => ({
  type: 'move',
  at,
  duration,
  actor: id,
  x,
  y,
});

const PATIO = PLAZAS.armas.at;
const POT = nextTo('fuente');
const STALL: Point = [CAMP[2] + 7, 98];
const LAWN: Point = [101, 6];
/** LaYahYah, a la derecha: de cara, y tan lejos del Carterista que no salen juntos en un primer plano. */
const SINGER: Point = [LAWN[0] + 3.9, LAWN[1] - 2.8];

const cinematics = [
  {
    id: 'entrada',
    name: 'Queda una plaza',
    actors: HEROES.map(([kind, at]) => ({ ...actor(kind, kind, 'azul', at), fromMap: true })),
    events: [
      fade(0, 0, 1),
      fade(0.4, 1.8, 0),
      ...HEROES.map(([kind]) => show(0, kind)),
      camera(0, 0, [PATIO[0] + 4, PATIO[1] - 1], 2),
      line(1, 4.2, 'narrador', 'De las cuatro plazas quedaba una. Pero ahora estaban todos.'),
      line(5.6, 2.8, 'trofollo', 'En el Mercado hay una bandera verde. Verde.'),
      line(8.8, 3, 'gominolo', 'Con lo bien que le quedaba el azul.'),
      line(
        12.2,
        4.6,
        'durotan',
        'Primero, su bandera. Luego, la Muralla. Y luego entramos y lo sacamos.',
      ),
      line(17.2, 1.8, 'trofollo', '¿Entero?'),
      line(19.4, 1.8, 'durotan', 'La mitad, seguro.'),
      camera(21.8, 2.6, POT, 2),
      line(22, 4, 'narrador', 'En la Fuente había puesto su aldea la manada.'),
      line(26.4, 3.8, 'titoh', 'Hemos cavado un poco. Lo de la fuente ya estaba roto.'),
      camera(30.8, 3, [CASTLE_GATE, 34], 1),
      line(
        31,
        5.4,
        'narrador',
        'Y al otro lado del foso, la capital. Con las puertas arregladas y todas las luces encendidas.',
      ),
      line(36.8, 3.4, 'narrador', 'Si te parabas a escuchar, dentro alguien cantaba.'),
      camera(40.4, 0, POT, 2),
      line(40.8, 2, 'titoh', 'LaYahYah.'),
      line(43.2, 4, 'titoh', 'Esa canción me la sé entera. Y no quería.'),
      fade(47.6, 1.4, 1),
    ],
  },
  {
    id: 'bandera',
    name: 'La bandera verde',
    // Fuera del recinto, donde no hay edificios: dentro acaba de haber una batalla.
    actors: [
      actor('primo', 'carterista-transformado', TRAITOR_TEAM, [STALL[0] + 1.6, STALL[1] - 1.4]),
      actor('durotan', 'durotan', 'azul', [STALL[0] - 1.8, STALL[1] + 1]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.4, 0),
      show(0, 'primo'),
      show(0, 'durotan'),
      camera(0, 0, STALL, 2),
      line(0.8, 2.6, 'carterista-transformado', 'Me has tirado el puesto, primo.'),
      line(3.8, 2, 'durotan', 'Vuelve a casa.'),
      line(
        6.2,
        4,
        'carterista-transformado',
        'Si voy para allá. La mía tiene foso y dos luces en la puerta.',
      ),
      move(10.4, 3.2, 'primo', [STALL[0] + 7, STALL[1] - 8]),
      line(10.8, 2.4, 'durotan', '¡Carterista!'),
      camera(14, 0, [LIGHTS.oeste[0] + 3, LIGHTS.oeste[1] + 3], 1),
      line(
        14.4,
        5,
        'narrador',
        'En la capital había dos luces, una en cada barrio. Las habían encendido el día que volvió.',
      ),
      camera(19.8, 0, [LIGHTS.este[0], LIGHTS.este[1] + 3], 1),
      line(
        20,
        4.6,
        'narrador',
        'Mientras ardiera una de las dos, no habría manera de que se quedara en el suelo.',
      ),
      fade(25, 1.2, 1),
    ],
  },
  {
    id: 'final',
    name: 'Continuará',
    // En el jardín del Alcázar, que está cerrado. Mandaba LaYahYah; el Carterista desaparece
    // mientras todos la miran, y nadie sabe cómo: es quien lleva la parte siguiente.
    actors: [
      actor('primo', 'carterista-transformado', TRAITOR_TEAM, [LAWN[0] - 1.2, LAWN[1] - 0.6]),
      actor('durotan', 'durotan', 'azul', [LAWN[0] + 0.8, LAWN[1] + 0.4]),
      actor('gominolo', 'gominolo', 'azul', [LAWN[0] + 3.2, LAWN[1] + 1.8]),
      actor('trofollo', 'trofollo', 'azul', [LAWN[0] + 0.9, LAWN[1] + 2.6]),
      actor('titoh', 'titoh', 'azul', [LAWN[0] - 1.4, LAWN[1] + 1.9]),
      actor('layahyah', 'layahyah', 'rojo', SINGER),
    ],
    events: [
      fade(0, 0, 1),
      fade(0.6, 2, 0),
      ...['primo', 'durotan', 'gominolo', 'trofollo', 'titoh', 'layahyah'].map((id) => show(0, id)),
      camera(0, 0, LAWN, 2),
      line(
        1,
        5,
        'narrador',
        'Se apagó un barrio, y luego el otro. En el jardín del Alcázar no se oía nada.',
      ),
      line(6.6, 1.6, 'carterista-transformado', 'Primo.'),
      line(8.6, 1.4, 'durotan', 'Dime.'),
      line(10.4, 2.8, 'carterista-transformado', '¿Cuál de los dos ha perdido?'),
      line(13.8, 1.8, 'durotan', 'Ninguno.'),
      line(
        16.4,
        5.4,
        'narrador',
        'Al Carterista se le apagó un ojo. Nadie se atrevió a decir cuál.',
      ),
      line(22.6, 2.4, 'gominolo', '¿Y quién mandaba aquí?'),
      // Se vuelven todos hacia ella, y el Carterista queda fuera de cuadro.
      camera(25.2, 1.4, SINGER, 3),
      line(25.4, 3, 'layahyah', 'Yo. Y todavía me queda una canción.'),
      line(29, 1.8, 'titoh', 'Esa ya me la sé.'),
      line(31.4, 4, 'narrador', 'LaYahYah cantó. No se movió nadie.'),
      hide(32, 'primo'),
      line(36, 2.4, 'trofollo', 'Se acabó el concierto.'),
      camera(39, 1.4, [LAWN[0] + 1.2, LAWN[1] - 0.4], 2),
      line(40.6, 4.4, 'narrador', 'Cuando se volvieron, en el jardín había uno menos.'),
      line(45.6, 1.8, 'durotan', '¿Primo?'),
      line(48, 3, 'gominolo', 'Pero si la puerta está cerrada.'),
      line(51.6, 2.6, 'trofollo', 'Y a mí me falta la cartera.'),
      line(55, 4.4, 'titoh', 'Abajo hay una olla. Le dije a RolCa que bajaríamos contigo.'),
      line(59.8, 1.8, 'durotan', '¿Hay para todos?'),
      line(62, 2.2, 'titoh', 'Ha echado más agua.'),
      fade(65, 1.4, 1),
      camera(66.6, 0, [GATES.oeste, WALL + 1], 1),
      fade(66.6, 1.6, 0),
      line(
        67.6,
        5,
        'narrador',
        'Esa noche se abrieron las dos puertas, y Gonzard volvió a ser de Gonzard.',
      ),
      line(73.2, 5.4, 'narrador', 'Del Carterista no se supo nada más. En la mesa sobró un plato.'),
      fade(79, 1.8, 1),
      line(81, 3.4, 'narrador', 'Continuará…'),
    ],
  },
];

// --- Triggers ------------------------------------------------------------------------------

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
type Troops = readonly (readonly [string, number])[];
const spawn = (player: number, troops: Troops, where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const order = (
  player: number,
  from: string | null,
  to: string,
  { attack = true, kind = null }: { attack?: boolean; kind?: string | null } = {},
) => ({ type: 'order', player, kind, from, to, attack });
const say = (id: string) => ({ type: 'dialog', dialog: id });
const message = (text: string) => ({ type: 'message', text });
const variable = (name: string, op: string, value: number) => ({
  type: 'variable',
  name,
  op,
  value,
});
const set = (name: string, value: number) => ({ type: 'setVariable', name, op: 'set', value });
const add = (name: string, value: number) => ({ type: 'setVariable', name, op: 'add', value });
const count = (
  player: number,
  kind: string | null,
  where: string | null,
  op: string,
  value: number,
) => ({ type: 'count', player, kind, region: where, op, value });
const reveal = (...ids: readonly string[]) =>
  ids.map((objective) => ({ type: 'showObjective', objective }));
const second = at(1, true);
const lit = (side: Side) => count(2, 'teletransportador', `luz-${side}`, '>=', 1);

/** Quién manda cada columna: con qué jugador, de dónde sale y si aún puede. */
const SENDERS = {
  carterista: {
    player: 6,
    from: 'salida-mercado',
    who: 'La gente del Carterista',
    alive: variable('mercado', '=', 0),
  },
  sevix: { player: 4, from: 'salida-oeste', who: 'Los Sevix', alive: lit('oeste') },
  querberos: { player: 7, from: 'salida-este', who: 'Los Querberos', alive: lit('este') },
} as const;
type Sender = keyof typeof SENDERS;
/** Las columnas, por turnos. La que va a la Muralla, solo si hay allí un centro urbano. */
const TURNS: readonly (readonly [Sender, Plaza])[] = [
  ['carterista', 'armas'],
  ['querberos', 'fuente'],
  ['sevix', 'armas'],
  ['querberos', 'fuente'],
  ['carterista', 'fuente'],
  ['sevix', 'armas'],
];
/** Cómo son, según cuántas hayan salido ya. */
const COLUMNS: Record<Sender, readonly Troops[]> = {
  carterista: [
    [
      ['acolito-despertado', 4],
      ['sixseven', 2],
      ['orbital', 2],
    ],
    [
      ['acolito-despertado', 6],
      ['sixseven', 3],
      ['orbital', 4],
    ],
    [
      ['acolito-despertado', 7],
      ['portaplagas', 3],
      ['orbital', 5],
    ],
  ],
  sevix: [
    [
      ['sixseven', 5],
      ['orbital', 3],
    ],
    [
      ['sixseven', 7],
      ['punta-asteroidal', 3],
      ['orbital', 4],
    ],
    [
      ['sixseven', 8],
      ['ocno', 1],
      ['tripode', 1],
      ['orbital', 5],
      ['ariete', 1],
    ],
  ],
  querberos: [
    [
      ['acolito-despertado', 5],
      ['blodpum', 3],
    ],
    [
      ['acolito-despertado', 7],
      ['flagelante', 4],
      ['blodpum', 4],
    ],
    [
      ['acolito-despertado', 8],
      ['portaplagas', 2],
      ['portador-de-brasas', 1],
      ['blodpum', 5],
    ],
  ],
};
const columnTriggers = TURNS.flatMap(([sender, plaza], turn) => {
  const { player, from, who, alive } = SENDERS[sender];
  const base = [variable('turno', '=', turn), alive];
  // Los Sevix del oeste van a la Muralla en cuanto hay a qué.
  const retaken = (op: string) => count(1, 'centro-urbano', 'muralla', op, 1);
  const targets: readonly (readonly [Plaza, readonly object[]])[] =
    sender === 'sevix'
      ? [
          ['muralla', [retaken('>=')]],
          [plaza, [retaken('<')]],
        ]
      : [[plaza, []]];
  return targets.flatMap(([to, when]) =>
    COLUMNS[sender].map((troops, level) => ({
      id: `columna-${turn + 1}-${to}-${level + 1}`,
      name: `Columna ${turn + 1}, tamaño ${level + 1}: ${who}, a ${PLAZAS[to].name}`,
      event: at(COLUMN_EVERY, true),
      once: false,
      conditions: [
        ...base,
        ...when,
        ...(level > 0 ? [variable('columnas', '>=', GROWS[level - 1]!)] : []),
        ...(level < GROWS.length ? [variable('columnas', '<', GROWS[level]!)] : []),
      ],
      actions: [
        ...spawn(player, troops, from),
        order(player, from, to),
        message(`${who}, hacia: ${PLAZAS[to].name}`),
      ],
    })),
  );
});

/** Lo que manda un teletransportador a quien entra en su barrio. */
const HELP: Record<Side, readonly [number, Troops]> = {
  oeste: [
    4,
    [
      ['sixseven', 5],
      ['orbital', 3],
    ],
  ],
  este: [
    7,
    [
      ['acolito-despertado', 5],
      ['blodpum', 3],
    ],
  ],
};
/** Al caer la primera de las dos plazas ya se sabe adónde hay que ir después. */
const NEXT = reveal('entrar', 'luces', 'vecinos');

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('inicio')],
  },
  {
    id: 'aldea-lobo',
    name: 'La aldea de los lobos',
    event: at(12),
    actions: [message('Las dos aldeas son tuyas. La de la Fuente entrena lobos')],
  },

  {
    id: 'mas-lobos',
    name: 'Siguen llegando lobos',
    event: at(WOLVES_EVERY, true),
    once: false,
    conditions: [count(1, 'centro-urbano', 'fuente', '>=', 1)],
    actions: [
      ...spawn(
        1,
        [
          ['can', 4],
          ['colmillar', 2],
        ],
        'llegada',
      ),
      order(1, 'llegada', 'fuente'),
      message('Llegan más lobos del sur a la Fuente'),
    ],
  },

  // --- Las columnas ---
  ...columnTriggers,
  // Van detrás de las columnas: el turno y el tamaño cambian para la siguiente.
  {
    id: 'turno',
    name: 'Le toca al siguiente',
    event: at(COLUMN_EVERY, true),
    once: false,
    actions: [add('turno', 1), add('columnas', 1)],
  },
  {
    id: 'vuelta',
    name: 'Y vuelta a empezar',
    event: at(COLUMN_EVERY, true),
    once: false,
    conditions: [variable('turno', '>=', TURNS.length)],
    actions: [set('turno', 0)],
  },
  {
    id: 'querberos-dicho',
    name: 'Los primeros Querberos',
    event: { type: 'variable', name: 'columnas', op: '>=', value: 2 },
    conditions: [lit('este')],
    actions: [say('querberos')],
  },

  // --- Las plazas ---
  {
    id: 'cae-mercado',
    name: 'Cae la aldea del Carterista',
    event: second,
    conditions: [count(6, 'centro-urbano', null, '=', 0)],
    // Se va al Alcázar con los que le quedan. Si había caído, se levanta ya allí.
    actions: [
      set('mercado', 1),
      ...NEXT,
      { type: 'cinematic', cinematic: 'bandera' },
      order(6, null, 'patio', { attack: false }),
    ],
  },
  {
    id: 'toma-muralla',
    name: 'La Muralla, recuperada',
    event: second,
    conditions: [
      count(2, 'torre', 'muralla', '=', 0),
      count(2, null, 'muralla', '=', 0),
      count(1, null, 'muralla', '>=', 1),
    ],
    actions: [
      set('muralla', 1),
      ...NEXT,
      { type: 'resources', player: 1, resource: 'madera', amount: 300 },
      { type: 'resources', player: 1, resource: 'oro', amount: 300 },
      say('muralla'),
      message('En la Muralla hay sitio para otro centro urbano'),
    ],
  },

  // --- La capital ---
  ...SIDES.map((side) => ({
    id: `abierta-${side}`,
    name: `La puerta ${side}, abierta`,
    event: second,
    conditions: [count(2, 'puerta', `puerta-${side}`, '<=', 2)],
    actions: [set('abierta', 1), ...NEXT],
  })),
  {
    id: 'rendija',
    name: 'La vecina de la rendija',
    event: second,
    conditions: [
      count(1, null, 'delante-este', '>=', 1),
      count(2, 'puerta', 'puerta-este', '=', 3),
      variable('lobos', '=', 0),
    ],
    actions: [
      say('rendija'),
      message('Lleva a Titoh y 12 más delante de la puerta este, sin enemigos, y la abren'),
    ],
  },
  {
    id: 'abren',
    name: 'Los vecinos abren la puerta este',
    event: second,
    conditions: [
      count(1, 'titoh', 'delante-este', '>=', 1),
      count(1, null, 'delante-este', '>=', PACK),
      ...[2, 4, 7].map((enemy) => count(enemy, null, 'delante-este', '=', 0)),
      count(2, 'puerta', 'puerta-este', '=', 3),
    ],
    actions: [
      set('lobos', 1),
      {
        type: 'changeOwner',
        player: 2,
        kind: 'puerta',
        region: 'puerta-este',
        to: 5,
        buildings: true,
      },
      say('abren'),
      message('Los vecinos han abierto la puerta este'),
    ],
  },
  ...SIDES.map((side) => {
    const [player, troops] = HELP[side];
    return {
      id: `apoyo-${side}`,
      name: `El teletransportador manda gente al barrio (${side})`,
      event: at(HELP_EVERY, true),
      once: false,
      conditions: [
        lit(side),
        count(1, null, `barrio-${side}`, '>=', HELP_FROM),
        count(player, null, `barrio-${side}`, '<=', 10),
      ],
      actions: [
        ...spawn(player, troops, `luz-${side}`),
        order(player, `luz-${side}`, `calle-${side}`),
        add('apoyos', 1),
      ],
    };
  }),
  ...SIDES.map((side) => ({
    id: `vecinos-${side}`,
    name: `Los vecinos encerrados (${side})`,
    event: second,
    conditions: [
      count(1, null, `encerrados-${side}`, '>=', 1),
      count(2, null, `encerrados-${side}`, '=', 0),
      count(3, null, `encerrados-${side}`, '=', 0),
    ],
    actions: [
      add('vecinos', 1),
      say(`vecinos-${side}`),
      ...spawn(
        1,
        [
          ['lancero', 5],
          ['arquero', 4],
        ],
        `encerrados-${side}`,
      ),
    ],
  })),
  ...SIDES.map((side) => ({
    id: `apagada-${side}`,
    name: `Se apaga la luz (${side})`,
    event: second,
    conditions: [count(2, 'teletransportador', `luz-${side}`, '=', 0)],
    actions: [
      add('luces', 1),
      ...NEXT,
      ...reveal('primo', 'alcazar'),
      message(`Por la puerta ${side} ya no salen más columnas`),
    ],
  })),
  {
    id: 'primera-luz',
    name: 'La primera luz',
    event: { type: 'variable', name: 'luces', op: '>=', value: 1 },
    actions: [say('primera-luz')],
  },
  {
    id: 'segunda-luz',
    name: 'La segunda luz',
    event: { type: 'variable', name: 'luces', op: '>=', value: 2 },
    actions: [say('segunda-luz')],
  },
  {
    id: 'en-pie',
    name: 'Las dos aldeas, en pie',
    event: { type: 'variable', name: 'luces', op: '>=', value: 2 },
    conditions: [variable('perdidas', '=', 0)],
    actions: [set('en-pie', 1)],
  },

  // --- El Carterista y el Alcázar ---
  {
    id: 'cae',
    name: 'Cae el Carterista con alguna luz encendida',
    event: { type: 'unitDies', player: 6, kind: 'carterista-transformado' },
    once: false,
    conditions: [variable('luces', '<', 2)],
    actions: [
      set('levanta', 1),
      message('El Carterista ha caído, pero con una luz encendida se vuelve a levantar'),
    ],
  },
  {
    id: 'levantandose',
    name: 'Se está levantando',
    event: second,
    once: false,
    conditions: [variable('levanta', '>=', 1)],
    actions: [add('levanta', 1)],
  },
  ...(
    [
      ['mercado', 0],
      ['patio', 1],
    ] as const
  ).map(([where, fallen]) => ({
    id: `se-levanta-${where}`,
    name: `Se levanta (${where})`,
    event: { type: 'variable', name: 'levanta', op: '>=', value: RISE },
    once: false,
    conditions: [variable('mercado', '=', fallen)],
    actions: [
      set('levanta', 0),
      add('levantado', 1),
      ...spawn(6, [['carterista-transformado', 1]], where),
    ],
  })),
  {
    id: 'se-ha-levantado',
    name: 'La primera vez que se levanta',
    event: { type: 'variable', name: 'levantado', op: '>=', value: 1 },
    actions: [say('se-levanta')],
  },
  {
    id: 'cae-del-todo',
    name: 'Cae el Carterista, y ya no se levanta',
    event: { type: 'unitDies', player: 6, kind: 'carterista-transformado' },
    conditions: [variable('luces', '>=', 2)],
    actions: [set('primo', 1), message('El Carterista ha caído')],
  },
  {
    id: 'pasa',
    name: 'Dentro del Alcázar',
    event: second,
    conditions: [
      count(1, null, 'patio', '>=', 1),
      count(6, 'carterista-transformado', 'patio', '>=', 1),
    ],
    actions: [say('pasa')],
  },
  {
    id: 'se-calla',
    name: 'Cae LaYahYah',
    event: { type: 'unitDies', player: 3, kind: 'layahyah' },
    actions: [say('se-calla')],
  },
  {
    id: 'cae-alcazar',
    name: 'Cae el centro urbano del Alcázar',
    event: second,
    conditions: [count(2, 'centro-urbano', null, '=', 0)],
    actions: [set('alcazar', 1), say('cae-alcazar')],
  },

  // --- Las aldeas de quien juega ---
  ...TOWNS.map((id) => ({
    id: `pierde-${id}`,
    name: `Cae el centro urbano: ${PLAZAS[id].name}`,
    event: second,
    conditions: [count(1, 'centro-urbano', id, '=', 0)],
    actions: [add('perdidas', 1), message(`${PLAZAS[id].name}: ha caído el centro urbano`)],
  })),
  {
    id: 'sin-centros',
    name: 'Sin centros urbanos',
    event: second,
    conditions: [count(1, 'centro-urbano', null, '=', 0)],
    actions: [message('No queda ningún centro urbano en pie'), { type: 'defeat' }],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

const player = (
  id: number,
  name: string,
  team: string,
  race: string,
  side: number,
  extra: Record<string, unknown> = {},
) => ({
  id,
  name,
  team,
  race,
  side,
  resources: { comida: 0, madera: 0, oro: 0 },
  ai: null,
  age: 'etapa-serrana',
  ...extra,
});

// La capital y la plaza del Mercado son de Gonzard: de los Sevix solo son su centro, sus cuarteles y su establo.
s.builtBy(
  'sergones',
  (b) =>
    b.owner === 6 || (b.owner === 2 && !['centro-urbano', 'cuartel', 'establo'].includes(b.kind)),
);

writeMap(
  'src/data/campaigns/durotan/la-capital.json',
  s.map({
    name: 'El asedio de Gonzard, segunda parte',
    description:
      'Acto 3, misión 31, la última. Han llegado los lobos. Con una aldea de Gonzard y otra de la manada, hay que echar al Carterista del Mercado, entrar en la capital y apagar las dos luces que no lo dejan caer.',
    heights,
    players: [
      player(1, 'Gonzard y la manada', 'azul', 'sergones', 1, {
        resources: { comida: 1200, madera: 1300, oro: 900 },
        // El Carterista está enfrente, y de los lobos solo ha venido Titoh.
        bans: ['carterista', 'rolca', 'elma', 'ledal'],
      }),
      player(2, 'Los Sevix de la capital', SEVIX_TEAM, 'sevix', 2),
      player(3, 'Los de LaYahYah', 'rojo', 'querberos', 2, { casts: true }),
      player(4, 'Las columnas de los Sevix', SEVIX_TEAM, 'sevix', 2),
      player(5, 'Los vecinos', 'amarillo', 'sergones', 1),
      player(6, 'El Carterista', TRAITOR_TEAM, 'querberos', 2, { casts: true }),
      player(7, 'Las columnas de los Querberos', 'rojo', 'querberos', 2),
    ],
    regions,
    objectives,
    // Si cae un héroe se puede volver a entrenar, como en la 28.
    defeat: [],
    variables: Object.fromEntries(
      [
        'columnas',
        'turno',
        'mercado',
        'muralla',
        'abierta',
        'lobos',
        'luces',
        'apoyos',
        'vecinos',
        'primo',
        'alcazar',
        'levanta',
        'levantado',
        'perdidas',
        'en-pie',
      ].map((name) => [name, 0]),
    ),
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
