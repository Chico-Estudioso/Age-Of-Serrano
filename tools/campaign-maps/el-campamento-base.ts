/**
 * M27 «El campamento base» (acto 3, misión 27): los dos frentes se unen en el centro de
 * Gonzard y toman la parte alta de la ciudad, delante de la capital.
 *
 * Uso: node tools/campaign-maps/el-campamento-base.ts && npm test
 *
 * La ciudad tiene dos partes:
 * - La baja, al sur, partida por un canal con un solo puente. Al oeste está el campamento de
 *   Durotan, con aldea; por el este llegan Gominolo, Trofollo y el Carterista, sin ella.
 * - La alta, en una meseta con tres rampas. Tiene cuatro plazas, y al norte, tras un foso,
 *   la muralla de la capital, que no se toma aquí.
 *
 * Primero hay que juntar a los cuatro héroes en el puente. Luego, cada uno iza su bandera en
 * su plaza: hace falta él, sin enemigos cerca, unos segundos. Una bandera cae si en su plaza
 * hay enemigos y ya no queda nadie de Gonzard. De la capital salen columnas (jugador 4) a por
 * las que estén izadas, y los Querberos (jugador 3) van al campamento. Con las cuatro en alto
 * hay que aguantar HOLD segundos. Las cuatro plazas son las cuatro bases de la misión 28.
 *
 * La plaza del Mercado es la del Carterista: en cuanto él llega, la guardia se va, y ninguna
 * columna va nunca a por ella. Son pistas de lo que le pasa.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 160;
const H = 116;
const s = new Sketch(W, H, 'h', 27);
const random = seeded(2727);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** La fila de la avenida, que es también la del puente del canal. */
const AVENUE = 88;
/** La columna del canal (la primera de las cuatro que ocupa). */
const CANAL = 94;
/** El centro urbano del campamento (esquina de arriba a la izquierda). */
const CAMP: Point = [31, 87];
/** Por donde llegan los hermanos. */
const EAST: Point = [150, AVENUE];
/** La cárcel del canal. */
const JAIL: Point = [140, 106];
/** El borde de la meseta: la última fila de arriba. */
const EDGE = 61;
/** La columna del centro de las tres rampas. */
const RAMPS = [34, 80, 124] as const;
/** La fila de la muralla de la capital y la columna del centro de sus dos puertas. */
const WALL = 12;
const GATES = [55, 105] as const;

/** Las cuatro plazas: su héroe, su centro y cada cuánto va una columna a por su bandera. */
const PLAZAS = [
  {
    id: 'mercado',
    name: 'La plaza del Mercado',
    goal: 'El Carterista: iza su bandera en la plaza del Mercado, al oeste',
    hero: 'carterista',
    at: [30, 48],
    every: null,
    from: 'salida-oeste',
  },
  {
    id: 'armas',
    name: 'El Patio de Armas',
    goal: 'Durotan: iza su bandera en el Patio de Armas, en el centro',
    hero: 'durotan',
    at: [80, 48],
    every: 180,
    from: 'salida-oeste',
  },
  {
    id: 'fuente',
    name: 'La plaza de la Fuente',
    goal: 'Gominolo: iza su bandera en la plaza de la Fuente, al este',
    hero: 'gominolo',
    at: [128, 46],
    every: 210,
    from: 'salida-este',
  },
  {
    id: 'muralla',
    name: 'La plaza de la Muralla',
    goal: 'Trofollo: iza su bandera en la plaza de la Muralla, al norte',
    hero: 'trofollo',
    at: [80, 29],
    every: 240,
    from: 'salida-este',
  },
] as const satisfies readonly {
  id: string;
  name: string;
  goal: string;
  hero: string;
  at: Point;
  every: number | null;
  from: string;
}[];
type Plaza = (typeof PLAZAS)[number];

// --- Terreno --------------------------------------------------------------------

const inRamp = (x: number) => RAMPS.some((r) => Math.abs(x - r) <= 2);
s.paint((x, y) => {
  if (y <= WALL + 1) return 't';
  if (y <= WALL + 5) return GATES.some((g) => Math.abs(x - g) <= 1) ? 'b' : 'p';
  // La peña de la meseta, con sus tres rampas.
  if (y <= EDGE + 4 && (x < 10 || x >= W - 10)) return 'r';
  if (y > EDGE && y <= EDGE + 4) return inRamp(x) ? 't' : 'r';
  if (y > EDGE + 4 && x >= CANAL && x < CANAL + 4) {
    return Math.abs(y - AVENUE) <= 1 ? 'b' : 'p';
  }
  return null;
});
// Las calles.
const STREETS: readonly (readonly Point[])[] = [
  // La avenida de la parte baja, a los dos lados del canal.
  [
    [0, AVENUE],
    [CANAL - 1, AVENUE],
  ],
  [
    [CANAL + 4, AVENUE],
    [W, AVENUE],
  ],
  // De la avenida a cada rampa, y de ahí a su plaza.
  [
    [34, AVENUE],
    [34, 50],
  ],
  [
    [80, AVENUE],
    [80, 50],
  ],
  [
    [124, AVENUE],
    [124, 48],
  ],
  [
    [JAIL[0], AVENUE],
    [JAIL[0], JAIL[1]],
  ],
  // La calle larga de la parte alta y las que van a la capital.
  [
    [30, 48],
    [128, 48],
  ],
  [
    [GATES[0], 18],
    [GATES[0], 48],
  ],
  [
    [GATES[1], 18],
    [GATES[1], 48],
  ],
  [
    [GATES[0], 29],
    [GATES[1], 29],
  ],
];
for (const path of STREETS) s.band(path, [[1.4, 't', 'h']]);
for (const { at } of PLAZAS) s.ellipse(at[0], at[1], 10, 7, 't', 'h');
s.ellipse(CAMP[0] + 1.5, CAMP[1] + 1.5, 12, 8, 't', 'h');
s.ellipse(JAIL[0], JAIL[1], 7, 5, 't', 'h');
s.ellipse(EAST[0], EAST[1], 7, 5, 't', 'h');

