/**
 * M03 «El Puente del Cachorrillo» (acto 1, misión 1): defensa y huida. Un
 * barranco con un río profundo parte el mapa; el gran puente es lo único que lo
 * cruza. Al norte se juntan los Querberos; al sur, tus aldeas, que se van
 * vaciando hacia la ciudadela, al fondo.
 *
 * Uso: node tools/campaign-maps/el-puente-del-cachorrillo.ts && npm test
 *
 * Tres partes, de unos 17 minutos en total:
 * 1. El puente (12 minutos): una oleada cada 45 s, blodpums cada minuto desde
 *    las 3:20, una gran carga a las 6:30, un ariete con escolta a las 8:00 (y
 *    tras él, la guardia de la ciudadela) y otra carga a las 10:30; cada 2
 *    minutos llegan refuerzos de la ciudadela. Dos canteros pueden levantar una
 *    torre en la boca del puente (secundario), y los aldeanos que llegan a la
 *    ciudadela, recoger para entrenar más.
 * 2. La huida: a las 11:50 llega el giro, LaYahYah y Silvidos del Campanario
 *    levantan las puertas malditas (cinemática) y, en cuanto acaba, el puente
 *    se cae. Los objetivos nuevos salen antes de que se cumplan los 12 minutos:
 *    así no se gana sin la huida.
 * 3. La ciudadela: con Durotan dentro, aguantar 3 minutos el asalto por los
 *    dos lados (cada 30 s, y al minuto un ariete contra las puertas) hasta que
 *    se retiran. Se pierde si cae Durotan o el centro urbano de la ciudadela.
 *
 * Con un bot sencillo (la línea en la boca del puente, los arqueros detrás,
 * Durotan sin adelantarse y los aldeanos dentro de las murallas al final) se
 * gana hacia los 15 minutos de partida, con y sin la torre, pero justo: el
 * asalto rompe las murallas en el último minuto.
 */
