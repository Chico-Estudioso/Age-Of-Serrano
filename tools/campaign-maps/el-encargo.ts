/**
 * M25 «El encargo» (acto 3, misión 25): Durotan le pide al Carterista que vaya a buscar a
 * sus hijos. Hay que cruzar el arrabal de Gonzard, de oeste a este, con una escolta y sin
 * aldea, y al llegar lo están esperando.
 *
 * Uso: node tools/campaign-maps/el-encargo.ts && npm test
 *
 * No es una batalla: es un disfraz. El jugador 2 son los Sevix, y el 3, los mismos Sevix
 * cuando no sospechan (del bando de Gonzard: ni atacan ni se les ataca, y sus puertas se
 * abren). Con las capas de la lavandería pasan del 2 al 3; si salta la alarma, vuelven.
 *
 * El mapa es alargado, de oeste a este:
 * - Los campos: el campamento, la lavandería (las capas) y un corral con presos.
 * - El arroyo, con un solo puente y el primer control.
 * - El arrabal, debajo de la muralla de la ciudad: la calle grande con la plaza (Sevix) y
 *   un callejón a cada lado, con los Querberos (jugador 4), que huelen y no se dejan
 *   engañar. En los callejones viven la panadera, el herrero y la abuela.
 * - Una peña con la puerta del este (la contraseña) y un agujero (la abuela).
 * - El campo del este, con otro arroyo y el molino quemado.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 176;
const H = 84;
const s = new Sketch(W, H, 'h', 25);
const random = seeded(2525);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** La fila de la calle grande, que es también la del puente y la de la puerta del este. */
const ROAD = 48;
const START: Point = [10, ROAD];
const LAUNDRY: Point = [28, 68];
const PEN: Point = [22, 22];
/** La columna de la puerta del puente y la de la puerta del este. */
const GATE_1 = 45;
const GATE_2 = 122;
const PLAZA: Rect = [78, 43, 94, 53];
const BAKERY: Point = [63, 28];
const SMITHY: Point = [106, 69];
const GRANNY: Point = [108, 27];
/** El agujero de la peña, junto a la casa de la abuela. */
const HOLE: Rect = [115, 25, 128, 30];
const BRIDGE: Point = [146, 42];
const MILL: Point = [163, 26];

// --- Terreno --------------------------------------------------------------------

// Al norte, la ciudad: roca, y dentro lo que se ve por encima de la muralla.
s.paint((x, y) =>
  y < 4 + 1.5 * Math.sin(x / 7) || (x < 53 && y < 12 + 2 * Math.sin(x / 5)) ? 'r' : null,
);
s.paint((x, y) => (x >= 40 && x <= 53 && y < 18 ? 'r' : null));
s.paint((x, y) => (x >= 54 && x <= 117 && y >= 5 && y <= 16 ? 't' : null));
// Al sur, una pared de roca de lado a lado.
s.paint((x, y) => (y > 79 + 1.5 * Math.sin(x / 6) ? 'r' : null));
// El arroyo del puente, sin más paso que ese.
s.band(
  [
    [47, 15],
    [44, 32],
    [GATE_1, ROAD],
    [47, 64],
    [44, 83],
  ],
  [[2.4, 'p']],
);
// La peña de la puerta del este, de la ciudad a la pared del sur.
s.band(
  [
    [121, 0],
    [122, 26],
    [121, 40],
    [122, 60],
    [121, 83],
  ],
  [[4, 'r']],
);
// El arroyo del este.
s.band(
  [
    [152, 0],
    [149, 22],
    [BRIDGE[0], BRIDGE[1]],
    [150, 62],
    [148, 83],
  ],
  [[2.2, 'p']],
);
// La calle grande, y el camino hasta el molino.
s.band(
  [
    [0, ROAD],
    [GATE_1, ROAD + 0.5],
    [130, ROAD + 0.5],
    [BRIDGE[0], BRIDGE[1]],
    [156, 34],
    [MILL[0], MILL[1] + 4],
  ],
  [[1.6, 't']],
);
s.paint((x, y) => (x >= PLAZA[0] && x <= PLAZA[2] && y >= PLAZA[1] && y <= PLAZA[3] ? 't' : null));
s.paint((x, y) => (Math.abs(x - GATE_1) <= 5 && y >= ROAD - 1 && y <= ROAD + 2 ? 't' : null));
s.paint((x, y) => (Math.abs(x - GATE_2) <= 6 && y >= ROAD - 1 && y <= ROAD + 2 ? 't' : null));
s.paint((x, y) => (Math.abs(x - BRIDGE[0]) <= 5 && Math.abs(y - BRIDGE[1]) <= 1 ? 't' : null));
// Los callejones, y el camino de la lavandería.
s.band(
  [
    [55, ROAD],
    [56, 30],
    [82, 28],
    [110, 28],
    [111, ROAD],
  ],
  [[1.1, 't', 'h']],
);
s.band(
  [
    [56, ROAD],
    [57, 68],
    [84, 70],
    [110, 69],
    [111, ROAD],
  ],
  [[1.1, 't', 'h']],
);
s.band(
  [
    [18, ROAD],
    [24, 60],
    [LAUNDRY[0], LAUNDRY[1]],
    [20, 79],
  ],
  [[1.1, 't', 'h']],
);
s.ellipse(LAUNDRY[0] + 2, LAUNDRY[1] + 1, 6, 4, 't', 'h');
s.ellipse(MILL[0], MILL[1], 7, 5, 'c', 'ht');
s.ellipse(35, 32, 4, 3, 'r', 'h');
s.ellipse(12, 64, 3, 3, 'r', 'h');
s.ellipse(134, 66, 5, 4, 'r', 'h');
s.ellipse(136, 22, 4, 5, 'r', 'h');

