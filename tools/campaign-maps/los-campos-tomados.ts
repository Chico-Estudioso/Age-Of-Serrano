/**
 * M23 «Los campos tomados» (acto 3, misión 23): Durotan y el Carterista entran en
 * los campos de Gonzard, los mismos en los que empezó todo (M01), y se quedan con la
 * cosecha.
 *
 * Uso: node tools/campaign-maps/los-campos-tomados.ts && npm test
 *
 * Es el mapa del M01 al doble de tamaño: el río en diagonal, la granja al suroeste y,
 * donde estaba el campamento de los espías, la hacienda de los Sevix (jugador 2, sin
 * IA). Se empieza sin aldea: hay que recuperar la granja, que ya tiene centro urbano.
 *
 * Control de zonas: hay cinco campos, con la guardia de los capataces (jugador 3, sin
 * IA). Un campo es de quien tiene gente en él cuando el otro ya no tiene a nadie, y sus
 * edificios cambian de dueño. Cada campo de Gonzard da sacos (la cosecha) y comida.
 * Cada COLUMN_EVERY segundos sale de la hacienda una columna a recuperar uno, por turno.
 * Los Querberos (jugador 4) bajan de vez en cuando por el norte a por la granja.
 *
 * Con SACKS sacos, los vecinos se levantan, a la hacienda dejan de llegarle refuerzos y
 * hay que tomarla: se gana al destruir su teletransportador y su centro urbano.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 128;
const H = 128;
const s = new Sketch(W, H, 'h', 23);
const random = seeded(2323);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** La granja del M01 (esquina de arriba a la izquierda de su centro urbano). */
const FARM: Point = [24, 94];
/** La hacienda: su centro urbano y su teletransportador. */
const MANOR: Point = [98, 22];
const GATE: Point = [110, 16];
/** El pozo donde el Carterista enterró su bolsa. */
const WELL: Point = [9, 45];

/** Los cinco campos (la esquina de su granero), por el orden en que van a por ellos. */
const FIELDS = [
  { id: 'vado', name: 'La huerta del vado', at: [49, 68] },
  { id: 'molino', name: 'El molino viejo', at: [18, 56] },
  { id: 'trigales', name: 'Los trigales', at: [58, 20] },
  { id: 'manzanar', name: 'El manzanar', at: [66, 104] },
  { id: 'vina', name: 'La viña', at: [108, 66] },
] as const satisfies readonly { id: string; name: string; at: Point }[];
type Field = (typeof FIELDS)[number];

// --- Terreno --------------------------------------------------------------------

/** El río, en diagonal, con tres vados. */
const RIVER: readonly Point[] = [
  [0, -4],
  [34, 27],
  [66, 60],
  [98, 90],
  [W + 4, 122],
];
s.band(RIVER, [
  [3, 'p'],
  [5.5, 's'],
  [7, 'a'],
]);
const FORDS = [
  [34, 27],
  [66, 60],
  [98, 90],
] as const satisfies readonly Point[];
for (const [x, y] of FORDS) s.ellipse(x, y, 5, 5, 's', 'p');

// Los caminos: de la granja a cada campo, a los vados y a la hacienda.
const PATHS: readonly (readonly Point[])[] = [
  [
    [0, 84],
    [12, 88],
    [25, 98],
  ],
  [
    [26, 92],
    [24, 74],
    [20, 60],
    [24, 40],
    [34, 27],
    [46, 20],
    [58, 23],
  ],
  [
    [28, 94],
    [40, 80],
    [50, 71],
    [66, 60],
    [80, 46],
    [94, 30],
  ],
  [
    [28, 98],
    [46, 102],
    [66, 106],
    [84, 100],
    [98, 90],
    [108, 80],
    [110, 68],
  ],
  [
    [110, 64],
    [108, 44],
    [102, 30],
  ],
  [
    [62, 21],
    [78, 24],
    [94, 26],
  ],
  [
    [34, 27],
    [36, 12],
    [34, 0],
  ],
];
for (const path of PATHS) s.band(path, [[1.1, 't', 'h']]);

// Tierra pisada: la granja y la hacienda.
s.ellipse(FARM[0] + 1.5, FARM[1] + 1.5, 9, 7, 't', 'h');
s.ellipse(MANOR[0] + 3, MANOR[1], 18, 13, 't', 'h');
s.ellipse(GATE[0] + 1.5, GATE[1] + 1.5, 4, 4, 'c', 'ht');
s.ellipse(WELL[0] + 0.5, WELL[1] + 0.5, 3, 2.5, 't', 'h');
// Los surcos de cada campo.
for (const { at } of FIELDS) {
  const [x, y] = at;
  s.ellipse(x + 1, y + 1, 5, 4, 't', 'h');
  for (let row = y - 7; row <= y + 9; row += 2) s.rect([x - 8, row, x + 9, row], 't', 'h');
}

