/**
 * M24 «El paso de las torres» (acto 3, misión 24): Gominolo y Trofollo suben de la
 * costa del este hacia la ciudad por un desfiladero que los Sevix han cerrado con tres
 * líneas de torres. Es la misión del asedio: con espadas no se tira una torre.
 *
 * Uso: node tools/campaign-maps/el-paso-de-las-torres.ts && npm test
 *
 * El mapa es alargado, de este a oeste. Al este, el campamento de los hermanos, en
 * abierto; al oeste, entre dos paredes de roca, el paso (jugador 2, sin IA):
 * - La primera línea: muralla, puerta y tres torres. Detrás, un valle con una cantera
 *   donde tienen presos.
 * - La segunda: cinco torres. Mientras aguante el almacén de piedra de la montaña, las
 *   que caen se vuelven a levantar, de una en una. Al almacén se llega por una senda que
 *   sale del primer valle y acaba en el segundo, detrás de la línea.
 * - La tercera: la fortaleza. Se gana al destruirla.
 *
 * Una caravana con dos catapultas y dos arietes llega de la costa a los cinco minutos, y
 * los OCNO salen a por ella. Las patrullas (jugador 3, sin IA) bajan del paso cada tres
 * minutos, y los Querberos (jugador 4), de vez en cuando, por el norte.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 168;
const H = 92;
const s = new Sketch(W, H, 'r', 24);
const random = seeded(2424);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** El campamento de los hermanos (su centro urbano). */
const CAMP: Point = [144, 44];
/** Las tres líneas: la columna de la muralla y la fila de arriba de su puerta (de dos casillas). */
const LINES = {
  'linea-1': { x: 116, gate: 45 },
  'linea-2': { x: 80, gate: 42 },
  'linea-3': { x: 40, gate: 43 },
} as const;
/** La fortaleza (esquina de arriba a la izquierda). */
const FORT: Point = [20, 41];
/** El almacén de piedra, en lo alto de la senda, y la cantera de los presos. */
const STONE: Point = [70, 13];
const QUARRY: Point = [100, 77];

// --- Terreno --------------------------------------------------------------------

// Todo roca, y dentro se abre el paso: el campo del este, los dos valles y la fortaleza.
/** Dónde acaba la roca al este en cada fila. */
const cliff = (y: number): number => 122 + 2.5 * Math.sin(y / 6) + 1.5 * Math.sin(y / 2.3);
s.paint((x, y) => (x >= cliff(y) ? 'h' : null));
s.band(
  [
    [130, 46],
    [116, 46],
    [98, 47],
    [80, 43],
    [62, 44],
    [40, 44],
    [22, 43],
    [0, 42],
  ],
  [[7.5, 'h']],
);
s.ellipse(98, 47, 13, 14, 'h');
s.ellipse(61, 44, 14, 13, 'h');
s.ellipse(22, 43, 14, 12, 'h');
// La senda: del primer valle al almacén de piedra y de ahí al segundo.
const TRAIL: readonly Point[] = [
  [97, 36],
  [97, 24],
  [92, 15],
  [82, 11],
  [71, 14],
  [63, 20],
  [61, 34],
];
s.band(TRAIL, [[1.7, 't']]);
s.ellipse(STONE[0] + 1, STONE[1] + 1, 7, 5, 't');
// La cantera, al sur del primer valle.
s.band(
  [
    [100, 58],
    [100, 76],
  ],
  [[2, 't']],
);
s.ellipse(QUARRY[0], QUARRY[1], 9, 7, 'c');