import { dialog, distanceToPath, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 96;
const H = 64;
const s = new Sketch(W, H, 'h', 3);

// --- Terreno --------------------------------------------------------------

// El río va de oeste a este por el fondo de un barranco de roca.
const RIVER: Point[] = [
  [-3, 29.5],
  [16, 28],
  [32, 29],
  [48, 29.5],
  [64, 29],
  [80, 30.5],
  [99, 29],
];
const DEEP = 2.6;
const ROCK = 4.6;
s.band(RIVER, [
  [DEEP, 'p'],
  [ROCK, 'r'],
]);

// El puente: cuatro casillas de ancho, de un borde del barranco al otro.
const BRIDGE_X = [46, 49] as const;
const bridgeRows: number[] = [];
for (let y = 0; y < H; y++) {
  if ('pr'.includes(s.at(BRIDGE_X[0], y))) bridgeRows.push(y);
}
for (const y of bridgeRows) for (let x = BRIDGE_X[0]; x <= BRIDGE_X[1]; x++) s.set(x, y, 'b');
const BRIDGE: Rect = [BRIDGE_X[0], bridgeRows[0]!, BRIDGE_X[1], bridgeRows.at(-1)!];

// Caminos: del campamento al puente, del puente a la ciudadela y de las aldeas a la ciudadela.
const road = (points: Point[], width = 0.9) => s.band(points, [[width, 't', 'h']]);
road(
  [
    [48, 11],
    [48, BRIDGE[1]],
  ],
  2,
);
road(
  [
    [48, BRIDGE[3] + 1],
    [48, 50],
  ],
  2,
);
road([
  [14, 43],
  [24, 50],
  [36, 55.5],
]);
road([
  [82, 43],
  [72, 50],
  [60, 55.5],
]);
road([
  [34, 41],
  [41, 44],
  [46, 45],
]);

// --- La ciudadela (jugador 1), al fondo -------------------------------------

const CITADEL: Rect = [36, 49, 60, 62];
s.rect([CITADEL[0] + 1, CITADEL[1] + 1, CITADEL[2] - 1, CITADEL[3] - 1], 't', 'h');
s.wall(1, CITADEL, [
  [46, 49],
  [47, 49],
  [48, 49],
  [49, 49],
  [36, 55],
  [36, 56],
  [60, 55],
  [60, 56],
]);
s.building(1, 'centro-urbano', 47, 55);
s.building(1, 'casa', 38, 51);
s.building(1, 'casa', 38, 58);
s.building(1, 'casa', 57, 51);
s.building(1, 'casa', 57, 58);
s.building(1, 'granero', 42, 59);
s.building(1, 'almacen', 53, 59);

// --- Las aldeas que se evacúan ----------------------------------------------

const village = (houses: Point[], people: Point[]) => {
  for (const [x, y] of houses) s.building(1, 'casa', x, y);
  for (const [x, y] of people) s.unit(1, 'aldeano', x, y);
};
// Al oeste.
village(
  [
    [10, 39],
    [14, 38],
    [18, 40],
    [10, 44],
    [16, 45],
  ],
  [
    [13.5, 41.5],
    [14.5, 42.3],
    [15.4, 41.3],
    [12.6, 42.6],
  ],
);
// Al este.
village(
  [
    [78, 39],
    [82, 38],
    [86, 40],
    [79, 45],
    [85, 45],
  ],
  [
    [81.5, 41.5],
    [82.5, 42.4],
    [83.4, 41.4],
    [80.6, 42.6],
  ],
);
// Junto al puente.
village(
  [
    [31, 38],
    [35, 37],
    [32, 43],
  ],
  [
    [33.5, 40.5],
    [34.5, 41.4],
    [35.4, 40.4],
  ],
);

// --- Tus tropas, en la boca del puente --------------------------------------

const DUROTAN: Point = [48, 38.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'soldado', 45.5, 35.5, 6);
s.row(1, 'lancero', 45.5, 36.5, 6);
s.row(1, 'arquero', 46.5, 39.5, 4);
s.building(1, 'cuartel', 53, 41);
// Dos canteros para la torre de la boca del puente (secundario).
s.unit(1, 'aldeano', 51.5, 39.5);
s.unit(1, 'aldeano', 52.5, 39.5);

// Recursos cerca de la ciudadela, por si hay que entrenar más.
s.node('mina-oro', 31, 52);
s.node('mina-oro', 63, 51);
for (const [x, y] of [
  [32, 60],
  [33, 61],
  [31, 61],
  [62, 60],
  [63, 61],
  [64, 60],
] as Point[]) {
  s.node('arbusto-bayas', x, y);
}

// --- Los Querberos (jugador 2), al norte ------------------------------------

const CAMP: Rect = [38, 1, 58, 11];
s.rect([CAMP[0] + 1, CAMP[1], CAMP[2] - 1, CAMP[3]], 't', 'h');
s.building(2, 'cuartel', 41, 3);
s.building(2, 'casa', 52, 2);
s.building(2, 'casa', 55, 6);
s.building(2, 'casa', 39, 8);
s.row(2, 'acolito-despertado', 44.5, 7.5, 4);
s.unit(2, 'sangriento', 51.5, 9.5);
s.unit(2, 'sangriento', 52.5, 9.5);

// --- Bosques ----------------------------------------------------------------

const keep: Rect[] = [
  [CITADEL[0] - 1, CITADEL[1] - 1, CITADEL[2] + 1, CITADEL[3] + 1],
  [CAMP[0] - 1, CAMP[1], CAMP[2] + 1, CAMP[3] + 2],
  [6, 35, 22, 49], // aldea del oeste
  [74, 35, 90, 49], // aldea del este
  [28, 34, 39, 46], // aldea junto al puente
  [42, 12, 54, 24], // donde van las puertas
  [42, 33, 56, 48], // la boca del puente y el camino
  [28, 50, 35, 63], // oro y bayas del oeste
  [61, 49, 67, 63], // oro y bayas del este
];
s.forest(12, 10, 10, 7, 0.75, { keep });
s.forest(84, 12, 10, 7, 0.75, { keep });
s.forest(28, 17, 6, 4, 0.6, { keep });
s.forest(68, 18, 6, 4, 0.6, { keep });
s.forest(8, 57, 7, 5, 0.75, { keep });
s.forest(88, 57, 7, 5, 0.75, { keep });
s.forest(24, 58, 4, 3, 0.6, { keep });
s.forest(72, 58, 4, 3, 0.6, { keep });

// --- Relieve: llano a los dos lados y el barranco que baja hasta el río -----

const heights = s.heights((x, y) => {
  const ravine = Math.max(0, Math.min(2, distanceToPath(x, y, RIVER) - DEEP));
  const west = 2 - Math.hypot(x - 4, y - 50) / 5;
  const east = 2 - Math.hypot(x - 92, y - 48) / 5;
  return Math.min(ravine, 2) + Math.max(0, west, east);
});

// --- Misión ---------------------------------------------------------------

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});