// Unas peñas sueltas, para que no sea todo liso.
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [44, 116, 5, 3],
  [82, 116, 4, 4],
  [6, 66, 3, 4],
  [84, 66, 4, 3],
  [76, 8, 5, 3],
  [122, 48, 4, 5],
  [40, 56, 3, 3],
];
for (const [x, y, rx, ry] of ROCKS) s.ellipse(x, y, rx, ry, 'r', 'h');

// --- La gente de Durotan, que llega por el camino de la costa -------------------------

const DUROTAN: Point = [7.5, 84.5];
const CARTERISTA: Point = [7.5, 87.5];
s.unit(1, 'durotan', ...DUROTAN);
s.unit(1, 'carterista', ...CARTERISTA);
squad(1, 'soldado', 6.5, 82.5, 5, [0, 1]);
squad(1, 'escudero', 6.5, 87.5, 3, [0, 1]);
squad(1, 'lancero', 5.5, 83.5, 3, [0, 1]);
squad(1, 'arquero', 4.5, 82.5, 7, [0, 1]);
squad(1, 'pistolero', 3.5, 83.5, 3, [0, 1]);
squad(1, 'jinete', 6.5, 91.5, 2, [0, 1]);
squad(1, 'sanitas', 3.5, 86.5, 2);
squad(1, 'aldeano', 2.5, 82.5, 8, [0, 1]);

// --- La granja donde empezó todo -------------------------------------------------------

s.building(3, 'centro-urbano', ...FARM);
s.building(3, 'cuartel', FARM[0] + 6, FARM[1] - 5);
s.building(3, 'almacen', FARM[0] - 6, FARM[1] + 6);
s.building(3, 'casa', FARM[0] - 4, FARM[1] - 4);
s.building(3, 'casa', FARM[0], FARM[1] - 6);
s.building(3, 'casa', FARM[0] - 7, FARM[1] - 1);
s.building(3, 'granja', FARM[0] + 5, FARM[1] + 1);
s.building(3, 'granja', FARM[0] + 5, FARM[1] + 4);
s.node('mina-oro', FARM[0] - 14, FARM[1] + 8, { amount: 3500 });
s.node('mina-oro', FARM[0] + 18, FARM[1] + 17, { amount: 3000 });
for (const [x, y] of [
  [36, 106],
  [37, 107],
  [38, 106],
  [36, 108],
  [38, 108],
  [35, 107],
] as const) {
  s.node('arbusto-bayas', x, y);
}
for (const [x, y] of [
  [48, 94],
  [50, 95],
  [49, 97],
  [47, 96],
  [51, 93],
] as const) {
  s.unit(0, 'ciervo', x + 0.5, y + 0.5);
}
squad(3, 'sixseven', FARM[0] - 6.5, FARM[1] - 6.5, 7, [1, 0]);
squad(3, 'punta-asteroidal', FARM[0] - 7.5, FARM[1] + 2.5, 3, [0, 1]);
squad(3, 'orbital', FARM[0] - 2.5, FARM[1] + 4.5, 5, [1, 0]);

// --- Los cinco campos -------------------------------------------------------------------

/** Lo que hay en un campo: el granero, una casa y cuatro granjas. */
const farmland = ([x, y]: Point) => {
  s.building(3, 'granero', x, y);
  s.building(3, 'casa', x + 5, y - 4);
  s.building(3, 'granja', x - 4, y - 3);
  s.building(3, 'granja', x - 4, y + 1);
  s.building(3, 'granja', x, y + 4);
  s.building(3, 'granja', x + 4, y + 2);
};
/** La guardia de cada campo: sixseven, puntas asteroidales, orbitales y si hay torre. */
const GUARDS: Record<Field['id'], readonly [number, number, number, boolean]> = {
  molino: [5, 2, 4, false],
  manzanar: [6, 2, 4, false],
  vado: [7, 3, 5, true],
  trigales: [8, 3, 6, true],
  vina: [8, 4, 6, true],
};
for (const { id, at } of FIELDS) {
  const [x, y] = at;
  const [swords, spears, shooters, tower] = GUARDS[id];
  farmland(at);
  if (tower) s.building(3, 'torre', x - 1, y - 6);
  squad(3, 'sixseven', x - 2.5, y - 1.5, swords, [1, 0]);
  squad(3, 'punta-asteroidal', x + 3.5, y - 0.5, spears, [0, 1]);
  squad(3, 'orbital', x - 1.5, y + 2.5, shooters, [1, 0]);
}
// Al norte y al este, oro para quien se quede con ellos.
s.node('mina-oro', 68, 12, { amount: 2500 });
s.node('mina-oro', 118, 74, { amount: 2500 });
s.node('mina-oro', 80, 108, { amount: 2500 });

// --- La hacienda de los Sevix -------------------------------------------------------------