// --- El campamento de Durotan --------------------------------------------------------

const DUROTAN: Point = [CAMP[0] + 6.5, AVENUE + 0.5];
s.unit(1, 'durotan', ...DUROTAN);
s.building(1, 'centro-urbano', ...CAMP);
s.building(1, 'cuartel', CAMP[0] + 8, CAMP[1] - 6);
s.building(1, 'almacen', CAMP[0] - 9, CAMP[1] - 7);
s.building(1, 'granero', CAMP[0] - 7, CAMP[1] + 8);
s.building(1, 'torre', CAMP[0] + 6, CAMP[1] - 12);
for (const [x, y] of [
  [CAMP[0] - 6, CAMP[1] + 1],
  [CAMP[0] + 9, CAMP[1] + 5],
  [CAMP[0] + 5, CAMP[1] + 8],
  [CAMP[0], CAMP[1] - 7],
  [CAMP[0] - 5, CAMP[1] - 7],
  [CAMP[0] - 12, CAMP[1] + 1],
] as const) {
  s.building(1, 'casa', x, y);
}
s.building(1, 'granja', CAMP[0] - 11, CAMP[1] + 8);
s.building(1, 'granja', CAMP[0] - 11, CAMP[1] + 11);
s.building(1, 'granja', CAMP[0] - 7, CAMP[1] + 11);
squad(1, 'aldeano', CAMP[0] - 4.5, CAMP[1] + 5.5, 14);
squad(1, 'soldado', CAMP[0] + 10.5, AVENUE - 2.5, 7, [0, 1]);
squad(1, 'lancero', CAMP[0] + 12.5, AVENUE - 1.5, 4, [0, 1]);
squad(1, 'arquero', CAMP[0] + 8.5, AVENUE - 2.5, 6, [0, 1]);
s.node('mina-oro', 14, 79, { amount: 4000 });
s.node('mina-oro', 13, 104, { amount: 3500 });
s.node('mina-oro', 62, 105, { amount: 3500 });
for (const [x, y] of [
  [44, 98],
  [45, 99],
  [46, 98],
  [44, 100],
  [46, 100],
  [43, 99],
] as const) {
  s.node('arbusto-bayas', x, y);
}

// --- Los hermanos y el Carterista, por el este -------------------------------------------

const GOMINOLO: Point = [EAST[0] - 3.5, EAST[1] - 1.5];
const TROFOLLO: Point = [EAST[0] - 3.5, EAST[1] + 2.5];
const CARTERISTA: Point = [EAST[0] - 1.5, EAST[1] + 0.5];
s.unit(1, 'gominolo', ...GOMINOLO);
s.unit(1, 'trofollo', ...TROFOLLO);
s.unit(1, 'carterista', ...CARTERISTA);
squad(1, 'soldado', EAST[0] + 0.5, EAST[1] - 3.5, 5, [0, 1]);
squad(1, 'escudero', EAST[0] + 0.5, EAST[1] + 1.5, 3, [0, 1]);
squad(1, 'lancero', EAST[0] + 1.5, EAST[1] - 1.5, 4, [0, 1]);
squad(1, 'arquero', EAST[0] + 2.5, EAST[1] - 2.5, 6, [0, 1]);
squad(1, 'jinete', EAST[0] + 3.5, EAST[1] - 1.5, 2, [0, 2]);
squad(1, 'sanitas', EAST[0] + 5.5, EAST[1] - 0.5, 2, [0, 1]);

// --- La parte baja: el control, el puente y la cárcel ---------------------------------------

s.building(2, 'torre', 122, AVENUE - 5);
squad(2, 'sixseven', 125.5, AVENUE - 1.5, 5, [0, 1]);
squad(2, 'orbital', 123.5, AVENUE - 0.5, 3, [0, 1]);
// El puente, por los dos lados.
s.building(2, 'torre', CANAL + 5, AVENUE - 6);
squad(2, 'sixseven', CANAL + 9.5, AVENUE - 2.5, 5, [0, 1]);
squad(2, 'punta-asteroidal', CANAL + 10.5, AVENUE - 0.5, 2, [0, 1]);
squad(2, 'orbital', CANAL + 7.5, AVENUE - 0.5, 3, [0, 1]);
s.building(2, 'torre', CANAL - 8, AVENUE - 6);
squad(2, 'sixseven', CANAL - 8.5, AVENUE - 0.5, 4, [0, 1]);
squad(2, 'orbital', CANAL - 6.5, AVENUE - 0.5, 3, [0, 1]);
// La cárcel.
s.building(2, 'cuartel', JAIL[0] - 5, JAIL[1] - 1);
s.building(2, 'casa', JAIL[0] + 3, JAIL[1] + 2);
squad(2, 'sixseven', JAIL[0] - 1.5, JAIL[1] - 3.5, 5);
squad(2, 'orbital', JAIL[0] - 0.5, JAIL[1] - 1.5, 4);

