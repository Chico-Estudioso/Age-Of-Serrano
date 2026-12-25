/**
 * M22 «La costa del este» (acto 3, misión 22): el otro frente de la reconquista. La
 * misma noche del M21, Gominolo y Trofollo desembarcan por el este con los faroles
 * apagados.
 *
 * Uso: node tools/campaign-maps/la-costa-del-este.ts && npm test
 *
 * Una costa de 136 x 112, con el mar al este y al sur. Los Sevix la vigilan desde tres
 * fortines (la guarnición, jugador 3, sin IA): el de la playa, el de la loma y el del
 * cabo. Cada uno es un corro de peñas con dos entradas, la del este y la del oeste. En
 * cada uno espera un mensajero (un sixseven del jugador 4) que, si ven a la tropa, sale
 * corriendo por el camino del oeste, cruza el río por su vado y avisa al campamento
 * (jugador 2, sin IA). A pie no se le alcanza, pero a caballo, sí. Si llega, mandan una
 * columna al fortín atacado, y las oleadas del alba son más grandes.
 *
 * Tomados los tres, amanece: hay que aguantar en la loma ocho minutos, hasta que vuelva
 * la flota, con lo que se haya ganado de noche (los edificios de los fortines y la gente
 * que tenían presa). Habitación, que manda el campamento, viene a recuperarla. Con la
 * gente de la flota se cruza el río y se acaba con el campamento. De secundario, que no
 * llegue ningún mensajero y liberar a los presos de la cantera.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 136;
const H = 112;
const s = new Sketch(W, H, 'h', 22);
const random = seeded(2222);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** Dónde desembarcan (el centro de la playa). */
const LANDING: Point = [101, 95];
/** Los tres fortines: su centro y los radios del corro de peñas por dentro. */
const BEACH_FORT = { at: [78, 88] as Point, r: [8, 6] as Point };
const HILL_FORT = { at: [66, 54] as Point, r: [10, 8] as Point };
const CAPE_FORT = { at: [98, 20] as Point, r: [8, 7] as Point };
/** El campamento, al otro lado del río. */
const CAMP = { at: [19, 40] as Point, r: [11, 10] as Point };
/** La cantera de los presos. */
const QUARRY = { at: [58, 98] as Point, r: [5, 4] as Point };
/** Los tres vados del río, de norte a sur. */
const NORTH_FORD: Point = [46, 26];
const HILL_FORD: Point = [45, 51];
const SOUTH_FORD: Point = [47, 76];

// --- Terreno --------------------------------------------------------------------

/** Dónde acaba la tierra en cada fila (el mar está al este) y en cada columna (al sur). */
const shore = (y: number): number =>
  107 + 3 * Math.sin(y / 8) + (y < 36 ? 8 * Math.sin((y / 36) * Math.PI) : 0);
const southShore = (x: number): number => 105 + 1.5 * Math.sin(x / 9);

s.paint((x, y) => {
  const inland = Math.min(shore(y) - x, (southShore(x) - y) * 1.2);
  if (inland < -3) return 'p';
  if (inland < 0) return 's';
  if (inland < 4) return 'a';
  return null;
});
// La playa del desembarco, más ancha.
s.ellipse(LANDING[0], LANDING[1], 9, 7, 'a', 'h');

// El río, del norte al mar del sur.
const RIVER: Point[] = [
  [48, -2],
  [47, 14],
  NORTH_FORD,
  [43, 38],
  HILL_FORD,
  [48, 63],
  SOUTH_FORD,
  [43, 90],
  [44, H],
];
s.band(RIVER, [
  [1.8, 'p', 'has'],
  [3, 's', 'ha'],
]);

// Los corros de peñas.
const ring = ({ at: [cx, cy], r: [rx, ry] }: { at: Point; r: Point }, wide = 2) => {
  s.ellipse(cx, cy, rx + wide, ry + wide, 'r', 'h');
  s.ellipse(cx, cy, rx, ry, 'c', 'rh');
};
ring(BEACH_FORT);
ring(HILL_FORT);
ring(CAPE_FORT);
ring(CAMP);
ring(QUARRY, 2.5);

// Las peñas entre la playa y la loma, y entre la loma y el cabo; por la orilla del río se pasa.
s.band(
  [
    [57, 70],
    [72, 73],
    [88, 70],
    [101, 73],
  ],
  [[2.4, 'r', 'h']],
);
s.band(
  [
    [56, 37],
    [74, 40],
    [92, 38],
    [104, 41],
  ],
  [[2.4, 'r', 'h']],
);
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [30, 12, 6, 4],
  [70, 8, 7, 3],
  [14, 82, 6, 5],
  [28, 96, 5, 4],
  [98, 56, 3, 4],
];
for (const [x, y, rx, ry] of ROCKS) s.ellipse(x, y, rx, ry, 'r', 'h');