// --- Gonzard ---------------------------------------------------------------------

const HERO: Point = [START[0] + 3.5, START[1] + 0.5];
s.unit(1, 'carterista', ...HERO);
squad(1, 'lancero', START[0] + 0.5, START[1] - 1.5, 6, [0, 1]);
squad(1, 'arquero', START[0] - 1.5, START[1] - 1.5, 5, [0, 1]);
squad(1, 'jinete', START[0] + 1.5, START[1] + 5.5, 2, [1, 0]);
squad(1, 'sanitas', START[0] - 2.5, START[1] - 0.5, 2, [0, 1]);

// --- Los campos -------------------------------------------------------------------

s.building(2, 'casa', LAUNDRY[0], LAUNDRY[1] - 3);
s.building(2, 'granero', LAUNDRY[0] + 5, LAUNDRY[1] - 2);
squad(2, 'sixseven', LAUNDRY[0] - 0.5, LAUNDRY[1] + 0.5, 4);
squad(2, 'orbital', LAUNDRY[0] + 0.5, LAUNDRY[1] + 2.5, 2);
// El corral de los Querberos, con cuatro soldados presos.
s.building(4, 'casa', PEN[0] - 4, PEN[1] - 3);
squad(4, 'acolito-despertado', PEN[0] - 1.5, PEN[1] + 0.5, 4);
squad(4, 'blodpum', PEN[0] - 0.5, PEN[1] - 1.5, 2);

// --- El puente ---------------------------------------------------------------------

const gate = (x: number) => {
  for (const [dy, kind] of [
    [-1, 'muralla'],
    [0, 'puerta'],
    [1, 'puerta'],
    [2, 'muralla'],
  ] as const) {
    s.building(2, kind, x, ROAD + dy);
  }
};
gate(GATE_1);
s.building(2, 'torre', 50, ROAD - 4);
s.building(2, 'torre', 50, ROAD + 5);
squad(2, 'sixseven', 50.5, ROAD - 1.5, 4, [0, 1]);
squad(2, 'punta-asteroidal', 51.5, ROAD - 1.5, 4, [0, 1]);
squad(2, 'orbital', 52.5, ROAD - 1.5, 4, [0, 1]);

// --- El arrabal ----------------------------------------------------------------------

// La muralla de la ciudad, y las casas que asoman por detrás.
for (let x = 54; x <= 117; x++) s.building(2, 'muralla', x, 17);
for (const x of [58, 72, 86, 100, 113]) s.building(2, 'torre', x, 14);
s.building(2, 'fortaleza', 84, 7);
for (const [x, y] of [
  [56, 7],
  [61, 9],
  [66, 7],
  [71, 9],
  [77, 7],
  [92, 9],
  [97, 7],
  [103, 9],
  [108, 7],
  [113, 9],
] as const) {
  s.building(2, 'casa', x, y);
}
// Dos filas de casas a cada lado de la calle grande, con callejas para pasar.
for (const y of [36, 40, 55, 58]) {
  for (let x = 60; x <= 106; x += 4) {
    if ((x >= 68 && x < 72) || (x >= 84 && x < 88) || (x >= 100 && x < 104)) continue;
    if (random() < 0.12) continue;
    s.building(2, 'casa', x, y + (random() < 0.35 ? 1 : 0));
  }
}
s.building(2, 'torre', 86, 44);
squad(2, 'sixseven', 82.5, 45.5, 4);
squad(2, 'orbital', 88.5, 50.5, 3, [1, 0]);
squad(2, 'antropomorfo', 90.5, 45.5, 1);
squad(2, 'sixseven', 66.5, ROAD - 0.5, 2, [0, 1]);
squad(2, 'sixseven', 101.5, ROAD - 0.5, 2, [0, 1]);
// Los que viven en los callejones (de Gonzard), y las rondas de Querberos, que no llegan a sus casas.
s.building(1, 'casa', BAKERY[0] - 1, BAKERY[1] - 5);
s.building(1, 'granero', BAKERY[0] + 3, BAKERY[1] - 5);
s.building(1, 'almacen', SMITHY[0] - 1, SMITHY[1] + 4);
s.building(1, 'casa', SMITHY[0] + 4, SMITHY[1] + 4);
s.building(1, 'casa', GRANNY[0], GRANNY[1] - 5);
const NORTH: readonly [Point, Point] = [
  [77, 28],
  [97, 28],
];
const SOUTH: readonly [Point, Point] = [
  [64, 69],
  [94, 69],
];
squad(4, 'acolito-despertado', NORTH[1][0] - 0.5, NORTH[1][1] - 0.5, 3, [0, 1]);
squad(4, 'blodpum', NORTH[1][0] + 1.5, NORTH[1][1] + 0.5, 1);
squad(4, 'acolito-despertado', SOUTH[1][0] - 0.5, SOUTH[1][1] - 0.5, 3, [0, 1]);
squad(4, 'blodpum', SOUTH[1][0] + 1.5, SOUTH[1][1] + 0.5, 2, [0, 1]);

// --- La puerta del este y el campo -------------------------------------------------------