// El camino, del campamento a la salida, y el que viene de la costa.
for (const path of [
  [
    [150, 46],
    [116, 46],
    [98, 47],
    [80, 43],
    [62, 44],
    [40, 44],
    [28, 44],
  ],
  [
    [18, 43],
    [0, 42],
  ],
  [
    [W, 80],
    [156, 78],
    [150, 66],
    [146, 50],
  ],
  [
    [150, 0],
    [148, 20],
    [145, 40],
  ],
] as const satisfies readonly (readonly Point[])[]) {
  s.band(path, [[1.1, 't', 'h']]);
}
s.ellipse(CAMP[0] + 1.5, CAMP[1] + 1.5, 9, 7, 't', 'h');
s.ellipse(FORT[0] + 2, FORT[1] + 2, 9, 7, 't', 'h');
/** El barranco del que salen los OCNO, en la roca del sur. */
const GULLY: Point = [124, 80];
s.ellipse(GULLY[0], GULLY[1], 5, 4, 'c', 'rh');
s.ellipse(158, 14, 5, 4, 'r', 'h');
s.ellipse(162, 58, 3, 4, 'r', 'h');
s.ellipse(134, 14, 4, 3, 'r', 'h');

// --- El campamento de los hermanos --------------------------------------------------

s.building(1, 'centro-urbano', ...CAMP);
s.building(1, 'cuartel', CAMP[0] - 8, CAMP[1] - 6);
s.building(1, 'almacen', CAMP[0] + 8, CAMP[1] - 6);
s.building(1, 'granero', CAMP[0] + 7, CAMP[1] + 6);
for (const [x, y] of [
  [CAMP[0] - 2, CAMP[1] - 6],
  [CAMP[0] + 3, CAMP[1] - 7],
  [CAMP[0] - 6, CAMP[1] + 6],
  [CAMP[0] - 2, CAMP[1] + 7],
] as const) {
  s.building(1, 'casa', x, y);
}
s.building(1, 'granja', CAMP[0] + 11, CAMP[1] + 5);
s.building(1, 'granja', CAMP[0] + 11, CAMP[1] + 9);
const GOMINOLO: Point = [136.5, 45.5];
const TROFOLLO: Point = [136.5, 48.5];
s.unit(1, 'gominolo', ...GOMINOLO);
s.unit(1, 'trofollo', ...TROFOLLO);
squad(1, 'soldado', 133.5, 43.5, 8, [0, 1]);
squad(1, 'lancero', 132.5, 44.5, 4, [0, 1]);
squad(1, 'arquero', 135.5, 43.5, 7, [0, 1]);
squad(1, 'jinete', 138.5, 50.5, 4, [1, 0]);
squad(1, 'sanitas', 138.5, 46.5, 2, [0, 1]);
squad(1, 'aldeano', CAMP[0] - 0.5, CAMP[1] + 4.5, 7);
squad(1, 'aldeano', CAMP[0] + 6.5, CAMP[1] - 2.5, 5, [0, 1]);
s.node('mina-oro', CAMP[0] + 13, CAMP[1] - 6, { amount: 3500 });
s.node('mina-oro', CAMP[0] + 4, CAMP[1] - 16, { amount: 3000 });
s.node('mina-oro', 134, 66, { amount: 3000 });
for (const [x, y] of [
  [150, 57],
  [151, 58],
  [152, 57],
  [153, 58],
  [151, 56],
  [153, 56],
] as const) {
  s.node('arbusto-bayas', x, y);
}
for (const [x, y] of [
  [132, 30],
  [134, 31],
  [133, 28],
  [160, 34],
  [162, 35],
] as const) {
  s.unit(0, 'ciervo', x + 0.5, y + 0.5);
}

// --- Las tres líneas ---------------------------------------------------------------------

