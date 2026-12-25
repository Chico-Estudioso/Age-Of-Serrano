/**
 * M30 «La manada unida» (acto 3, misión 30): los lobos levantan su aldea en el cruce y rompen
 * el cerco que los Sevix han puesto alrededor de la ciudad. Acaba cuando Titoh sube con la
 * manada, que es cuando llega en la misión 28.
 *
 * Uso: node tools/campaign-maps/la-manada-unida.ts && npm test
 *
 * El sur es la aldea: en el cruce hay un asentamiento y, al lado, la cocina (un granero). De lado a lado, en el medio, pasa el camino de las carretas. Al norte, la
 * muralla del cerco, con cuatro fortines separados por peñas, y detrás el arrabal y la subida.
 *
 * - La olla: con RolCa en la cocina y comida de sobra, se gasta la comida y al rato llega una
 *   de las cinco manadas de la misión 29. Quien juega decide cuándo: RolCa en la cocina no pelea.
 * - Los fortines se ayudan: si atacan uno, los de al lado mandan gente, salvo que también los
 *   estén atacando. Lo bueno es ir a por dos a la vez.
 * - Las carretas llevan tótems al cerco. Si llegan, el fortín se queda con su escolta. Si no,
 *   lo que llevan se come.
 * - Mientras quede algún fortín, por turnos mandan partidas a la aldea.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 152;
const H = 120;
const s = new Sketch(W, H, 'h', 30);
const random = seeded(3030);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** La fila de la muralla del cerco, la del camino de las carretas y la del camino de atrás. */
const WALL = 34;
const ROAD = 66;
const BACK = 23;
/** La columna del centro: la del camino del sur y la de la subida a la ciudad. */
const MID = 76;
const KITCHEN: Point = [MID, 92];
/** El asentamiento de la aldea (esquina de arriba a la izquierda), junto a la cocina. */
const SETTLE: Point = [MID - 7, 88];
const MILL: Point = [20, 82];
/** Dónde está la última guardia, en la subida. */
const BARRICADE: Point = [MID, 13];

/** Los cuatro fortines, de oeste a este. */
const FORTS = [
  { id: 'lavadero', name: 'El fortín del Lavadero', x: 22 },
  { id: 'olivar', name: 'El fortín del Olivar', x: 58 },
  { id: 'pozo', name: 'El fortín del Pozo', x: 94 },
  { id: 'ermita', name: 'El fortín de la Ermita', x: 130 },
] as const;
type Fort = (typeof FORTS)[number]['id'];

// --- Terreno --------------------------------------------------------------------

/** Las peñas que separan los fortines, pegadas a la muralla por delante. */
const CRAGS = [40, 76, 112] as const;
const jag = (y: number, k: number) => 1.1 * Math.abs(((y * 5 + k * 3) % 7) - 3) * 0.5;
s.paint((x, y) => {
  for (const [k, cx] of CRAGS.entries()) {
    if (y > WALL && y <= 55 && Math.abs(x + 0.5 - cx) <= 2.6 + jag(y, k)) return 'r';
  }
  // La ladera de la ciudad, con la subida en medio.
  if (y <= 17 && Math.abs(x + 0.5 - MID) > 11 + jag(y, 1)) return 'r';
  return null;
});
const STREETS: readonly (readonly Point[])[] = [
  // El camino de las carretas, de lado a lado.
  [
    [0, ROAD],
    [W, ROAD],
  ],
  // El del sur, hasta el cruce.
  [
    [MID, H],
    [MID, ROAD],
  ],
  // El de atrás del cerco y la subida.
  [
    [FORTS[0].x, BACK],
    [FORTS[3].x, BACK],
  ],
  [
    [MID, BACK],
    [MID, 0],
  ],
  // Al molino.
  [
    [MILL[0], ROAD],
    [MILL[0], MILL[1]],
  ],
  // De cada fortín al camino de las carretas, por la puerta.
  ...FORTS.map(({ x }): readonly Point[] => [
    [x, ROAD],
    [x, BACK],
  ]),
];
for (const path of STREETS) s.band(path, [[1.4, 't', 'h']]);
for (const { x } of FORTS) s.ellipse(x, WALL + 1, 9, 7, 't', 'h');
s.ellipse(KITCHEN[0], KITCHEN[1], 6, 4.5, 't', 'h');
s.ellipse(MILL[0], MILL[1], 6, 4, 't', 'h');
s.ellipse(BARRICADE[0], BARRICADE[1], 8, 4, 't', 'h');

// --- El cruce: Titoh, RolCa y los que vienen con ellos ---------------------------------