s.building(2, 'centro-urbano', ...MANOR);
s.building(2, 'teletransportador', ...GATE);
s.building(2, 'cuartel', 104, 26);
s.building(2, 'campo-de-tiro', 92, 14);
s.building(2, 'almacen', 104, 12);
for (const [x, y] of [
  [98, 14],
  [112, 24],
  [116, 20],
  [108, 32],
] as const) {
  s.building(2, 'casa', x, y);
}
for (const [x, y] of [
  [84, 24],
  [90, 34],
  [98, 38],
  [86, 14],
] as const) {
  s.building(2, 'torre', x, y);
}
squad(2, 'sixseven', 89.5, 21.5, 5, [0, 1]);
squad(2, 'sixseven', 95.5, 32.5, 5, [1, 0]);
squad(2, 'punta-asteroidal', 91.5, 22.5, 3, [0, 1]);
squad(2, 'punta-asteroidal', 97.5, 30.5, 3, [1, 0]);
squad(2, 'orbital', 93.5, 22.5, 4, [0, 1]);
squad(2, 'orbital', 99.5, 28.5, 4, [1, 0]);
squad(2, 'antropomorfo', 106.5, 21.5, 1);

// --- Bosques ----------------------------------------------------------------------

s.forest(8, 108, 6, 8, 0.7);
s.forest(26, 118, 12, 6, 0.7);
s.forest(36, 88, 4, 4, 0.55);
s.forest(8, 74, 6, 4, 0.6);
s.forest(8, 26, 7, 10, 0.65);
s.forest(36, 46, 6, 6, 0.65);
s.forest(56, 86, 7, 6, 0.65);
s.forest(60, 120, 12, 5, 0.65);
s.forest(94, 116, 10, 7, 0.65);
s.forest(46, 6, 5, 5, 0.6);
s.forest(76, 38, 7, 6, 0.65);
s.forest(94, 54, 8, 6, 0.65);
s.forest(120, 92, 6, 8, 0.65);
s.forest(118, 36, 5, 6, 0.6);
s.forest(120, 6, 7, 5, 0.6);
/** Los manzanos del manzanar, en hileras. */
for (let y = 94; y <= 98; y += 2) for (let x = 58; x <= 76; x += 3) s.node('arbol', x, y);
for (let k = 0; k < 70; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'h') continue;
  if (Math.hypot(x - FARM[0], y - FARM[1]) < 12) continue;
  if (FIELDS.some(({ at }) => Math.hypot(x - at[0], y - at[1]) < 11)) continue;
  s.node('arbol', x, y, { strict: false });
}

// --- Alturas: el campo ondula un poco; la hacienda, en un alto ----------------------------

const heights = s.heights((x, y) => {
  const t = s.at(Math.min(x, W - 1), Math.min(y, H - 1));
  const manor = ((x - MANOR[0] - 3) / 24) ** 2 + ((y - MANOR[1]) / 19) ** 2 <= 1;
  const base = manor ? 3 : 1;
  return t === 'r' ? base + 2 : base;
});

// --- Misión -----------------------------------------------------------------------

/** Los sacos de la cosecha, y los que da cada campo de Gonzard cada HARVEST_EVERY s. */
const SACKS = 1000;
const HARVEST_EVERY = 5;
const HARVEST = 2;
/** La comida que da cada campo cada FOOD_EVERY s. */
const FOOD_EVERY = 30;
const FOOD = 15;
/** Segundos entre dos columnas de la hacienda, y desde el primer campo hasta la primera. */
const COLUMN_EVERY = 150;
const COLUMN_FIRST = 100;
/** Los Querberos: cuándo llegan los primeros y cada cuánto. */
const QUERBEROS_FIRST = 600;
const QUERBEROS_EVERY = 360;
/** La guardia de la hacienda se repone hasta aquí mientras le llegue pan. */
const MANOR_GUARD = 25;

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
  region('granja', 'La granja', around([FARM[0] + 1.5, FARM[1] + 1.5], 11, 10)),
  ...FIELDS.map(({ id, name, at }) => region(id, name, around([at[0] + 1, at[1] + 1], 8, 8))),
  region('hacienda', 'La hacienda de los Sevix', [82, 8, 122, 42]),
  region('puerta', 'El teletransportador de la hacienda', around([GATE[0] - 1, GATE[1] + 5], 3)),
  region('salida', 'La salida de la hacienda', [84, 28, 89, 33]),
  region('norte', 'El camino del norte', [31, 1, 37, 6]),
  region('pozo', 'El pozo seco', around([WELL[0] + 0.5, WELL[1] + 0.5], 3)),
];