/** La muralla de una línea: toda la columna del paso, de roca a roca, con su puerta. */
const wall = ({ x, gate }: { x: number; gate: number }, from: number, to: number) => {
  for (let y = from; y <= to; y++) {
    if (!s.free(x, y, 1, 1, 'hta')) continue;
    s.building(2, y === gate || y === gate + 1 ? 'puerta' : 'muralla', x, y);
  }
};
for (const line of Object.values(LINES)) wall(line, 24, 64);
/** Las torres de las dos primeras líneas (la segunda, por el orden en que se levantan). */
const TOWERS = {
  'linea-1': [
    [112, 40],
    [112, 50],
    [109, 45],
  ],
  'linea-2': [
    [76, 38],
    [76, 46],
    [73, 36],
    [73, 48],
    [70, 42],
  ],
  'linea-3': [
    [36, 38],
    [36, 48],
    [30, 36],
    [30, 50],
  ],
} as const satisfies Record<keyof typeof LINES, readonly Point[]>;
for (const towers of Object.values(TOWERS)) {
  for (const [x, y] of towers) s.building(2, 'torre', x, y);
}
squad(2, 'sixseven', 113.5, 43.5, 5, [0, 1]);
squad(2, 'punta-asteroidal', 111.5, 43.5, 2, [0, 5]);
squad(2, 'orbital', 111.5, 44.5, 4, [0, 1]);
squad(2, 'sixseven', 77.5, 40.5, 6, [0, 1]);
squad(2, 'punta-asteroidal', 74.5, 40.5, 4, [0, 1.5]);
squad(2, 'orbital', 75.5, 40.5, 6, [0, 1]);
s.building(2, 'cuartel', 60, 47);
s.building(2, 'casa', 54, 36);
s.building(2, 'casa', 66, 52);
// La fortaleza y los suyos.
s.building(2, 'fortaleza', ...FORT);
s.building(2, 'casa', 18, 34);
s.building(2, 'casa', 22, 49);
squad(2, 'sixseven', 37.5, 41.5, 6, [0, 1]);
squad(2, 'punta-asteroidal', 34.5, 41.5, 4, [0, 1.5]);
squad(2, 'orbital', 33.5, 40.5, 7, [0, 1]);
squad(2, 'antropomorfo', 28.5, 38.5, 2, [0, 9]);

// La cantera y sus guardias; el almacén de piedra y los suyos.
s.building(2, 'casa', QUARRY[0] - 7, QUARRY[1] - 1);
s.node('mina-oro', QUARRY[0] + 5, QUARRY[1] - 1, { amount: 2500 });
squad(2, 'sixseven', QUARRY[0] - 2.5, QUARRY[1] - 3.5, 4);
squad(2, 'orbital', QUARRY[0] - 1.5, QUARRY[1] - 1.5, 3);
s.building(2, 'almacen', ...STONE);
squad(2, 'sixseven', STONE[0] + 4.5, STONE[1] - 0.5, 4, [0, 1]);
squad(2, 'orbital', STONE[0] + 2.5, STONE[1] - 1.5, 3, [0, 1]);

// --- Bosques ----------------------------------------------------------------------

s.forest(156, 26, 8, 5, 0.7);
s.forest(138, 22, 6, 5, 0.65);
s.forest(162, 46, 4, 6, 0.6);
s.forest(138, 80, 7, 7, 0.65);
s.forest(162, 88, 6, 3, 0.6);
s.forest(140, 6, 6, 4, 0.6);
s.forest(160, 68, 5, 4, 0.6);
s.forest(92, 56, 4, 3, 0.5);
s.forest(104, 38, 4, 3, 0.5);
s.forest(52, 50, 4, 4, 0.55);
s.forest(66, 36, 3, 3, 0.45);
for (let k = 0; k < 45; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'h') continue;
  if (Math.hypot(x - CAMP[0], y - CAMP[1]) < 13) continue;
  if (Object.values(LINES).some((l) => Math.abs(x - l.x) < 6)) continue;
  s.node('arbol', x, y, { strict: false });
}

// --- Alturas: el paso sube poco a poco; las paredes, altas --------------------------------

/** Lo alta que está la roca: más cuanto más dentro de la montaña. */
const depth = (x: number, y: number): number => {
  for (let r = 1; r <= 4; r++) {
    for (const [dx, dy] of [
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ] as const) {
      if (s.inside(x + dx, y + dy) && s.at(x + dx, y + dy) !== 'r') return r;
    }
  }
  return 5;
};
const heights = s.heights((x, y) => {
  const i = Math.min(x, W - 1);
  const j = Math.min(y, H - 1);
  const base = x > 118 ? 1 : x > 80 ? 2 : 3;
  const senda = y < 32 && x > 60 && x < 102 ? 2 : 0;
  return s.at(i, j) === 'r' ? base + senda + depth(i, j) : base + senda;
});

// --- Misión -----------------------------------------------------------------------