const TITOH: Point = [MID + 0.5, 84.5];
const ROLCA: Point = [MID - 2.5, 85.5];
s.unit(1, 'titoh', ...TITOH);
s.unit(1, 'rolca', ...ROLCA);
squad(1, 'can', MID - 3.5, 81.5, 8);
squad(1, 'colmillo-alto', MID - 2.5, 80.5, 6);
squad(1, 'colmillar', MID - 2.5, 82.8, 5);
squad(1, 'aldeano', MID - 4.5, 96.5, 10);
// La cocina de RolCa: un granero que quedaba en pie.
s.building(1, 'granero', MID + 2, 90);
// Los asentamientos: el del cruce, para la aldea, y otro al este, por si se quiere otra.
s.node('asentamiento', SETTLE[0], SETTLE[1]);
s.node('asentamiento', 122, 81);
s.node('mina-oro', 54, 86, { amount: 4000 });
s.node('mina-oro', 97, 87, { amount: 4000 });
s.node('mina-oro', 60, 110, { amount: 3500 });
for (const [x, y] of [
  [87, 99],
  [88, 100],
  [89, 99],
  [87, 101],
  [89, 101],
  [90, 100],
] as const) {
  s.node('arbusto-bayas', x, y);
}

// --- El molino, con los vecinos encerrados -------------------------------------------------

s.building(2, 'granero', MILL[0] - 6, MILL[1] - 3);
s.building(2, 'torre', MILL[0] + 4, MILL[1] - 4);
s.building(2, 'granja', MILL[0] - 6, MILL[1] + 2);
s.building(2, 'granja', MILL[0] - 2, MILL[1] + 3);
s.building(2, 'granja', MILL[0] + 2, MILL[1] + 3);
s.building(2, 'casa', MILL[0] - 1, MILL[1] - 5);
squad(2, 'sixseven', MILL[0] - 1.5, MILL[1] - 1.5, 4);
squad(2, 'orbital', MILL[0] - 0.5, MILL[1] + 0.5, 3);

// --- El cerco ---------------------------------------------------------------------------------

const gate = (x: number) => FORTS.some((f) => Math.abs(x - f.x) <= 1);
for (let x = 0; x < W; x++) s.building(2, gate(x) ? 'puerta' : 'muralla', x, WALL);
/** La guardia de cada fortín: los de las puntas, más flojos. */
const GUARD: Record<Fort, readonly (readonly [string, number])[]> = {
  lavadero: [
    ['sixseven', 5],
    ['orbital', 3],
  ],
  olivar: [
    ['sixseven', 6],
    ['punta-asteroidal', 3],
    ['orbital', 4],
  ],
  pozo: [
    ['sixseven', 6],
    ['orbital', 4],
    ['ocno', 2],
    ['dron-de-escudo', 1],
  ],
  ermita: [
    ['sixseven', 5],
    ['punta-asteroidal', 2],
    ['orbital', 2],
  ],
};
for (const { id, x } of FORTS) {
  s.building(2, 'torre', x - 6, WALL + 2);
  s.building(2, 'torre', x + 5, WALL + 2);
  s.building(2, 'cuartel', x - 8, WALL - 6);
  s.building(2, 'casa', x + 5, WALL - 5);
  GUARD[id].forEach(([kind, n], row) => squad(2, kind, x - 3.5, WALL + 2.5 + row * 1.2, n));
}

// --- La subida: la última guardia ------------------------------------------------------------------

s.building(2, 'torre', BARRICADE[0] - 7, BARRICADE[1] + 1);
s.building(2, 'torre', BARRICADE[0] + 6, BARRICADE[1] + 1);
squad(2, 'sixseven', BARRICADE[0] - 4.5, BARRICADE[1] + 1.5, 7);
squad(2, 'punta-asteroidal', BARRICADE[0] - 2.5, BARRICADE[1] + 0.3, 4);
squad(2, 'orbital', BARRICADE[0] - 3.5, BARRICADE[1] - 1.2, 6);
squad(2, 'antropomorfo', BARRICADE[0] - 1.5, BARRICADE[1] - 2.8, 1);
squad(2, 'tripode', BARRICADE[0] + 1.5, BARRICADE[1] - 2.8, 1);

// --- El arrabal, árboles y caza ------------------------------------------------------------------------

