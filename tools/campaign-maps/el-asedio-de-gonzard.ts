/**
 * M28 «El asedio de Gonzard, primera parte» (acto 3, misión 28): cuatro bases a la vez, la
 * traición del Carterista y aguantar en las dos que quedan hasta que llegan los lobos.
 *
 * Uso: node tools/campaign-maps/el-asedio-de-gonzard.ts && npm test
 *
 * Es la parte alta de la misión 27, más grande: las mismas cuatro plazas, ahora con una
 * aldea en cada una, y al norte la muralla de la capital, con foso y dos puertas.
 *
 * 1. El asedio. Hay que derribar las dos puertas. De la capital salen columnas por turnos a
 *    tres de las plazas (al Mercado no va nunca nadie), más grandes cada vez, y por el sur
 *    suben Querberos. Dos torres de señales delante del foso traen refuerzos a las columnas
 *    de su puerta mientras sigan en pie.
 * 2. La traición. Con las dos puertas en el suelo, el Carterista vuelve al Mercado, y al
 *    llegar se desvela: el Mercado pasa a ser suyo (jugador 6) y la Fuente cae (jugador 4).
 *    Las tropas y los aldeanos de esas plazas siguen siendo del jugador: huyen a las otras.
 * 3. El aguante. Gominolo tiene que llegar a la plaza de la Muralla, y hay que resistir HOLD
 *    segundos con asaltos desde los cuatro lados. Se pierde sin centros urbanos.
 * 4. Los lobos (jugador 8) suben por el sur y la misión se corta ahí.
 *
 * El Carterista transformado no puede morir aquí (es el enemigo de la 31): si cae, se vuelve
 * a levantar.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 176;
const H = 132;
const s = new Sketch(W, H, 'h', 28);
const random = seeded(2828);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** La fila de la muralla de la capital y la columna del centro de sus dos puertas. */
const WALL = 20;
const GATES = [60, 116] as const;
/** La última fila de la parte alta, y las columnas de sus tres rampas. */
const EDGE = 102;
const RAMPS = [36, 88, 140] as const;
/** La fila de la calle larga, del Mercado a la Fuente. */
const STREET = 65;
/** Las dos torres de señales, delante del foso (esquina de arriba a la izquierda). */
const SIGNALS = { oeste: [39, 35], este: [135, 35] } as const satisfies Record<string, Point>;

/** El centro de cada plaza. La de Durotan, la primera: ahí se empieza y es el botón 1. */
const PLAZAS = {
  armas: { name: 'El Patio de Armas', hero: 'durotan', at: [88, 82] },
  muralla: { name: 'La plaza de la Muralla', hero: 'trofollo', at: [88, 43] },
  fuente: { name: 'La plaza de la Fuente', hero: 'gominolo', at: [144, 64] },
  mercado: { name: 'La plaza del Mercado', hero: 'carterista', at: [32, 66] },
} as const satisfies Record<string, { name: string; hero: string; at: Point }>;
type Plaza = keyof typeof PLAZAS;
const PLAZA_IDS = Object.keys(PLAZAS) as Plaza[];

// --- Terreno --------------------------------------------------------------------

const inRamp = (x: number) => RAMPS.some((r) => Math.abs(x - r) <= 2);
s.paint((x, y) => {
  if (y <= WALL + 1) return 't';
  if (y <= WALL + 5) return GATES.some((g) => Math.abs(x - g) <= 1) ? 'b' : 'p';
  if (y <= EDGE + 4 && (x < 8 || x >= W - 8)) return 'r';
  if (y > EDGE && y <= EDGE + 4) return inRamp(x) ? 't' : 'r';
  return null;
});
const STREETS: readonly (readonly Point[])[] = [
  // La calle larga y las que bajan de la capital.
  [
    [32, STREET],
    [144, STREET],
  ],
  [
    [GATES[0], WALL + 6],
    [GATES[0], STREET],
  ],
  [
    [GATES[1], WALL + 6],
    [GATES[1], STREET],
  ],
  [
    [GATES[0], 43],
    [GATES[1], 43],
  ],
  // Las de las rampas, que siguen por la parte baja.
  [
    [36, H],
    [36, STREET],
  ],
  [
    [88, H],
    [88, 43],
  ],
  [
    [140, H],
    [140, STREET],
  ],
  [
    [0, 119],
    [W, 119],
  ],
];
for (const path of STREETS) s.band(path, [[1.4, 't', 'h']]);
for (const { at } of Object.values(PLAZAS)) s.ellipse(at[0], at[1], 14, 10, 't', 'h');

// --- Las cuatro bases --------------------------------------------------------------

/** Lo que tiene cada base, desde su centro. Todas tienen además centro, casas y granjas. */
const BASES: Record<
  Plaza,
  {
    buildings: readonly (readonly [string, number, number])[];
    troops: readonly (readonly [string, number])[];
    mines: readonly Point[];
  }