/** La caravana: cuándo sale de la costa, y cuánto tardan los OCNO en ir a por ella (s). */
const CARAVAN = 300;
const RAID = 8;
/** Las patrullas del paso, y los Querberos. */
const PATROL_FIRST = 210;
const PATROL_EVERY = 180;
const QUERBEROS_FIRST = 660;
const QUERBEROS_EVERY = 360;
/** Cada cuánto vuelven a levantar una torre de la segunda línea (s). */
const REBUILD = 50;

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
  region('campamento', 'El campamento de los hermanos', around([CAMP[0] + 1.5, CAMP[1] + 1.5], 12)),
  region('linea-1', 'La primera línea', [107, 32, 117, 60]),
  region('linea-2', 'La segunda línea', [68, 30, 81, 58]),
  region('linea-3', 'La fortaleza', [8, 31, 41, 56]),
  region('ante-1', 'Delante de la primera puerta', [118, 41, 125, 51]),
  region('valle-1', 'El valle de la cantera', [90, 40, 105, 54]),
  region('valle-2', 'El segundo valle', [50, 38, 66, 46]),
  region('patio', 'El patio de la fortaleza', [26, 41, 31, 47]),
  region('cantera', 'La cantera', around([QUARRY[0], QUARRY[1]], 9, 7)),
  region('piedra', 'El almacén de piedra', around([STONE[0] + 1, STONE[1] + 1], 8, 6)),
  region('costa', 'El camino de la costa', [160, 77, 166, 82]),
  region('curva', 'La curva del camino', around([152, 72], 4)),
  region('barranco', 'El barranco', around(GULLY, 4, 3)),
  region('norte', 'El camino del norte', [146, 1, 153, 6]),
  ...TOWERS['linea-2'].map(([x, y], k) =>
    region(`torre-${k + 1}`, `La torre ${k + 1} de la segunda línea`, [x, y, x + 1, y + 1]),
  ),
];