/** Los caminos. Los de los fortines al campamento son los de los mensajeros. */
const PATHS: readonly (readonly Point[])[] = [
  // De la playa al primer fortín, y de él al vado del sur.
  [LANDING, [92, 90], [84, 88]],
  [[72, 88], [62, 82], SOUTH_FORD, [38, 66], [32, 50], [26, 43]],
  // Por fuera del primer fortín a la loma, y de la loma a su vado.
  [
    [93, 90],
    [93, 78],
    [90, 66],
    [82, 57],
    [73, 54],
  ],
  [[59, 54], [52, 52], HILL_FORD, [36, 45], [26, 40]],
  // De la loma al cabo, y del cabo al vado del norte.
  [
    [84, 58],
    [86, 44],
    [87, 34],
    [96, 28],
    [98, 24],
  ],
  [[92, 20], [80, 18], [62, 22], NORTH_FORD, [36, 32], [26, 37]],
  // A la cantera.
  [
    [62, 82],
    [59, 90],
    [58, 95],
  ],
];
for (const path of PATHS) {
  s.band(path, [[1.6, 't', 'hr']]);
}
for (const [x, y] of [NORTH_FORD, HILL_FORD, SOUTH_FORD]) {
  s.rect([x - 4, y - 2, x + 3, y + 2], 's', 'p');
}

// --- El desembarco ------------------------------------------------------------------

const GOMINOLO: Point = [97.5, 93.5];
const TROFOLLO: Point = [97.5, 95.5];
s.unit(1, 'gominolo', ...GOMINOLO);
s.unit(1, 'trofollo', ...TROFOLLO);
squad(1, 'soldado', 99.5, 90.5, 10, [0, 1]);
squad(1, 'lancero', 100.5, 91.5, 4, [0, 1]);
squad(1, 'arquero', 101.5, 90.5, 10, [0, 1]);
squad(1, 'jinete', 98.5, 99.5, 4);
squad(1, 'sanitas', 102.5, 94.5, 2, [0, 1]);

// --- El fortín de la playa -------------------------------------------------------------

/** El mensajero que espera en cada fortín, junto a su salida del oeste. */
const runner = ({ at: [x, y], r: [rx] }: { at: Point; r: Point }) =>
  s.unit(4, 'sixseven', x - rx + 1.5, y + 0.5);

s.building(3, 'torre', 81, 84);
s.building(3, 'casa', 74, 84);
s.building(3, 'casa', 77, 91);
runner(BEACH_FORT);
squad(3, 'sixseven', 82.5, 86.5, 4, [0, 1]);
squad(3, 'punta-asteroidal', 81.5, 87.5, 2, [0, 1]);
squad(3, 'orbital', 79.5, 86.5, 3, [0, 1]);

// --- El fortín de la loma: lo que queda de una aldea de Gonzard ---------------------------

s.building(3, 'centro-urbano', 64, 53);
s.building(3, 'cuartel', 60, 48);
s.building(3, 'casa', 67, 48);
s.building(3, 'casa', 62, 58);
s.building(3, 'casa', 66, 59);
s.building(3, 'torre', 72, 50);
s.building(3, 'torre', 58, 56);
runner(HILL_FORT);
squad(3, 'sixseven', 73.5, 52.5, 5, [0, 1]);
squad(3, 'punta-asteroidal', 72.5, 53.5, 2, [0, 1]);
squad(3, 'orbital', 70.5, 52.5, 5, [0, 1]);
squad(3, 'nebuloso', 69.5, 55.5, 1);

// --- El fortín del cabo -------------------------------------------------------------------

s.building(3, 'torre', 100, 23);
s.building(3, 'campo-de-tiro', 100, 15);
s.building(3, 'casa', 95, 14);
s.building(3, 'casa', 93, 23);
runner(CAPE_FORT);
squad(3, 'sixseven', 95.5, 23.5, 5);
squad(3, 'punta-asteroidal', 95.5, 22.5, 3);
squad(3, 'orbital', 94.5, 20.5, 6);

// --- La cantera -----------------------------------------------------------------------------

s.node('mina-oro', 60, 99, { amount: 2500 });
s.building(3, 'casa', 54, 97);
squad(3, 'sixseven', 56.5, 95.5, 3);
squad(3, 'orbital', 56.5, 97.5, 2);

// --- El campamento de los Sevix, al otro lado del río ------------------------------------------

s.building(2, 'centro-urbano', 13, 38);
s.building(2, 'cuartel', 19, 32);
s.building(2, 'cuartel', 19, 45);
s.building(2, 'teletransportador', 14, 43);
s.building(2, 'casa', 13, 34);
s.building(2, 'casa', 16, 34);
s.building(2, 'torre', 26, 34);
s.building(2, 'torre', 26, 45);
squad(2, 'sixseven', 25.5, 37.5, 6, [0, 1]);
squad(2, 'punta-asteroidal', 26.5, 37.5, 5, [0, 1]);
squad(2, 'orbital', 23.5, 37.5, 6, [0, 1]);
squad(2, 'ocno', 21.5, 38.5, 4, [0, 1]);