gate(GATE_2);
s.building(2, 'torre', 129, ROAD - 4);
s.building(2, 'torre', 129, ROAD + 5);
squad(2, 'sixseven', 129.5, ROAD - 1.5, 4, [0, 1]);
squad(2, 'punta-asteroidal', 130.5, ROAD - 0.5, 3, [0, 1]);
squad(2, 'orbital', 131.5, ROAD - 0.5, 2, [0, 1]);
// El puesto querbero del segundo puente.
s.building(4, 'casa', 153, 45);
squad(4, 'acolito-despertado', 152.5, 40.5, 4, [0, 1]);
squad(4, 'blodpum', 154.5, 41.5, 2, [0, 1]);
// Lo que queda del molino.
s.building(2, 'casa', MILL[0] + 3, MILL[1] - 4);

// --- Bosques ----------------------------------------------------------------------

s.forest(8, 30, 6, 5, 0.6);
s.forest(34, 24, 4, 4, 0.6);
s.forest(36, 40, 3, 3, 0.5);
s.forest(12, 74, 6, 3, 0.6);
s.forest(37, 74, 3, 4, 0.6);
s.forest(136, 36, 5, 4, 0.6);
s.forest(138, 74, 6, 4, 0.6);
s.forest(138, 10, 7, 4, 0.6);
s.forest(166, 12, 6, 4, 0.65);
s.forest(170, 34, 4, 6, 0.65);
s.forest(162, 56, 8, 6, 0.55);
s.forest(166, 72, 6, 4, 0.6);
for (let k = 0; k < 60; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'h' || (x > 52 && x < 118) || Math.abs(y - ROAD) < 4) continue;
  s.node('arbol', x, y, { strict: false });
}

const heights = s.heights((x, y) => {
  const i = Math.min(x, W - 1);
  const j = Math.min(y, H - 1);
  if (s.at(i, j) === 'p') return 0;
  if (y < 17 && x > 53 && x < 118) return s.at(i, j) === 'r' ? 5 : 3;
  // El agujero de la abuela queda a ras de suelo: tapado, pero se adivina.
  if (x >= HOLE[0] && x <= HOLE[2] && y >= HOLE[1] && y <= HOLE[3] + 1) return 1;
  return s.at(i, j) === 'r' ? 3 : 1;
});

// --- Misión -----------------------------------------------------------------------

/** Lo que tardan en secarse las capas, y cuándo llega el segundo turno a por ellas (s). */
const DRY = 90;
const SHIFT = 30;
/** Lo que se puede estar en la plaza (s, sumando): primero avisan y luego salta la alarma. */
const STARE = 25;
const CAUGHT = 45;
/** Lo que tarda el herrero en acordarse (s). */
const REMEMBER = 60;
/** Lo que se tarda en abrir el agujero de la abuela (s). */
const DIG = 60;
/** Cada cuánto vuelve a salir una ronda de Querberos, y cada cuánto llegan más detrás (s). */
const ROUND = 120;
const CHASE = 60;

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
  region('lavanderia', 'La lavandería', around([LAUNDRY[0] + 2, LAUNDRY[1]], 7, 6)),
  region('segundo-turno', 'Por donde llega el segundo turno', [15, 73, 22, 78]),
  region('corral', 'El corral de los presos', around(PEN, 6, 5)),
  region('control', 'Delante del puente', [31, 44, 38, 53]),
  region('entrada', 'La entrada del arrabal', [54, 43, 59, 54]),
  region('arrabal', 'El puente y la calle grande', [44, 34, 117, 62]),
  region('calle', 'La calle grande', [54, 44, 116, 53]),
  region('plaza', 'La plaza', PLAZA),
  region('ronda-oeste', 'El paseo del oeste', [60, 46, 74, 51]),
  region('ronda-este', 'El paseo del este', [97, 46, 107, 51]),
  region('callejon-norte', 'El callejón del norte', [69, 21, 103, 34]),
  region('callejon-sur', 'El callejón del sur', [59, 63, 100, 77]),
  region('norte-a', 'Ronda del norte, un lado', around(NORTH[0], 3)),
  region('norte-b', 'Ronda del norte, el otro lado', around(NORTH[1], 3)),
  region('sur-a', 'Ronda del sur, un lado', around(SOUTH[0], 3)),
  region('sur-b', 'Ronda del sur, el otro lado', around(SOUTH[1], 3)),
  region('panaderia', 'La casa de la panadera', around([BAKERY[0] + 1, BAKERY[1] - 1], 4, 3)),
  region('herreria', 'La casa del herrero', around([SMITHY[0] + 1, SMITHY[1] + 1], 4, 3)),
  region('abuela', 'La casa de la abuela', around([GRANNY[0] + 1, GRANNY[1] - 1], 4, 3)),
  region('agujero', 'El agujero de la peña', HOLE),
  region('puerta-este', 'Delante de la puerta del este', [107, 45, 113, 52]),
  region('puesto', 'La guardia de la puerta del este', [118, 42, 134, 56]),
  region('detras', 'Detrás de la puerta del este', [124, 47, 128, 50]),
  region('salida', 'El campo del este', [136, 18, 141, 70]),
  region('puente', 'El puente del este', around(BRIDGE, 4, 4)),
  region('molino', 'El molino quemado', around(MILL, 4, 3)),
];