const objectives = [
  {
    id: 'linea-1',
    text: 'Tira las tres torres de la primera línea',
    type: 'variable',
    name: 'linea-1',
    op: '>=',
    value: 1,
  },
  {
    id: 'linea-2',
    text: 'Tira las cinco torres de la segunda línea',
    type: 'variable',
    name: 'linea-2',
    op: '>=',
    value: 1,
    hidden: true,
  },
  {
    id: 'fortaleza',
    text: 'Destruye la fortaleza que cierra el paso',
    type: 'destroy',
    player: 2,
    kind: 'fortaleza',
    hidden: true,
  },
  {
    id: 'caravana',
    text: 'Que las dos catapultas y los dos arietes de la caravana lleguen al campamento',
    type: 'variable',
    name: 'caravana',
    op: '>=',
    value: 2,
    optional: true,
    hidden: true,
  },
  {
    id: 'cantera',
    text: 'Libera a los presos de la cantera, al sur del primer valle',
    type: 'variable',
    name: 'cantera',
    op: '>=',
    value: 1,
    optional: true,
    hidden: true,
  },
  {
    id: 'piedra',
    text: 'Quema el almacén de piedra, por la senda del norte: sin piedra no levantan torres',
    type: 'destroy',
    player: 2,
    kind: 'almacen',
    optional: true,
    hidden: true,
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'carretera', name: 'La de la caravana', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'preso', name: 'Preso', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'torrero', name: 'Torrero sevix', portrait: { unit: 'orbital', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Antes de la caravana',
    [
      'gominolo',
      'La caravana llega en cinco minutos. Hasta entonces, economía y tropa. Y un taller de asedio, por si hace falta más.',
    ],
    ['trofollo', 'Y del paso bajarán a ver qué hacemos. Yo haría lo mismo.'],
  ),
  dialog(
    'contrasena',
    'La contraseña',
    ['torrero', '¡Alto ahí! ¡Contraseña!'],
    ['trofollo', '…¿Six?'],
    ['torrero', '¡Seven! ¡Adelante, compañ…! ¡Eh! ¡Un momento!'],
    ['gominolo', 'Casi. Vámonos, que desde ahí arriba nos ven la cara.'],
  ),
  dialog(
    'caravana',
    'La caravana',
    [
      'gominolo',
      'La caravana sube ya por el camino de la costa. Va despacio y no sabe defenderse. ¡Los jinetes, a buscarla!',
    ],
    ['trofollo', 'Y los demás. Que esos OCNO se ríen de una catapulta.'],
  ),
  dialog(
    'asalto-caravana',
    'Van a por la caravana',
    ['carretera', '¡OCNOS! ¡Salen del barranco! ¡Que alguien haga algo, que esto no corre!'],
    ['trofollo', '¡Aguanta, que vamos!'],
  ),
  dialog(
    'llega',
    'La caravana, en casa',
    ['carretera', 'Dos catapultas y dos arietes, sin un arañazo. Firmadme aquí.'],
    [
      'gominolo',
      'Las catapultas, detrás, que tiran más lejos que las torres. Los arietes, a la puerta. Y siempre con gente delante.',
    ],
  ),
  dialog(
    'sin-caravana',
    'La caravana, rota',
    ['carretera', '¡Se la han cargado! ¡Una menos! ¡Que alguien pare a esos bichos!'],
    [
      'gominolo',
      'Lo que falte lo haremos en casa: un taller de asedio, madera y oro. Y paciencia.',
    ],
  ),
  dialog(
    'linea-1',
    'La primera línea',
    ['trofollo', 'Una menos, y nos quedamos con la puerta. ¿Cuántas líneas has dicho que eran?'],
    [
      'gominolo',
      'Tres. La siguiente tiene cinco torres. Y al sur de este valle hay una cantera: ahí tienen a los nuestros.',
    ],
  ),
  dialog(
    'cantera',
    'Los de la cantera',
    ['preso', 'Las torres del paso las hicimos nosotros, a la fuerza. Tres años subiendo piedra.'],
    ['trofollo', 'Pues ahora nos ayudáis a bajarla.'],
    [
      'preso',
      'Hay una senda, al norte del valle. Sube al almacén de piedra y acaba detrás de la segunda línea. Mientras tengan piedra, cada torre que tiréis la vuelven a levantar.',
    ],
  ),
  dialog(
    'levantan',
    'Otra vez en pie',
    ['trofollo', '¡Eh! ¡Esa torre ya la habíamos tirado!'],
    [
      'gominolo',
      'La han vuelto a levantar. La piedra les baja de la montaña, por la senda del norte. O les quitamos el almacén, o las tiramos todas de golpe.',
    ],
  ),
  dialog('piedra', 'Sin piedra', [
    'gominolo',
    'El almacén arde. Lo que caiga desde ahora, caído se queda. Y por esta senda se sale detrás de su línea.',
  ]),
  dialog(
    'linea-2',
    'La segunda línea',
    ['trofollo', 'Cinco torres, cinco montones de piedra. Queda bonito el paisaje.'],
    [
      'gominolo',
      'Queda la fortaleza. Tira cuatro flechas a la vez y llega más lejos que las torres. Las catapultas, con mucho cuidado.',
    ],
  ),
  dialog(
    'querberos',
    'Querberos por el norte',
    ['trofollo', '¡Por el norte! ¡Vienen Querberos al campamento!'],
    ['gominolo', 'Tarde o temprano tenían que venir. ¡Atrás, a por ellos!'],
  ),
  dialog(
    'fortaleza',
    'La fortaleza',
    ['torrero', '¡Contraseña!'],
    ['trofollo', 'Catapulta.'],
    ['torrero', '…Esa no era.'],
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

const cinematics = [
  {
    id: 'entrada',
    name: 'El paisaje',
    actors: [
      { ...actor('gominolo', 'gominolo', 'azul', GOMINOLO), fromMap: true },
      { ...actor('trofollo', 'trofollo', 'azul', TROFOLLO), fromMap: true },
    ],
    events: [
      fade(0, 0, 1),
      fade(0.4, 1.8, 0),
      camera(0, 0, [156, 74], 1),
      camera(1, 8, [142, 48], 1),
      line(
        1,
        6.4,
        'narrador',
        'De la costa del este a la ciudad de Gonzard solo hay un camino, y pasa entre dos paredes de roca.',
      ),
      show(8, 'gominolo'),
      show(8, 'trofollo'),
      camera(9, 1.4, [136.5, 47], 2),
      line(9.8, 2.8, 'trofollo', 'Bonito sitio. ¿Cómo se llama?'),
      line(12.8, 2, 'gominolo', 'El paso de las torres.'),
      line(15, 1.6, 'trofollo', '¿Y por qué?'),
      camera(16.8, 3.2, [112, 46], 1),
      line(18.4, 2, 'gominolo', 'Por el paisaje.'),
      camera(21.4, 2.8, [75, 43], 1),
      line(
        21.6,
        5.4,
        'narrador',
        'Son tres líneas. En la primera hay tres torres, y en la segunda, cinco.',
      ),
      camera(27.2, 2.8, [FORT[0] + 4, FORT[1] + 2], 1),
      line(27.6, 4.6, 'narrador', 'Y al final, cerrando la salida, una fortaleza.'),
      camera(32.8, 2, [136.5, 47], 2),
      line(
        34,
        4.8,
        'gominolo',
        'Con espadas no se tira una torre. La flota nos manda catapultas y arietes por el camino de la costa.',
      ),
      line(39, 1.8, 'trofollo', '¿Y mientras?'),
      line(41, 3.6, 'gominolo', 'Mientras, que nadie se acerque a mirar el paisaje.'),
      fade(44.6, 1.2, 1),
    ],
  },
  {
    id: 'final',
    name: 'Humo al oeste',
    actors: [
      actor('gominolo', 'gominolo', 'azul', [10.3, 42.5]),
      actor('trofollo', 'trofollo', 'azul', [12, 41]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.5, 0),
      camera(0, 0, [FORT[0] + 2, FORT[1] + 2], 1),
      { type: 'explosion', at: 0.8, x: FORT[0] + 2, y: FORT[1] + 2, size: 3 },
      line(
        1.4,
        4.6,
        'narrador',
        'La fortaleza cae, y el paso de las torres queda abierto por primera vez en años.',
      ),
      show(5, 'gominolo'),
      show(5, 'trofollo'),
      camera(6.2, 2, [11.5, 41.5], 2),
      line(7, 3, 'trofollo', '¿Y ahora cómo lo llamamos? ¿El paso?'),
      line(10.4, 3.4, 'gominolo', 'Mira allí, al oeste, detrás de la ciudad. Humo.'),
      line(14.2, 1.6, 'trofollo', '¿Los Sevix?'),
      line(16, 3.8, 'gominolo', 'Los Sevix no queman su propia hacienda. Ese es padre.'),
      line(20.2, 3.4, 'trofollo', '¡Lo sabía! ¡Ha empezado sin nosotros!'),
      line(
        24.2,
        6,
        'narrador',
        'Entre un frente y el otro solo queda la ciudad. Y al otro lado, Durotan ya le está pidiendo a alguien un favor.',
      ),
      fade(30.4, 1.4, 1),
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

/** Las patrullas: de qué valle salen según las líneas que quedan, y cuántos son. */
const PATROLS = [
  {
    id: 'patrulla-1',
    name: 'Una patrulla del primer valle',
    from: 'valle-1',
    when: [variable('linea-1', '=', 0)],
    troops: [
      ['sixseven', 4],
      ['orbital', 2],
    ],
  },
  {
    id: 'patrulla-2',
    name: 'Una patrulla del segundo valle',
    from: 'valle-2',
    when: [variable('linea-1', '=', 1), variable('linea-2', '=', 0)],
    troops: [
      ['sixseven', 5],
      ['punta-asteroidal', 2],
      ['orbital', 3],
    ],
  },
  {
    id: 'patrulla-3',
    name: 'Una patrulla de la fortaleza',
    from: 'patio',
    when: [variable('linea-2', '=', 1)],
    troops: [
      ['sixseven', 6],
      ['punta-asteroidal', 2],
      ['orbital', 4],
      ['ocno', 2],
    ],
  },
] as const;

/**
 * Al caer todas las torres de una línea; su objetivo y el siguiente salen a la vez. Lo
 * que quede de su muralla y su puerta pasa a Gonzard: así caben las máquinas por la
 * puerta entera, y las patrullas tienen que volver a romperla.
 */
const fallen = (id: 'linea-1' | 'linea-2', name: string, next: readonly string[]) => ({
  id,
  name,
  event: second,
  conditions: [count(2, 'torre', id, '=', 0)],
  actions: [
    set(id, 1),
    ...['puerta', 'muralla'].map((kind) => ({
      type: 'changeOwner',
      player: 2,
      kind,
      region: id,
      to: 1,
      buildings: true,
    })),
    ...next.map(reveal),
    say(id),
  ],
});

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('objetivos')],
  },
  {
    id: 'contrasena',
    name: 'Alguien se acerca a la primera puerta',
    event: { type: 'enterRegion', region: 'ante-1', player: 1, kind: null },
    conditions: [variable('linea-1', '=', 0)],
    actions: [say('contrasena')],
  },
  {
    id: 'caravana',
    name: 'Sale la caravana',
    event: at(CARAVAN),
    actions: [
      ...spawn(
        1,
        [
          ['catapulta', 2],
          ['ariete', 2],
          ['aldeano', 2],
        ],
        'costa',
      ),
      order(1, 'costa', 'campamento', false),
      set('caravana', 1),
      reveal('caravana'),
      say('caravana'),
    ],
  },
  {
    id: 'asalto-caravana',
    name: 'Los OCNO, a por la caravana',
    event: at(CARAVAN + RAID),
    actions: [
      ...spawn(3, [['ocno', 5]], 'barranco'),
      order(3, 'barranco', 'curva'),
      say('asalto-caravana'),
    ],
  },
  {
    id: 'llega',
    name: 'La caravana llega entera',
    event: second,
    conditions: [
      variable('caravana', '=', 1),
      count(1, 'catapulta', 'campamento', '>=', 2),
      count(1, 'ariete', 'campamento', '>=', 2),
    ],
    actions: [set('caravana', 2), say('llega')],
  },
  // Si cae alguna máquina por el camino, ya no cuenta (aunque luego se hagan más).
  ...['catapulta', 'ariete'].map((kind) => ({
    id: `sin-${kind}`,
    name: `La caravana pierde: ${kind}`,
    event: second,
    conditions: [variable('caravana', '=', 1), count(1, kind, null, '<', 2)],
    actions: [set('caravana', -1), say('sin-caravana')],
  })),
  fallen('linea-1', 'La primera línea, caída', ['linea-2', 'cantera']),
  fallen('linea-2', 'La segunda línea, caída', ['fortaleza']),
  {
    id: 'cantera',
    name: 'Los presos de la cantera, libres',
    event: second,
    conditions: [count(2, null, 'cantera', '=', 0), count(1, null, 'cantera', '>=', 1)],
    actions: [
      { type: 'changeOwner', player: 2, kind: null, region: 'cantera', to: 1, buildings: true },
      ...spawn(
        1,
        [
          ['aldeano', 4],
          ['soldado', 4],
        ],
        'cantera',
      ),
      set('cantera', 1),
      reveal('piedra'),
      say('cantera'),
    ],
  },
  // La primera torre que falta en la segunda línea, de una en una.
  ...TOWERS['linea-2'].map((_, k) => ({
    id: `levanta-${k + 1}`,
    name: `Vuelven a levantar la torre ${k + 1}`,
    event: second,
    once: false,
    conditions: [
      variable('obra', '>=', REBUILD),
      count(2, 'torre', `torre-${k + 1}`, '=', 0),
      count(2, 'almacen', null, '>=', 1),
      variable('linea-2', '=', 0),
    ],
    actions: [
      set('obra', 0),
      add('levantadas', 1),
      { type: 'building', player: 2, kind: 'torre', region: `torre-${k + 1}` },
      message('Los Sevix vuelven a levantar una torre'),
    ],
  })),
  {
    id: 'obra',
    name: 'El reloj de la obra, si falta alguna torre',
    event: second,
    once: false,
    conditions: [
      count(2, 'torre', 'linea-2', '<', TOWERS['linea-2'].length),
      count(2, 'almacen', null, '>=', 1),
      variable('linea-2', '=', 0),
    ],
    actions: [add('obra', 1)],
  },
  {
    id: 'levantan',
    name: 'La primera torre que vuelven a levantar',
    event: { type: 'variable', name: 'levantadas', op: '>=', value: 1 },
    actions: [reveal('piedra'), say('levantan')],
  },
  {
    id: 'piedra',
    name: 'Sin almacén de piedra',
    event: second,
    conditions: [count(2, 'almacen', null, '=', 0)],
    actions: [reveal('piedra'), say('piedra')],
  },
  {
    id: 'reloj',
    name: 'El reloj de las patrullas',
    event: second,
    once: false,
    actions: [add('reloj', 1)],
  },
  ...PATROLS.map(({ id, name, from, when, troops }) => ({
    id,
    name,
    event: second,
    once: false,
    conditions: [variable('reloj', '>=', PATROL_EVERY), ...when],
    actions: [
      set('reloj', 0),
      ...spawn(3, troops, from),
      order(3, from, 'campamento'),
      message('Una patrulla sevix baja del paso hacia el campamento'),
    ],
  })),
  ...[
    {
      id: 'querberos',
      event: at(QUERBEROS_FIRST),
      troops: [
        ['acolito-despertado', 3],
        ['blodpum', 2],
      ] as const,
      after: say('querberos'),
    },
    {
      id: 'mas-querberos',
      event: at(QUERBEROS_EVERY, true),
      troops: [
        ['acolito-despertado', 4],
        ['sangriento', 1],
        ['blodpum', 2],
        ['portaplagas', 1],
      ] as const,
      after: message('Llegan más Querberos por el camino del norte'),
    },
  ].map(({ id, event, troops, after }) => ({
    id,
    name: event.repeat ? 'Más Querberos' : 'Los primeros Querberos',
    event,
    once: !event.repeat,
    conditions: event.repeat ? [variable('minuto', '>=', 14)] : [],
    actions: [...spawn(4, troops, 'norte'), order(4, 'norte', 'campamento'), after],
  })),
  {
    id: 'minuto',
    name: 'Los minutos que lleva',
    event: at(60, true),
    once: false,
    actions: [add('minuto', 1)],
  },
  {
    id: 'fortaleza',
    name: 'Llegan a la fortaleza',
    event: { type: 'enterRegion', region: 'linea-3', player: 1, kind: null },
    conditions: [variable('linea-2', '=', 1)],
    actions: [say('fortaleza')],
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
  resources: id === 1 ? { comida: 500, madera: 800, oro: 500 } : { comida: 0, madera: 0, oro: 0 },
  ai: null,
  age: 'etapa-serrana',
});

writeMap(
  'src/data/campaigns/durotan/el-paso-de-las-torres.json',
  s.map({
    name: 'El paso de las torres',
    description:
      'Acto 3, misión 24. El único camino del este a la ciudad pasa por un desfiladero con tres líneas de torres. Gominolo y Trofollo tienen que esperar a la caravana con las máquinas de asedio, protegerla y abrir el paso línea a línea.',
    heights,
    players: [
      player(1, 'Gonzard', 'azul', 'sergones', 1),
      player(2, 'Los torreros del paso', SEVIX_TEAM, 'sevix', 2),
      player(3, 'Las patrullas del paso', SEVIX_TEAM, 'sevix', 2),
      player(4, 'Los Querberos del norte', 'rojo', 'querberos', 2),
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'gominolo' },
      { type: 'lose', kind: 'trofollo' },
    ],
    variables: {
      'linea-1': 0,
      'linea-2': 0,
      caravana: 0,
      cantera: 0,
      obra: 0,
      levantadas: 0,
      // La primera patrulla no sale a los tres minutos, sino un poco después.
      reloj: PATROL_EVERY - PATROL_FIRST,
      minuto: 0,
    },
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