const home = (x: number, y: number) => {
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
for (let x = 34; x < W - 34; x += 6)
  if (Math.abs(x - MID) > 8) for (const y of [19, 27]) home(x, y);

s.forest(46, 96, 6, 9, 0.7);
s.forest(108, 97, 6, 9, 0.7);
s.forest(76, 112, 9, 4, 0.55);
s.forest(16, 106, 13, 9, 0.7);
s.forest(134, 100, 14, 12, 0.65);
s.forest(134, 76, 9, 5, 0.6);
s.forest(40, 75, 8, 4, 0.55);
s.forest(112, 75, 8, 4, 0.55);
s.forest(40, 60, 4, 3, 0.6);
s.forest(112, 60, 4, 3, 0.6);
s.forest(4, 50, 5, 9, 0.65);
s.forest(148, 50, 5, 9, 0.65);
s.forest(8, 25, 7, 5, 0.55);
s.forest(144, 25, 7, 5, 0.55);
for (let k = 0; k < 70; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (y < BACK || s.at(x, y) !== 'h') continue;
  if (Math.hypot(x - KITCHEN[0], y - KITCHEN[1]) < 16) continue;
  s.node('arbol', x, y, { strict: false });
}
for (const [x, y] of [
  [62, 74],
  [64, 75],
  [63, 77],
  [90, 74],
  [92, 75],
  [91, 77],
  [118, 86],
  [120, 87],
  [119, 89],
] as const) {
  if (s.free(x, y, 1, 1, 'ht')) s.unit(0, 'ciervo', x + 0.5, y + 0.5);
}

// Todo cuesta arriba, hacia la ciudad, y las peñas por encima de lo que las rodea.
const slope = (y: number) =>
  y <= 8 ? 6 : y <= 15 ? 5 : y <= 21 ? 4 : y <= 45 ? 3 : y <= 60 ? 2 : 1;
const heights = s.heights((x, y) => {
  const rocky = CRAGS.some((cx) => Math.abs(x - cx) <= 2) && y >= WALL + 3 && y <= 53;
  return slope(y) + (rocky ? 2 : 0);
});

// --- Misión -----------------------------------------------------------------------

/** La comida que gasta cada olla y los segundos que tarda, con RolCa en la cocina. */
const POTS = [200, 300, 400, 500, 600] as const;
const COOK = 40;
/** Cada cuántos segundos sale una partida del cerco, desde que hay aldea, y la primera. */
const RAID_EVERY = 150;
const RAID_FIRST = 300;
/** Cada cuánto sale una carreta, la primera y lo que da al caer. */
const CART_EVERY = 210;
const CART_FIRST = 170;
const CART_FOOD = 250;
/** Los segundos que tarda un fortín en poder pedir ayuda otra vez. */
const HELP_EVERY = 75;
/** Los lobos que tienen que subir con Titoh. */
const PACK = 30;
/** Los segundos que duerme RolCa cuando cae. */
const NAP = 60;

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
  region('cocina', 'La cocina', around(KITCHEN, 6, 5)),
  region('aldea', 'La aldea', around([MID, 90], 14, 11)),
  region('sur', 'El camino del sur', [MID - 4, H - 5, MID + 4, H - 2]),
  region('molino', 'El molino', around(MILL, 8, 7)),
  region('oeste', 'El camino, por el oeste', [1, ROAD - 3, 6, ROAD + 3]),
  region('este', 'El camino, por el este', [W - 7, ROAD - 3, W - 2, ROAD + 3]),
  ...FORTS.map(({ id, name, x }) => region(id, name, [x - 10, WALL - 8, x + 9, WALL + 9])),
  region('subida', 'La subida a la ciudad', [MID - 9, 1, MID + 8, 9]),
];

const goal = (
  id: string,
  text: string,
  name: string,
  value: number,
  extra: Record<string, unknown> = {},
) => ({ id, text, type: 'variable', name, op: '>=', value, ...extra });
const objectives = [
  goal('aldea', 'Levanta un centro urbano en el asentamiento del cruce', 'aldea', 1),
  goal(
    'ollas',
    'Haz cinco ollas para juntar a las cinco manadas: RolCa junto al granero del cruce y comida de sobra',
    'ollas',
    POTS.length,
    { hidden: true },
  ),
  goal('fortines', 'Toma los cuatro fortines del cerco', 'fortines', FORTS.length, {
    hidden: true,
  }),
  goal(
    'subida',
    `Con el cerco roto, sube a la ciudad con Titoh y al menos ${PACK} lobos`,
    'arriba',
    1,
    {
      hidden: true,
    },
  ),
  goal('molino', 'Echa a los Sevix del molino, al oeste', 'molino', 1, { optional: true }),
  goal('carretas', 'Vuelca tres carretas antes de que lleguen al cerco', 'carretas', 3, {
    optional: true,
    hidden: true,
  }),
];

const WOLF_TEAM = 'naranja';
const SEVIX_TEAM = 'morado';
const portrait = (id: string, name: string, unit: string, team = WOLF_TEAM) => ({
  id,
  name,
  portrait: { unit, team },
});
const characters = [
  portrait('titoh', 'Titoh', 'titoh'),
  portrait('rolca', 'RolCa', 'rolca'),
  portrait('can', 'Lobo del vado', 'can'),
  portrait('picador', 'Loba de la cantera', 'colmillo-alto'),
  portrait('tirador', 'Lobo de la loma', 'colmillar'),
  portrait('jinete', 'Lobo de la perrera', 'jinete-de-caos'),
  portrait('grande', 'Cerberin', 'cerberin'),
  portrait('sevix', 'Sevix', 'sixseven', SEVIX_TEAM),
  portrait('vecina', 'Molinera', 'aldeano', 'amarillo'),
];