// --- Las cuatro plazas ------------------------------------------------------------------------

/** Los edificios de cada plaza, desde su centro, y su guardia. */
const KEEP: Record<
  Plaza['id'],
  {
    buildings: readonly (readonly [string, number, number])[];
    guard: readonly (readonly [string, number])[];
  }
> = {
  mercado: {
    buildings: [
      ['mercado', -6, -5],
      ['almacen', 4, -4],
      ['casa', -7, 3],
    ],
    guard: [
      ['sixseven', 8],
      ['punta-asteroidal', 3],
      ['orbital', 4],
    ],
  },
  armas: {
    buildings: [
      ['cuartel', -7, -5],
      ['establo', 4, -5],
      ['torre', -7, 3],
      ['torre', 6, 3],
    ],
    guard: [
      ['sixseven', 7],
      ['punta-asteroidal', 3],
      ['orbital', 4],
      ['ocno', 2],
    ],
  },
  fuente: {
    buildings: [
      ['campo-de-tiro', 4, -5],
      ['torre', -7, -3],
      ['torre', 6, 3],
      ['casa', -6, 4],
    ],
    guard: [
      ['sixseven', 5],
      ['punta-asteroidal', 2],
      ['orbital', 6],
    ],
  },
  muralla: {
    buildings: [
      ['herreria', -8, -4],
      ['templo', 5, -4],
      ['torre', -6, 3],
      ['torre', 5, 3],
    ],
    guard: [
      ['sixseven', 8],
      ['punta-asteroidal', 3],
      ['orbital', 5],
      ['antropomorfo', 1],
    ],
  },
};
for (const { id, at } of PLAZAS) {
  const [x, y] = at;
  for (const [kind, dx, dy] of KEEP[id].buildings) s.building(2, kind, x + dx, y + dy);
  KEEP[id].guard.forEach(([kind, n], row) => squad(2, kind, x - 4.5, y - 1.5 + row * 1.2, n));
}

// --- La capital, al otro lado del foso ------------------------------------------------------------

for (let x = 0; x < W; x++) {
  s.building(2, GATES.some((g) => Math.abs(x - g) <= 1) ? 'puerta' : 'muralla', x, WALL);
}
for (const g of GATES) for (const x of [g - 5, g + 4]) s.building(2, 'torre', x, WALL - 3);
for (const x of [24, 72, 86, 134]) s.building(2, 'torre', x, WALL - 3);
s.building(2, 'fortaleza', 78, 4);
s.building(2, 'teletransportador', 66, 3);
s.building(2, 'centro-urbano', 92, 4);
for (const x of [6, 14, 34, 42, 114, 122, 146]) s.building(2, 'casa', x, 6);
squad(2, 'orbital', 73.5, 9.5, 14);

// --- Las casas de los vecinos ------------------------------------------------------------------------

/** Las calles por donde pasan las columnas de la capital. */
const ROUTES: readonly Rect[] = [
  [GATES[0], 18, GATES[0], 48],
  [GATES[1], 18, GATES[1], 48],
  [GATES[0], 29, GATES[1], 29],
  [GATES[0], 48, 128, 48],
  // A la Fuente cruzan en diagonal.
  [GATES[1], 21, 128, 46],
];
/** A esta distancia de una calle ya no se ve desde ella (y una columna no se para a tirarla). */
const UNSEEN = 10;
/** Una casa de vecinos, si cabe: en hierba, lejos de las plazas, del campamento y de las columnas. */
const home = (x: number, y: number) => {
  if (PLAZAS.some(({ at }) => Math.hypot(x + 1 - at[0], (y + 1 - at[1]) * 1.3) < 13)) return;
  if (Math.hypot(x + 1 - CAMP[0], y + 1 - CAMP[1]) < 17) return;
  if (Math.hypot(x + 1 - JAIL[0], y + 1 - JAIL[1]) < 10) return;
  const seen = ROUTES.some(([x0, y0, x1, y1]) => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const along = ((x + 1 - x0) * dx + (y + 1 - y0) * dy) / (dx * dx + dy * dy);
    const k = Math.max(0, Math.min(1, along));
    return Math.hypot(x + 1 - x0 - k * dx, y + 1 - y0 - k * dy) < UNSEEN;
  });
  if (seen) return;
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    if (s.at(x + i, y + j) !== 'h') return;
  }
  try {
    s.building(5, 'casa', x, y);
  } catch {
    // Ocupada por otra cosa: se queda el hueco.
  }
};
for (const y of [23, 28, 33, 38, 53, 57]) for (let x = 14; x < W - 14; x += 5) home(x, y);
for (const y of [83, 92]) for (let x = 52; x < W - 14; x += 5) home(x, y);
for (const y of [73, 101]) for (let x = 54; x < W - 10; x += 7) home(x, y);