const goal = (id: string, text: string, name: string, extra: Record<string, unknown> = {}) => ({
  id,
  text,
  type: 'variable',
  name,
  op: '>=',
  value: 1,
  ...extra,
});
const objectives = [
  goal('capas', 'Consigue capas moradas: las lavan al sur, junto al arroyo', 'capas'),
  goal('arrabal', 'Cruza el puente y el arrabal, y sal al campo del este', 'paso', {
    hidden: true,
  }),
  {
    id: 'molino',
    text: 'Lleva al Carterista al molino quemado, al noreste',
    type: 'variable',
    name: 'llegada',
    op: '>=',
    value: 1,
    hidden: true,
  },
  goal('corral', 'Libera a los presos del corral, al norte del camino', 'corral', {
    optional: true,
  }),
  goal('sin-alarma', 'Cruza el arrabal sin que salte la alarma', 'limpio', {
    optional: true,
    hidden: true,
  }),
  goal('escolta', 'Llega al molino con al menos diez de los vuestros', 'escolta', {
    optional: true,
    hidden: true,
  }),
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'escolta', name: 'Uno de la escolta', portrait: { unit: 'lancero', team: 'azul' } },
  { id: 'preso', name: 'Preso', portrait: { unit: 'soldado', team: 'azul' } },
  { id: 'panadera', name: 'La panadera', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'herrero', name: 'El herrero', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'abuela', name: 'La abuela', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'sevix', name: 'Sevix', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
  { id: 'voz', name: 'Una voz', portrait: { unit: 'acolito-despertado', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'inicio',
    'El plan',
    [
      'carterista',
      'Por el puente no se pasa con esta pinta. Pero los Sevix del arrabal llevan todos la misma capa, y alguien tendrá que lavarlas.',
    ],
    ['escolta', '¿Vamos a robar la colada?'],
    ['carterista', 'Vamos a tomarla prestada. Al sur, junto al arroyo.'],
  ),
  dialog(
    'control',
    'Sin capa',
    ['sevix', '¡Alto! ¿Dónde está tu capa?'],
    ['carterista', 'En la lavandería.'],
    ['sevix', 'Pues hasta que no la traigas, de aquí no pasas.'],
  ),
  dialog(
    'mojadas',
    'La colada',
    ['escolta', 'Aquí están. Pero están empapadas.'],
    [
      'carterista',
      'Pues al sol. En un minuto están secas. Que nadie se vaya, y que nadie las pise.',
    ],
  ),
  dialog(
    'segundo-turno',
    'El segundo turno',
    ['sevix', '¡Venimos a por las capas del segundo turno! …Tú no eres la lavandera.'],
    ['carterista', 'Es que libra los jueves.'],
  ),
  dialog(
    'capas',
    'Tres normas',
    [
      'carterista',
      'Ya está. Con esto somos ellos, pero con estilo. Tres normas: en la plaza no os paréis a mirar, en la calle grande no se pelea, y los caballos, por los callejones. Un Sevix va en OCNO, no a caballo.',
    ],
    ['escolta', '¿Y los Querberos?'],
    ['carterista', 'Esos huelen. A un Querbero no lo engaña una capa.'],
  ),
  dialog(
    'corral',
    'Los del corral',
    ['preso', '¿Carterista? ¿Tú no me robaste a mí una bota?'],
    ['carterista', 'Y ahora te devuelvo la libertad. Estamos en paz.'],
  ),
  dialog(
    'puente',
    'El puente',
    ['sevix', 'Pasad, pasad. ¿Vosotros no sois un poco altos?'],
    ['carterista', 'Es la capa, que estiliza.'],
  ),
  dialog('arrabal', 'El arrabal', [
    'carterista',
    'La puerta del este está al final de la calle, y piden contraseña. En los callejones vive gente nuestra: la panadera, al norte, y el herrero, al sureste. Alguno la sabrá.',
  ]),
  dialog(
    'panadera',
    'La panadera',
    ['panadera', '¡Carterista! ¡Me debes tres barras de pan!'],
    ['carterista', 'Y te las voy a pagar. ¿Cómo se sale por la puerta del este?'],
    [
      'panadera',
      'Con la contraseña. Yo sé la mitad: es Seven. La otra la sabe el herrero, pero con ese no me hablo. Toma, otra barra. Y llévate a mis ayudantes, que de amasar tienen unos brazos…',
    ],
  ),
  dialog(
    'herrero',
    'El herrero',
    ['herrero', '¿La contraseña? Yo sé la mitad. La otra, la panadera, pero con esa no me hablo.'],
    ['carterista', 'Pues dime la tuya.'],
    ['herrero', 'Dame un minuto, que con los nervios se me va. ¡Y vigilad, que ya vienen a oler!'],
  ),
  dialog(
    'recuerda',
    'La otra mitad',
    ['herrero', '¡Six! Era Six. Ellos dicen Seven y tú dices Six.'],
    ['carterista', '¿No era al revés?'],
    ['herrero', 'La han cambiado. Por seguridad.'],
  ),
  dialog(
    'abuela',
    'La abuela',
    [
      'abuela',
      '¡Ay, pan del día! Mira: en la peña hay un agujero. Lo hizo mi marido para no pagar en la puerta. Está tapado, pero en un minuto lo tenéis abierto. Las palas, detrás de la casa.',
    ],
    ['carterista', 'Señora, me quito la capa.'],
  ),
  dialog(
    'abierto',
    'El agujero',
    ['escolta', '¡Abierto! ¿Seguro que esto llega al otro lado?'],
    ['abuela', 'Mi marido llegó. Volver, no volvió.'],
  ),
  dialog(
    'sin-pan',
    'La abuela, sin pan',
    [
      'abuela',
      'Yo de contraseñas no sé, hijo. Yo tengo un agujero en la peña, para no pasar por la puerta. Pero en ayunas no enseño agujeros: tráeme una barra de la panadera.',
    ],
    ['escolta', '¿Lo dice en serio?'],
    ['carterista', 'Las abuelas siempre lo dicen en serio.'],
  ),
  dialog(
    'mirando',
    'En la plaza',
    ['sevix', '¿Y vosotros qué miráis tanto?'],
    ['carterista', 'La arquitectura. Ya nos íbamos.'],
  ),
  dialog(
    'caballo',
    'Un caballo',
    ['sevix', 'Oye, ¿eso es un caballo?'],
    ['escolta', 'Es un OCNO. Con la cara larga.'],
    ['sevix', '¡ALARMA!'],
  ),
  dialog('alarma', 'La alarma', [
    'carterista',
    'Se acabó el disfraz. Por la puerta ya no salimos hablando: o la abrimos a golpes, o buscamos otro sitio. Al fondo del callejón del norte vive una abuela que se sabe todos los agujeros.',
  ]),
  dialog(
    'media',
    'Sin contraseña',
    ['sevix', '¡Seven!'],
    ['carterista', '…¿Ocho?'],
    ['sevix', '¿Cómo que ocho?'],
    ['escolta', 'Vámonos. Despacio. Sonriendo.'],
  ),
  dialog(
    'contrasena',
    'La contraseña',
    ['sevix', '¡Seven!'],
    ['carterista', '¡Six!'],
    ['sevix', '¡Adelante, compañeros! Qué gusto, uno que se la sabe.'],
  ),
  dialog(
    'salida',
    'Los han descubierto',
    ['escolta', '¡Vienen detrás! ¡Y traen Querberos!'],
    [
      'carterista',
      'Han contado las capas. ¡Al molino quemado, al noreste! Allí se ve luz desde anoche, y dicen que son dos hermanos discutiendo. ¿Quiénes van a ser?',
    ],
  ),
  dialog(
    'cruzar',
    'El segundo puente',
    ['escolta', 'Por este puente solo caben de tres en tres. Aquí los podemos parar.'],
    [
      'carterista',
      'Pues aguantad vosotros, que yo me adelanto. Si llego con tanta gente, los chavales se asustan.',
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
const actor = (id: string, kind: string, team: string, [x, y]: Point) => ({ id, kind, team, x, y });

const hide = (at: number, actor: string) => ({ type: 'hide', at, actor });
const move = (at: number, duration: number, actor: string, [x, y]: Point) => ({
  type: 'move',
  at,
  duration,
  actor,
  x,
  y,
});
const near = (dx: number, dy: number): Point => [MILL[0] + dx, MILL[1] + dy];

const cinematics = [
  {
    id: 'entrada',
    name: 'El encargo',
    actors: [
      { ...actor('carterista', 'carterista', 'azul', HERO), fromMap: true },
      actor('durotan', 'durotan', 'azul', [HERO[0] + 1.5, HERO[1] - 1.5]),
    ],
    events: [
      fade(0, 0, 1),
      // De noche, con el fundido a medias, como en el M22.
      fade(0.4, 1.8, 0.4),
      show(0, 'carterista'),
      show(0, 'durotan'),
      camera(0, 0, [HERO[0] + 0.7, HERO[1] - 0.7], 2),
      line(
        1,
        5.2,
        'narrador',
        'Los campos vuelven a ser de Gonzard, y en el campamento todos duermen. Todos menos Durotan.',
      ),
      line(
        6.6,
        4.4,
        'durotan',
        'Cuanto más nos acercamos, más fuertes son. Y mis hijos están al otro lado.',
      ),
      line(11.4, 2.4, 'carterista', 'Esos dos se apañan. Salen a ti.'),
      line(14.2, 1.8, 'durotan', 'Por eso me preocupo.'),
      line(
        16.4,
        4.4,
        'durotan',
        'Ve a buscarlos. Eres el único que puede cruzar Gonzard sin que lo vean.',
      ),
      line(21.2, 1.8, 'carterista', '¿Y si me ven?'),
      line(23.4, 1.4, 'durotan', 'Corre.'),
      camera(25.2, 3, [50, ROAD], 1),
      line(
        25.6,
        5.4,
        'narrador',
        'Al otro lado del arroyo empieza el arrabal, y en cada puerta hay un control.',
      ),
      camera(31.4, 2.4, [HERO[0] + 0.7, HERO[1] - 0.7], 2),
      line(33.6, 1.8, 'durotan', 'Carterista. Vuelve.'),
      line(35.8, 2.2, 'carterista', 'Yo siempre vuelvo.'),
      fade(38.4, 1.4, 1),
    ],
  },
  {
    id: 'final',
    name: 'Dos hermanos callados',
    actors: [
      actor('carterista', 'carterista', 'azul', near(-3, 4.5)),
      actor('gominolo', 'gominolo', 'azul', near(-0.8, -0.8)),
      actor('trofollo', 'trofollo', 'azul', near(1, -2)),
      actor('falso-1', 'sixseven', SEVIX_TEAM, near(-0.8, -0.8)),
      actor('falso-2', 'acolito-despertado', 'rojo', near(1, -2)),
      actor('acecha-1', 'acolito-despertado', 'rojo', near(-7, 5)),
      actor('acecha-2', 'sixseven', SEVIX_TEAM, near(-4, 9)),
      actor('acecha-3', 'acolito-despertado', 'rojo', near(3, 6)),
      actor('acecha-4', 'sixseven', SEVIX_TEAM, near(-7, 0)),
    ],
    events: [
      fade(0, 0, 1),
      fade(0.2, 2, 0.45),
      camera(0, 0, near(-0.7, 0.5), 2),
      show(0, 'carterista'),
      show(0, 'gominolo'),
      show(0, 'trofollo'),
      line(
        1.2,
        4.8,
        'narrador',
        'Junto al molino quemado hay dos hermanos callados. Eso ya era raro.',
      ),
      move(4, 2.6, 'carterista', near(-2, 1.6)),
      line(
        6.4,
        3.8,
        'carterista',
        '¡Chavales! Vuestro padre está que no duerme. Recoged, que nos vamos.',
      ),
      line(10.8, 1.6, 'carterista', '¿Chavales?'),
      { type: 'explosion', at: 12.8, x: near(-0.8, -0.8)[0], y: near(-0.8, -0.8)[1], size: 1 },
      { type: 'explosion', at: 12.8, x: near(1, -2)[0], y: near(1, -2)[1], size: 1 },
      hide(13, 'gominolo'),
      hide(13, 'trofollo'),
      show(13, 'falso-1'),
      show(13, 'falso-2'),
      line(13.6, 2.2, 'sevix', 'Bonito disfraz.'),
      line(16.2, 2, 'carterista', 'El vuestro también.'),
      show(17.6, 'acecha-1'),
      show(17.6, 'acecha-2'),
      show(17.6, 'acecha-3'),
      show(17.6, 'acecha-4'),
      move(17.8, 2.6, 'acecha-1', near(-4, 2.6)),
      move(17.8, 2.6, 'acecha-2', near(-2.6, 3.8)),
      move(17.8, 2.6, 'acecha-3', near(0, 2.8)),
      move(17.8, 2.6, 'acecha-4', near(-4, 0.4)),
      line(20.6, 2.6, 'carterista', 'Vale. Esta ha sido buena.'),
      line(23.6, 3.2, 'voz', 'Tranquilo. No hemos venido a matarte.'),
      fade(26, 1.8, 1),
      line(
        28.4,
        4.6,
        'narrador',
        'La escolta lo esperó en el puente hasta que se hizo de día. No volvió nadie.',
      ),
      line(
        33.6,
        6.4,
        'narrador',
        'Esa misma mañana, el Carterista llegó al campamento de los hermanos. Solo, sonriendo y sin un rasguño.',
      ),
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

const swap = (from: number, to: number, where: string | null) => ({
  type: 'changeOwner',
  player: from,
  kind: null,
  region: where,
  to,
  buildings: true,
});

/** Todo lo que pasa al saltar la alarma: los Sevix que no sospechaban vuelven a ser enemigos. */
const alarm = (id: string, name: string, event: object, conditions: object[], first: object[]) => ({
  id,
  name,
  event,
  once: false,
  conditions: [variable('disfraz', '=', 1), ...conditions],
  actions: [
    set('disfraz', 0),
    set('alarma', 1),
    ...first,
    say('alarma'),
    message('¡Alarma en el arrabal!'),
    swap(3, 2, null),
  ],
});

/** Una ronda de Querberos: va y viene por su callejón, y al rato de caer sale otra. */
const round = (id: 'norte' | 'sur', troops: readonly (readonly [string, number])[]) => [
  {
    id: `ronda-${id}`,
    name: `La ronda del callejón del ${id}`,
    event: at(30, true),
    once: false,
    actions: [order(4, `${id}-a`, `${id}-b`), order(4, `${id}-b`, `${id}-a`)],
  },
  {
    id: `reloj-${id}`,
    name: `Sin ronda en el callejón del ${id}`,
    event: second,
    once: false,
    conditions: [count(4, null, `callejon-${id}`, '=', 0), variable('paso', '=', 0)],
    actions: [add(`reloj-${id}`, 1)],
  },
  {
    id: `otra-${id}`,
    name: `Otra ronda en el callejón del ${id}`,
    event: second,
    once: false,
    conditions: [variable(`reloj-${id}`, '>=', ROUND), count(1, null, `${id}-b`, '=', 0)],
    actions: [set(`reloj-${id}`, 0), ...spawn(4, troops, `${id}-b`)],
  },
];

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('inicio')],
  },
  {
    id: 'control',
    name: 'Al puente, sin capa',
    event: { type: 'enterRegion', region: 'control', player: 1, kind: null },
    conditions: [variable('capas', '=', 0)],
    actions: [say('control')],
  },
  {
    id: 'mojadas',
    name: 'La lavandería, sin guardia',
    event: second,
    conditions: [
      count(2, null, 'lavanderia', '=', 0),
      count(1, null, 'lavanderia', '>=', 1),
      variable('sol', '=', 0),
    ],
    actions: [set('sol', 1), swap(2, 1, 'lavanderia'), say('mojadas')],
  },
  {
    id: 'secando',
    name: 'Las capas se secan mientras haya alguien',
    event: second,
    once: false,
    conditions: [
      variable('sol', '>=', 1),
      variable('capas', '=', 0),
      count(1, null, 'lavanderia', '>=', 1),
    ],
    actions: [add('sol', 1)],
  },
  {
    id: 'segundo-turno',
    name: 'Llega el segundo turno',
    event: { type: 'variable', name: 'sol', op: '>=', value: SHIFT },
    actions: [
      ...spawn(
        2,
        [
          ['sixseven', 5],
          ['orbital', 2],
        ],
        'segundo-turno',
      ),
      order(2, 'segundo-turno', 'lavanderia'),
      say('segundo-turno'),
    ],
  },
  {
    id: 'capas',
    name: 'Las capas, secas',
    event: { type: 'variable', name: 'sol', op: '>=', value: DRY },
    actions: [
      set('capas', 1),
      set('disfraz', 1),
      swap(2, 3, 'arrabal'),
      reveal('arrabal'),
      reveal('sin-alarma'),
      say('capas'),
    ],
  },
  {
    id: 'corral',
    name: 'Los presos del corral, libres',
    event: second,
    conditions: [count(4, null, 'corral', '=', 0), count(1, null, 'corral', '>=', 1)],
    actions: [
      swap(4, 1, 'corral'),
      ...spawn(1, [['soldado', 4]], 'corral'),
      set('corral', 1),
      say('corral'),
    ],
  },
  {
    id: 'puente',
    name: 'Cruzan el puente con las capas',
    event: { type: 'enterRegion', region: 'control', player: 1, kind: null },
    conditions: [variable('disfraz', '=', 1)],
    once: false,
    actions: [say('puente'), { type: 'enableTrigger', trigger: 'puente', enabled: false }],
  },
  {
    id: 'arrabal',
    name: 'Entran en el arrabal',
    event: { type: 'enterRegion', region: 'entrada', player: 1, kind: null },
    actions: [reveal('arrabal'), say('arrabal')],
  },
  {
    id: 'paseo',
    name: 'Los Sevix pasean por la calle grande',
    event: at(50, true),
    once: false,
    conditions: [variable('disfraz', '=', 1)],
    actions: [
      order(3, 'ronda-oeste', 'ronda-este', false),
      order(3, 'ronda-este', 'ronda-oeste', false),
    ],
  },
  ...round('norte', [
    ['acolito-despertado', 3],
    ['blodpum', 1],
  ]),
  ...round('sur', [
    ['acolito-despertado', 3],
    ['blodpum', 2],
  ]),
  {
    id: 'panadera',
    name: 'La panadera',
    event: { type: 'enterRegion', region: 'panaderia', player: 1, kind: 'carterista' },
    actions: [
      add('mitades', 1),
      set('pan', 1),
      ...spawn(1, [['soldado', 4]], 'panaderia'),
      say('panadera'),
    ],
  },
  {
    id: 'herrero',
    name: 'El herrero',
    event: { type: 'enterRegion', region: 'herreria', player: 1, kind: 'carterista' },
    actions: [
      set('memoria', 1),
      ...spawn(
        4,
        [
          ['acolito-despertado', 4],
          ['blodpum', 2],
        ],
        'sur-a',
      ),
      order(4, 'sur-a', 'herreria'),
      say('herrero'),
    ],
  },
  {
    id: 'memoria',
    name: 'El herrero hace memoria',
    event: second,
    once: false,
    conditions: [
      variable('memoria', '>=', 1),
      variable('memoria', '<=', REMEMBER),
      count(1, 'carterista', 'herreria', '>=', 1),
    ],
    actions: [add('memoria', 1)],
  },
  {
    id: 'recuerda',
    name: 'El herrero se acuerda',
    event: { type: 'variable', name: 'memoria', op: '>', value: REMEMBER },
    actions: [add('mitades', 1), ...spawn(1, [['lancero', 4]], 'herreria'), say('recuerda')],
  },
  {
    id: 'sin-pan',
    name: 'La abuela quiere pan',
    event: { type: 'enterRegion', region: 'abuela', player: 1, kind: 'carterista' },
    conditions: [variable('pan', '=', 0)],
    actions: [say('sin-pan')],
  },
  {
    id: 'abuela',
    name: 'La abuela, con su pan',
    event: second,
    conditions: [variable('pan', '=', 1), count(1, 'carterista', 'abuela', '>=', 1)],
    actions: [
      set('cavar', 1),
      ...spawn(
        4,
        [
          ['acolito-despertado', 4],
          ['blodpum', 2],
        ],
        'norte-a',
      ),
      order(4, 'norte-a', 'abuela'),
      say('abuela'),
    ],
  },
  {
    id: 'cavar',
    name: 'Cavan mientras el Carterista esté allí',
    event: second,
    once: false,
    conditions: [
      variable('cavar', '>=', 1),
      variable('cavar', '<=', DIG),
      count(1, 'carterista', 'abuela', '>=', 1),
    ],
    actions: [add('cavar', 1)],
  },
  {
    id: 'abierto',
    name: 'El agujero, abierto',
    event: { type: 'variable', name: 'cavar', op: '>', value: DIG },
    actions: [
      { type: 'terrain', region: 'agujero', terrain: 't', from: 'r' },
      say('abierto'),
      message('Se ha abierto un paso en la peña, junto a la casa de la abuela'),
    ],
  },
  {
    id: 'mirando',
    name: 'Alguien de los vuestros, en la plaza',
    event: second,
    once: false,
    conditions: [variable('disfraz', '=', 1), count(1, null, 'plaza', '>=', 1)],
    actions: [add('mirando', 1)],
  },
  {
    id: 'aviso',
    name: 'Se fijan en ellos',
    event: { type: 'variable', name: 'mirando', op: '>=', value: STARE },
    actions: [say('mirando')],
  },
  alarm('pillados', 'Demasiado rato en la plaza', second, [variable('mirando', '>=', CAUGHT)], []),
  alarm(
    'caballo',
    'Un caballo en la plaza',
    second,
    [count(1, 'jinete', 'plaza', '>=', 1)],
    [say('caballo')],
  ),
  alarm(
    'pelea',
    'Cae un Querbero con alguien en la calle grande',
    { type: 'unitDies', player: 4, kind: null },
    [count(1, null, 'calle', '>=', 1), count(4, null, 'arrabal', '>=', 1)],
    [],
  ),
  {
    id: 'media',
    name: 'A la puerta sin la contraseña entera',
    event: { type: 'enterRegion', region: 'puerta-este', player: 1, kind: 'carterista' },
    conditions: [variable('disfraz', '=', 1), variable('mitades', '<', 2)],
    actions: [say('media')],
  },
  {
    id: 'contrasena',
    name: 'La contraseña',
    event: second,
    conditions: [
      variable('disfraz', '=', 1),
      variable('mitades', '>=', 2),
      count(1, 'carterista', 'puerta-este', '>=', 1),
    ],
    actions: [swap(2, 3, 'puesto'), say('contrasena')],
  },
  {
    id: 'limpio',
    name: 'Salen sin que salte la alarma',
    event: { type: 'enterRegion', region: 'salida', player: 1, kind: null },
    conditions: [variable('disfraz', '=', 1)],
    actions: [set('limpio', 1)],
  },
  {
    id: 'salida',
    name: 'Salen al campo del este',
    event: { type: 'enterRegion', region: 'salida', player: 1, kind: null },
    actions: [
      set('disfraz', 0),
      set('paso', 1),
      swap(3, 2, null),
      order(2, 'puesto', 'puente'),
      reveal('molino'),
      reveal('escolta'),
      say('salida'),
    ],
  },
  {
    id: 'persecucion',
    name: 'Los persiguen',
    event: second,
    once: false,
    conditions: [variable('paso', '=', 1)],
    actions: [add('detras', 1)],
  },
  {
    id: 'mas-detras',
    name: 'Más Sevix y Querberos detrás',
    event: second,
    once: false,
    conditions: [variable('detras', '>=', CHASE)],
    actions: [
      set('detras', 0),
      ...spawn(2, [['sixseven', 3]], 'detras'),
      ...spawn(
        4,
        [
          ['acolito-despertado', 2],
          ['blodpum', 1],
        ],
        'detras',
      ),
      order(2, 'detras', 'puente'),
      order(4, 'detras', 'puente'),
    ],
  },
  {
    id: 'cruzar',
    name: 'Llegan al segundo puente',
    event: { type: 'enterRegion', region: 'puente', player: 1, kind: null },
    actions: [say('cruzar')],
  },
  {
    id: 'con-escolta',
    name: 'Llegan con la escolta',
    event: { type: 'enterRegion', region: 'molino', player: 1, kind: 'carterista' },
    conditions: [count(1, null, null, '>=', 11)],
    actions: [set('escolta', 1)],
  },
  {
    id: 'llega',
    name: 'El Carterista llega al molino',
    event: { type: 'enterRegion', region: 'molino', player: 1, kind: 'carterista' },
    actions: [set('llegada', 1), set('paso', 1), set('fin', 1)],
  },
  {
    // Aunque se haya cruzado a las bravas, sin las capas.
    id: 'fin',
    name: 'Fin',
    event: second,
    conditions: [variable('fin', '=', 1)],
    actions: [{ type: 'victory' }],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

const player = (id: number, name: string, team: string, race: string, side: number) => ({
  id,
  name,
  team,
  race,
  side,
  resources: { comida: 0, madera: 0, oro: 0 },
  ai: null,
  age: 'etapa-serrana',
});

// El arrabal y la ciudad son de Gonzard, también donde duermen los Querberos.
s.builtBy('sergones', (b) => b.owner === 2 || b.owner === 4);

writeMap(
  'src/data/campaigns/durotan/el-encargo.json',
  s.map({
    name: 'El encargo',
    description:
      'Acto 3, misión 25. Durotan está preocupado por sus hijos y manda al Carterista a buscarlos. Sin aldea y con poca gente, tiene que cruzar el arrabal de Gonzard de punta a punta. Con espadas no se puede; con las capas moradas de los Sevix, a lo mejor.',
    heights,
    players: [
      player(1, 'Gonzard', 'azul', 'sergones', 1),
      player(2, 'Los Sevix del arrabal', SEVIX_TEAM, 'sevix', 2),
      player(3, 'Los Sevix que no sospechan', SEVIX_TEAM, 'sevix', 1),
      player(4, 'Las rondas de Querberos', 'rojo', 'querberos', 2),
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'carterista' }],
    variables: {
      capas: 0,
      sol: 0,
      disfraz: 0,
      alarma: 0,
      mirando: 0,
      mitades: 0,
      memoria: 0,
      pan: 0,
      cavar: 0,
      'reloj-norte': 0,
      'reloj-sur': 0,
      paso: 0,
      limpio: 0,
      detras: 0,
      corral: 0,
      escolta: 0,
      llegada: 0,
      fin: 0,
    },
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