const dialogs = [
  dialog(
    'inicio',
    'Una cocina',
    ['rolca', 'En este granero. Que se huela desde los cuatro caminos.'],
    ['titoh', 'Primero un centro urbano, que hay que dormir en algún sitio.'],
    ['rolca', 'Y casas. Y granjas. Y luego la olla, que es lo importante.'],
  ),
  dialog(
    'aldea',
    'La olla',
    ['rolca', 'Esto ya es una casa. Ahora, a cocinar.'],
    ['titoh', 'Los demás se han desperdigado por el sur. ¿Cómo los llamamos?'],
    [
      'rolca',
      'Con una olla. Me pones junto al granero, con comida de sobra, y el olor hace el resto.',
    ],
    ['titoh', '¿Y si te necesito para pelear?'],
    ['rolca', 'Pues ese día se cena frío.'],
  ),
  dialog(
    'olla-1',
    'Los del vado',
    ['can', '¿Eso es estofado?'],
    ['rolca', 'Eso era un estofado. Habéis tardado.'],
  ),
  dialog(
    'olla-2',
    'Los de la loma',
    ['tirador', 'Se ve el humo desde la loma.'],
    ['rolca', '¿Y el olor?'],
    ['tirador', 'El olor se ve desde más lejos.'],
  ),
  dialog(
    'olla-3',
    'Los de la cantera',
    ['picador', 'Hemos traído los picos. Por si había que cavar algo.'],
    ['titoh', 'Hay que tirar una muralla.'],
    ['picador', 'Eso es cavar de lado.'],
  ),
  dialog(
    'olla-4',
    'Los de la perrera',
    ['jinete', 'Hemos venido corriendo.'],
    ['rolca', '¿Desde dónde?'],
    ['jinete', 'No sé. Hemos olido y hemos corrido.'],
  ),
  dialog(
    'molino',
    'La molinera',
    ['vecina', '¡Se han ido! ¿Y vosotros quiénes…? Ay, madre.'],
    ['titoh', 'Venimos a ayudar.'],
    ['vecina', '¿Coméis harina?'],
    ['rolca', 'Señora, yo a usted la quiero.'],
  ),
  dialog(
    'carreta',
    'Un tótem con ruedas',
    ['can', '¡Una carreta por el camino! ¡Lleva un tótem encima!'],
    ['titoh', 'Lo llevan al cerco. Quieren volver a ponérnoslo en la cabeza.'],
    ['rolca', '¿Y esos sacos de atrás? ¿Eso es harina?'],
    ['titoh', 'Volcadla antes de que llegue.'],
  ),
  dialog(
    'llega',
    'La carreta ha llegado',
    ['sevix', '¡Abrid, que es la carreta! ¡Y que se quede la escolta!'],
    ['titoh', 'Ese fortín tiene ahora más gente. La próxima, en el camino.'],
  ),
  dialog(
    'ayuda',
    'Los de al lado',
    ['titoh', 'Atacas a uno y vienen los de al lado.'],
    ['rolca', 'Como cuando le quitas el plato a alguien.'],
    ['titoh', 'Pues dos platos a la vez. El que está peleando no puede ayudar a nadie.'],
  ),
  dialog(
    'fortin-1',
    'Uno de cuatro',
    ['sevix', '¡Avisad a los otros! ¡Son lobos! ¡Con aldea!'],
    ['titoh', 'Uno. Las torres son nuestras. Quedan tres.'],
  ),
  dialog(
    'fortin-2',
    'Medio cerco',
    ['can', 'Desde aquí se oye la ciudad. Hay golpes. Y cuernos.'],
    ['titoh', 'Es Durotan. Todavía aguanta. Hay que ir más deprisa.'],
  ),
  dialog(
    'fortin-4',
    'El cerco, roto',
    ['titoh', 'Se acabó el cerco. Ahora, arriba. Todos.'],
    ['rolca', '¿Todos, todos?'],
    ['titoh', 'Treinta por lo menos. Que cuando nos vean, se note.'],
  ),
  dialog('faltan', 'Faltan lobos', [
    'titoh',
    'Con estos no se nota. Que suban más, y entramos juntos.',
  ]),
  dialog(
    'rolca-cae',
    'Una siesta',
    ['titoh', '¡RolCa! ¿Estás bien?'],
    ['rolca', 'Cinco minutos. Que alguien remueva.'],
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
const hide = (at: number, actor: string) => ({ type: 'hide', at, actor });
const actor = (id: string, kind: string, [x, y]: Point, team = WOLF_TEAM) => ({
  id,
  kind,
  team,
  x,
  y,
});
/** La cena: en el camino del sur, donde no llega la aldea. */
const DINNER: Point = [MID, 104];
/** Donde se despiden Titoh y RolCa: entre la muralla y el camino de atrás. */
const FAREWELL: Point = [MID, 28.5];

const cinematics = [
  {
    id: 'entrada',
    name: 'El cruce',
    actors: [
      { ...actor('titoh', 'titoh', TITOH), fromMap: true },
      { ...actor('rolca', 'rolca', ROLCA), fromMap: true },
      actor('can', 'can', [TITOH[0] + 2.4, TITOH[1] + 1.2]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0.4, 1.8, 0),
      show(0, 'titoh'),
      show(0, 'rolca'),
      show(0, 'can'),
      camera(0, 0, [TITOH[0], TITOH[1]], 2),
      line(1, 4.4, 'narrador', 'El cruce de los cuatro caminos, al sur de la ciudad de Gonzard.'),
      camera(5.4, 2.6, [FORTS[1].x, WALL + 3], 1),
      line(
        5.8,
        6,
        'narrador',
        'Los Sevix habían rodeado la ciudad con una muralla y cuatro fortines. Nadie podía entrar.',
      ),
      camera(9.4, 3, [FORTS[2].x, WALL + 3], 1),
      camera(12.6, 2.4, [TITOH[0], TITOH[1]], 2),
      line(13.4, 2.6, 'can', 'Ahí dentro hay gente. Se oyen cuernos.'),
      line(16.2, 1.4, 'titoh', 'Durotan.'),
      line(18, 3.6, 'rolca', 'Con el estómago vacío no se rompe un cerco. ¿Dónde pongo la cocina?'),
      line(22, 2.6, 'titoh', 'Donde estás. Esta vez nos quedamos.'),
      fade(25, 1.2, 1),
    ],
  },
  {
    id: 'cena',
    name: 'La cena',
    actors: [
      actor('titoh', 'titoh', [DINNER[0] - 2.6, DINNER[1] - 0.6]),
      actor('rolca', 'rolca', [DINNER[0] + 0.2, DINNER[1] - 1.8]),
      actor('can', 'can', [DINNER[0] - 1.8, DINNER[1] + 1.8]),
      actor('picador', 'colmillo-alto', [DINNER[0] + 0.2, DINNER[1] + 2.4]),
      actor('tirador', 'colmillar', [DINNER[0] + 2.2, DINNER[1] + 1.6]),
      actor('jinete', 'jinete-de-caos', [DINNER[0] + 3, DINNER[1] - 0.6]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.6, 0.2),
      ...['titoh', 'rolca', 'can', 'picador', 'tirador', 'jinete'].map((id) => show(0, id)),
      camera(0, 0, [DINNER[0], DINNER[1]], 2),
      line(1, 4.2, 'narrador', 'Esa noche, en el sur de Gonzard, no quedó un lobo sin cenar.'),
      line(5.6, 2.4, 'can', 'Bueno. ¿Y ahora quién manda?'),
      line(8.4, 2.8, 'picador', 'En la cantera mandaba el que gritaba más.'),
      line(11.6, 2.6, 'tirador', 'En la loma, el que veía más lejos.'),
      line(14.6, 2.2, 'jinete', 'En la perrera no mandábamos.'),
      line(17.4, 3, 'titoh', 'Aquí manda el último que se sienta a la mesa.'),
      line(20.8, 1.4, 'rolca', '¿Y eso?'),
      line(22.6, 3.4, 'titoh', 'Porque se asegura de que han comido todos.'),
      line(26.6, 2.4, 'rolca', 'Titoh, siéntate. Que se enfría.'),
      fade(29.4, 1.4, 1),
    ],
  },
  {
    id: 'final',
    name: 'Todos',
    // La despedida, detrás de la muralla y lejos del camino, donde no hay tropa. Luego, arriba,
    // con la manada que haya subido.
    actors: [
      actor('titoh', 'titoh', [FAREWELL[0] + 1, FAREWELL[1] - 0.8]),
      actor('rolca', 'rolca', [FAREWELL[0] - 1.6, FAREWELL[1] + 0.6]),
      actor('arriba', 'titoh', [MID, 2.5]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.6, 0),
      show(0, 'titoh'),
      show(0, 'rolca'),
      camera(0, 0, FAREWELL, 2),
      line(1, 2.4, 'rolca', 'Bueno. Pues yo me quedo aquí.'),
      line(3.8, 1.6, 'titoh', '¿No vienes?'),
      line(
        5.8,
        4.6,
        'rolca',
        'Alguien tiene que cuidar la olla. Cuando bajéis, vais a venir con hambre.',
      ),
      line(10.8, 2, 'titoh', 'Bajaremos con Durotan.'),
      line(13.2, 1.8, 'rolca', 'Pues echo más agua.'),
      fade(15.2, 0.8, 1),
      hide(16.1, 'titoh'),
      hide(16.1, 'rolca'),
      show(16.1, 'arriba'),
      camera(16.1, 0, [MID, 7], 1),
      fade(16.2, 1, 0),
      line(
        17,
        6,
        'narrador',
        'Arriba, en la ciudad, quedaba una sola plaza en pie. Y en la del Mercado había una bandera verde.',
      ),
      camera(23, 1.8, [MID, 4], 2),
      line(23.6, 3.4, 'narrador', 'Titoh levantó la cabeza y aulló. Y aullaron todos.'),
      line(27.4, 4.4, 'narrador', 'Esta vez, cuando Gonzard oyó a los lobos, abrió las puertas.'),
      fade(31.6, 1.6, 1),
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
type Troops = readonly (readonly [string, number])[];
const spawn = (player: number, troops: Troops, where: string) =>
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
const swap = (from: number, to: number, where: string, buildings = true) => ({
  type: 'changeOwner',
  player: from,
  kind: null,
  region: where,
  to,
  buildings,
});
/** Sin enemigos en una región: ni guardia, ni carretas, ni partidas. */
const ENEMIES = [2, 3, 4] as const;
const clear = (where: string) => ENEMIES.map((p) => count(p, null, where, '=', 0));

// --- La olla ---

/** Quién llega con cada olla. */
const GUESTS: readonly { troops: Troops; text: string }[] = [
  { troops: [['can', 8]], text: 'Llega la manada del vado' },
  { troops: [['colmillar', 8]], text: 'Llega la manada de la loma' },
  { troops: [['colmillo-alto', 9]], text: 'Llega la manada de la cantera' },
  { troops: [['jinete-de-caos', 6]], text: 'Llega la manada de la perrera' },
  {
    troops: [
      ['cerberin', 2],
      ['rompehuesos', 1],
      ['can', 1],
      ['unguentista', 2],
    ],
    text: 'Llega la gran manada',
  },
];
const potTriggers = POTS.flatMap((food, k) => [
  {
    id: `olla-pone-${k + 1}`,
    name: `RolCa pone la olla ${k + 1}`,
    event: second,
    once: false,
    conditions: [
      variable('aldea', '=', 1),
      variable('ollas', '=', k),
      variable('olla', '=', 0),
      count(1, 'rolca', 'cocina', '>=', 1),
      ...clear('cocina'),
      { type: 'resource', player: 1, resource: 'comida', op: '>=', value: food },
    ],
    actions: [
      { type: 'resources', player: 1, resource: 'comida', amount: -food },
      set('olla', 1),
      message(`RolCa pone la olla con ${food} de comida. Que no se vaya del granero`),
    ],
  },
  {
    id: `olla-lista-${k + 1}`,
    name: `La olla ${k + 1} está lista`,
    event: second,
    conditions: [variable('ollas', '=', k), variable('olla', '>', COOK)],
    actions: [
      set('olla', 0),
      add('ollas', 1),
      ...spawn(1, GUESTS[k]!.troops, 'sur'),
      order(1, 'sur', 'cocina', false),
      message(GUESTS[k]!.text),
      ...(k < POTS.length - 1
        ? [say(`olla-${k + 1}`), message(`La próxima olla necesita ${POTS[k + 1]} de comida`)]
        : [{ type: 'cinematic', cinematic: 'cena' }]),
    ],
  },
]);

// --- Los fortines ---

/** Las partidas que salen hacia la aldea: a partir de cuántas, y con quién. */
const RAIDS: readonly (readonly [number, Troops])[] = [
  [
    0,
    [
      ['sixseven', 3],
      ['orbital', 2],
    ],
  ],
  [
    3,
    [
      ['sixseven', 4],
      ['punta-asteroidal', 2],
      ['orbital', 2],
    ],
  ],
  [
    6,
    [
      ['sixseven', 5],
      ['punta-asteroidal', 3],
      ['orbital', 4],
    ],
  ],
  [
    10,
    [
      ['sixseven', 6],
      ['punta-asteroidal', 3],
      ['orbital', 4],
      ['ocno', 1],
      ['dron-de-escudo', 1],
    ],
  ],
];
/** Lo que manda un fortín al de al lado. */
const HELP: Troops = [
  ['sixseven', 3],
  ['orbital', 2],
];
const fortTriggers = FORTS.flatMap(({ id, name }, k) => {
  const neighbours = [FORTS[k - 1], FORTS[k + 1]].filter((f) => f !== undefined);
  return [
    {
      id: `toma-${id}`,
      name: `${name}: tomado`,
      event: second,
      conditions: [variable('aldea', '=', 1), count(1, null, id, '>=', 1), ...clear(id)],
      actions: [
        set(`tomado-${id}`, 1),
        add('fortines', 1),
        swap(2, 1, id),
        message(`${name} es de la manada`),
      ],
    },
    // Los de al lado ayudan, si no los están atacando a ellos.
    ...neighbours.map((from) => ({
      id: `ayuda-${id}-${from.id}`,
      name: `${name}: ayuda desde ${from.name}`,
      event: second,
      once: false,
      conditions: [
        variable(`socorro-${id}`, '=', 0),
        variable(`tomado-${id}`, '=', 0),
        variable(`tomado-${from.id}`, '=', 0),
        count(1, null, id, '>=', 5),
        count(1, null, from.id, '<=', 2),
        count(4, null, id, '<=', 5),
      ],
      actions: [
        ...spawn(4, HELP, from.id),
        order(4, from.id, id),
        add('ayudas', 1),
        message(`Sale ayuda: ${from.name}`),
      ],
    })),
    {
      id: `socorro-${id}`,
      name: `${name}: ha pedido ayuda`,
      event: second,
      once: false,
      conditions: [variable(`socorro-${id}`, '=', 0), count(1, null, id, '>=', 5)],
      actions: [set(`socorro-${id}`, HELP_EVERY)],
    },
    {
      id: `socorro-baja-${id}`,
      name: `${name}: lo que falta para volver a pedirla`,
      event: second,
      once: false,
      conditions: [variable(`socorro-${id}`, '>=', 1)],
      actions: [add(`socorro-${id}`, -1)],
    },
    // Las partidas a la aldea, por turnos.
    ...RAIDS.map(([from, troops], tier) => ({
      id: `partida-${id}-${tier + 1}`,
      name: `${name}: sale una partida (${tier + 1})`,
      event: second,
      once: false,
      conditions: [
        variable('partida', '>=', RAID_EVERY),
        variable('turno', '=', k),
        variable(`tomado-${id}`, '=', 0),
        variable('partidas', '>=', from),
        ...(RAIDS[tier + 1] ? [variable('partidas', '<', RAIDS[tier + 1]![0])] : []),
      ],
      actions: [
        ...spawn(4, troops, id),
        order(4, id, 'aldea'),
        set('partida', 0),
        set('turno', (k + 1) % FORTS.length),
        add('partidas', 1),
        message(`Sale una partida hacia la aldea: ${name}`),
      ],
    })),
    {
      id: `turno-${id}`,
      name: `${name}: ya no manda partidas`,
      event: second,
      once: false,
      conditions: [
        variable('partida', '>=', RAID_EVERY),
        variable('turno', '=', k),
        variable(`tomado-${id}`, '=', 1),
      ],
      actions: [set('turno', (k + 1) % FORTS.length)],
    },
  ];
});

// --- Las carretas ---

/**
 * Por dónde entra cada carreta y a qué fortín va: a uno de la otra punta (el primero que
 * quede), para que pase por delante de la aldea y dé tiempo a salirle al paso.
 */
const CARTS = [
  { from: 'oeste', name: 'por el oeste', to: ['pozo', 'ermita'] },
  { from: 'este', name: 'por el este', to: ['olivar', 'lavadero'] },
] as const;
const ESCORT: Troops = [
  ['carro-del-totem', 1],
  ['acolito-despertado', 2],
  ['blodpum', 2],
];
const cartTriggers = CARTS.flatMap(({ from, name, to }, side) => [
  ...to.map((fort, k) => ({
    id: `carreta-${from}-${k + 1}`,
    name: `Una carreta ${name}, a ${fort}`,
    event: second,
    once: false,
    conditions: [
      variable('carreta', '>=', CART_EVERY),
      variable('lado', '=', side),
      variable(`tomado-${fort}`, '=', 0),
      ...(k > 0 ? [variable(`tomado-${to[0]}`, '=', 1)] : []),
    ],
    actions: [
      ...spawn(3, ESCORT, from),
      order(3, from, fort),
      set('carreta', 0),
      set('lado', 1 - side),
      add('salen', 1),
      message(`Entra una carreta ${name}, camino del cerco`),
    ],
  })),
  {
    id: `sin-carreta-${from}`,
    name: `Ya no llegan carretas ${name}`,
    event: second,
    once: false,
    conditions: [
      variable('carreta', '>=', CART_EVERY),
      variable('lado', '=', side),
      ...to.map((fort) => variable(`tomado-${fort}`, '=', 1)),
    ],
    actions: [set('lado', 1 - side)],
  },
]);

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('inicio')],
  },
  {
    id: 'aldea',
    name: 'Ya hay aldea',
    event: { type: 'buildingBuilt', player: 1, kind: 'centro-urbano' },
    actions: [
      set('aldea', 1),
      set('partida', RAID_EVERY - RAID_FIRST),
      set('carreta', CART_EVERY - CART_FIRST),
      reveal('ollas'),
      reveal('fortines'),
      reveal('subida'),
      say('aldea'),
      message(
        'Tropa nueva en el cuartel: el Aullador. Los lobos que tiene cerca pegan más y corren más',
      ),
      message(`La primera olla necesita ${POTS[0]} de comida`),
    ],
  },
  {
    id: 'sin-aldea',
    name: 'Sin centro urbano',
    event: second,
    conditions: [
      variable('aldea', '=', 1),
      variable('fortines', '<', FORTS.length),
      count(1, 'centro-urbano', null, '=', 0),
    ],
    actions: [message('No queda ningún centro urbano en pie'), { type: 'defeat' }],
  },
  ...potTriggers,
  {
    id: 'olla-hierve',
    name: 'La olla hierve, con RolCa en la cocina',
    event: second,
    once: false,
    conditions: [
      variable('olla', '>=', 1),
      variable('olla', '<=', COOK),
      count(1, 'rolca', 'cocina', '>=', 1),
      ...clear('cocina'),
    ],
    actions: [add('olla', 1)],
  },
  {
    id: 'molino',
    name: 'El molino, libre',
    event: second,
    conditions: [count(1, null, 'molino', '>=', 1), ...clear('molino')],
    actions: [
      set('molino', 1),
      swap(2, 1, 'molino'),
      ...spawn(1, [['aldeano', 3]], 'molino'),
      { type: 'resources', player: 1, resource: 'comida', amount: 200 },
      say('molino'),
    ],
  },

  // --- El cerco ---
  {
    id: 'reloj',
    name: 'El reloj de las partidas y de las carretas',
    event: second,
    once: false,
    conditions: [variable('aldea', '=', 1), variable('fortines', '<', FORTS.length)],
    actions: [add('partida', 1), add('carreta', 1)],
  },
  ...fortTriggers,
  {
    id: 'ayuda',
    name: 'La primera vez que se ayudan',
    event: { type: 'variable', name: 'ayudas', op: '>=', value: 1 },
    actions: [say('ayuda')],
  },
  ...([1, 2] as const).map((n) => ({
    id: `fortin-${n}`,
    name: `Fortines tomados: ${n}`,
    event: { type: 'variable', name: 'fortines', op: '>=', value: n },
    actions: [say(`fortin-${n}`)],
  })),
  {
    id: 'fortin-4',
    name: 'El cerco, roto',
    event: { type: 'variable', name: 'fortines', op: '>=', value: FORTS.length },
    actions: [say('fortin-4')],
  },

  // --- Las carretas ---
  ...cartTriggers,
  {
    id: 'primera-carreta',
    name: 'La primera carreta',
    event: { type: 'variable', name: 'salen', op: '>=', value: 1 },
    actions: [reveal('carretas'), say('carreta')],
  },
  {
    id: 'vuelca',
    name: 'Una carreta, volcada',
    event: { type: 'unitDies', player: 3, kind: 'carro-del-totem' },
    once: false,
    actions: [
      add('carretas', 1),
      { type: 'resources', player: 1, resource: 'comida', amount: CART_FOOD },
      message(`Carreta volcada: ${CART_FOOD} de comida`),
    ],
  },
  {
    id: 'recupera',
    name: 'Se vuelca una carreta que ya había llegado',
    event: { type: 'unitDies', player: 2, kind: 'carro-del-totem' },
    once: false,
    actions: [
      { type: 'resources', player: 1, resource: 'comida', amount: CART_FOOD },
      message(`Los sacos seguían en la carreta: ${CART_FOOD} de comida`),
    ],
  },
  ...FORTS.map(({ id, name }) => ({
    id: `llega-${id}`,
    name: `${name}: llega una carreta`,
    event: second,
    once: false,
    conditions: [count(3, 'carro-del-totem', id, '>=', 1), count(1, null, id, '=', 0)],
    actions: [swap(3, 2, id, false), add('llegan', 1), message(`Ha llegado una carreta: ${name}`)],
  })),
  {
    id: 'llega',
    name: 'La primera que llega',
    event: { type: 'variable', name: 'llegan', op: '>=', value: 1 },
    actions: [say('llega')],
  },

  // --- RolCa ---
  {
    id: 'rolca-cae',
    name: 'Cae RolCa',
    event: { type: 'unitDies', player: 1, kind: 'rolca' },
    once: false,
    actions: [set('siesta', 1)],
  },
  {
    id: 'rolca-primera',
    name: 'La primera siesta',
    event: { type: 'variable', name: 'siesta', op: '>=', value: 1 },
    actions: [say('rolca-cae')],
  },
  {
    id: 'rolca-duerme',
    name: 'RolCa duerme',
    event: second,
    once: false,
    conditions: [variable('siesta', '>=', 1), variable('siesta', '<=', NAP)],
    actions: [add('siesta', 1)],
  },
  {
    id: 'rolca-vuelve',
    name: 'RolCa se despierta en la cocina',
    event: second,
    once: false,
    conditions: [variable('siesta', '>', NAP)],
    actions: [
      set('siesta', 0),
      ...spawn(1, [['rolca', 1]], 'cocina'),
      message('RolCa se ha despertado, junto al granero'),
    ],
  },

  // --- La subida ---
  {
    id: 'arriba',
    name: 'Titoh y la manada, arriba',
    event: second,
    conditions: [
      variable('fortines', '>=', FORTS.length),
      variable('ollas', '>=', POTS.length),
      count(1, 'titoh', 'subida', '>=', 1),
      count(1, null, 'subida', '>=', PACK + 1),
    ],
    actions: [set('arriba', 1)],
  },
  {
    id: 'faltan',
    name: 'Titoh ha subido con pocos',
    event: second,
    conditions: [
      variable('fortines', '>=', FORTS.length),
      count(1, 'titoh', 'subida', '>=', 1),
      count(1, null, 'subida', '<=', PACK - 8),
      count(1, null, null, '<=', PACK + 10),
    ],
    actions: [say('faltan')],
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

// La muralla del cerco y sus fortines son de los Sevix; el molino y las casas, de Gonzard.
s.builtBy('sergones', (b) => b.owner === 2 && ['casa', 'granero', 'granja'].includes(b.kind));

writeMap(
  'src/data/campaigns/durotan/la-manada-unida.json',
  s.map({
    name: 'La manada unida',
    description:
      'Acto 3, misión 30. Los Sevix han rodeado la ciudad con una muralla y cuatro fortines que se ayudan entre sí. Los lobos levantan su primera aldea en el cruce, y RolCa pone una olla: con cada una llega otra manada.',
    heights,
    players: [
      player(1, 'La manada de Titoh', WOLF_TEAM, 'lohloboh', 1, {
        resources: { comida: 500, madera: 950, oro: 600 },
        bans: ['titoh', 'rolca', 'elma', 'ledal'],
      }),
      player(2, 'Los Sevix del cerco', SEVIX_TEAM, 'sevix', 2),
      player(3, 'Las carretas de los Querberos', 'rojo', 'querberos', 2),
      player(4, 'Las partidas del cerco', SEVIX_TEAM, 'sevix', 2),
      player(5, 'Los vecinos', 'amarillo', 'sergones', 1),
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'titoh' }],
    variables: Object.fromEntries(
      [
        'aldea',
        'ollas',
        'olla',
        'fortines',
        'arriba',
        'molino',
        'carretas',
        'carreta',
        'lado',
        'salen',
        'llegan',
        'partida',
        'partidas',
        'turno',
        'ayudas',
        'siesta',
        ...FORTS.flatMap(({ id }) => [`tomado-${id}`, `socorro-${id}`]),
      ].map((name) => [name, 0]),
    ),
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