const objectives = [
  {
    id: 'granja',
    text: 'Recupera la granja donde empezó todo',
    type: 'variable',
    name: 'granja',
    op: '>=',
    value: 1,
  },
  {
    id: 'cosecha',
    text: `Reúne ${SACKS} sacos de la cosecha: cada campo vuestro da sacos mientras lo tengáis`,
    // Lo pone el trigger que enseña los siguientes: si no, por un momento no quedaría ninguno.
    type: 'variable',
    name: 'cosecha',
    op: '>=',
    value: 1,
    hidden: true,
  },
  {
    id: 'puerta',
    text: 'Destruye el teletransportador de la hacienda',
    type: 'destroy',
    player: 2,
    kind: 'teletransportador',
    hidden: true,
  },
  {
    id: 'hacienda',
    text: 'Destruye el centro urbano de la hacienda',
    type: 'destroy',
    player: 2,
    kind: 'centro-urbano',
    hidden: true,
  },
  {
    id: 'sin-perder',
    text: 'Reúne la cosecha sin que os quiten ningún campo',
    type: 'variable',
    name: 'sin-perder',
    op: '>=',
    value: 1,
    optional: true,
    hidden: true,
  },
  {
    id: 'bolsa',
    text: 'Lleva al Carterista al pozo seco, al norte del molino viejo: dice que enterró algo ahí',
    type: 'reach',
    region: 'pozo',
    kind: 'carterista',
    optional: true,
    hidden: true,
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  { id: 'vecina', name: 'Vecina', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'vecino', name: 'Vecino', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'capataz', name: 'Capataz sevix', portrait: { unit: 'orbital', team: SEVIX_TEAM } },
  { id: 'sevix', name: 'Sixseven', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'objetivos',
    'A por la granja',
    [
      'carterista',
      'La granja está al final de este camino. Por dentro la conozco como mi bolsillo. O como el de otro.',
    ],
    ['durotan', 'Primero la guardia. Los aldeanos, detrás, y que no asomen hasta que acabemos.'],
  ),
  dialog(
    'granja',
    'La granja donde empezó todo',
    ['vecina', '¿Carterista? ¿Eres tú? ¡Me debes tres gallinas!'],
    ['carterista', 'Dos. La tercera se vino sola.'],
    [
      'durotan',
      'Hay cinco campos: dos a este lado del río, uno junto al vado y dos al otro lado. Los quiero de vuelta.',
    ],
    [
      'vecina',
      'Todo lo que se siega se lo llevan a la hacienda. Si los campos son vuestros, los sacos también.',
    ],
    [
      'carterista',
      'Y querrán recuperarlos. El que se quede vacío, lo perdemos: dejad gente en cada uno, o una torre y buenas piernas.',
    ],
  ),
  dialog('molino', 'El molino viejo', [
    'vecino',
    'Este molino molía para todo Gonzard. Años lleva moliendo para la puerta esa.',
  ]),
  dialog(
    'pozo',
    'El pozo seco',
    ['carterista', 'Oye, primo. Un poco más al norte hay un pozo seco. Ahí enterré yo una cosa.'],
    ['durotan', '¿Una cosa tuya?'],
    ['carterista', 'Ahora sí.'],
  ),
  dialog(
    'manzanar',
    'El manzanar',
    ['vecina', 'Coged manzanas, coged. Que hoy, por fin, no las cuenta nadie.'],
    ['carterista', 'Que conste que no me ha mirado a mí. Que conste.'],
  ),
  dialog(
    'vado',
    'La huerta del vado',
    ['vecino', 'Por ese vado venían los espías aquella vez. Y por ahí volverán estos.'],
    ['durotan', 'Pues que vengan. Aquí los esperamos.'],
  ),
  dialog(
    'trigales',
    'Los trigales',
    ['vecino', 'Trigo hasta donde alcanza la vista, y nosotros, con sopa de piedras.'],
    ['durotan', 'Esta noche, pan. Para todos y del bueno.'],
  ),
  dialog(
    'vina',
    'La viña',
    ['vecina', 'De esta viña bebía tu padre, Durotan. Una copa y a trabajar con los demás.'],
    ['durotan', 'Una. Bueno, dos. Lo del trabajo sí que es verdad.'],
  ),
  dialog(
    'columna',
    'La primera columna',
    ['capataz', '¿Quién ha tocado mis sacos? ¡Quiero seis! ¡Siete! ¡Los quiero todos!'],
    [
      'carterista',
      'Sale gente de la hacienda, primo. Un campo cada vez, y siempre avisan: con ese cuerno los oye hasta un sordo.',
    ],
  ),
  dialog(
    'querberos',
    'Querberos por el norte',
    ['vecino', '¡Por el camino del norte! ¡Vienen los de la peste!'],
    ['durotan', 'Querberos. Van a por la granja. ¡Que no entren!'],
  ),
  dialog('mitad', 'Media cosecha', [
    'carterista',
    'Vamos por la mitad de los sacos. Y sin coger ni uno para mí. Apuntadlo en algún sitio.',
  ]),
  dialog(
    'bolsa',
    'La bolsa del Carterista',
    ['carterista', '¡Aquí está! La enterré el día en que aprendiste a talar. Trescientas de oro.'],
    ['durotan', '¿De quién eran?'],
    ['carterista', 'Tuyas. Toma, primo. Una deuda menos.'],
  ),
  dialog(
    'asalto',
    'A la hacienda',
    [
      'durotan',
      'Sin pan, por esa puerta no viene nadie más. Los que quedan en la hacienda son los que hay.',
    ],
    [
      'carterista',
      'Pues vienen a por los sacos con todo lo que tienen. Paramos eso y subimos detrás de ellos.',
    ],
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
const move = (at: number, duration: number, actor: string, [x, y]: Point) => ({
  type: 'move',
  at,
  duration,
  actor,
  x,
  y,
});
const work = (at: number, duration: number, actor: string) => ({
  type: 'animate',
  at,
  duration,
  actor,
  anim: 'trabajar',
});
const actor = (id: string, kind: string, team: string, [x, y]: Point) => ({ id, kind, team, x, y });

const GATE_CENTRE: Point = [GATE[0] + 1.5, GATE[1] + 1.5];
const MILL: Point = [FIELDS[1].at[0], FIELDS[1].at[1]];
const FORD_FIELD: Point = [FIELDS[0].at[0], FIELDS[0].at[1]];

const cinematics = [
  {
    id: 'entrada',
    name: 'El pan de Gonzard',
    actors: [
      { ...actor('durotan', 'durotan', 'azul', DUROTAN), fromMap: true },
      { ...actor('carterista', 'carterista', 'azul', CARTERISTA), fromMap: true },
      actor('vecina', 'aldeano', 'azul', [MILL[0] + 3.5, MILL[1] + 6.5]),
      actor('vecino', 'aldeano', 'azul', [MILL[0] + 5.5, MILL[1] + 6]),
      actor('capataz', 'orbital', SEVIX_TEAM, [MILL[0] + 7.5, MILL[1] + 5]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0.4, 1.8, 0),
      camera(0, 0, [10, 78], 1),
      camera(1, 7, [24, 92], 1),
      line(
        1,
        6.4,
        'narrador',
        'Con la costa a su espalda, Durotan y el Carterista llegan a los campos de Gonzard, de donde salía el pan de toda la península.',
      ),
      show(7, 'durotan'),
      show(7, 'carterista'),
      camera(8, 1.6, [7.5, 86], 2),
      line(
        8.8,
        4.4,
        'carterista',
        '¿Ves esa granja? Ahí enseñé yo a medio Gonzard a talar un árbol.',
      ),
      line(13.4, 2.4, 'durotan', '¿Y a ti quién te enseñó?'),
      line(16, 3, 'carterista', 'Nadie. Por eso enseño tan bien.'),
      camera(19.4, 2, [MILL[0] + 5, MILL[1] + 5], 2),
      show(19.4, 'vecina'),
      show(19.4, 'vecino'),
      show(19.4, 'capataz'),
      work(19.6, 12, 'vecina'),
      work(19.8, 12, 'vecino'),
      line(
        21.4,
        4.4,
        'narrador',
        'En los cinco campos se sigue sembrando y segando. Pero ahora mandan los Sevix.',
      ),
      line(26.2, 3.8, 'capataz', '¡Más deprisa! ¡Hoy quiero seis sacos! ¡Siete!'),
      line(30.4, 1.8, 'vecina', '¿Seis o siete?'),
      line(32.6, 1.6, 'capataz', '…Sí.'),
      camera(34.6, 4, GATE_CENTRE, 1),
      line(
        35,
        6,
        'narrador',
        'Y todo lo que se siega acaba en su hacienda, donde estaba el campamento de los espías, y se va por una puerta.',
      ),
      camera(41.4, 2, [7.5, 86], 2),
      line(
        42.6,
        4.8,
        'durotan',
        'Un ejército sin pan no aguanta. Vamos a dejarlos sin cena. La granja, lo primero.',
      ),
      fade(47.4, 1.2, 1),
    ],
  },
  {
    id: 'cosecha',
    name: 'Los graneros, llenos',
    actors: [
      actor('capataz', 'orbital', SEVIX_TEAM, [103.5, 23.5]),
      actor('sevix-1', 'sixseven', SEVIX_TEAM, [101.5, 25]),
      actor('durotan', 'durotan', 'azul', [FORD_FIELD[0] + 3.5, FORD_FIELD[1] + 7]),
      actor('carterista', 'carterista', 'azul', [FORD_FIELD[0] + 5.5, FORD_FIELD[1] + 7]),
      ...[0, 1, 2, 3, 4].map((k) =>
        actor(`vecino-${k + 1}`, k % 2 ? 'soldado' : 'aldeano', 'azul', [
          FORD_FIELD[0] - 6 + k * 1.2,
          FORD_FIELD[1] + 10 + (k % 2),
        ]),
      ),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1, 0),
      camera(0, 0, [FORD_FIELD[0] + 2, FORD_FIELD[1] + 6], 1),
      show(0, 'durotan'),
      show(0, 'carterista'),
      ...[1, 2, 3, 4, 5].map((k) => show(0, `vecino-${k}`)),
      ...[1, 2, 3, 4, 5].map((k) =>
        move(0.6 + k * 0.2, 5, `vecino-${k}`, [
          FORD_FIELD[0] - 1 + k * 1.2,
          FORD_FIELD[1] + 9 + (k % 2),
        ]),
      ),
      line(0.8, 5, 'narrador', 'Por primera vez en años, el pan de Gonzard se queda en Gonzard.'),
      line(6.2, 3.6, 'carterista', 'Primo, mira detrás. Yo solo les pedí que trajeran manzanas.'),
      line(
        10.2,
        4.4,
        'durotan',
        'Han traído las horcas. Que nadie le diga a esta gente que no es un ejército.',
      ),
      camera(15, 1.6, [102.5, 24], 2),
      show(14.8, 'capataz'),
      show(14.8, 'sevix-1'),
      line(16.8, 1.6, 'sevix', '¿Y la cena?'),
      line(18.6, 1.8, 'capataz', 'No hay cena.'),
      line(20.6, 1.6, 'sevix', '¿Ni seis?'),
      line(22.4, 2, 'capataz', 'Ni siete.'),
      line(
        25,
        3.4,
        'capataz',
        '¡A por esos sacos! ¡Todos! ¡Y el que vuelva sin pan, que no vuelva!',
      ),
      fade(28.4, 1, 1),
    ],
  },
  {
    id: 'final',
    name: 'Las banderas de la ciudad',
    actors: [
      actor('durotan', 'durotan', 'azul', [101.5, 27.5]),
      actor('carterista', 'carterista', 'azul', [103.5, 28]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.5, 0),
      camera(0, 0, [102, 26.5], 2),
      show(0, 'durotan'),
      show(0, 'carterista'),
      { type: 'explosion', at: 0.8, x: GATE_CENTRE[0], y: GATE_CENTRE[1], size: 2 },
      line(
        1.4,
        4.4,
        'narrador',
        'La hacienda cae, y los campos vuelven a ser de quien los trabaja.',
      ),
      line(6.2, 3.8, 'carterista', 'Desde aquí se ve la ciudad. ¿Has contado las banderas?'),
      line(10.4, 2.4, 'durotan', 'Dejé de contar en cien.'),
      line(13.2, 3.4, 'carterista', 'Tranquilo, que a mí se me acabaron antes los dedos.'),
      line(
        17,
        4.6,
        'durotan',
        'Son demasiados, primo. Y mis hijos están al otro lado de todo eso.',
      ),
      line(22, 3.4, 'carterista', 'Tienen tu cabeza. Eso no hay quien lo rompa.'),
      camera(25.8, 6, [124, 60], 0.5),
      line(
        26,
        5.4,
        'narrador',
        'Al este, el camino de los hermanos hacia la ciudad pasa por el peor sitio posible: el paso de las torres.',
      ),
      fade(31.6, 1.4, 1),
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (player: number, troops: readonly (readonly [string, number])[], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const charge = (player: number, from: string, to: string) => ({
  type: 'order',
  player,
  kind: null,
  from,
  to,
  attack: true,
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

/** Lo que pasa en un campo: se gana, se pierde, da sacos y comida, y van a por él. */
const fieldTriggers = ({ id, name }: Field, k: number) => {
  const next = ((k + 1) % FIELDS.length) + 1;
  return [
    {
      id: `gana-${id}`,
      name: `${name}, de Gonzard`,
      event: second,
      once: false,
      conditions: [variable(id, '=', 0), count(3, null, id, '=', 0), count(1, null, id, '>=', 1)],
      actions: [
        set(id, 1),
        { type: 'changeOwner', player: 3, kind: null, region: id, to: 1, buildings: true },
        message(`${name}: el campo es vuestro`),
      ],
    },
    {
      id: `vecinos-${id}`,
      name: `${name}: sus vecinos, la primera vez`,
      event: { type: 'variable', name: id, op: '>=', value: 1 },
      actions: [...spawn(1, [['aldeano', 4]], id), add('campos', 1), say(id)],
    },
    {
      id: `pierde-${id}`,
      name: `${name}, otra vez de los Sevix`,
      event: second,
      once: false,
      conditions: [variable(id, '=', 1), count(1, null, id, '=', 0), count(3, null, id, '>=', 1)],
      actions: [
        set(id, 0),
        add('perdidos', 1),
        { type: 'changeOwner', player: 1, kind: null, region: id, to: 3, buildings: true },
        message(`${name}: los Sevix han recuperado el campo`),
      ],
    },
    {
      id: `sacos-${id}`,
      name: `${name}: sacos`,
      event: at(HARVEST_EVERY, true),
      once: false,
      conditions: [variable(id, '=', 1), count(3, null, id, '=', 0), variable('sacos', '<', SACKS)],
      actions: [add('sacos', HARVEST)],
    },
    {
      id: `comida-${id}`,
      name: `${name}: comida`,
      event: at(FOOD_EVERY, true),
      once: false,
      conditions: [variable(id, '=', 1)],
      actions: [{ type: 'resources', player: 1, resource: 'comida', amount: FOOD }],
    },
    {
      // Le toca a este campo y es de Gonzard: la columna va a por él.
      id: `columna-${id}`,
      name: `Una columna, a por: ${name}`,
      event: second,
      once: false,
      conditions: [variable('toca', '>=', 1), variable('turno', '=', k + 1), variable(id, '=', 1)],
      actions: [
        set('toca', 0),
        set('turno', next),
        charge(3, 'salida', id),
        message(`Una columna sevix sale hacia: ${name}`),
      ],
    },
    {
      id: `salta-${id}`,
      name: `${name} no es de Gonzard: al siguiente`,
      event: second,
      once: false,
      conditions: [variable('toca', '>=', 1), variable('turno', '=', k + 1), variable(id, '=', 0)],
      actions: [set('turno', next)],
    },
  ];
};

/** Las columnas, más grandes según van los sacos. */
const COLUMNS = [
  {
    id: 'columna-1',
    from: 0,
    to: 300,
    troops: [
      ['sixseven', 5],
      ['orbital', 3],
    ],
  },
  {
    id: 'columna-2',
    from: 300,
    to: 650,
    troops: [
      ['sixseven', 7],
      ['punta-asteroidal', 2],
      ['orbital', 4],
    ],
  },
  {
    id: 'columna-3',
    from: 650,
    to: SACKS,
    troops: [
      ['sixseven', 8],
      ['punta-asteroidal', 3],
      ['orbital', 5],
      ['ocno', 1],
      ['dron-de-escudo', 1],
    ],
  },
] as const;

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('objetivos')],
  },
  {
    id: 'granja',
    name: 'La granja, recuperada',
    event: second,
    conditions: [count(3, null, 'granja', '=', 0), count(1, null, 'granja', '>=', 1)],
    actions: [
      set('granja', 1),
      { type: 'changeOwner', player: 3, kind: null, region: 'granja', to: 1, buildings: true },
      ...spawn(1, [['aldeano', 6]], 'granja'),
      reveal('cosecha'),
      reveal('sin-perder'),
      say('granja'),
    ],
  },
  ...FIELDS.flatMap(fieldTriggers),
  {
    id: 'pozo',
    name: 'El Carterista se acuerda del pozo',
    event: { type: 'variable', name: 'molino', op: '>=', value: 1 },
    actions: [reveal('bolsa'), say('pozo')],
  },
  {
    id: 'bolsa',
    name: 'La bolsa del Carterista',
    event: second,
    conditions: [count(1, 'carterista', 'pozo', '>=', 1), variable('molino', '=', 1)],
    actions: [{ type: 'resources', player: 1, resource: 'oro', amount: 300 }, say('bolsa')],
  },
  {
    // Desde el primer campo, un reloj para las columnas.
    id: 'reloj',
    name: 'El reloj de las columnas',
    event: second,
    once: false,
    conditions: [
      variable('campos', '>=', 1),
      variable('sacos', '<', SACKS),
      count(2, 'teletransportador', null, '>=', 1),
    ],
    actions: [add('reloj', 1)],
  },
  ...COLUMNS.map(({ id, from, to, troops }) => ({
    id,
    name: `Sale una columna (de ${from} a ${to} sacos)`,
    event: second,
    once: false,
    conditions: [
      variable('reloj', '>=', COLUMN_EVERY),
      variable('sacos', '>=', from),
      variable('sacos', '<', to),
      // Si no hay a por qué campo ir, espera una sola: no se juntan varias.
      count(3, null, 'salida', '<', 4),
    ],
    actions: [set('reloj', 0), add('columnas', 1), set('toca', 1), ...spawn(3, troops, 'salida')],
  })),
  {
    id: 'columna',
    name: 'La primera columna',
    event: { type: 'variable', name: 'columnas', op: '>=', value: 1 },
    actions: [say('columna')],
  },
  ...[
    {
      id: 'querberos',
      from: QUERBEROS_FIRST,
      repeat: false,
      troops: [
        ['acolito-despertado', 3],
        ['blodpum', 2],
      ],
      after: say('querberos'),
    },
    {
      id: 'mas-querberos',
      from: QUERBEROS_EVERY,
      repeat: true,
      troops: [
        ['acolito-despertado', 3],
        ['flagelante', 3],
        ['blodpum', 2],
        ['portaplagas', 1],
      ],
      after: message('Llegan más Querberos por el camino del norte'),
    },
  ].map(({ id, from, repeat, troops, after }) => ({
    id,
    name: repeat ? 'Más Querberos' : 'Los primeros Querberos',
    event: at(from, repeat),
    once: !repeat,
    conditions: [
      variable('granja', '>=', 1),
      variable('sacos', '<', SACKS),
      ...(repeat ? [variable('minuto', '>=', 14)] : []),
    ],
    actions: [
      ...spawn(4, troops as [string, number][], 'norte'),
      charge(4, 'norte', 'granja'),
      after,
    ],
  })),
  {
    id: 'minuto',
    name: 'Los minutos que lleva',
    event: at(60, true),
    once: false,
    actions: [add('minuto', 1)],
  },
  {
    // Mientras les llega pan, por la puerta vienen los que faltan.
    id: 'repone',
    name: 'La guardia de la hacienda se repone',
    event: at(60, true),
    once: false,
    conditions: [
      count(2, 'teletransportador', null, '>=', 1),
      count(2, null, 'hacienda', '<', MANOR_GUARD),
      variable('sacos', '<', SACKS),
    ],
    actions: spawn(
      2,
      [
        ['sixseven', 2],
        ['orbital', 1],
      ],
      'puerta',
    ),
  },
  ...[200, 400, 600, 800].map((n) => ({
    id: `van-${n}`,
    name: `Van ${n} sacos`,
    event: { type: 'variable', name: 'sacos', op: '>=', value: n },
    actions: [message(`La cosecha: ${n} de ${SACKS} sacos`)],
  })),
  {
    id: 'mitad',
    name: 'Media cosecha',
    event: { type: 'variable', name: 'sacos', op: '>=', value: SACKS / 2 },
    actions: [say('mitad')],
  },
  {
    id: 'sin-perder',
    name: 'La cosecha, sin perder ningún campo',
    event: { type: 'variable', name: 'sacos', op: '>=', value: SACKS },
    conditions: [variable('perdidos', '=', 0)],
    actions: [set('sin-perder', 1)],
  },
  {
    // Los vecinos se levantan en la granja; la hacienda manda a por los sacos cuanto tiene.
    id: 'cosecha',
    name: 'Los graneros, llenos',
    event: { type: 'variable', name: 'sacos', op: '>=', value: SACKS },
    actions: [
      set('cosecha', 1),
      { type: 'cinematic', cinematic: 'cosecha' },
      reveal('puerta'),
      reveal('hacienda'),
      ...spawn(
        1,
        [
          ['soldado', 8],
          ['lancero', 4],
          ['catapulta', 2],
        ],
        'granja',
      ),
      ...spawn(
        3,
        [
          ['sixseven', 8],
          ['punta-asteroidal', 3],
          ['orbital', 5],
          ['ocno', 2],
        ],
        'salida',
      ),
      charge(3, 'salida', 'vado'),
      say('asalto'),
    ],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

// Las granjas, los pueblos y la aldea del prólogo son de Gonzard: los capataces solo han puesto las torres.
s.builtBy('sergones', (b) => b.owner === 3 && b.kind !== 'torre');

writeMap(
  'src/data/campaigns/durotan/los-campos-tomados.json',
  s.map({
    name: 'Los campos tomados',
    description:
      'Acto 3, misión 23. Durotan y el Carterista vuelven a los campos donde empezó todo. Los Sevix se llevan la cosecha: hay que recuperar la granja, quedarse con los campos y dejar su hacienda sin pan.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 400, madera: 500, oro: 350 },
        ai: null,
        age: 'etapa-serrana',
      },
      {
        id: 2,
        name: 'La hacienda de los Sevix',
        team: SEVIX_TEAM,
        race: 'sevix',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'etapa-serrana',
      },
      {
        id: 3,
        name: 'Los capataces',
        team: SEVIX_TEAM,
        race: 'sevix',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'etapa-serrana',
      },
      {
        id: 4,
        name: 'Los Querberos del norte',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'etapa-serrana',
      },
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'durotan' },
      { type: 'lose', kind: 'carterista' },
    ],
    variables: {
      granja: 0,
      ...Object.fromEntries(FIELDS.map(({ id }) => [id, 0])),
      campos: 0,
      perdidos: 0,
      sacos: 0,
      cosecha: 0,
      'sin-perder': 0,
      // La primera columna sale antes que las demás.
      reloj: COLUMN_EVERY - COLUMN_FIRST,
      columnas: 0,
      toca: 0,
      turno: 1,
      minuto: 0,
    },
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