> = {
  // El Mercado: el oro.
  mercado: {
    buildings: [
      ['mercado', -7, -7],
      ['torre', 6, -8],
      ['torre', 11, 5],
    ],
    troops: [
      ['soldado', 4],
      ['arquero', 3],
    ],
    mines: [
      [17, 58],
      [17, 63],
      [18, 74],
    ],
  },
  // El Patio de Armas: la infantería.
  armas: {
    buildings: [
      ['cuartel', -8, -7],
      ['herreria', 6, -7],
      ['torre', -13, -4],
      ['torre', 12, -4],
    ],
    troops: [
      ['soldado', 6],
      ['lancero', 5],
      ['arquero', 4],
    ],
    mines: [[72, 88]],
  },
  // La Fuente: los que disparan.
  fuente: {
    buildings: [
      ['campo-de-tiro', -8, -7],
      ['templo', 5, -7],
      ['torre', -12, 4],
      ['torre', 0, -9],
    ],
    troops: [
      ['arquero', 6],
      ['pistolero', 4],
      ['soldado', 5],
      ['lancero', 3],
      ['sanitas', 2],
    ],
    mines: [[158, 72]],
  },
  // La Muralla: los arietes, a un paso de las puertas.
  muralla: {
    buildings: [
      ['taller-de-asedio', -8, -7],
      ['cuartel', 6, -7],
      ['torre', -13, -4],
      ['torre', 12, -4],
      ['torre', -1, -9],
    ],
    troops: [
      ['soldado', 5],
      ['escudero', 2],
      ['lancero', 5],
      ['arquero', 4],
      ['ariete', 1],
    ],
    mines: [[102, 50]],
  },
};
/** Donde empieza cada héroe: a la derecha de su centro urbano. */
const heroAt = (id: Plaza): Point => [PLAZAS[id].at[0] + 4.5, PLAZAS[id].at[1] + 0.5];
for (const id of PLAZA_IDS) {
  const [x, y] = PLAZAS[id].at;
  s.unit(1, PLAZAS[id].hero, ...heroAt(id));
  s.building(1, 'centro-urbano', x - 1, y - 1);
  for (const [kind, dx, dy] of BASES[id].buildings) s.building(1, kind, x + dx, y + dy);
  s.building(1, 'almacen', x - 12, y + 1);
  s.building(1, 'granero', x + 5, y + 5);
  for (const [dx, dy] of [
    [-12, -1],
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
  ] as const) {
    s.building(1, 'granja', x + dx, y + dy);
  }
  squad(1, 'aldeano', x - 5.5, y + 2.5, 6);
  BASES[id].troops.forEach(([kind, n], row) => squad(1, kind, x - 3.5, y - 3.5 + row * 0.9, n));
  for (const [mx, my] of BASES[id].mines) s.node('mina-oro', mx, my, { amount: 3500 });
}

// --- Delante de la capital: las torres de señales y la guardia de las puertas -------------------

for (const [x, y] of Object.values(SIGNALS)) {
  s.building(2, 'torre', x, y);
  squad(2, 'sixseven', x - 2.5, y + 3.5, 5);
  squad(2, 'orbital', x - 1.5, y - 1.5, 3, [1, 0]);
}
for (const g of GATES) {
  squad(2, 'sixseven', g - 3.5, WALL + 8.5, 7);
  squad(2, 'orbital', g - 2.5, WALL + 7.5, 4);
}

// --- La capital -------------------------------------------------------------------------

for (let x = 0; x < W; x++) {
  s.building(2, GATES.some((g) => Math.abs(x - g) <= 1) ? 'puerta' : 'muralla', x, WALL);
}
for (const g of GATES) for (const x of [g - 5, g + 4]) s.building(2, 'torre', x, WALL - 3);
for (const x of [12, 34, 80, 96, 140, 162]) s.building(2, 'torre', x, WALL - 3);
s.building(2, 'fortaleza', 86, 4);
s.building(2, 'teletransportador', 74, 4);
s.building(2, 'centro-urbano', 100, 5);
s.building(2, 'cuartel', 48, 8);
s.building(2, 'establo', 126, 8);
s.building(2, 'templo', 64, 5);
for (const x of [6, 14, 24, 32, 40, 110, 136, 144, 152, 164]) s.building(2, 'casa', x, 7);
for (const g of GATES) squad(2, 'orbital', g - 3.5, WALL - 5.5, 6);

// --- Las casas de los vecinos ----------------------------------------------------------------