// --- Árboles ----------------------------------------------------------------------

s.forest(10, 92, 5, 5, 0.65);
s.forest(30, 108, 10, 5, 0.7);
s.forest(16, 72, 7, 4, 0.65);
s.forest(52, 110, 8, 4, 0.65);
s.forest(56, 76, 5, 3, 0.55);
s.forest(78, 109, 8, 4, 0.65);
s.forest(110, 109, 8, 4, 0.65);
s.forest(112, 72, 6, 3, 0.6);
s.forest(148, 74, 6, 5, 0.6);
s.forest(16, 32, 5, 6, 0.55);
s.forest(144, 32, 5, 6, 0.55);
s.forest(56, 57, 7, 3, 0.55);
s.forest(104, 57, 7, 3, 0.55);
for (let k = 0; k < 60; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (y < 20 || s.at(x, y) !== 'h' || Math.hypot(x - CAMP[0], y - CAMP[1]) < 13) continue;
  s.node('arbol', x, y, { strict: false });
}

const heights = s.heights((_, y) => (y <= EDGE + 1 ? 4 : 1));

// --- Misión -----------------------------------------------------------------------

/** Los segundos que tarda en izarse una bandera, con su héroe y sin enemigos. */
const RAISE = 20;
/** Los segundos que hay que aguantar con las cuatro en alto. */
const HOLD = 240;
/** Cada cuánto bajan al campamento mientras no se toma el puente. */
const RAID_EVERY = 110;
/** Cada cuánto van los Querberos al campamento, desde que se unen los frentes. */
const QUERBEROS_EVERY = 300;
/** La comida que traen los vecinos de cada plaza con bandera, cada FOOD_EVERY segundos. */
const FOOD_EVERY = 30;
const FOOD = 40;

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

const regions = [
  region('campamento', 'El campamento', around([CAMP[0] + 1.5, CAMP[1] + 1.5], 14, 11)),
  region('puente', 'El puente del canal', [CANAL - 14, AVENUE - 8, CANAL + 14, AVENUE + 9]),
  region('carcel', 'La cárcel del canal', around([JAIL[0], JAIL[1]], 8, 6)),
  region('rampa', 'La rampa del oeste', [30, 63, 38, 69]),
  region('oeste', 'El camino del oeste', [1, 84, 7, 92]),
  region('salida-oeste', 'La puerta oeste de la capital', [GATES[0] - 5, 18, GATES[0] + 5, 23]),
  region('salida-este', 'La puerta este de la capital', [GATES[1] - 5, 18, GATES[1] + 5, 23]),
  region('callejon', 'Un callejón', [11, 19, 17, 25]),
  ...PLAZAS.map(({ id, name, at }) => region(id, name, around(at, 10, 8))),
];

const goal = (
  id: string,
  text: string,
  name: string,
  value: number,
  extra: Record<string, unknown> = {},
) => ({ id, text, type: 'variable', name, op: '>=', value, ...extra });
const objectives = [
  goal('puente', 'Toma el puente del canal y junta allí a los cuatro héroes', 'unidos', 1),
  ...PLAZAS.map(({ id, goal: text }) => goal(id, text, `izada-${id}`, 1, { hidden: true })),
  goal('aguantar', 'Aguanta cuatro minutos con las cuatro banderas en alto', 'reloj', HOLD, {
    hidden: true,
  }),
  goal('carcel', 'Libera a los presos de la cárcel, al sur de la avenida', 'carcel', 1, {
    optional: true,
  }),
  goal('sin-caer', 'Que no caiga ninguna bandera', 'sin-caer', 1, {
    optional: true,
    hidden: true,
  }),
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'vigia', name: 'Vigía', portrait: { unit: 'arquero', team: 'azul' } },
  { id: 'preso', name: 'Preso', portrait: { unit: 'soldado', team: 'azul' } },
  { id: 'sevix', name: 'Sevix', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'inicio',
    'A por el puente',
    ['durotan', 'Yo, desde el campamento. Vosotros, por la avenida. Nos vemos en el puente.'],
    ['gominolo', 'Y que nadie se deje el campamento solo, que por la rampa baja gente.'],
  ),
  dialog(
    'carcel',
    'Los presos',
    ['preso', '¡Gracias! Llevamos aquí desde que cayó el arrabal.'],
    [
      'preso',
      'Una noche trajeron a uno con capucha verde. Gritó un rato. Y luego salió andando, y silbando.',
    ],
    ['trofollo', '¿Con capucha verde? Pues como…'],
    ['carterista', 'Como medio Gonzard. Vámonos, que se hace tarde.'],
  ),
  dialog(
    'plazas',
    'Cuatro plazas',
    [
      'durotan',
      'Cada uno, a la suya. Se iza en un momento, pero tiene que ser él, y sin enemigos en la plaza.',
    ],
    ['trofollo', '¿Y luego me puedo ir?'],
    ['durotan', 'Tú sí. Pero deja a alguien: si entran y no hay nadie de los nuestros, la tiran.'],
  ),
  dialog(
    'huyen',
    'El mercado, vacío',
    ['sevix', '¡Es él! Digo… ¡es uno! ¡Es uno cualquiera! ¡Vámonos!'],
    ['carterista', 'Qué gente más rara.'],
  ),
  dialog(
    'mercado',
    'La bandera del Mercado',
    ['carterista', 'Izada. Y en la caja del mercado se habían dejado esto.'],
    ['gominolo', '¿Y nos lo das?'],
    ['carterista', 'Claro. ¿Qué iba a hacer con ello?'],
  ),
  dialog(
    'armas',
    'La bandera del Patio de Armas',
    ['durotan', 'Aquí aprendí yo a coger una lanza.'],
    ['trofollo', '¿Y quién te enseñó?'],
    ['durotan', 'Una que me pegaba con ella. Mirad: los vecinos traen comida.'],
  ),
  dialog(
    'fuente',
    'La bandera de la Fuente',
    ['gominolo', 'Desde aquí se oye toda la ciudad. Atentos.'],
    ['vigia', '¡Han tocado la trompeta! ¡Son los nuestros! ¡Abrid, que bajamos!'],
  ),
  dialog(
    'muralla',
    'La bandera de la Muralla',
    ['trofollo', '¡Mira qué pared! ¡Es más gorda que yo!'],
    ['gominolo', 'Pues mañana hay que tirarla.'],
    ['trofollo', 'Ah. Pues ya no me gusta tanto.'],
  ),
  dialog('cuatro', 'Las cuatro en alto', [
    'durotan',
    '¡Las cuatro! Ahora saldrán con todo. ¡Cada uno a su plaza y que no pase nadie!',
  ]),
  dialog(
    'pescado',
    'Al mercado no va nadie',
    [
      'gominolo',
      'Van a la Fuente, van a la Muralla, van al Patio… ¿Por qué al mercado no va nadie?',
    ],
    ['carterista', 'Será el olor a pescado.'],
  ),
];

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
const actor = (id: string, kind: string, team: string, [x, y]: Point) => ({ id, kind, team, x, y });