const regions = [
  region('puente', 'Puente', BRIDGE),
  region('cabeza-de-puente', 'Boca del puente', [42, BRIDGE[3] + 1, 54, 41]),
  region('camino', 'Camino de la ciudadela', [43, 42, 53, 48]),
  region('ciudadela', 'La ciudadela', [
    CITADEL[0] + 1,
    CITADEL[1] + 1,
    CITADEL[2] - 1,
    CITADEL[3] - 1,
  ]),
  region('aldea-oeste', 'Aldea del oeste', [6, 36, 21, 48]),
  region('aldea-este', 'Aldea del este', [75, 36, 90, 48]),
  region('aldea-cerca', 'Aldea del puente', [29, 36, 39, 46]),
  region('refuerzos', 'Llegan los Querberos', [45, 12, 50, 16]),
  region('puertas', 'Sitio de las puertas malditas', [43, 17, 52, 23]),
  region('barranco-oeste', 'Suben por el oeste', [22, BRIDGE[3] + 1, 28, 38]),
  region('barranco-este', 'Suben por el este', [67, BRIDGE[3] + 1, 73, 38]),
];

/** El asalto a la ciudadela se cuenta en pasos de 10 s con Durotan dentro: 18 son 3 minutos. */
const ASSAULT_STEP = 10;
const ASSAULT_STEPS = 18;