/** Las calles por donde van las columnas: a UNSEEN casillas ya no se ve una casa desde ellas. */
const ROUTES: readonly Rect[] = [
  [GATES[0], 20, GATES[0], STREET],
  [GATES[1], 20, GATES[1], STREET],
  [32, STREET, 144, STREET],
  [GATES[0], 26, 88, 43],
  [GATES[1], 26, 88, 43],
  [GATES[0], 30, 88, 82],
  [GATES[1], 26, 144, 64],
  [32, 66, 88, 82],
  [32, 66, 88, 43],
  [144, 64, 88, 82],
  [144, 64, 88, 43],
  [36, 119, 36, STREET],
  [88, 119, 88, 82],
  [140, 119, 140, STREET],
  [36, 106, 88, 82],
  [140, 106, 88, 82],
];
const UNSEEN = 10;
/** Una casa de vecinos, si cabe: en hierba y donde no la vean las columnas. */
const home = (x: number, y: number) => {
  for (const { at } of Object.values(PLAZAS))
    if (Math.hypot(x + 1 - at[0], y + 1 - at[1]) < 18) return;
  for (const at of Object.values(SIGNALS)) if (Math.hypot(x - at[0], y - at[1]) < 10) return;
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
for (const y of [30, 36, 48, 84, 90, 96]) for (let x = 12; x < W - 12; x += 5) home(x, y);
for (const y of [111, 126]) for (let x = 6; x < W - 6; x += 6) home(x, y);

// --- Árboles ----------------------------------------------------------------------

// Un bosque al lado de cada base.
s.forest(20, 84, 8, 5, 0.65);
s.forest(66, 78, 6, 5, 0.6);
s.forest(108, 86, 7, 5, 0.65);
s.forest(158, 54, 6, 5, 0.65);
s.forest(68, 50, 5, 5, 0.6);
s.forest(108, 38, 3, 4, 0.5);
s.forest(16, 46, 6, 6, 0.55);
s.forest(162, 42, 6, 6, 0.55);
s.forest(60, 98, 10, 3, 0.55);
s.forest(116, 98, 10, 3, 0.55);
s.forest(60, 126, 9, 4, 0.6);
s.forest(114, 112, 8, 3, 0.6);
s.forest(164, 126, 7, 4, 0.6);
for (let k = 0; k < 70; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (y < 28 || s.at(x, y) !== 'h') continue;
  if (Object.values(PLAZAS).some(({ at }) => Math.hypot(x - at[0], y - at[1]) < 14)) continue;
  s.node('arbol', x, y, { strict: false });
}

const heights = s.heights((_, y) => (y <= EDGE + 1 ? 4 : 1));

// --- Misión -----------------------------------------------------------------------

/** Cada cuánto sale una columna de la capital, y a partir de qué número crecen. */
const COLUMN_EVERY = 150;
const GROWS = [4, 9] as const;
/** Cada cuánto suben Querberos por el sur durante el asedio. */
const QUERBEROS_EVERY = 330;
/** Los segundos que hay que aguantar tras la traición, hasta que aúllan los lobos. */
const HOLD = 720;
/** Lo que pelean los lobos antes de que se corte la misión. */
const WOLVES = 35;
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

/**
 * Donde se desvela: a la derecha del centro urbano del Mercado, donde empezó. La región es una
 * sola casilla para que el Carterista del mapa quede debajo del de la escena, que lo tapa.
 */
const REVEAL: Point = heroAt('mercado');

const regions = [
  ...PLAZA_IDS.map((id) => region(id, PLAZAS[id].name, around(PLAZAS[id].at, 15, 12))),
  region('surtidor', 'El surtidor de la Fuente', around([PLAZAS.fuente.at[0], 69], 8, 4)),
  region('rincon', 'Un rincón del Mercado', [
    Math.floor(REVEAL[0]),
    Math.floor(REVEAL[1]),
    Math.floor(REVEAL[0]),
    Math.floor(REVEAL[1]),
  ]),
  region('puerta-oeste', 'La puerta oeste', [GATES[0] - 1, WALL, GATES[0] + 1, WALL]),
  region('puerta-este', 'La puerta este', [GATES[1] - 1, WALL, GATES[1] + 1, WALL]),
  region('capital-oeste', 'Detrás de la puerta oeste', [GATES[0] - 7, 11, GATES[0] + 7, 18]),
  region('capital-este', 'Detrás de la puerta este', [GATES[1] - 7, 11, GATES[1] + 7, 18]),
  region('senal-oeste', 'La torre de señales del oeste', around(SIGNALS.oeste, 5)),
  region('senal-este', 'La torre de señales del este', around(SIGNALS.este, 5)),
  region('sur-oeste', 'La rampa del oeste', [RAMPS[0] - 6, 108, RAMPS[0] + 6, 116]),
  region('sur-centro', 'La rampa del centro', [RAMPS[1] - 6, 108, RAMPS[1] + 6, 116]),
  region('sur-este', 'La rampa del este', [RAMPS[2] - 6, 108, RAMPS[2] + 6, 116]),
];

const goal = (
  id: string,
  text: string,
  name: string,
  value: number,
  extra: Record<string, unknown> = {},
) => ({ id, text, type: 'variable', name, op: '>=', value, ...extra });
const objectives = [
  goal('puertas', 'Derriba las dos puertas de la capital', 'puertas', 2),
  goal('recado', 'El Carterista: vuelve a la plaza del Mercado', 'traicion', 1, { hidden: true }),
  goal('gominolo', 'Lleva a Gominolo a la plaza de la Muralla, con Trofollo', 'gominolo', 1, {
    hidden: true,
  }),
  goal('aguantar', 'Aguanta: que quede en pie algún centro urbano', 'reloj', HOLD + WOLVES, {
    hidden: true,
  }),
  goal('senales', 'Derriba las dos torres de señales, delante del foso', 'senales', 2, {
    optional: true,
  }),
  goal('dos-plazas', 'Que no caiga ni el Patio de Armas ni la Muralla', 'dos-plazas', 1, {
    optional: true,
    hidden: true,
  }),
];

const SEVIX_TEAM = 'morado';
const TRAITOR_TEAM = 'verde';
const WOLF_TEAM = 'naranja';
const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  {
    id: 'carterista-transformado',
    name: 'Carterista',
    portrait: { unit: 'carterista-transformado', team: TRAITOR_TEAM },
  },
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'titoh', name: 'Titoh', portrait: { unit: 'titoh', team: WOLF_TEAM } },
  { id: 'vigia', name: 'Vigía', portrait: { unit: 'arquero', team: 'azul' } },
  { id: 'sevix', name: 'Sevix', portrait: { unit: 'orbital', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'inicio',
    'Cuatro bases',
    [
      'durotan',
      'Cada uno, a lo suyo. Trofollo, los arietes. Gominolo, los arcos. Yo, la infantería. Y el Carterista, el oro.',
    ],
    ['carterista', 'El oro siempre se me ha dado bien.'],
    ['durotan', 'Y si atacan a uno, que vayan los demás.'],
  ),
  dialog(
    'querberos',
    'Por detrás',
    ['vigia', '¡Suben Querberos por el sur!'],
    ['durotan', 'Por delante, la capital. Por detrás, estos. Dejad a alguien mirando a cada lado.'],
  ),
  dialog(
    'tranquilo',
    'El Mercado, tan tranquilo',
    ['trofollo', 'A mí ya me han atacado dos veces. ¿Y a ti?'],
    ['carterista', 'A mí, ninguna. Será por lo simpático que soy.'],
    ['gominolo', 'Será.'],
  ),
  dialog(
    'senal-oeste',
    'El de las luces',
    ['sevix', '¡No me peguéis! ¡Yo solo contesto a las luces!'],
    ['durotan', '¿Qué luces?'],
    ['sevix', 'Las de por la noche. Las del que silba.'],
    ['gominolo', '¿Quién silba?'],
    ['carterista', 'Aquí silba todo el mundo.'],
  ),
  dialog(
    'senal-este',
    'La torre del este',
    ['gominolo', 'Abajo. A ver cómo se avisan ahora.'],
    ['carterista', 'Ya se les ocurrirá algo.'],
  ),
  dialog(
    'primera-puerta',
    'Una puerta',
    ['trofollo', '¡Una! ¡Le he dicho adiós y todo!'],
    ['durotan', 'Queda la otra. Que no entre nadie hasta que estén las dos.'],
  ),
  dialog(
    'recado',
    'Un momento',
    ['durotan', '¡Las dos! Formad delante del foso. Entramos los cuatro juntos.'],
    ['carterista', 'Id formando. Yo tengo que volver un momento al mercado.'],
    ['trofollo', '¿Ahora?'],
    ['carterista', 'Me he dejado una cosa.'],
  ),
  dialog(
    'espera',
    'Sin el Carterista',
    ['gominolo', '¿Y el Carterista? ¿No iba al mercado?'],
    ['carterista', 'Voy, voy.'],
  ),
  dialog(
    'dos-plazas',
    'Quedan dos',
    ['durotan', 'El Mercado es suyo y la Fuente está llena de Sevix. Nos quedan dos plazas.'],
    ['gominolo', 'Voy con Trofollo.'],
    ['trofollo', 'Pues corre, que los tienes detrás.'],
  ),
  dialog(
    'juntos',
    'Con Trofollo',
    ['trofollo', 'Te he guardado un sitio.'],
    ['gominolo', '¿Dónde?'],
    ['trofollo', 'Detrás de mí.'],
  ),
  dialog(
    'se-levanta',
    'Se ha levantado',
    ['trofollo', '¡Ha caído! ¡El Carterista ha caído!'],
    ['gominolo', 'Pues se está levantando.'],
    ['carterista-transformado', 'Lo de los Querberos es para esto, chavales.'],
  ),
  dialog(
    'mitad',
    'La primera capital',
    ['carterista-transformado', 'Ríndete, primo. Dentro se está muy bien.'],
    ['durotan', 'Ese no eres tú.'],
    ['carterista-transformado', 'La mitad de mí, no.'],
  ),
  dialog(
    'corren',
    'No atacan',
    ['vigia', '¡Más Querberos por el sur! ¡Pero no atacan! ¡Van corriendo!'],
    ['gominolo', '¿Corriendo de qué?'],
  ),
  dialog(
    'aullidos',
    'Mi tripa no aúlla',
    ['trofollo', '¿Eso ha sido tu tripa?'],
    ['gominolo', 'Mi tripa no aúlla.'],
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
const star = (id: Plaza) => ({
  ...actor(PLAZAS[id].hero, PLAZAS[id].hero, 'azul', heroAt(id)),
  fromMap: true,
});

/** Por donde suben los lobos: el final de la rampa del centro. */
const ARRIVAL: Point = [RAMPS[1] + 0.5, EDGE - 3];

/** Los lobos que suben detrás de Titoh, de tres en tres. */
const PACK = Array.from({ length: 15 }, (_, k) => k);

const cinematics = [
  {
    id: 'entrada',
    name: 'Buenos días, pared',
    actors: PLAZA_IDS.map(star),
    events: [
      fade(0, 0, 1),
      fade(0.4, 1.8, 0),
      ...PLAZA_IDS.map((id) => show(0, PLAZAS[id].hero)),
      camera(0, 0, [88, WALL + 4], 1),
      line(
        1,
        5.4,
        'narrador',
        'Amanece delante de la capital de Gonzard. Cuatro plazas, cuatro campamentos y una sola muralla.',
      ),
      camera(6.6, 2.4, heroAt('muralla'), 2),
      line(9.2, 2, 'trofollo', '¡Buenos días, pared!'),
      camera(11.6, 2.4, heroAt('fuente'), 2),
      line(14.2, 1.6, 'gominolo', '¿Toco ya?'),
      camera(16.2, 2.4, heroAt('armas'), 2),
      line(
        18.8,
        4.4,
        'durotan',
        'Todavía no. Primero, arietes. Luego, las dos puertas. Y luego tocas.',
      ),
      camera(23.6, 2.4, heroAt('mercado'), 2),
      line(26.2, 2.8, 'carterista', 'Por aquí, todo tranquilo. Como siempre.'),
      line(29.6, 2.8, 'narrador', 'Nadie le preguntó qué tal la guardia.'),
      fade(32.6, 1.2, 1),
    ],
  },
  {
    id: 'traicion',
    name: 'Mitad y mitad',
    actors: [
      { ...actor('carterista', 'carterista', 'azul', REVEAL), fromMap: true },
      actor('transformado', 'carterista-transformado', TRAITOR_TEAM, REVEAL),
      actor('durotan', 'durotan', 'azul', [REVEAL[0] + 8, REVEAL[1] - 8]),
      star('fuente'),
      ...[0, 1, 2, 3, 4, 5].map((k) =>
        actor(`sevix-${k}`, k % 3 === 2 ? 'orbital' : 'sixseven', SEVIX_TEAM, [
          PLAZAS.fuente.at[0] + 7 + (k % 3) * 1.3,
          PLAZAS.fuente.at[1] + 4 + Math.floor(k / 3) * 1.6,
        ]),
      ),
      star('muralla'),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.6, 0),
      show(0, 'carterista'),
      show(0, 'durotan'),
      camera(0, 0, [REVEAL[0] + 0.6, REVEAL[1] - 1], 2),
      line(1, 3.4, 'narrador', 'El Carterista no había vuelto al mercado a por nada.'),
      move(2.4, 3.4, 'durotan', [REVEAL[0] + 1.9, REVEAL[1] - 2.2]),
      line(6, 2.8, 'durotan', 'Primo, que están las puertas abiertas. ¿Qué buscas?'),
      line(
        9.2,
        5,
        'carterista',
        'Cuando me mandaste a por tus hijos, en el molino no estaban ellos. Había Sevix. Y Querberos.',
      ),
      line(14.6, 2, 'durotan', '¿Y qué te hicieron?'),
      line(17.2, 1.8, 'carterista', 'Mitad y mitad.'),
      { type: 'explosion', at: 19.4, x: REVEAL[0], y: REVEAL[1] },
      hide(19.6, 'carterista'),
      show(19.6, 'transformado'),
      { type: 'animate', at: 19.8, duration: 1.4, actor: 'transformado', anim: 'atacar' },
      line(21.6, 3.2, 'carterista-transformado', 'Un ojo de cada. No me quedan mal, ¿eh?'),
      line(25.2, 1.8, 'durotan', 'Carterista. Soy yo.'),
      line(
        27.4,
        4.4,
        'carterista-transformado',
        'Ya lo sé. Por eso he esperado a que me abrieras tú las puertas.',
      ),
      show(31, 'gominolo'),
      show(31, 'trofollo'),
      camera(32, 2.6, [PLAZAS.fuente.at[0] + 6, PLAZAS.fuente.at[1] + 2.5], 2),
      ...[0, 1, 2, 3, 4, 5].map((k) => show(35 + k * 0.35, `sevix-${k}`)),
      line(
        34.8,
        3.6,
        'narrador',
        'En la plaza de la Fuente se encendió otra luz. Esta, por dentro.',
      ),
      line(38.8, 2.6, 'gominolo', '¡Salen del suelo! ¡Fuera todos, fuera!'),
      move(39.4, 3, 'gominolo', [PLAZAS.fuente.at[0] + 0.5, PLAZAS.fuente.at[1] - 5.5]),
      camera(42, 2.4, [PLAZAS.muralla.at[0] + 4.5, PLAZAS.muralla.at[1] + 0.5], 2),
      line(44.6, 2.4, 'trofollo', '¡Gominolo! ¡Vente a la mía!'),
      fade(47.2, 1.2, 1),
    ],
  },
  {
    id: 'final',
    name: 'Todos',
    actors: [
      actor('titoh', 'titoh', WOLF_TEAM, [ARRIVAL[0], ARRIVAL[1] + 8]),
      ...PACK.map((k) =>
        actor(`lobo-${k}`, k % 3 === 2 ? 'colmillo-alto' : 'can', WOLF_TEAM, [
          ARRIVAL[0] - 1.6 + (k % 3) * 1.6,
          ARRIVAL[1] + 9.6 + Math.floor(k / 3) * 1.8,
        ]),
      ),
      actor('durotan', 'durotan', 'azul', [ARRIVAL[0] - 1.2, ARRIVAL[1] - 5]),
      actor('trofollo', 'trofollo', 'azul', [ARRIVAL[0] + 1.6, ARRIVAL[1] - 5.4]),
      actor('gominolo', 'gominolo', 'azul', [ARRIVAL[0] + 3.6, ARRIVAL[1] - 4.6]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.6, 0),
      ...['titoh', 'durotan', 'trofollo', 'gominolo'].map((id) => show(0, id)),
      ...PACK.map((k) => show(0, `lobo-${k}`)),
      camera(0, 0, [ARRIVAL[0], ARRIVAL[1] + 4], 2),
      move(0.6, 4.4, 'titoh', [ARRIVAL[0], ARRIVAL[1] - 1.4]),
      ...PACK.map((k) =>
        move(0.8 + k * 0.15, 4.6, `lobo-${k}`, [
          ARRIVAL[0] - 1.8 + (k % 3) * 1.8,
          ARRIVAL[1] + 0.8 + Math.floor(k / 3) * 1.8,
        ]),
      ),
      camera(1.2, 3.8, [ARRIVAL[0] + 0.6, ARRIVAL[1] - 3.4], 2),
      line(5.4, 1.8, 'titoh', '¿Llegamos tarde?'),
      line(7.6, 1.8, 'durotan', 'Justo a tiempo.'),
      line(9.8, 2.8, 'titoh', 'Es que veníamos andando. Y esto está muy cuesta arriba.'),
      line(13, 1.6, 'trofollo', '¿Cuántos sois?'),
      line(15, 1.4, 'titoh', 'Todos.'),
      camera(17, 3, [ARRIVAL[0], ARRIVAL[1] + 5], 1),
      line(
        17.4,
        5,
        'narrador',
        'La manada llegó cuando ya no quedaba casi nada en pie. Pero no venía de cualquier sitio.',
      ),
      line(
        23,
        5.4,
        'narrador',
        'Llevaba semanas de camino, desde el sur, recuperando Gonzard por su cuenta. Y esa historia hay que contarla.',
      ),
      fade(28.6, 1.8, 1),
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
const reveal = (objective: string) => ({ type: 'showObjective', objective });
const second = at(1, true);
const swap = (
  from: number,
  to: number,
  where: string | null,
  { kind = null, buildings = true }: { kind?: string | null; buildings?: boolean } = {},
) => ({ type: 'changeOwner', player: from, kind, region: where, to, buildings });

type Gate = 'oeste' | 'este';
const GATE_IDS: readonly Gate[] = ['oeste', 'este'];
/** Las columnas del asedio, por turnos: a qué plaza y por qué puerta. */
const TURNS: readonly (readonly [Plaza, Gate])[] = [
  ['muralla', 'oeste'],
  ['fuente', 'este'],
  ['armas', 'oeste'],
  ['muralla', 'este'],
];
/** Cómo son, según cuántas hayan salido ya. */
const COLUMNS: readonly Troops[] = [
  [
    ['sixseven', 5],
    ['orbital', 3],
  ],
  [
    ['sixseven', 7],
    ['punta-asteroidal', 3],
    ['orbital', 5],
  ],
  [
    ['sixseven', 9],
    ['ocno', 4],
    ['orbital', 6],
    ['ariete', 1],
  ],
];
/** Lo que añade a cada columna de su puerta una torre de señales en pie. */
const SIGNAL_TROOPS: Troops = [
  ['punta-asteroidal', 2],
  ['orbital', 2],
];

const siege = variable('traicion', '=', 0);
const columnTriggers = TURNS.flatMap(([where, gate], turn) => [
  ...COLUMNS.map((troops, level) => ({
    id: `columna-${turn + 1}-${level + 1}`,
    name: `Columna ${turn + 1}, tamaño ${level + 1}: ${PLAZAS[where].name}`,
    event: at(COLUMN_EVERY, true),
    once: false,
    conditions: [
      siege,
      variable('turno', '=', turn),
      ...(level > 0 ? [variable('columnas', '>=', GROWS[level - 1]!)] : []),
      ...(level < GROWS.length ? [variable('columnas', '<', GROWS[level]!)] : []),
    ],
    actions: [...spawn(4, troops, `capital-${gate}`), order(4, `capital-${gate}`, where)],
  })),
  {
    id: `columna-${turn + 1}-senal`,
    name: `Columna ${turn + 1}: lo que trae la torre de señales`,
    event: at(COLUMN_EVERY, true),
    once: false,
    conditions: [siege, variable('turno', '=', turn), count(2, 'torre', `senal-${gate}`, '>=', 1)],
    actions: [...spawn(4, SIGNAL_TROOPS, `capital-${gate}`), order(4, `capital-${gate}`, where)],
  },
  {
    id: `aviso-${turn + 1}`,
    name: `Columna ${turn + 1}: el aviso`,
    event: at(COLUMN_EVERY, true),
    once: false,
    conditions: [siege, variable('turno', '=', turn)],
    actions: [message(`Sale una columna de la capital hacia: ${PLAZAS[where].name}`)],
  },
]);

/** Con quién llega Gominolo a la Muralla. */
const GOMINOLO_BRINGS: Troops = [
  ['pistolero', 3],
  ['bombardero', 1],
];
/** Tras la traición: a los cuántos segundos, quién, desde dónde, a qué plaza y con qué. */
const ASSAULTS: readonly (readonly [number, number, string, Plaza, Troops])[] = [
  [
    30,
    4,
    'fuente',
    'muralla',
    [
      ['sixseven', 6],
      ['orbital', 3],
    ],
  ],
  [
    75,
    6,
    'mercado',
    'armas',
    [
      ['acolito-despertado', 6],
      ['orbital', 3],
    ],
  ],
  [
    120,
    4,
    'capital-oeste',
    'muralla',
    [
      ['sixseven', 8],
      ['orbital', 4],
    ],
  ],
  [
    165,
    3,
    'sur-centro',
    'armas',
    [
      ['acolito-despertado', 6],
      ['sangriento', 3],
      ['blodpum', 3],
    ],
  ],
  [
    215,
    4,
    'capital-este',
    'muralla',
    [
      ['sixseven', 8],
      ['ocno', 4],
      ['ariete', 1],
    ],
  ],
  [
    265,
    6,
    'mercado',
    'armas',
    [
      ['acolito-despertado', 7],
      ['sixseven', 5],
      ['orbital', 4],
    ],
  ],
  [
    315,
    4,
    'fuente',
    'muralla',
    [
      ['sixseven', 8],
      ['punta-asteroidal', 3],
      ['dron-de-escudo', 1],
      ['orbital', 4],
    ],
  ],
  [
    360,
    3,
    'sur-este',
    'armas',
    [
      ['acolito-despertado', 5],
      ['flagelante', 5],
      ['portaplagas', 4],
      ['blodpum', 4],
    ],
  ],
  [
    410,
    4,
    'capital-oeste',
    'muralla',
    [
      ['sixseven', 10],
      ['orbital', 6],
      ['antropomorfo', 1],
    ],
  ],
  [
    455,
    6,
    'mercado',
    'armas',
    [
      ['acolito-despertado', 9],
      ['ocno', 4],
      ['orbital', 5],
    ],
  ],
  [
    505,
    4,
    'fuente',
    'muralla',
    [
      ['sixseven', 10],
      ['orbital', 6],
      ['ariete', 2],
    ],
  ],
  [
    550,
    4,
    'capital-este',
    'armas',
    [
      ['sixseven', 10],
      ['ocno', 5],
      ['orbital', 5],
    ],
  ],
  // Los últimos dos minutos, con todo.
  [
    605,
    4,
    'capital-oeste',
    'muralla',
    [
      ['sixseven', 12],
      ['orbital', 8],
      ['antropomorfo', 1],
      ['tripode', 1],
    ],
  ],
  [
    625,
    6,
    'mercado',
    'armas',
    [
      ['acolito-despertado', 12],
      ['sevillista', 1],
      ['orbital', 6],
    ],
  ],
  [
    670,
    4,
    'fuente',
    'muralla',
    [
      ['sixseven', 12],
      ['ocno', 6],
      ['orbital', 6],
    ],
  ],
  [
    690,
    4,
    'capital-este',
    'armas',
    [
      ['sixseven', 12],
      ['punta-asteroidal', 6],
      ['orbital', 6],
    ],
  ],
];
const NAMES: Record<number, string> = {
  3: 'Querberos por el sur',
  4: 'Los Sevix',
  6: 'La gente del Carterista',
};

/** Las tropas y los aldeanos de una plaza que se pierde siguen siendo del jugador y se van. */
const lose = (where: Plaza, to: number, refuge: Plaza) => [
  swap(1, 7, where, { buildings: false }),
  swap(1, to, where),
  swap(7, 1, null, { buildings: false }),
  order(1, where, refuge, { attack: false }),
];

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('inicio')],
  },
  {
    id: 'botones',
    name: 'Los botones de las bases',
    event: at(12),
    actions: [message('Tienes un botón por base: te lleva a ella y se pone rojo en la que atacan')],
  },

  // --- El asedio ---
  ...columnTriggers,
  // Van detrás de las columnas: el turno y el tamaño cambian para la siguiente.
  {
    id: 'turno',
    name: 'Le toca a la siguiente plaza',
    event: at(COLUMN_EVERY, true),
    once: false,
    conditions: [siege],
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
  ...(
    [
      ['sur-centro', 'armas', 0],
      ['sur-este', 'fuente', 1],
    ] as const
  ).map(([from, to, half]) => ({
    id: `querberos-${to}`,
    name: `Querberos por el sur: ${PLAZAS[to].name}`,
    event: at(QUERBEROS_EVERY, true),
    once: false,
    conditions: [siege, variable('querberos', '=', half)],
    actions: [
      ...spawn(
        3,
        [
          ['acolito-despertado', 5],
          ['sangriento', 2],
          ['blodpum', 3],
        ],
        from,
      ),
      order(3, from, to),
      message(`Suben Querberos por el sur hacia: ${PLAZAS[to].name}`),
    ],
  })),
  {
    id: 'querberos-dicho',
    name: 'Los primeros Querberos',
    event: at(QUERBEROS_EVERY),
    conditions: [siege],
    actions: [say('querberos')],
  },
  {
    id: 'querberos-turno',
    name: 'Los Querberos cambian de rampa',
    event: at(QUERBEROS_EVERY, true),
    once: false,
    conditions: [siege],
    actions: [add('querberos', 1)],
  },
  {
    id: 'querberos-vuelta',
    name: 'Y vuelven a la primera',
    event: { type: 'variable', name: 'querberos', op: '>=', value: 2 },
    once: false,
    actions: [set('querberos', 0)],
  },
  {
    id: 'tranquilo',
    name: 'Al Mercado no va nadie',
    event: { type: 'variable', name: 'columnas', op: '>=', value: 5 },
    conditions: [siege],
    actions: [say('tranquilo')],
  },
  ...GATE_IDS.map((gate) => ({
    id: `senal-${gate}`,
    name: `Cae la torre de señales (${gate})`,
    event: second,
    conditions: [count(2, 'torre', `senal-${gate}`, '=', 0)],
    actions: [
      add('senales', 1),
      { type: 'resources', player: 1, resource: 'oro', amount: 300 },
      message('Sin señales, las columnas de esa puerta salen con menos gente'),
    ],
  })),
  ...GATE_IDS.map((gate) => ({
    id: `habla-${gate}`,
    name: `Lo que se dice en la torre de señales (${gate})`,
    event: second,
    conditions: [siege, count(2, 'torre', `senal-${gate}`, '=', 0)],
    actions: [say(`senal-${gate}`)],
  })),
  ...GATE_IDS.map((gate) => ({
    id: `puerta-${gate}`,
    name: `Cae la puerta (${gate})`,
    event: second,
    conditions: [count(2, 'puerta', `puerta-${gate}`, '=', 0)],
    actions: [add('puertas', 1)],
  })),
  {
    id: 'primera-puerta',
    name: 'La primera puerta',
    event: { type: 'variable', name: 'puertas', op: '>=', value: 1 },
    actions: [say('primera-puerta')],
  },
  {
    id: 'muere-el-carterista',
    name: 'Cae el Carterista antes de tiempo',
    event: { type: 'unitDies', player: 1, kind: 'carterista' },
    conditions: [siege],
    actions: [message('Ha caído el Carterista'), { type: 'defeat' }],
  },

  // --- La traición ---
  {
    id: 'recado',
    name: 'El Carterista tiene que volver al Mercado',
    event: { type: 'variable', name: 'puertas', op: '>=', value: 2 },
    actions: [
      say('recado'),
      reveal('recado'),
      order(1, null, 'mercado', { attack: false, kind: 'carterista' }),
    ],
  },
  {
    id: 'espera',
    name: 'Se le espera',
    event: second,
    once: false,
    conditions: [siege, variable('puertas', '>=', 2)],
    actions: [add('espera', 1)],
  },
  {
    id: 'insiste',
    name: 'Si no ha ido, va él solo',
    event: at(30, true),
    once: false,
    conditions: [siege, variable('espera', '>=', 60), count(1, 'carterista', 'mercado', '=', 0)],
    actions: [order(1, null, 'mercado', { attack: false, kind: 'carterista' })],
  },
  {
    id: 'insiste-dialogo',
    name: 'Preguntan por él',
    event: { type: 'variable', name: 'espera', op: '>=', value: 75 },
    conditions: [siege],
    actions: [say('espera')],
  },
  {
    id: 'al-rincon',
    name: 'Ya en el Mercado, se va a un rincón',
    event: second,
    once: false,
    conditions: [siege, variable('espera', '>=', 1), count(1, 'carterista', 'mercado', '>=', 1)],
    actions: [
      order(1, 'mercado', 'rincon', { attack: false, kind: 'carterista' }),
      add('rincon', 1),
    ],
  },
  // En el rincón, o donde esté si algo no le deja llegar.
  ...(
    [
      ['traicion', count(1, 'carterista', 'rincon', '>=', 1)],
      ['traicion-lejos', variable('rincon', '>=', 25)],
    ] as const
  ).map(([id, there]) => ({
    id,
    name: `La traición (${id === 'traicion' ? 'en el rincón' : 'si no llega al rincón'})`,
    event: second,
    conditions: [siege, variable('espera', '>=', 8), there],
    // Los objetivos nuevos, ya: un segundo sin ninguno a la vista y la misión se da por ganada.
    actions: [
      set('traicion', 1),
      reveal('gominolo'),
      reveal('aguantar'),
      reveal('dos-plazas'),
      { type: 'cinematic', cinematic: 'traicion' },
    ],
  })),
  // Un segundo después de la escena, que si no saldría con los colores cambiados: el reloj
  // da el primer segundo a la vez que la traición, así que espera al segundo.
  {
    id: 'cambio',
    name: 'El Mercado y la Fuente cambian de manos',
    event: { type: 'variable', name: 'reloj', op: '>=', value: 2 },
    actions: [
      swap(1, 6, null, { kind: 'carterista', buildings: false }),
      {
        type: 'transform',
        player: 6,
        kind: 'carterista',
        region: null,
        to: 'carterista-transformado',
      },
      ...lose('mercado', 6, 'armas'),
      ...lose('fuente', 4, 'muralla'),
      { type: 'building', player: 4, kind: 'teletransportador', region: 'surtidor' },
      ...spawn(
        6,
        [
          ['acolito-despertado', 6],
          ['sixseven', 6],
          ['orbital', 4],
        ],
        'mercado',
      ),
      say('dos-plazas'),
    ],
  },

  // --- El aguante ---
  {
    id: 'reloj',
    name: 'El reloj del aguante',
    event: second,
    once: false,
    conditions: [variable('traicion', '=', 1), variable('reloj', '<', HOLD + WOLVES)],
    actions: [add('reloj', 1)],
  },
  {
    id: 'gominolo',
    name: 'Gominolo llega a la Muralla',
    event: second,
    conditions: [variable('reloj', '>=', 3), count(1, 'gominolo', 'muralla', '>=', 1)],
    actions: [set('gominolo', 1), ...spawn(1, GOMINOLO_BRINGS, 'muralla'), say('juntos')],
  },
  {
    id: 'ocupan-la-fuente',
    name: 'La Fuente se llena de Sevix',
    event: { type: 'variable', name: 'reloj', op: '>=', value: 10 },
    actions: spawn(
      4,
      [
        ['sixseven', 5],
        ['orbital', 4],
      ],
      'surtidor',
    ),
  },
  ...ASSAULTS.map(([after, who, from, to, troops], k) => ({
    id: `asalto-${k + 1}`,
    name: `Asalto ${k + 1}: ${PLAZAS[to].name}`,
    event: { type: 'variable', name: 'reloj', op: '>=', value: after },
    actions: [
      ...spawn(who, troops, from),
      order(who, from, to),
      message(`${NAMES[who]!}, hacia: ${PLAZAS[to].name}`),
    ],
  })),
  {
    id: 'mitad',
    name: 'Ríndete, primo',
    event: { type: 'variable', name: 'reloj', op: '>=', value: 285 },
    actions: [say('mitad')],
  },
  {
    id: 'cae',
    name: 'Cae el Carterista transformado',
    event: { type: 'unitDies', player: 6, kind: 'carterista-transformado' },
    once: false,
    actions: [set('levanta', 1), message('El Carterista ha caído. Pero no se queda en el suelo')],
  },
  {
    id: 'levantandose',
    name: 'Se está levantando',
    event: second,
    once: false,
    conditions: [variable('levanta', '>=', 1)],
    actions: [add('levanta', 1)],
  },
  {
    id: 'se-levanta',
    name: 'Se levanta',
    event: { type: 'variable', name: 'levanta', op: '>=', value: RISE },
    once: false,
    actions: [
      set('levanta', 0),
      add('levantado', 1),
      ...spawn(6, [['carterista-transformado', 1]], 'mercado'),
    ],
  },
  {
    id: 'se-ha-levantado',
    name: 'La primera vez que se levanta',
    event: { type: 'variable', name: 'levantado', op: '>=', value: 1 },
    actions: [say('se-levanta')],
  },
  ...(['armas', 'muralla'] as const).map((id) => ({
    id: `pierde-${id}`,
    name: `Cae el centro urbano: ${PLAZAS[id].name}`,
    event: second,
    conditions: [variable('traicion', '=', 1), count(1, 'centro-urbano', id, '=', 0)],
    actions: [
      add('perdidas', 1),
      message(`${PLAZAS[id].name}: ha caído el centro urbano. Queda aguantar en el otro`),
    ],
  })),
  {
    id: 'sin-centros',
    name: 'Sin centros urbanos',
    event: second,
    conditions: [variable('reloj', '>=', 2), count(1, 'centro-urbano', null, '=', 0)],
    actions: [message('No queda ningún centro urbano en pie'), { type: 'defeat' }],
  },
  {
    id: 'corren',
    name: 'Los Querberos que corren',
    event: { type: 'variable', name: 'reloj', op: '>=', value: HOLD - 75 },
    actions: [
      ...spawn(
        3,
        [
          ['acolito-despertado', 6],
          ['blodpum', 4],
        ],
        'sur-oeste',
      ),
      order(3, 'sur-oeste', 'capital-oeste', { attack: false }),
      say('corren'),
    ],
  },

  // --- Los lobos ---
  {
    id: 'lobos',
    name: 'La manada',
    event: { type: 'variable', name: 'reloj', op: '>=', value: HOLD },
    actions: [
      say('aullidos'),
      ...spawn(8, [['titoh', 1]], 'sur-centro'),
      ...(['oeste', 'centro', 'este'] as const).flatMap((side) =>
        spawn(
          8,
          [
            ['can', 7],
            ['aullador', 1],
            ['colmillar', 5],
            ['jinete-de-caos', 2],
            ['rompehuesos', 1],
          ],
          `sur-${side}`,
        ),
      ),
      order(8, 'sur-oeste', 'mercado'),
      order(8, 'sur-centro', 'armas'),
      order(8, 'sur-este', 'fuente'),
      message('¡Los lobos!'),
    ],
  },
  {
    id: 'dos-plazas',
    name: 'Las dos plazas, en pie',
    event: { type: 'variable', name: 'reloj', op: '>=', value: HOLD + WOLVES - 1 },
    conditions: [variable('perdidas', '=', 0)],
    actions: [set('dos-plazas', 1)],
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

// La capital es de Gonzard: de los Sevix solo son su centro y su cuartel.
s.builtBy('sergones', (b) => b.owner === 2 && !['centro-urbano', 'cuartel'].includes(b.kind));

writeMap(
  'src/data/campaigns/durotan/el-asedio-de-gonzard.json',
  s.map({
    name: 'El asedio de Gonzard, primera parte',
    description:
      'Acto 3, misión 28. La capital está a un foso de distancia. Cuatro héroes, cuatro bases y dos puertas que derribar. Es la batalla más difícil hasta ahora: no pierdas de vista ninguna plaza.',
    heights,
    players: [
      player(1, 'Gonzard', 'azul', 'sergones', 1, {
        resources: { comida: 900, madera: 900, oro: 600 },
        // Después de la traición no se puede entrenar a otro.
        bans: ['carterista'],
      }),
      player(2, 'Los Sevix de la capital', SEVIX_TEAM, 'sevix', 2),
      player(3, 'Los refuerzos querberos', 'rojo', 'querberos', 2),
      player(4, 'Las columnas de los Sevix', SEVIX_TEAM, 'sevix', 2),
      player(5, 'Los vecinos', 'amarillo', 'sergones', 1),
      player(6, 'El Carterista', TRAITOR_TEAM, 'querberos', 2, { casts: true }),
      player(7, 'Los que se retiran', 'azul', 'sergones', 1),
      player(8, 'La manada de Titoh', WOLF_TEAM, 'lohloboh', 1, { casts: true }),
    ],
    regions,
    objectives,
    // Si cae un héroe se puede volver a entrenar: con cuatro frentes no se puede mirar a todos.
    defeat: [],
    variables: Object.fromEntries(
      [
        'columnas',
        'turno',
        'querberos',
        'senales',
        'puertas',
        'espera',
        'rincon',
        'traicion',
        'reloj',
        'gominolo',
        'perdidas',
        'dos-plazas',
        'levanta',
        'levantado',
      ].map((name) => [name, 0]),
    ),
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