// --- Recursos, para el alba ---------------------------------------------------------------------

s.node('mina-oro', 80, 50, { amount: 2500 });
s.node('mina-oro', 60, 65, { amount: 2500 });
for (const [x, y] of [
  [78, 60],
  [79, 61],
  [80, 60],
  [77, 61],
  [78, 62],
  [80, 62],
] as const) {
  s.node('arbusto-bayas', x, y);
}
for (const [x, y] of [
  [112, 44],
  [113, 46],
  [112, 62],
  [111, 64],
  [109, 84],
  [90, 107],
] as const) {
  s.node('pez', x, y);
}
for (const [x, y] of [
  [92, 50],
  [94, 51],
  [70, 32],
  [72, 31],
  [74, 80],
] as const) {
  s.unit(0, 'ciervo', x + 0.5, y + 0.5);
}

// --- Bosques ----------------------------------------------------------------------

s.forest(76, 64, 6, 4, 0.7);
s.forest(56, 44, 4, 3, 0.7);
s.forest(74, 44, 6, 3, 0.65);
s.forest(100, 64, 5, 5, 0.65);
s.forest(84, 100, 9, 4, 0.65);
s.forest(70, 97, 6, 4, 0.6);
s.forest(84, 79, 5, 4, 0.65);
s.forest(66, 78, 5, 3, 0.6);
s.forest(98, 48, 5, 4, 0.65);
s.forest(76, 28, 8, 4, 0.65);
s.forest(58, 12, 7, 6, 0.65);
s.forest(84, 10, 6, 5, 0.65);
s.forest(58, 30, 6, 4, 0.6);
s.forest(16, 18, 11, 8, 0.6);
s.forest(36, 20, 5, 6, 0.6);
s.forest(18, 64, 12, 8, 0.6);
s.forest(36, 82, 5, 7, 0.6);
s.forest(12, 100, 9, 6, 0.6);
s.forest(36, 58, 4, 5, 0.6);
for (let k = 0; k < 70; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'h') continue;
  s.node('arbol', x, y, { strict: false });
}

// --- Alturas: la loma, el cabo y el campamento, en alto; las peñas, más ---------------------------

const inEllipse = (
  x: number,
  y: number,
  { at: [cx, cy], r: [rx, ry] }: typeof CAMP,
  more: number,
) => ((x - cx) / (rx + more)) ** 2 + ((y - cy) / (ry + more)) ** 2 <= 1;
const heights = s.heights((x, y) => {
  if (Math.min(shore(y) - x, southShore(x) - y) < 4) return 0;
  const t = s.at(Math.min(x, W - 1), Math.min(y, H - 1));
  let base = 1;
  if (inEllipse(x, y, HILL_FORT, 6)) base = 2;
  if (inEllipse(x, y, HILL_FORT, 3)) base = 3;
  if (inEllipse(x, y, CAPE_FORT, 3)) base = 2;
  if (inEllipse(x, y, CAMP, 3)) base = 2;
  return t === 'r' ? base + 2 : base;
});

// --- Misión -----------------------------------------------------------------------

/** Los segundos que hay que aguantar desde que amanece. */
const DAWN = 480;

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
const inside = ({ at, r: [rx, ry] }: typeof CAMP): Rect => around(at, rx + 1, ry + 1);

const regions = [
  region('desembarco', 'La playa del desembarco', around(LANDING, 7, 7)),
  region('fortin-playa', 'El fortín de la playa', inside(BEACH_FORT)),
  region('fortin-loma', 'El fortín de la loma', inside(HILL_FORT)),
  region('fortin-cabo', 'El fortín del cabo', inside(CAPE_FORT)),
  region('cantera', 'La cantera', inside(QUARRY)),
  region('campamento', 'El campamento sevix', inside(CAMP)),
  region('salida', 'La salida del campamento', [31, 38, 36, 44]),
  region('vado-norte', 'El vado del norte', [36, 24, 41, 29]),
  region('vado-sur', 'El vado del sur', [38, 70, 42, 75]),
];

/** Los fortines: id de su región, cómo se llama y a quién tenían preso. */
const FORTS = [
  {
    id: 'playa',
    at: 1,
    name: 'el fortín de la playa',
    guard: 9,
    free: [
      ['aldeano', 2],
      ['lancero', 3],
    ],
  },
  {
    id: 'loma',
    at: 2,
    name: 'el fortín de la loma',
    guard: 13,
    free: [
      ['aldeano', 6],
      ['soldado', 4],
    ],
  },
  {
    id: 'cabo',
    at: 3,
    name: 'el fortín del cabo',
    guard: 14,
    free: [
      ['arquero', 4],
      ['jinete', 2],
    ],
  },
] as const satisfies readonly {
  id: string;
  at: number;
  name: string;
  guard: number;
  free: readonly (readonly [string, number])[];
}[];