const objectives = [
  {
    id: 'aguantar',
    text: 'Aguanta en el puente mientras la gente va a la ciudadela',
    type: 'survive',
    minutes: 12,
  },
  {
    id: 'torre',
    text: 'Levanta una torre de vigilancia en la boca del puente',
    type: 'build',
    kind: 'torre',
    optional: true,
  },
  {
    id: 'huida',
    text: 'Lleva a Durotan a la ciudadela antes de que os rodeen',
    type: 'reach',
    region: 'ciudadela',
    kind: 'durotan',
    hidden: true,
  },
  {
    id: 'ciudadela',
    text: 'Con Durotan en la ciudadela, aguanta el asalto 3 minutos',
    type: 'variable',
    name: 'asedio',
    op: '>=',
    value: ASSAULT_STEPS,
    hidden: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'vecina', name: 'Vecina', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'layahyah', name: 'LaYahYah', portrait: { unit: 'layahyah', team: 'rojo' } },
  {
    id: 'silvidos',
    name: 'Silvidos del Campanario',
    portrait: { unit: 'silvidos-del-campanario', team: 'rojo' },
  },
  { id: 'senor-feudal', name: 'Señor feudal', portrait: { unit: 'lancero', team: 'amarillo' } },
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'El puente',
    [
      'durotan',
      'Mi padre ha mandado a la gente a la ciudadela. Hasta que lleguen todos, este puente no lo cruza nadie.',
    ],
    ['durotan', 'Soldados y lanceros, en la boca del puente. Arqueros, detrás de ellos.'],
    ['durotan', 'Si caen soldados, el cuartel entrena más. Y si caigo yo, se acabó.'],
  ),
  dialog('evacua-cerca', 'Los del puente', [
    'vecina',
    '¡Vamos, vamos! ¡Los del puente, todos a la ciudadela!',
  ]),
  dialog('evacua-oeste', 'Los del oeste', [
    'vecina',
    '¡Ya salimos los del oeste! ¡Aguantad un poco más!',
  ]),
  dialog('evacua-este', 'Los del este', [
    'vecina',
    '¡Los últimos, los del este! ¡Ya casi estamos!',
  ]),
  dialog(
    'blodpums',
    'Blodpums',
    ['durotan', '¡Cuidado, traen blodpums! Escupen desde lejos, y van a por mí.'],
    ['durotan', 'Que los soldados crucen a por ellos. Yo me quedo detrás de la línea.'],
  ),
  dialog(
    'ayuda',
    'Refuerzos',
    ['vecina', '¡Señor Durotan! Su padre manda soldados desde la ciudadela.'],
    ['durotan', 'Bien. Que vengan a la boca del puente: nadie se adelanta, que nos rodean.'],
  ),
  dialog('carga', 'La carga', ['durotan', '¡Ahí viene todo su ejército! ¡Aguantad!']),
  dialog(
    'torre',
    'La torre',
    [
      'durotan',
      'Canteros: una torre aquí, en la boca del puente. Desde arriba se les tira antes de que crucen.',
    ],
    [
      'vecina',
      'Y los que lleguemos a la ciudadela recogeremos oro y bayas, para que el cuartel entrene más.',
    ],
  ),
  dialog(
    'ariete',
    'El ariete',
    ['durotan', '¡Traen un ariete! Va a por la torre y el cuartel.'],
    ['durotan', 'Las flechas no le hacen nada: ¡soldados, a por él!'],
  ),
  dialog(
    'guardia',
    'La guardia',
    ['vecina', '¡Su padre le manda a la guardia de la ciudadela, señor Durotan!'],
    ['durotan', 'Justo a tiempo. ¡Con ellos, a por el ariete!'],
  ),
  dialog('ultima-carga', 'Otra carga', [
    'durotan',
    '¡Otra carga, más grande que la de antes! ¡Que no pase nadie!',
  ]),
  dialog(
    'asedio',
    'La ciudadela',
    ['vecina', '¡Ya está dentro todo el mundo! ¡Cerrad las puertas!'],
    ['durotan', 'Suben por los dos lados. Todos a las puertas, y que no caiga el centro urbano.'],
  ),
  dialog('ariete-puerta', 'Contra la puerta', [
    'durotan',
    '¡Un ariete contra la puerta! ¡Salid a por él antes de que la rompa!',
  ]),
  dialog('un-minuto', 'Un minuto', ['vecina', '¡Se cansan! Un poco más y se van.']),
  dialog('retirada', 'Se retiran', ['durotan', '¡Se retiran! Vuelven a sus puertas malditas.']),
  dialog(
    'huida',
    'El puente ha caído',
    ['durotan', '¡El puente! ¡Se ha venido abajo!'],
    ['durotan', 'Por aquí ya no pasan... pero están subiendo por el barranco, por los dos lados.'],
    ['durotan', '¡A la ciudadela, rápido, antes de que nos rodeen!'],
  ),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const cinematics = [
  {
    id: 'entrada',
    name: 'Durotan',
    actors: [
      {
        id: 'durotan',
        kind: 'durotan',
        team: 'azul',
        x: DUROTAN[0],
        y: DUROTAN[1],
        fromMap: true,
      },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 48, y: 6, zoom: 1 },
      line(
        1,
        5.2,
        'narrador',
        'Pasaron los años. Los Querberos ya no mandan espías: se juntan al norte, al otro lado del Puente del Cachorrillo.',
      ),
      { type: 'camera', at: 5, duration: 6, x: 48, y: 29, zoom: 1 },
      line(
        6.6,
        4.8,
        'narrador',
        'El puente es la única entrada a Gonzard por tierra. Si cae en sus manos, caen las aldeas.',
      ),
      { type: 'camera', at: 11.6, duration: 5, x: 48, y: 55, zoom: 1 },
      line(
        11.8,
        5,
        'narrador',
        'El señor feudal ha mandado a la gente a la ciudadela, y a su hijo, a guardar el puente.',
      ),
      { type: 'camera', at: 17, duration: 4, x: DUROTAN[0], y: DUROTAN[1], zoom: 2 },
      { type: 'show', at: 17.4, actor: 'durotan' },
      line(17.2, 4.4, 'narrador', 'Durotan ya no es un niño. Y su calva brilla más que nunca.'),
      line(
        21.8,
        4.4,
        'durotan',
        'Mientras quede un vecino fuera de la ciudadela, aquí no pasa nadie.',
      ),
      { type: 'fade', at: 26.4, duration: 1, to: 1 },
      { type: 'fade', at: 27.4, duration: 1, to: 0 },
    ],
  },
  {
    id: 'giro',
    name: 'Las puertas malditas',
    actors: [
      { id: 'layahyah', kind: 'layahyah', team: 'rojo', x: 44.5, y: 12.5 },
      { id: 'silvidos', kind: 'silvidos-del-campanario', team: 'rojo', x: 51.5, y: 12.5 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 2, x: 48, y: 17, zoom: 2 },
      { type: 'show', at: 0.4, actor: 'layahyah' },
      { type: 'show', at: 0.4, actor: 'silvidos' },
      { type: 'move', at: 0.6, duration: 3, actor: 'layahyah', x: 44.5, y: 16.5 },
      { type: 'move', at: 0.6, duration: 3, actor: 'silvidos', x: 51.5, y: 16.5 },
      line(1.6, 4, 'layahyah', '¿Lo oyes, Silvidos? Es el puente, que tiembla de miedo.'),
      line(
        5.8,
        4.4,
        'silvidos',
        'Las campanas del infierno ya han sonado, señora. Las puertas están en pie.',
      ),
      line(
        10.4,
        5,
        'narrador',
        'Con los cultos del infierno, LaYahYah y Silvidos del Campanario levantaron las puertas malditas.',
      ),
      line(
        15.6,
        4.6,
        'layahyah',
        'Desde hoy, a Gonzard se podrá entrar. Salir, ya no. No hace falta ni luchar.',
      ),
      { type: 'camera', at: 20.4, duration: 2.5, x: 48, y: 29, zoom: 1 },
      line(20.4, 3, 'layahyah', 'Silvidos: el puente.'),
      { type: 'move', at: 21, duration: 5, actor: 'layahyah', x: 44.5, y: 4.5 },
      { type: 'move', at: 21, duration: 5, actor: 'silvidos', x: 51.5, y: 4.5 },
      { type: 'sound', at: 23.6, sound: 'derrumbe' },
      { type: 'hide', at: 26, actor: 'layahyah' },
      { type: 'hide', at: 26, actor: 'silvidos' },
    ],
  },
  {
    id: 'final',
    name: 'El señor feudal reparte las misiones',
    actors: [
      { id: 'senor', kind: 'lancero', team: 'amarillo', x: 48.5, y: 53.5 },
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 46.5, y: 51.5 },
      { id: 'carterista', kind: 'carterista', team: 'azul', x: 54.5, y: 52.5 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 0, x: 48, y: 53, zoom: 2 },
      { type: 'show', at: 0, actor: 'senor' },
      { type: 'show', at: 0, actor: 'durotan' },
      line(
        0.6,
        4.8,
        'senor-feudal',
        'Las puertas malditas cierran el norte. Por ahí entrarán todos los Querberos que quieran.',
      ),
      line(5.6, 3.8, 'durotan', 'Y nosotros no podremos salir. Nos ahogarán poco a poco.'),
      line(
        9.6,
        4.8,
        'senor-feudal',
        'No si les quitamos el oro. Los Querberos viven del oro de las minas de Surtur.',
      ),
      { type: 'show', at: 13.8, actor: 'carterista' },
      { type: 'move', at: 13.8, duration: 2, actor: 'carterista', x: 50.5, y: 51.5 },
      line(
        14.6,
        4.4,
        'carterista',
        '¿Y el Gran Yacimiento del 4? Dicen que allí hay cosas que nadie ha visto.',
      ),
      line(19.2, 3.6, 'senor-feudal', 'Por eso irás tú, Carterista: al este, al Yacimiento.'),
      line(
        23,
        4.6,
        'senor-feudal',
        'Y tú, Durotan, al oeste, a Surtur. Por tierra no se llega: irás en barco.',
      ),
      line(27.8, 3.4, 'durotan', 'Pues a Surtur. Que se vayan preparando.'),
      { type: 'fade', at: 31.6, duration: 1.5, to: 1 },
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (kind: string, count: number, where: string) => ({
  type: 'spawn',
  player: 2,
  kind,
  count,
  region: where,
});
const attack = (from: string, to: string) => ({
  type: 'order',
  player: 2,
  kind: null,
  from,
  to,
  attack: true,
});
const evacuate = (from: string) => ({
  type: 'order',
  player: 1,
  kind: 'aldeano',
  from,
  to: 'ciudadela',
  attack: false,
});

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }],
  },
  {
    id: 'objetivos',
    name: 'Qué hay que hacer',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  {
    id: 'torre',
    name: 'La torre',
    event: at(14),
    actions: [{ type: 'dialog', dialog: 'torre' }],
  },
  // La gente va saliendo hacia la ciudadela.
  {
    id: 'evacua-cerca',
    name: 'Salen los del puente',
    event: at(20),
    actions: [evacuate('aldea-cerca'), { type: 'dialog', dialog: 'evacua-cerca' }],
  },
  {
    id: 'evacua-oeste',
    name: 'Salen los del oeste',
    event: at(140),
    actions: [evacuate('aldea-oeste'), { type: 'dialog', dialog: 'evacua-oeste' }],
  },
  {
    id: 'evacua-este',
    name: 'Salen los del este',
    event: at(260),
    actions: [evacuate('aldea-este'), { type: 'dialog', dialog: 'evacua-este' }],
  },
  // Cada dos minutos, la ciudadela manda tropas a la boca del puente.
  {
    id: 'ayuda',
    name: 'Refuerzos de la ciudadela',
    once: false,
    event: at(120, true),
    actions: [
      { type: 'spawn', player: 1, kind: 'soldado', count: 2, region: 'camino' },
      { type: 'spawn', player: 1, kind: 'arquero', count: 1, region: 'camino' },
      {
        type: 'order',
        player: 1,
        kind: null,
        from: 'camino',
        to: 'cabeza-de-puente',
        attack: true,
      },
    ],
  },
  {
    id: 'ayuda-aviso',
    name: 'Avisa de los refuerzos',
    event: at(121),
    actions: [{ type: 'dialog', dialog: 'ayuda' }],
  },
  // Las oleadas cruzan el puente.
  {
    id: 'oleada',
    name: 'Oleada',
    once: false,
    event: at(45, true),
    actions: [
      spawn('acolito-despertado', 3, 'refuerzos'),
      spawn('sangriento', 1, 'refuerzos'),
      attack('refuerzos', 'cabeza-de-puente'),
    ],
  },
  // Desde las 3:20, cada minuto, blodpums (entre dos oleadas, no a la vez).
  {
    id: 'endurecer',
    name: 'Llegan los blodpums',
    event: at(200),
    actions: [
      { type: 'enableTrigger', trigger: 'oleada-dura', enabled: true },
      { type: 'dialog', dialog: 'blodpums' },
    ],
  },
  {
    id: 'oleada-dura',
    name: 'Oleada con blodpums',
    enabled: false,
    once: false,
    event: at(60, true),
    actions: [
      spawn('blodpum', 2, 'refuerzos'),
      spawn('sangriento', 1, 'refuerzos'),
      attack('refuerzos', 'cabeza-de-puente'),
    ],
  },
  {
    id: 'carga',
    name: 'La gran carga',
    event: at(390),
    actions: [
      spawn('acolito-despertado', 4, 'refuerzos'),
      spawn('sangriento', 2, 'refuerzos'),
      spawn('blodpum', 1, 'refuerzos'),
      spawn('portaplagas', 1, 'refuerzos'),
      attack('refuerzos', 'cabeza-de-puente'),
      { type: 'dialog', dialog: 'carga' },
    ],
  },
  // A las 8:00, un ariete con escolta contra la torre y el cuartel; el padre manda a su guardia.
  {
    id: 'ariete',
    name: 'El ariete',
    event: at(480),
    actions: [
      spawn('ariete', 1, 'refuerzos'),
      spawn('acolito-despertado', 2, 'refuerzos'),
      attack('refuerzos', 'cabeza-de-puente'),
      { type: 'dialog', dialog: 'ariete' },
    ],
  },
  {
    id: 'guardia',
    name: 'La guardia de la ciudadela',
    event: at(490),
    actions: [
      { type: 'spawn', player: 1, kind: 'soldado', count: 3, region: 'camino' },
      { type: 'spawn', player: 1, kind: 'lancero', count: 2, region: 'camino' },
      { type: 'spawn', player: 1, kind: 'arquero', count: 2, region: 'camino' },
      {
        type: 'order',
        player: 1,
        kind: null,
        from: 'camino',
        to: 'cabeza-de-puente',
        attack: true,
      },
      { type: 'dialog', dialog: 'guardia' },
    ],
  },
  {
    id: 'ultima-carga',
    name: 'Otra carga',
    event: at(630),
    actions: [
      spawn('acolito-despertado', 5, 'refuerzos'),
      spawn('sangriento', 2, 'refuerzos'),
      spawn('blodpum', 1, 'refuerzos'),
      spawn('portaplagas', 1, 'refuerzos'),
      attack('refuerzos', 'cabeza-de-puente'),
      { type: 'dialog', dialog: 'ultima-carga' },
    ],
  },
  // El giro: las puertas malditas y, en cuanto acaba la cinemática, el puente cae.
  {
    id: 'giro',
    name: 'Las puertas malditas',
    event: at(710),
    actions: [
      { type: 'enableTrigger', trigger: 'oleada', enabled: false },
      { type: 'enableTrigger', trigger: 'oleada-dura', enabled: false },
      { type: 'enableTrigger', trigger: 'ayuda', enabled: false },
      { type: 'building', player: 2, kind: 'puertas-malditas', region: 'puertas' },
      { type: 'cinematic', cinematic: 'giro' },
    ],
  },
  {
    id: 'cae-el-puente',
    name: 'Cae el puente',
    event: at(711),
    actions: [
      { type: 'terrain', region: 'puente', terrain: 'p', from: 'b' },
      { type: 'showObjective', objective: 'huida' },
      { type: 'showObjective', objective: 'ciudadela' },
      { type: 'dialog', dialog: 'huida' },
      { type: 'enableTrigger', trigger: 'cerco', enabled: true },
      { type: 'enableTrigger', trigger: 'reloj', enabled: true },
    ],
  },
  {
    id: 'cerco',
    name: 'Suben por el barranco',
    enabled: false,
    once: false,
    event: at(15, true),
    actions: [
      spawn('acolito-despertado', 3, 'barranco-oeste'),
      spawn('acolito-despertado', 3, 'barranco-este'),
      spawn('sangriento', 1, 'barranco-este'),
      attack('barranco-oeste', 'camino'),
      attack('barranco-este', 'camino'),
    ],
  },
  // La ciudadela: el asalto se cuenta mientras Durotan está dentro.
  {
    id: 'reloj',
    name: 'El asalto dura',
    enabled: false,
    once: false,
    event: at(ASSAULT_STEP, true),
    conditions: [
      { type: 'count', player: 1, kind: 'durotan', region: 'ciudadela', op: '>=', value: 1 },
    ],
    actions: [{ type: 'setVariable', name: 'asedio', op: 'add', value: 1 }],
  },
  {
    id: 'asedio',
    name: 'Empieza el asalto',
    event: { type: 'variable', name: 'asedio', op: '>=', value: 1 },
    actions: [
      { type: 'enableTrigger', trigger: 'cerco', enabled: false },
      { type: 'enableTrigger', trigger: 'asalto', enabled: true },
      { type: 'dialog', dialog: 'asedio' },
    ],
  },
  {
    id: 'asalto',
    name: 'Asaltan la ciudadela',
    enabled: false,
    once: false,
    event: at(30, true),
    actions: [
      spawn('acolito-despertado', 3, 'barranco-oeste'),
      spawn('blodpum', 1, 'barranco-oeste'),
      spawn('acolito-despertado', 3, 'barranco-este'),
      spawn('sangriento', 1, 'barranco-este'),
      attack('barranco-oeste', 'ciudadela'),
      attack('barranco-este', 'ciudadela'),
    ],
  },
  {
    id: 'ariete-puerta',
    name: 'Un ariete contra la puerta',
    event: { type: 'variable', name: 'asedio', op: '>=', value: 6 },
    actions: [
      spawn('ariete', 1, 'barranco-oeste'),
      spawn('sangriento', 2, 'barranco-oeste'),
      attack('barranco-oeste', 'ciudadela'),
      { type: 'dialog', dialog: 'ariete-puerta' },
    ],
  },
  {
    id: 'un-minuto',
    name: 'Queda un minuto',
    event: { type: 'variable', name: 'asedio', op: '>=', value: ASSAULT_STEPS - 6 },
    actions: [{ type: 'dialog', dialog: 'un-minuto' }],
  },
  {
    id: 'retirada',
    name: 'Se retiran',
    event: { type: 'variable', name: 'asedio', op: '>=', value: ASSAULT_STEPS },
    actions: [
      { type: 'enableTrigger', trigger: 'asalto', enabled: false },
      { type: 'dialog', dialog: 'retirada' },
    ],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/el-puente-del-cachorrillo.json',
  s.map({
    name: 'El Puente del Cachorrillo',
    description:
      'Acto 1, misión 1. Los Querberos se juntan al norte del Puente del Cachorrillo, la única entrada a Gonzard por tierra. Durotan tiene que aguantar en el puente mientras la gente de las aldeas llega a la ciudadela, y después defenderla.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        ai: null,
        age: 'nueva-era',
        resources: { comida: 300, madera: 300, oro: 200 },
      },
      {
        id: 2,
        name: 'Querberos',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        ai: null,
        age: null,
      },
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'durotan' },
      { type: 'lose', kind: 'centro-urbano' },
    ],
    variables: { asedio: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