const move = (at: number, duration: number, id: string, [x, y]: Point) => ({
  type: 'move',
  at,
  duration,
  actor: id,
  x,
  y,
});
/** Donde se encuentran: en el lado oeste del puente. */
/** La orilla, al sur de la avenida: en la avenida estará el ejército. */
const MEET: Point = [CANAL - 5.5, AVENUE + 9.5];
/** El borde del foso, delante de la capital. */
const MOAT: Point = [80, 20.5];

const cinematics = [
  {
    id: 'entrada',
    name: 'A los dos lados del canal',
    actors: [
      { ...actor('durotan', 'durotan', 'azul', DUROTAN), fromMap: true },
      actor('vigia', 'arquero', 'azul', [DUROTAN[0] + 3, DUROTAN[1] - 1.2]),
      { ...actor('gominolo', 'gominolo', 'azul', GOMINOLO), fromMap: true },
      { ...actor('trofollo', 'trofollo', 'azul', TROFOLLO), fromMap: true },
      { ...actor('carterista', 'carterista', 'azul', CARTERISTA), fromMap: true },
    ],
    events: [
      fade(0, 0, 1),
      fade(0.4, 1.8, 0),
      show(0, 'durotan'),
      show(0, 'vigia'),
      show(0, 'gominolo'),
      show(0, 'trofollo'),
      show(0, 'carterista'),
      camera(0, 0, [DUROTAN[0] + 1, DUROTAN[1]], 2),
      line(
        1,
        5.4,
        'narrador',
        'En el centro de Gonzard, la gente de los campos ha levantado un campamento. Durotan espera.',
      ),
      line(6.8, 3.2, 'vigia', '¡Se oye algo al otro lado del canal! ¡Una trompeta!'),
      line(10.4, 3.6, 'durotan', 'Solo hay uno en el mundo que toque así de mal.'),
      camera(14.4, 2.6, [EAST[0] - 3, EAST[1]], 2),
      line(17.2, 1.8, 'gominolo', '¡Padre! ¡Estamos aquí!'),
      line(19.2, 2, 'trofollo', 'No te oye. Toca más fuerte.'),
      camera(21.6, 2.6, [CANAL + 2, AVENUE], 1),
      line(
        22,
        4.6,
        'narrador',
        'En medio, el canal. Y en el canal, un solo puente, lleno de Sevix.',
      ),
      camera(27, 2.4, [EAST[0] - 3, EAST[1]], 2),
      line(29.6, 3, 'carterista', 'Pues al puente. Nosotros por aquí y él por allí.'),
      fade(33, 1.2, 1),
    ],
  },
  {
    id: 'reunion',
    name: 'Los cuatro',
    actors: [
      actor('durotan', 'durotan', 'azul', [MEET[0] - 5, MEET[1] + 0.6]),
      actor('trofollo', 'trofollo', 'azul', [MEET[0] + 7, MEET[1] - 0.9]),
      actor('gominolo', 'gominolo', 'azul', [MEET[0] + 8, MEET[1] + 1]),
      actor('carterista', 'carterista', 'azul', [MEET[0] + 11, MEET[1]]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.4, 0),
      show(0, 'durotan'),
      show(0, 'trofollo'),
      show(0, 'gominolo'),
      show(0, 'carterista'),
      camera(0, 0, [MEET[0] + 1, MEET[1]], 2),
      move(0.6, 2.6, 'durotan', [MEET[0] - 1.6, MEET[1] + 0.6]),
      move(0.6, 3, 'trofollo', [MEET[0] + 1, MEET[1] - 1.2]),
      move(0.8, 3, 'gominolo', [MEET[0] + 1.6, MEET[1] + 1.4]),
      move(1, 3.4, 'carterista', [MEET[0] + 4.6, MEET[1] + 0.4]),
      line(4, 1.8, 'durotan', 'Habéis crecido.'),
      line(6, 1.8, 'trofollo', 'Es la armadura.'),
      line(8.2, 2.4, 'gominolo', 'Te hemos echado de menos, padre.'),
      line(
        11.4,
        4.4,
        'durotan',
        'Y tú. Tu escolta volvió sin ti. Te esperaron toda la noche en un puente.',
      ),
      line(16.2, 2.8, 'gominolo', 'A nosotros nos dijo que se cansaron.'),
      line(19.6, 2.6, 'carterista', 'De esperar. Se cansaron de esperar.'),
      line(23.2, 2.4, 'durotan', 'Me vale. Has vuelto.'),
      line(26, 2, 'carterista', 'Yo siempre vuelvo.'),
      camera(28.6, 3, [80, 48], 1),
      line(
        29,
        5.4,
        'durotan',
        'La parte alta tiene cuatro plazas, y nosotros somos cuatro. Una bandera en cada una, y mañana, la capital.',
      ),
      camera(32.4, 2.6, [80, 14], 1),
      fade(35, 1.2, 1),
    ],
  },
  {
    id: 'final',
    name: 'La primera guardia',
    // En el borde del foso, donde no llega el ejército.
    actors: [
      actor('gominolo', 'gominolo', 'azul', [MOAT[0] - 2.4, MOAT[1] + 1]),
      actor('durotan', 'durotan', 'azul', [MOAT[0] - 0.4, MOAT[1] - 0.4]),
      actor('trofollo', 'trofollo', 'azul', [MOAT[0] + 0.6, MOAT[1] + 2.4]),
      actor('carterista', 'carterista', 'azul', [MOAT[0] + 4.2, MOAT[1] - 0.6]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 2, 0.4),
      show(0, 'gominolo'),
      show(0, 'durotan'),
      show(0, 'trofollo'),
      show(0, 'carterista'),
      camera(0, 0, [80, 13], 1),
      line(
        1.4,
        5,
        'narrador',
        'Cuatro plazas, cuatro banderas y cuatro campamentos. Enfrente, la capital.',
      ),
      camera(4.6, 2.6, [MOAT[0] + 0.4, MOAT[1] - 0.2], 2),
      line(7.4, 2.8, 'trofollo', 'Es más grande de lo que recordaba.'),
      line(10.6, 2.2, 'durotan', 'Es que eras más pequeño.'),
      line(13.6, 1.2, 'gominolo', '¿Mañana?'),
      line(15.2, 1.2, 'durotan', 'Mañana.'),
      line(17.4, 2.6, 'carterista', 'Id a dormir. Yo hago la primera guardia.'),
      line(20.4, 2.4, 'trofollo', '¿Tú? ¿Sin que te lo pidan?'),
      line(23.2, 2, 'carterista', 'Hoy no tengo sueño.'),
      move(26, 4, 'trofollo', [MOAT[0] + 0.4, MOAT[1] + 8]),
      move(26.3, 4, 'durotan', [MOAT[0] - 1.4, MOAT[1] + 7]),
      move(26.6, 4, 'gominolo', [MOAT[0] - 4.4, MOAT[1] + 7]),
      line(
        27,
        5.6,
        'narrador',
        'El Carterista pasó la noche mirando a la capital. Desde dentro, alguien encendió una luz.',
      ),
      camera(29.6, 2.4, [80, 13], 2),
      line(33.2, 2.8, 'narrador', 'Y la apagó. Tres veces.'),
      fade(35.4, 1.8, 1),
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (player: number, troops: readonly (readonly [string, number])[], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const order = (player: number, from: string, to: string, attack = true) => ({
  type: 'order',
  player,
  kind: null,
  from,
  to,
  attack,
});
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
const reveal = (objective: string) => ({ type: 'showObjective', objective });
const second = at(1, true);

const swap = (
  from: number,
  to: number,
  where: string,
  { kind = null, buildings = true }: { kind?: string | null; buildings?: boolean } = {},
) => ({ type: 'changeOwner', player: from, kind, region: where, to, buildings });
/** Sin enemigos en una región: ni guardia, ni Querberos, ni columnas. */
const clear = (where: string) => [2, 3, 4].map((p) => count(p, null, where, '=', 0));

type Troops = readonly (readonly [string, number])[];
/** Una columna de la capital, según cuántas banderas haya. */
const COLUMN: Troops = [
  ['sixseven', 4],
  ['punta-asteroidal', 1],
  ['orbital', 3],
];
/** Lo que se encuentra cada héroe al izar su bandera por primera vez. */
const GIFT: Record<Plaza['id'], readonly unknown[]> = {
  mercado: [{ type: 'resources', player: 1, resource: 'oro', amount: 500 }],
  armas: spawn(1, [['soldado', 6]], 'armas'),
  fuente: spawn(1, [['arquero', 6]], 'fuente'),
  muralla: spawn(1, [['lancero', 6]], 'muralla'),
};

const plazaTriggers = ({ id, name, hero, every, from }: Plaza) => [
  {
    id: `izando-${id}`,
    name: `${name}: se está izando`,
    event: second,
    once: false,
    conditions: [
      variable('unidos', '=', 1),
      variable(`b-${id}`, '=', 0),
      variable(`s-${id}`, '<', RAISE),
      count(1, hero, id, '>=', 1),
      ...clear(id),
    ],
    actions: [add(`s-${id}`, 1)],
  },
  {
    id: `iza-${id}`,
    name: `${name}: bandera en alto`,
    event: second,
    once: false,
    conditions: [variable(`b-${id}`, '=', 0), variable(`s-${id}`, '>=', RAISE)],
    actions: [
      set(`b-${id}`, 1),
      set(`s-${id}`, 0),
      add('banderas', 1),
      swap(2, 1, id),
      message(`${name}: bandera izada`),
    ],
  },
  {
    id: `primera-${id}`,
    name: `${name}: la primera vez`,
    event: { type: 'variable', name: `b-${id}`, op: '>=', value: 1 },
    actions: [set(`izada-${id}`, 1), ...GIFT[id], say(id)],
  },
  {
    id: `comida-${id}`,
    name: `${name}: comida de los vecinos`,
    event: at(FOOD_EVERY, true),
    once: false,
    conditions: [variable(`b-${id}`, '=', 1)],
    actions: [{ type: 'resources', player: 1, resource: 'comida', amount: FOOD }],
  },
  ...(every === null
    ? // La del Carterista no la ataca nadie: quien entra, lo huele y se da la vuelta.
      [3, 4].map((enemy) => ({
        id: `huele-${enemy}`,
        name: `${name}: se dan la vuelta (jugador ${enemy})`,
        event: second,
        once: false,
        conditions: [variable(`b-${id}`, '=', 1), count(enemy, null, id, '>=', 1)],
        actions: [order(enemy, id, enemy === 3 ? 'oeste' : 'salida-oeste', false)],
      }))
    : [
        ...[3, 4].map((enemy) => ({
          id: `cae-${id}-${enemy}`,
          name: `${name}: cae la bandera (jugador ${enemy})`,
          event: second,
          once: false,
          conditions: [
            variable(`b-${id}`, '=', 1),
            count(1, null, id, '=', 0),
            count(enemy, null, id, '>=', 1),
          ],
          actions: [
            set(`b-${id}`, 0),
            add('banderas', -1),
            add('caidas', 1),
            swap(1, 2, id),
            message(`${name}: ha caído la bandera. Tiene que volver su héroe`),
          ],
        })),
        {
          id: `columna-${id}`,
          name: `Una columna va a por: ${name}`,
          event: at(every, true),
          once: false,
          conditions: [variable(`b-${id}`, '=', 1), variable('reloj', '=', 0)],
          actions: [
            ...spawn(4, COLUMN, from),
            order(4, from, id),
            message(`Sale una columna de la capital hacia: ${name}`),
          ],
        },
      ]),
];

/** Los ataques del final: a los cuántos segundos, a qué plaza, desde qué puerta y con quién. */
const ASSAULTS: readonly (readonly [number, Plaza['id'], string, Troops])[] = [
  [
    8,
    'armas',
    'salida-oeste',
    [
      ['sixseven', 7],
      ['orbital', 4],
    ],
  ],
  [
    40,
    'fuente',
    'salida-este',
    [
      ['sixseven', 5],
      ['orbital', 6],
    ],
  ],
  [
    75,
    'muralla',
    'salida-oeste',
    [
      ['sixseven', 8],
      ['punta-asteroidal', 3],
      ['orbital', 4],
    ],
  ],
  [
    115,
    'armas',
    'salida-este',
    [
      ['sixseven', 7],
      ['ocno', 4],
      ['orbital', 4],
    ],
  ],
  [
    150,
    'fuente',
    'salida-este',
    [
      ['sixseven', 7],
      ['ocno', 2],
      ['dron-de-escudo', 1],
      ['orbital', 4],
    ],
  ],
  [
    185,
    'muralla',
    'salida-oeste',
    [
      ['sixseven', 9],
      ['orbital', 6],
      ['antropomorfo', 1],
      ['tripode', 1],
    ],
  ],
];

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('inicio')],
  },
  {
    id: 'bajan',
    name: 'Bajan por la rampa a por el campamento',
    event: at(RAID_EVERY, true),
    once: false,
    conditions: [variable('unidos', '=', 0)],
    actions: [
      ...spawn(
        4,
        [
          ['sixseven', 4],
          ['orbital', 2],
        ],
        'rampa',
      ),
      order(4, 'rampa', 'campamento'),
      message('Bajan Sevix por la rampa hacia el campamento'),
    ],
  },
  {
    id: 'carcel',
    name: 'Los presos de la cárcel',
    event: second,
    conditions: [...clear('carcel'), count(1, null, 'carcel', '>=', 1)],
    actions: [
      set('carcel', 1),
      swap(2, 1, 'carcel'),
      ...spawn(
        1,
        [
          ['soldado', 5],
          ['arquero', 3],
        ],
        'carcel',
      ),
      say('carcel'),
    ],
  },
  {
    id: 'reunion',
    name: 'Los cuatro, en el puente',
    event: second,
    conditions: [
      ...clear('puente'),
      ...PLAZAS.map(({ hero }) => count(1, hero, 'puente', '>=', 1)),
    ],
    actions: [
      set('unidos', 1),
      swap(2, 1, 'puente'),
      ...PLAZAS.map(({ id }) => reveal(id)),
      reveal('aguantar'),
      reveal('sin-caer'),
      { type: 'cinematic', cinematic: 'reunion' },
      say('plazas'),
    ],
  },
  {
    id: 'huyen',
    name: 'La guardia del mercado ve al Carterista y se va',
    event: second,
    conditions: [count(1, 'carterista', 'mercado', '>=', 1), count(2, null, 'mercado', '>=', 1)],
    actions: [
      swap(2, 6, 'mercado', { buildings: false }),
      order(6, 'mercado', 'callejon', false),
      say('huyen'),
    ],
  },
  ...PLAZAS.flatMap(plazaTriggers),
  {
    id: 'querberos',
    name: 'Los Querberos van al campamento',
    event: at(QUERBEROS_EVERY, true),
    once: false,
    conditions: [variable('unidos', '=', 1)],
    actions: [
      ...spawn(
        3,
        [
          ['acolito-despertado', 4],
          ['flagelante', 3],
          ['blodpum', 2],
        ],
        'oeste',
      ),
      order(3, 'oeste', 'campamento'),
      message('Querberos por el oeste, hacia el campamento'),
    ],
  },
  // Las cuatro en alto: el reloj corre mientras no caiga ninguna.
  {
    id: 'cuatro',
    name: 'Las cuatro banderas en alto',
    event: { type: 'variable', name: 'banderas', op: '>=', value: 4 },
    actions: [say('cuatro')],
  },
  {
    id: 'reloj',
    name: 'El reloj, con las cuatro en alto',
    event: second,
    once: false,
    conditions: [variable('banderas', '>=', 4), variable('reloj', '<', HOLD)],
    actions: [add('reloj', 1)],
  },
  ...ASSAULTS.map(([after, where, from, troops], k) => ({
    id: `asalto-${k + 1}`,
    name: `Asalto ${k + 1}: ${where}`,
    event: { type: 'variable', name: 'reloj', op: '>=', value: after },
    actions: [
      ...spawn(4, troops, from),
      order(4, from, where),
      message(`Asalto a: ${PLAZAS.find((p) => p.id === where)!.name}`),
    ],
  })),
  {
    id: 'pescado',
    name: 'Al mercado no va nadie',
    event: { type: 'variable', name: 'reloj', op: '>=', value: 95 },
    actions: [say('pescado')],
  },
  {
    id: 'sin-caer',
    name: 'No ha caído ninguna bandera',
    event: { type: 'variable', name: 'reloj', op: '>=', value: HOLD - 1 },
    conditions: [variable('caidas', '=', 0)],
    actions: [set('sin-caer', 1)],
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
  resources = { comida: 0, madera: 0, oro: 0 },
) => ({ id, name, team, race, side, resources, ai: null, age: 'etapa-serrana' });

// Es la ciudad de Gonzard: de los Sevix solo es su centro, dentro de la capital.
s.builtBy('sergones', (b) => b.owner === 2 && b.kind !== 'centro-urbano');

writeMap(
  'src/data/campaigns/durotan/el-campamento-base.json',
  s.map({
    name: 'El campamento base',
    description:
      'Acto 3, misión 27. Los dos frentes están a un canal de distancia. Hay que juntarlos y subir a la parte alta de Gonzard: cuatro plazas, cuatro héroes y una bandera para cada uno, delante de las murallas de la capital.',
    heights,
    players: [
      player(1, 'Gonzard', 'azul', 'sergones', 1, { comida: 700, madera: 700, oro: 500 }),
      player(2, 'Los Sevix de la ciudad', SEVIX_TEAM, 'sevix', 2),
      player(3, 'Los refuerzos querberos', 'rojo', 'querberos', 2),
      player(4, 'Los Sevix de la capital', SEVIX_TEAM, 'sevix', 2),
      player(5, 'Los vecinos', 'verde', 'sergones', 1),
      player(6, 'Los Sevix que se van', SEVIX_TEAM, 'sevix', 1),
    ],
    regions,
    objectives,
    defeat: PLAZAS.map(({ hero }) => ({ type: 'lose', kind: hero })),
    variables: {
      unidos: 0,
      carcel: 0,
      banderas: 0,
      caidas: 0,
      reloj: 0,
      'sin-caer': 0,
      ...Object.fromEntries(
        PLAZAS.flatMap(({ id }) => [
          [`b-${id}`, 0],
          [`s-${id}`, 0],
          [`izada-${id}`, 0],
        ]),
      ),
    },
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