const objectives = [
  ...FORTS.map((f) => ({
    id: f.id,
    text: `Toma ${f.name}`,
    type: 'variable',
    name: `libre-${f.id}`,
    op: '>=',
    value: 1,
  })),
  {
    id: 'alba',
    text: `Aguanta ${DAWN / 60} minutos en la loma, sin perder su centro urbano, hasta que vuelva la flota`,
    type: 'variable',
    name: 'alba',
    op: '>=',
    value: DAWN,
    hidden: true,
  },
  {
    id: 'campamento',
    text: 'Cruza el río y destruye el teletransportador y el centro urbano del campamento',
    type: 'variable',
    name: 'campamento',
    op: '>=',
    value: 1,
    hidden: true,
  },
  {
    id: 'mensajeros',
    text: 'Que ningún mensajero de los fortines llegue al campamento',
    type: 'variable',
    name: 'sin-aviso',
    op: '>=',
    value: 1,
    optional: true,
  },
  {
    id: 'cantera',
    text: 'Libera a los presos de la cantera, al sur del camino',
    type: 'variable',
    name: 'cantera',
    op: '>=',
    value: 1,
    optional: true,
    hidden: true,
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'vecina', name: 'Vecina', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'preso', name: 'Preso', portrait: { unit: 'soldado', team: 'azul' } },
  { id: 'sevix', name: 'Sixseven', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
  { id: 'habitacion', name: 'Habitación', portrait: { unit: 'habitacion', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Tres fortines',
    [
      'gominolo',
      'Cada fortín tiene dos entradas, una al este y otra al oeste. El mensajero sale siempre por la del oeste.',
    ],
    [
      'trofollo',
      'A pie no lo alcanzamos, pero a caballo sí. Los jinetes, a su camino, y los demás, por el otro lado.',
    ],
    [
      'gominolo',
      'Si se escapa uno, irá directo al campamento por el vado. Ahí también se le puede esperar.',
    ],
  ),
  dialog(
    'sale',
    'Sale el mensajero',
    ['sevix', '¡Los de Gonzard! ¡Corre, avisa al campamento!'],
    ['trofollo', '¡Sale el mensajero! ¡Los caballos, a por él! ¡Que no cruce el río!'],
  ),
  dialog('cazado', 'Uno menos', ['gominolo', 'Ese ya no avisa a nadie. Sigue la noche tranquila.']),
  dialog(
    'alarma',
    'La alarma',
    ['trofollo', '¿Oyes ese cuerno? El mensajero ha llegado al campamento.'],
    ['gominolo', 'Viene una columna. Y al amanecer vendrán más de los que esperábamos.'],
  ),
  dialog(
    'playa',
    'El fortín de la playa',
    ['vecina', '¿Sois de Gonzard? ¡De Gonzard, de los de antes!'],
    ['trofollo', 'De los de siempre, señora. Coja una lanza, o a alguien que sepa llevarla.'],
    [
      'vecina',
      'En la cantera, al sur del camino, tienen a más de los nuestros picando piedra. Está cerca.',
    ],
  ),
  dialog(
    'loma',
    'El fortín de la loma',
    ['vecina', 'Esto era una aldea. Levantaron el fortín encima, con nosotros dentro.'],
    ['gominolo', 'Pues vuelve a ser una aldea. Y desde aquí arriba se ve venir a cualquiera.'],
  ),
  dialog(
    'cabo',
    'El fortín del cabo',
    [
      'trofollo',
      'Desde este cabo se ve el mar entero. Aquí encenderemos la señal para los barcos.',
    ],
    ['gominolo', 'Cuando los tres sean nuestros. Ni antes, ni con los Sevix mirando.'],
  ),
  dialog(
    'cantera',
    'La cantera',
    ['preso', 'Tres inviernos picando piedra para sus puertas. Dadme una espada, por favor.'],
    ['trofollo', 'Dos, si quieres. Bienvenido otra vez.'],
  ),
  dialog(
    'aguantar',
    'Hasta que vuelva la flota',
    [
      'gominolo',
      'Vendrán a por la loma por el vado de enfrente, y también por el del norte y el del sur.',
    ],
    [
      'trofollo',
      'Tenemos el cuartel, el centro urbano y sus torres. Y ocho minutos. Que los aldeanos no paren.',
    ],
  ),
  dialog('mitad', 'La mitad', [
    'trofollo',
    'Ya se ven las velas, muy lejos. Cuatro minutos más, Gominolo.',
  ]),
  dialog(
    'cruzar',
    'Al otro lado del río',
    ['gominolo', 'Ya no nos escondemos. Cruzamos por el vado y acabamos con el campamento.'],
    [
      'trofollo',
      'Primero su puerta: mientras siga en pie, no dejarán de llegar. Y las catapultas, detrás.',
    ],
  ),
  dialog('puerta-rota', 'La puerta del campamento', [
    'trofollo',
    '¡Se apaga la puerta! Los que quedan, quedan.',
  ]),
  dialog(
    'jefe',
    'Habitación',
    ['habitacion', '¡Quiero mi loma! ¡Con sus paredes, su techo y todo!'],
    ['trofollo', '¿Ese es el que manda? Va directo a los edificios.'],
    ['gominolo', 'Es Habitación: tira una casa en lo que tú te comes una pizza. ¡Todos a por él!'],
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
const move = (at: number, duration: number, actor: string, [x, y]: Point) => ({
  type: 'move',
  at,
  duration,
  actor,
  x,
  y,
});
const ship = (id: string, [x, y]: Point) => ({ id, kind: 'galera', team: 'azul', x, y });

/** Cuánto se oscurece la imagen en las cinemáticas para que parezca de noche. */
const NIGHT = 0.5;
/** Los tres barcos: de dónde vienen y hasta dónde se acercan. */
const SHIPS = [
  { id: 'barco-1', from: [130, 86], to: [114, 90] },
  { id: 'barco-2', from: [132, 94], to: [115, 96] },
  { id: 'barco-3', from: [130, 103], to: [113, 102] },
] as const satisfies readonly { id: string; from: Point; to: Point }[];

const cinematics = [
  {
    id: 'entrada',
    name: 'Los faroles apagados',
    actors: [
      ...SHIPS.map((b) => ship(b.id, b.from)),
      {
        id: 'gominolo',
        kind: 'gominolo',
        team: 'azul',
        x: GOMINOLO[0],
        y: GOMINOLO[1],
        fromMap: true,
      },
      {
        id: 'trofollo',
        kind: 'trofollo',
        team: 'azul',
        x: TROFOLLO[0],
        y: TROFOLLO[1],
        fromMap: true,
      },
    ],
    events: [
      fade(0, 0, 1),
      camera(0, 0, [124, 95], 1),
      ...SHIPS.flatMap((b, k) => [show(0, b.id), move(0.6 + k * 0.4, 12, b.id, b.to)]),
      fade(0.4, 2, NIGHT),
      line(
        1,
        6,
        'narrador',
        'La misma noche, al otro lado de la península, tres barcos de Gonzard se acercan con los faroles apagados.',
      ),
      camera(5, 8, [110, 95], 1),
      line(7.6, 2.8, 'trofollo', 'Gominolo, no se ve nada.'),
      line(10.8, 3.6, 'gominolo', 'De eso se trata. Si no vemos nosotros, ellos tampoco.'),
      camera(15, 2.4, [78, 88], 1),
      line(
        15.4,
        5.6,
        'narrador',
        'Los Sevix vigilan esta costa desde tres fortines: el de la playa, el de la loma y el del cabo.',
      ),
      camera(18, 2, [66, 54], 1),
      camera(20.6, 2, [98, 20], 1),
      camera(23.4, 2.4, [97.5, 94.5], 2),
      show(23, 'gominolo'),
      show(23, 'trofollo'),
      line(
        23.8,
        5.2,
        'gominolo',
        'En cada uno hay un mensajero listo. Si nos ven, sale corriendo a avisar al campamento.',
      ),
      line(29.4, 2, 'trofollo', '¿Y si llega?'),
      line(31.8, 4, 'gominolo', 'Que se nos viene encima toda la costa. Así que no llega ninguno.'),
      line(36.2, 3.4, 'trofollo', 'Los barcos se van. Hasta que amanezca, estamos solos.'),
      ...SHIPS.map((b) => move(35.6, 9, b.id, b.from)),
      line(40, 3, 'gominolo', 'Pues que amanezca con los tres fortines nuestros.'),
      fade(43.4, 1.2, 1),
    ],
  },
  {
    id: 'amanece',
    name: 'Amanece',
    actors: [
      { id: 'habitacion', kind: 'habitacion', team: SEVIX_TEAM, x: 22.5, y: 41.5 },
      { id: 'sevix-1', kind: 'sixseven', team: SEVIX_TEAM, x: 30.5, y: 41.5 },
      { id: 'gominolo', kind: 'gominolo', team: 'azul', x: 69.5, y: 56.5 },
      { id: 'trofollo', kind: 'trofollo', team: 'azul', x: 70.5, y: 58 },
    ],
    events: [
      fade(0, 0, 1),
      camera(0, 0, [98, 21], 1),
      // De la noche al día, mientras el narrador lo cuenta.
      fade(0, 1, NIGHT),
      fade(1.2, 4, 0),
      line(
        0.8,
        4.4,
        'narrador',
        'Amanece, y en los tres fortines de la costa ya no manda ningún Sevix.',
      ),
      camera(5.6, 0, [24.5, 41.5], 2),
      show(5.6, 'habitacion'),
      show(5.6, 'sevix-1'),
      move(5.6, 2, 'sevix-1', [25, 42]),
      line(6.6, 3.2, 'sevix', '¡Jefe! ¡La loma! ¡Y el cabo! ¡Y la playa!'),
      line(10.2, 2.4, 'habitacion', '¿Qué pasa con la loma?'),
      line(12.9, 2.2, 'sevix', 'Que ya no es nuestra.'),
      line(15.5, 4, 'habitacion', '¡Con lo que me gustaba esa loma! ¡Todos fuera! ¡A por ella!'),
      hide(20, 'habitacion'),
      camera(20, 0, [70, 57], 2),
      show(20, 'gominolo'),
      show(20, 'trofollo'),
      line(20.4, 3.6, 'trofollo', 'Ya saben que estamos aquí. ¿Cuánto tardan los barcos?'),
      line(
        24.4,
        4.2,
        'gominolo',
        'Ocho minutos con buen viento. Si cae la loma, no tendrán dónde llegar.',
      ),
      fade(28.8, 1, 1),
    ],
  },
  {
    id: 'flota',
    name: 'Velas azules',
    actors: [
      ...SHIPS.map((b) => ship(b.id, b.from)),
      { id: 'gominolo', kind: 'gominolo', team: 'azul', x: 69.5, y: 56.5 },
      { id: 'trofollo', kind: 'trofollo', team: 'azul', x: 70.5, y: 58 },
    ],
    events: [
      fade(0, 0, 1),
      camera(0, 0, [118, 95], 1),
      ...SHIPS.flatMap((b, k) => [show(0, b.id), move(0.4 + k * 0.4, 9, b.id, b.to)]),
      fade(0, 1.5, 0),
      line(
        1.2,
        5.2,
        'narrador',
        'Con el sol ya alto, la flota de Gonzard vuelve. Y esta vez, con los faroles encendidos.',
      ),
      camera(7, 0, [70, 57], 2),
      show(6.8, 'gominolo'),
      show(6.8, 'trofollo'),
      line(7.6, 3.4, 'trofollo', 'Es de día, Gominolo. ¿Para qué los encienden?'),
      line(11.4, 3.4, 'gominolo', 'Para que los del campamento sepan que ahora vamos nosotros.'),
      fade(15, 1, 1),
    ],
  },
  {
    id: 'final',
    name: 'Dos costas libres',
    actors: [
      { id: 'gominolo', kind: 'gominolo', team: 'azul', x: 22.5, y: 40.5 },
      { id: 'trofollo', kind: 'trofollo', team: 'azul', x: 24, y: 41.5 },
    ],
    events: [
      fade(0, 0, 1),
      camera(0, 0, [22, 41], 2),
      fade(0, 1.5, 0),
      show(0, 'gominolo'),
      show(0, 'trofollo'),
      { type: 'explosion', at: 0.8, x: 15.5, y: 44.5, size: 2 },
      line(1.4, 4.4, 'narrador', 'El campamento cae, y la costa del este vuelve a ser de Gonzard.'),
      line(6.2, 4, 'trofollo', '¿Tú crees que padre habrá llegado ya a la costa del oeste?'),
      line(
        10.6,
        4.2,
        'gominolo',
        '¿Con la prisa que lleva siempre? Ya habrá empezado sin nosotros.',
      ),
      line(15.2, 3.4, 'trofollo', 'Pues habrá que darse prisa, no sea que acabe él solo.'),
      camera(19, 6, [66, 54], 0.5),
      line(19.4, 5, 'narrador', 'Dos costas libres y, en medio, Gonzard. La reconquista continúa.'),
      fade(24.8, 1.6, 1),
    ],
  },
];

const EACH_SECOND = { type: 'time', seconds: 1, repeat: true };
const spawn = (player: number, troops: readonly (readonly [string, number])[], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const order = (player: number, from: string, to: string, attack: boolean) => ({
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
const resources = (resource: string, amount: number) => ({
  type: 'resources',
  player: 1,
  resource,
  amount,
});

/** De noche: el mensajero de cada fortín, y el fortín cuando cae su guardia. */
const fortTriggers = FORTS.flatMap((f) => {
  const where = `fortin-${f.id}`;
  const leaves = (id: string, name: string, condition: unknown) => ({
    id: `${id}-${f.id}`,
    name,
    event: EACH_SECOND,
    conditions: [condition, variable(`aviso-${f.id}`, '=', 0)],
    actions: [
      set(`aviso-${f.id}`, 1),
      set('atacado', f.at),
      order(4, where, 'campamento', false),
      message(`Sale un mensajero de ${f.name}: que no cruce el río`),
    ],
  });
  return [
    // Si alguien entra, o si cae alguno de la guardia desde fuera.
    leaves('ven', `Los ven en ${f.name}`, count(1, null, where, '>=', 1)),
    leaves('caen', `Cae alguien en ${f.name}`, count(3, null, where, '<', f.guard)),
    {
      id: `libre-${f.id}`,
      name: `Cae ${f.name}`,
      event: EACH_SECOND,
      conditions: [count(3, null, where, '=', 0), count(1, null, where, '>=', 1)],
      actions: [
        { type: 'changeOwner', player: 3, kind: null, region: where, to: 1, buildings: true },
        ...spawn(1, f.free, where),
        set(`libre-${f.id}`, 1),
        add('fortines', 1),
        ...(f.id === 'playa' ? [reveal('cantera')] : []),
        say(f.id),
      ],
    },
  ];
});

/** Las oleadas del alba: a qué segundo, por qué vado y quiénes. */
const WAVES: readonly {
  at: number;
  from: string;
  text: string;
  troops: readonly (readonly [string, number])[];
}[] = [
  {
    at: 45,
    from: 'salida',
    text: 'Vienen por el vado de la loma',
    troops: [
      ['sixseven', 4],
      ['orbital', 2],
    ],
  },
  {
    at: 120,
    from: 'vado-norte',
    text: 'Vienen por el vado del norte',
    troops: [
      ['ocno', 3],
      ['punta-asteroidal', 3],
      ['orbital', 2],
    ],
  },
  {
    at: 195,
    from: 'salida',
    text: 'Vienen por el vado de la loma',
    troops: [
      ['sixseven', 6],
      ['orbital', 3],
      ['nebuloso', 1],
    ],
  },
  {
    at: 270,
    from: 'vado-sur',
    text: 'Vienen por el vado del sur',
    troops: [
      ['ocno', 3],
      ['punta-asteroidal', 4],
      ['orbital', 3],
    ],
  },
  {
    at: 345,
    from: 'salida',
    text: 'Habitación viene con los suyos por el vado de la loma',
    troops: [
      ['habitacion', 1],
      ['sixseven', 7],
      ['orbital', 4],
      ['nebuloso', 1],
    ],
  },
  {
    at: 415,
    from: 'vado-norte',
    text: 'Los últimos vienen por el vado del norte',
    troops: [
      ['ocno', 4],
      ['sixseven', 4],
      ['orbital', 3],
    ],
  },
];
/** Con cuántos en el campamento dejan de llegar por su puerta. */
const CAMP_GUARD = 28;
/** Los que trae la flota al volver. */
const FLEET = [
  ['soldado', 8],
  ['arquero', 6],
  ['catapulta', 2],
  ['sanitas', 1],
] as const;
/** Lo que se suma a cada oleada por cada mensajero que llegó. */
const PER_ALARM = [
  ['sixseven', 2],
  ['punta-asteroidal', 1],
  ['orbital', 1],
] as const;
/** Llegan por el teletransportador del campamento: sin él, no hay más. */
const standing = count(2, 'teletransportador', null, '>=', 1);
const waveTriggers = WAVES.flatMap((w, k) => [
  ...[1, 2, 3].map((n) => ({
    id: `oleada-${k + 1}-alarma-${n}`,
    name: `Oleada ${k + 1}: más, por ${n === 1 ? 'el primer mensajero que llegó' : `${n} mensajeros que llegaron`}`,
    event: EACH_SECOND,
    conditions: [variable('alba', '>=', w.at), variable('alarmas', '>=', n), standing],
    actions: spawn(2, PER_ALARM, w.from),
  })),
  {
    id: `oleada-${k + 1}`,
    name: `Oleada ${k + 1}`,
    event: EACH_SECOND,
    conditions: [variable('alba', '>=', w.at), standing],
    actions: [
      ...spawn(2, w.troops, w.from),
      order(2, w.from, 'fortin-loma', true),
      message(w.text),
      ...(w.troops[0]![0] === 'habitacion' ? [say('jefe')] : []),
    ],
  },
]);

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('objetivos')],
  },
  ...fortTriggers,
  {
    id: 'primer-mensajero',
    name: 'Sale el primer mensajero',
    event: EACH_SECOND,
    conditions: [variable('atacado', '>=', 1)],
    actions: [say('sale')],
  },
  {
    id: 'cazado',
    name: 'Cae un mensajero',
    event: { type: 'unitDies', player: 4, kind: null },
    once: false,
    actions: [message('El mensajero ha caído: no llegará al campamento')],
  },
  {
    id: 'primer-cazado',
    name: 'Cae el primer mensajero',
    event: { type: 'unitDies', player: 4, kind: null },
    actions: [say('cazado')],
  },
  {
    id: 'sin-aviso',
    name: 'Los tres mensajeros han caído, y ninguno ha llegado',
    event: EACH_SECOND,
    conditions: [count(4, null, null, '=', 0), variable('alarmas', '=', 0)],
    actions: [set('sin-aviso', 1)],
  },
  // Al llegar uno, el campamento manda una columna al último fortín atacado.
  ...FORTS.map((f) => ({
    id: `columna-${f.id}`,
    name: `La columna va a ${f.name}`,
    event: EACH_SECOND,
    once: false,
    conditions: [count(4, null, 'campamento', '>=', 1), variable('atacado', '=', f.at)],
    actions: [
      { type: 'changeOwner', player: 4, kind: null, region: 'campamento', to: 2, buildings: false },
      add('alarmas', 1),
      ...spawn(
        2,
        [
          ['sixseven', 4],
          ['punta-asteroidal', 2],
          ['orbital', 2],
        ],
        'salida',
      ),
      order(2, 'salida', `fortin-${f.id}`, true),
      message('Un mensajero ha llegado al campamento: viene una columna'),
    ],
  })),
  {
    id: 'alarma',
    name: 'La primera alarma',
    event: EACH_SECOND,
    conditions: [variable('alarmas', '>=', 1)],
    actions: [say('alarma')],
  },
  {
    id: 'cantera',
    name: 'La cantera, libre',
    event: EACH_SECOND,
    conditions: [count(3, null, 'cantera', '=', 0), count(1, null, 'cantera', '>=', 1)],
    actions: [
      { type: 'changeOwner', player: 3, kind: null, region: 'cantera', to: 1, buildings: true },
      ...spawn(
        1,
        [
          ['soldado', 4],
          ['aldeano', 4],
        ],
        'cantera',
      ),
      reveal('cantera'),
      set('cantera', 1),
      say('cantera'),
    ],
  },
  {
    id: 'amanece',
    name: 'Amanece',
    event: EACH_SECOND,
    conditions: [variable('fortines', '>=', 3)],
    actions: [
      set('fase', 1),
      reveal('alba'),
      resources('comida', 400),
      resources('madera', 400),
      resources('oro', 250),
      { type: 'cinematic', cinematic: 'amanece' },
      say('aguantar'),
    ],
  },
  {
    id: 'reloj',
    name: 'Pasa un segundo del alba',
    event: EACH_SECOND,
    once: false,
    conditions: [variable('fase', '=', 1)],
    actions: [add('alba', 1)],
  },
  ...waveTriggers,
  {
    id: 'mitad',
    name: 'La mitad del tiempo',
    event: EACH_SECOND,
    conditions: [variable('alba', '>=', DAWN / 2)],
    actions: [say('mitad')],
  },
  {
    id: 'flota',
    name: 'Vuelve la flota',
    event: EACH_SECOND,
    conditions: [variable('alba', '>=', DAWN)],
    actions: [
      set('fase', 2),
      ...spawn(1, FLEET, 'desembarco'),
      order(1, 'desembarco', 'fortin-loma', true),
      reveal('campamento'),
      { type: 'cinematic', cinematic: 'flota' },
      say('cruzar'),
    ],
  },
  {
    id: 'reponen',
    name: 'El campamento repone su guardia, mientras tenga su teletransportador',
    event: { type: 'time', seconds: 90, repeat: true },
    once: false,
    conditions: [variable('fase', '>=', 2), standing, count(2, null, null, '<', CAMP_GUARD)],
    actions: spawn(
      2,
      [
        ['sixseven', 2],
        ['orbital', 1],
      ],
      'salida',
    ),
  },
  {
    id: 'puerta-rota',
    name: 'El teletransportador, destruido',
    event: EACH_SECOND,
    conditions: [count(2, 'teletransportador', null, '=', 0)],
    actions: [say('puerta-rota')],
  },
  {
    id: 'campamento',
    name: 'Cae el campamento',
    event: EACH_SECOND,
    conditions: [
      count(2, 'teletransportador', null, '=', 0),
      count(2, 'centro-urbano', null, '=', 0),
    ],
    actions: [set('campamento', 1)],
  },
  {
    id: 'cae-la-loma',
    name: 'Cae el centro urbano de la loma',
    event: EACH_SECOND,
    conditions: [
      variable('fase', '=', 1),
      variable('alba', '>=', 5),
      count(1, 'centro-urbano', 'fortin-loma', '=', 0),
    ],
    actions: [message('Ha caído el centro urbano de la loma'), { type: 'defeat' }],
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

// Los fortines están levantados encima de los pueblos: las casas y sus centros son de Gonzard.
s.builtBy('sergones', (b) => b.owner === 3 && ['casa', 'centro-urbano'].includes(b.kind));

writeMap(
  'src/data/campaigns/durotan/la-costa-del-este.json',
  s.map({
    name: 'La costa del este',
    description:
      'Acto 3, misión 22. Gominolo y Trofollo desembarcan de noche por el este. Hay que tomar los tres fortines que vigilan la costa sin que sus mensajeros avisen al campamento, y aguantar al amanecer hasta que vuelva la flota.',
    heights,
    players: [
      player(1, 'Gonzard', 'azul', 'sergones', 1),
      player(2, 'El campamento sevix', SEVIX_TEAM, 'sevix', 2),
      player(3, 'La guarnición de los fortines', SEVIX_TEAM, 'sevix', 2),
      player(4, 'Los mensajeros', SEVIX_TEAM, 'sevix', 2),
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'gominolo' },
      { type: 'lose', kind: 'trofollo' },
    ],
    variables: {
      fase: 0,
      fortines: 0,
      'libre-playa': 0,
      'libre-loma': 0,
      'libre-cabo': 0,
      'aviso-playa': 0,
      'aviso-loma': 0,
      'aviso-cabo': 0,
      atacado: 0,
      'sin-aviso': 0,
      alarmas: 0,
      cantera: 0,
      alba: 0,
      campamento: 0,
    },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
