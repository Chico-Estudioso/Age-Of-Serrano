/**
 * M29 «Desde el sur» (acto 3, misión 29): Titoh, RolCa y unos pocos lobos salen de los bosques
 * del Khan y suben por el sur de Gonzard, sin aldea, sacando de los tótems a las manadas que
 * los Querberos todavía controlan.
 *
 * Uso: node tools/campaign-maps/desde-el-sur.ts && npm test
 *
 * Lo que la hace distinta: los enemigos son los tuyos. Cada manada (un jugador, del 3 al 7)
 * pelea contra Titoh mientras su tótem siga en pie; al caer el tótem, los que queden vivos se
 * le unen. Así que no hay que ganarles, sino llegar al tótem. A cada uno se llega de una manera:
 *
 * 1. El vado: de frente y deprisa. Es donde se aprende.
 * 2. La cantera: por una senda de detrás, a escondidas. Si tardan, sube la manada.
 * 3. La loma: cuando la manada baja a beber.
 * 4. La perrera, al norte del portazgo: con RolCa de cebo, que huele a pizza.
 * 5. El cruce: tres tótems, y cada uno manda en una parte de la gran manada, que está en medio.
 *    Se va por fuera, de uno en uno, antes de que el cuerno la llame.
 *
 * Con los tres abajo hay que aguantar lo que mandan del norte. La muralla del portazgo se pasa
 * a las bravas o por el portillo, que abren los vecinos del granero si alguien los saca.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 104;
const H = 176;
const s = new Sketch(W, H, 'h', 29);
const random = seeded(2929);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** Donde acaba el bosque del Khan (al sur) y donde salen los de Titoh. */
const WOODS = 152;
const START: Point = [52, 166];
/** El vado del río y el tótem que hay al pasarlo. */
const FORD: Rect = [48, 137, 56, 150];
const TOTEMS = {
  vado: [51, 122],
  cantera: [8, 96],
  loma: [83, 106],
  perrera: [11, 55],
  canes: [39, 27],
  tropa: [77, 27],
  grandes: [58, 9],
} as const satisfies Record<string, Point>;
/** El pozo de la cantera, donde pica la manada, y la terraza donde está el tótem. */
const PIT: Point = [30, 106];
const TERRACE: Rect = [6, 94, 16, 106];
const LOMA: Point = [84, 107];
const POND: Point = [87, 130];
/** La muralla del portazgo, su puerta y el portillo de los vecinos. */
const TOLL = 84;
const GATE = [51, 52, 53] as const;
const POSTERN: Point = [93, TOLL];
const BARN: Point = [93, 95];
/** Los dos pasos de la sierra del portazgo (columnas): el de la puerta y el del portillo. */
const PASSES = [
  [48, 56],
  [91, 95],
] as const;
const inPass = (x: number) => PASSES.some(([a, b]) => x >= a && x <= b);
/** La perrera, con la boca al este, y el prado donde RolCa hace de cebo. */
const KENNEL: Rect = [8, 50, 27, 63];
const MOUTH = [55, 56, 57, 58] as const;
const MEADOW: Point = [45, 67];
const CROSS: Point = [58, 26];
const NORTH: Point = [58, 3];

// --- Terreno --------------------------------------------------------------------

const PATHS: readonly (readonly Point[])[] = [
  // Del bosque al vado, y del vado al portazgo y al cruce.
  [START, [50, 158], [52, 150], [52, 137], [52, 122], [50, 108], [52, 96], [52, TOLL]],
  [[52, TOLL], [52, 74], [56, 58], [54, 44], CROSS, NORTH],
  // A la cantera, a la loma y al granero.
  [[51, 116], [40, 110], PIT, [18, 100]],
  [[52, 116], [66, 112], [76, 109], LOMA],
  [LOMA, [88, 100], BARN, POSTERN],
  // Del portazgo a la perrera y del cruce a los tótems.
  [[55, 62], MEADOW, [28, 57], [16, 57]],
  [[40, 28], CROSS, [78, 28]],
];
/** La senda por detrás de la cantera: sale de la orilla y sube por el sur de la terraza. */
const SNEAK: readonly Point[] = [
  [40, 132],
  [26, 131],
  [14, 126],
  [11, 116],
  [10.5, 105],
];

s.ellipse(START[0], START[1], 9, 7, 'h');
for (const path of PATHS) s.band(path, [[1.3, 't', 'h']]);
s.band(SNEAK, [[0.8, 't', 'h']]);
// El río, de lado a lado, con un solo vado.
s.band(
  [
    [0, 143],
    [28, 146],
    [52, 144],
    [80, 146],
    [W, 142],
  ],
  [
    [3.2, 'p'],
    [5.2, 's'],
  ],
);
s.rect(FORD, 's', 'p');
// El abrevadero de la loma.
s.ellipse(POND[0], POND[1], 6, 3, 's');
// La cantera: el pozo de ceniza y la terraza, con roca alrededor y dos entradas.
s.ellipse(PIT[0], PIT[1], 11, 8, 'c');
const [tx0, ty0, tx1, ty1] = TERRACE;
s.rect([tx0 - 2, ty0 - 2, tx1 + 2, ty1 + 2], 'r');
s.rect(TERRACE, 'h');
s.rect([tx1 + 1, 99, tx1 + 2, 101], 't');
s.rect([9, ty1 + 1, 11, ty1 + 2], 't');
// La sierra del portazgo, de lado a lado, con los dos pasos.
s.paint((x, y) => {
  if (inPass(x)) return null;
  const rim = 2 + ((x * 7) % 5 === 0 ? 1 : 0);
  return y >= TOLL - rim && y <= TOLL + rim - 1 ? 'r' : null;
});
// La perrera, un hoyo de tierra pisada entre rocas; el suelo del cruce, también de tierra.
const [kx0, ky0, kx1, ky1] = KENNEL;
s.rect([kx0 - 1, ky0 - 1, kx1 + 1, ky1 + 1], 'r');
s.rect([kx0 + 1, ky0 + 1, kx1 - 1, ky1 - 1], 't');
s.rect([kx1, MOUTH[0], kx1 + 1, MOUTH[MOUTH.length - 1]!], 't');
s.ellipse(CROSS[0], CROSS[1], 6, 5, 't', 'h');

// --- El vado -------------------------------------------------------------------------

type Troops = readonly (readonly [string, number])[];
const totem = (id: keyof typeof TOTEMS) => {
  const [x, y] = TOTEMS[id];
  s.building(2, 'totem-del-culto', x, y);
};
/** Tropa en corro alrededor de un sitio, para que no parezca un desfile. */
const ring = (owner: number, kind: string, [x, y]: Point, r: number, n: number, from = 0) => {
  // Los doce puntos de un reloj, sin senos ni cosenos: así sale igual en cualquier máquina.
  const CLOCK: readonly Point[] = [
    [0, -1],
    [0.5, -0.87],
    [0.87, -0.5],
    [1, 0],
    [0.87, 0.5],
    [0.5, 0.87],
    [0, 1],
    [-0.5, 0.87],
    [-0.87, 0.5],
    [-1, 0],
    [-0.87, -0.5],
    [-0.5, -0.87],
  ];
  for (let k = 0; k < n; k++) {
    const [dx, dy] = CLOCK[(from + Math.floor((k * 12) / n)) % 12]!;
    squad(owner, kind, Math.floor(x + dx * r) + 0.5, Math.floor(y + dy * r) + 0.5, 1);
  }
};

// Los de Titoh.
squad(1, 'titoh', START[0] + 0.5, START[1] - 1.5, 1);
squad(1, 'rolca', START[0] + 2.5, START[1] - 0.5, 1);
squad(1, 'can', START[0] - 5.5, START[1] + 1.5, 11);
squad(1, 'aullador', START[0] + 5.5, START[1] + 1.5, 1);
squad(1, 'colmillar', START[0] - 3.5, START[1] + 3.5, 6);
squad(1, 'colmillo-alto', START[0] - 2.5, START[1] + 0.5, 5);
squad(1, 'jinete-de-caos', START[0] - 4.5, START[1] - 1.5, 3, [-1, 1]);
squad(1, 'unguentista', START[0] + 3.5, START[1] + 3.5, 1);

totem('vado');
ring(3, 'can', [52, 127], 4, 8);
squad(2, 'acolito-despertado', 49.5, 120.5, 3, [2, 0]);
squad(2, 'blodpum', 51.5, 118.5, 1);
s.building(2, 'casa', 44, 119);
s.building(2, 'casa', 58, 120);

// --- La cantera -----------------------------------------------------------------------

totem('cantera');
ring(4, 'colmillo-alto', PIT, 5, 12);
squad(2, 'acolito-despertado', 11.5, 97.5, 3, [0, 2]);
squad(2, 'sangriento', 14.5, 99.5, 2);
squad(2, 'acolito-despertado', 21.5, 98.5, 3, [0, 1]);
for (const [x, y] of [
  [35, 100],
  [24, 111],
  [34, 111],
] as const) {
  s.node('mina-oro', x, y);
}
s.building(2, 'almacen', 38, 103);

// --- La loma --------------------------------------------------------------------------

totem('loma');
ring(5, 'colmillar', LOMA, 5, 12);
squad(2, 'acolito-despertado', 81.5, 109.5, 3, [2, 0]);
squad(2, 'blodpum', 82.5, 104.5, 1);
squad(2, 'sangriento', 79.5, 106.5, 2, [0, 1]);

// --- El granero de los vecinos ------------------------------------------------------------

s.building(8, 'granero', BARN[0], BARN[1]);
s.building(8, 'casa', 97, 93);
s.building(8, 'granja', 97, 97);
squad(8, 'aldeano', 94.5, 97.5, 5);
squad(2, 'acolito-despertado', 89.5, 93.5, 5, [0, 1]);
squad(2, 'blodpum', 91.5, 92.5, 1);

// --- El portazgo -----------------------------------------------------------------------------

// Muro solo en los dos pasos; lo demás de la fila es roca.
for (let x = PASSES[0]![0]; x <= PASSES[1]![1]; x++) {
  if (!inPass(x)) continue;
  const gate = (GATE as readonly number[]).includes(x) || x === POSTERN[0];
  s.building(2, gate ? 'puerta' : 'muralla', x, TOLL);
}
s.building(2, 'torre', 55, 80);
squad(2, 'acolito-despertado', 49.5, 78.5, 5, [1.5, 0]);
squad(2, 'blodpum', 51.5, 81.5, 1);
squad(2, 'sangriento', 50.5, 76.5, 2);

// --- La perrera ---------------------------------------------------------------------------------

totem('perrera');
squad(6, 'jinete-de-caos', 20.5, 53.5, 4, [0, 2]);
squad(6, 'jinete-de-caos', 23.5, 53.5, 4, [0, 2]);
squad(2, 'acolito-despertado', 14.5, 53.5, 4, [0, 2]);
squad(2, 'sangriento', 16.5, 55.5, 2);
squad(2, 'blodpum', 11.5, 59.5, 1);

// --- El cruce ----------------------------------------------------------------------------------------

totem('canes');
totem('tropa');
totem('grandes');
ring(7, 'can', CROSS, 6, 10);
ring(7, 'colmillo-alto', CROSS, 4, 6);
ring(7, 'colmillar', CROSS, 3, 6, 1);
squad(7, 'cerberin', CROSS[0] - 1.5, CROSS[1] - 0.5, 1);
squad(7, 'rompehuesos', CROSS[0] + 1.5, CROSS[1] - 0.5, 1);
squad(7, 'carcelero-de-bestias', CROSS[0] + 0.5, CROSS[1] - 7.5, 1);
s.building(2, 'torre', 63, 8);
squad(2, 'acolito-despertado', 37.5, 25.5, 4, [1.5, 0]);
squad(2, 'blodpum', 37.5, 29.5, 1);
squad(2, 'acolito-despertado', 76.5, 25.5, 4, [1.5, 0]);
squad(2, 'blodpum', 80.5, 29.5, 1);
squad(2, 'sangriento', 56.5, 12.5, 1);
squad(2, 'portador-de-brasas', 58.5, 12.5, 1);
squad(2, 'blodpum', 56.5, 7.5, 2, [4, 0]);

// --- Bosques, bayas y caza -----------------------------------------------------------------------------

/** Lo que tiene que quedar despejado: caminos, sitios y muralla. */
const onPath = (x: number, y: number, path: readonly Point[], wide: number) =>
  path.some((p, k) => {
    const q = path[k + 1];
    if (!q) return false;
    const [ax, ay] = p;
    const length = (q[0] - ax) ** 2 + (q[1] - ay) ** 2;
    const t = Math.max(
      0,
      Math.min(1, ((x + 0.5 - ax) * (q[0] - ax) + (y + 0.5 - ay) * (q[1] - ay)) / length),
    );
    return (
      (x + 0.5 - ax - t * (q[0] - ax)) ** 2 + (y + 0.5 - ay - t * (q[1] - ay)) ** 2 < wide ** 2
    );
  });
const near = (x: number, y: number, [cx, cy]: Point, r: number) =>
  (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r ** 2;
// El bosque del Khan, al sur: cerrado salvo el claro y el camino.
for (let y = WOODS; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (near(x, y, START, 8) || onPath(x, y, PATHS[0]!, 2.6)) continue;
    const rim = near(x, y, START, 11) || onPath(x, y, PATHS[0]!, 5) || y < WOODS + 2;
    if (rim || y === H - 1 || random() < 0.16) s.node('arbol', x, y, { strict: false });
  }
}
// La espesura que tapa la senda de la cantera.
for (let y = 108; y < 136; y++) {
  for (let x = 0; x < 24; x++) {
    if (onPath(x, y, SNEAK, 2) || near(x, y, PIT, 13)) continue;
    const rim = onPath(x, y, SNEAK, 4.2);
    if (rim || random() < 0.2) s.node('arbol', x, y, { strict: false });
  }
}
const keep: Rect[] = [
  [44, 108, 60, 137],
  [76, 124, 98, 128],
  [40, 62, 60, 83],
  [88, 72, 98, 98],
  [28, 52, 40, 62],
];
s.forest(68, 126, 7, 8, 0.4, { keep });
s.forest(98, 114, 6, 9, 0.45, { keep });
s.forest(70, 96, 8, 6, 0.35, { keep });
s.forest(38, 92, 7, 5, 0.35, { keep });
s.forest(78, 66, 10, 9, 0.32, { keep });
s.forest(12, 74, 10, 7, 0.35, { keep });
s.forest(34, 42, 9, 6, 0.35, { keep });
s.forest(88, 44, 11, 10, 0.4, { keep });
s.forest(20, 18, 14, 12, 0.4, { keep });
s.forest(92, 14, 10, 10, 0.4, { keep });
for (const [x, y] of [
  [62, 128],
  [66, 104],
  [36, 72],
  [66, 50],
] as const) {
  s.node('arbusto-bayas', x, y, { strict: false });
  s.node('arbusto-bayas', x + 1, y + 1, { strict: false });
}

/** Alto en la terraza de la cantera, en la loma y en el cruce; lo demás, llano. */
const heights = s.heights((x, y) => {
  if (x >= tx0 && x <= tx1 + 1 && y >= ty0 && y <= ty1 + 1) return 4;
  const loma = Math.hypot(x - LOMA[0], y - LOMA[1]);
  if (loma < 11) return loma < 6 ? 4 : loma < 8 ? 3 : 2;
  const cross = Math.hypot((x - CROSS[0]) / 1.9, y - 22);
  if (cross < 15) return cross < 13 ? 3 : 2;
  return 1;
});

// --- Misión -----------------------------------------------------------------------

/** Lo que tarda la manada de la cantera en subir si ve a alguien en la terraza. */
const CLIMB = 25;
/** La manada de la loma: cada cuánto baja a beber y cuánto se queda. */
const THIRST = 100;
const DRINKS = 45;
/** Lo que aguantan oliendo a RolCa los de la perrera antes de morder. */
const SNIFF = 30;
/** Cada cuánto sale una partida de caza detrás de Titoh. */
const HUNT_EVERY = 200;
/** Lo que tarda en llegar la gran manada a un tótem del cruce desde que suena el cuerno. */
const HORN = 25;
/** Lo que tarda RolCa en despertarse si cae. */
const NAP = 60;
/** Los lobos que hay que tener para que no bajen más del Khan, y cada cuánto pueden bajar. */
const FEW = 15;
const HELP_EVERY = 150;
/** Con cuántos hay que acabar para el secundario. */
const MANY = 40;
/** Cuándo llegan las tres oleadas del final, desde que cae el último tótem. */
const WAVES = [12, 45, 85] as const;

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
const PACKS = ['vado', 'cantera', 'loma', 'perrera'] as const;
type Pack = (typeof PACKS)[number];
const OWNER: Record<Pack, number> = { vado: 3, cantera: 4, loma: 5, perrera: 6 };
const CROSS_TOTEMS = ['canes', 'tropa', 'grandes'] as const;
const totemAt = ([x, y]: Point): Rect => [x - 1, y - 1, x + 2, y + 2];

const regions = [
  region('linde', 'La linde del Khan', around(START, 5, 4)),
  region('vado', 'El vado', around([52, 126], 9, 8)),
  region('cantera', 'La cantera', around(PIT, 9, 7)),
  region('terraza', 'La terraza de la cantera', TERRACE),
  region('senda', 'La senda de detrás de la cantera', [8, 110, 14, 122]),
  region('loma', 'La loma', around(LOMA, 6)),
  region('cerca-loma', 'Cerca de la loma', around(LOMA, 15, 12)),
  region('abrevadero', 'El abrevadero', [83, 124, 91, 126]),
  region('granero', 'El granero de los vecinos', [87, 90, 101, 100]),
  region('portillo', 'El portillo', [POSTERN[0], TOLL, POSTERN[0], TOLL]),
  region('puerta', 'La puerta del portazgo', [GATE[0], TOLL, GATE[2], TOLL]),
  region('portazgo', 'El portazgo', [46, 74, 58, 82]),
  region('paso', 'La puerta y la torre del portazgo', [46, 79, 58, TOLL]),
  region('caseta', 'La caseta de los cazadores', [50, 66, 58, 70]),
  region('ante-portazgo', 'Delante del portazgo', [40, 86, 64, 94]),
  region('perrera', 'La perrera', [kx0 + 1, ky0 + 1, kx1 - 1, ky1 - 1]),
  region('cerca-perrera', 'Cerca de la perrera', [28, 48, 56, 72]),
  region('prado', 'El prado', around(MEADOW, 4)),
  region('cruce', 'El cruce', around([CROSS[0], CROSS[1] - 2], 26, 16)),
  region('centro-cruce', 'El centro del cruce', around(CROSS, 4)),
  region('norte', 'El camino del norte', around(NORTH, 5, 2)),
  ...CROSS_TOTEMS.map((id) =>
    region(`cerca-${id}`, `Cerca del tótem: ${id}`, around(TOTEMS[id], 6)),
  ),
  ...(Object.keys(TOTEMS) as (keyof typeof TOTEMS)[]).map((id) =>
    region(`totem-${id}`, `Tótem: ${id}`, totemAt(TOTEMS[id])),
  ),
];

const goal = (
  id: string,
  text: string,
  name: string,
  value: number,
  extra: Record<string, unknown> = {},
) => ({ id, text, type: 'variable', name, op: '>=', value, ...extra });
const objectives = [
  goal(
    'manadas',
    'Rompe el tótem de cada manada: el vado, la cantera, la loma y la perrera',
    'libres',
    4,
  ),
  goal('totems', 'Rompe los tres tótems del cruce, al norte', 'cruce', 3),
  goal('aguantar', 'Aguanta en el cruce lo que manden del norte', 'aguantado', 1, { hidden: true }),
  goal('vecinos', 'Saca a los vecinos del granero, al este del portazgo', 'vecinos', 1, {
    optional: true,
  }),
  goal('muchos', `Acaba con ${MANY} lobos o más`, 'muchos', 1, { optional: true }),
];

const WOLF_TEAM = 'naranja';
const CULT_TEAM = 'rojo';
const characters = [
  { id: 'titoh', name: 'Titoh', portrait: { unit: 'titoh', team: WOLF_TEAM } },
  { id: 'rolca', name: 'RolCa', portrait: { unit: 'rolca', team: WOLF_TEAM } },
  { id: 'can', name: 'Lobo del vado', portrait: { unit: 'can', team: WOLF_TEAM } },
  {
    id: 'picador',
    name: 'Loba de la cantera',
    portrait: { unit: 'colmillo-alto', team: WOLF_TEAM },
  },
  { id: 'tirador', name: 'Lobo de la loma', portrait: { unit: 'colmillar', team: WOLF_TEAM } },
  {
    id: 'jinete',
    name: 'Lobo de la perrera',
    portrait: { unit: 'jinete-de-caos', team: WOLF_TEAM },
  },
  { id: 'querbero', name: 'Querbero', portrait: { unit: 'acolito-despertado', team: CULT_TEAM } },
  { id: 'vecina', name: 'Vecina', portrait: { unit: 'aldeano', team: 'amarillo' } },
];

const dialogs = [
  dialog(
    'inicio',
    'Al otro lado del río',
    ['titoh', 'Pasando el vado hay una manada de los nuestros. Con los ojos rojos.'],
    ['rolca', '¿Y si no nos conocen?'],
    ['titoh', 'No nos van a conocer. Id al tótem. A ellos, ni tocarlos si se puede.'],
  ),
  dialog(
    'vado',
    'Al tótem',
    ['titoh', '¡Al tótem! ¡Cuantos más queden en pie, más seremos!'],
    ['rolca', '¡Que soy yo! ¡El de la pizza!'],
  ),
  dialog(
    'vado-libre',
    'La manada del vado',
    ['can', '¿Titoh? Tengo la cabeza como un bombo.'],
    ['titoh', 'Se pasa. ¿Dónde están los demás?'],
    [
      'can',
      'En la cantera, al oeste. En la loma, al este. Y a los que corren los tienen detrás del portazgo.',
    ],
  ),
  dialog(
    'cantera-pista',
    'Por detrás',
    ['can', 'A la cantera no entréis por el pozo, que están todos picando.'],
    ['can', 'Hay una senda por el bosque, desde la orilla. Sube hasta el tótem por detrás.'],
    ['rolca', '¿Y tú cómo lo sabes?'],
    ['can', 'Por ahí me escapaba a dormir.'],
  ),
  dialog(
    'terraza',
    'Nos han visto',
    ['querbero', '¡Lobos en la terraza! ¡Que suban los de abajo!'],
    ['titoh', 'Antes de que suban. ¡Al tótem!'],
  ),
  dialog(
    'cantera-libre',
    'La manada de la cantera',
    ['picador', '¿Qué hago yo con un pico?'],
    ['titoh', 'Tírale el pico a alguien de rojo.'],
  ),
  dialog(
    'loma-pista',
    'Tienen sed',
    ['rolca', 'Arriba hay diez, y tiran de lejos. No llegamos ni a la mitad.'],
    ['titoh', 'Mira el sendero. Bajan a beber al estanque, y bajan todos.'],
    ['rolca', 'Como nosotros.'],
  ),
  dialog(
    'loma-libre',
    'La manada de la loma',
    ['tirador', 'Os he visto venir desde el vado. No sabía si alegrarme.'],
    ['rolca', '¿Y ahora?'],
    ['tirador', 'Ahora sí.'],
  ),
  dialog(
    'vecinos',
    'Los del granero',
    ['vecina', '¡Lobos! ¡Que vienen los lobos!'],
    ['titoh', 'Venimos a ayudar.'],
    ['vecina', 'Eso dice el lobo en todos los cuentos.'],
    ['rolca', 'Yo soy cocinero.'],
    ['vecina', 'Eso es peor. Tomad, la llave del portillo. Está aquí al lado.'],
  ),
  dialog(
    'portazgo',
    'El portazgo',
    ['titoh', 'Una torre y una puerta. Los canes, a morder la madera.'],
    ['rolca', 'Si alguien nos abriera por otro lado…'],
  ),
  dialog(
    'perrera-pista',
    'A lo que huele',
    ['titoh', 'Los que corren. En campo abierto nos comen.'],
    ['rolca', 'Están olisqueando. Es a mí. Huelo a pizza.'],
    ['titoh', 'Pues ponte en ese prado, y que salgan a olerte.'],
    ['rolca', '¿Y vosotros?'],
    ['titoh', 'Nosotros entramos por donde salgan ellos.'],
  ),
  dialog(
    'olor',
    'El cebo',
    ['rolca', 'Me están oliendo. ¡Me están oliendo mucho!'],
    ['titoh', '¡Ya! ¡A la perrera!'],
  ),
  dialog('hambre', 'Se cansan de oler', ['rolca', '¡Han dejado de oler! ¡Ahora quieren probar!']),
  dialog(
    'perrera-libre',
    'La manada de la perrera',
    ['jinete', '¿De quién es ese olor?'],
    ['rolca', 'Mío.'],
    ['jinete', 'Pues da hambre.'],
  ),
  dialog(
    'tarde',
    'No queda ninguno',
    ['rolca', 'No ha quedado ninguno.'],
    ['titoh', 'A los siguientes llegamos antes.'],
  ),
  dialog(
    'caceria',
    'Una partida de caza',
    ['querbero', '¡Por aquí han pasado! ¡Seguid el rastro!'],
    ['titoh', 'Nos buscan. Mejor que nos encuentren juntos.'],
  ),
  dialog('rolca-cae', 'Una siesta', ['titoh', '¡RolCa! ¡Levanta!'], ['rolca', 'Cinco minutos…']),
  dialog('rolca-vuelve', 'Ya está el horno', ['rolca', 'Ya estoy. He soñado con una cocina.']),
  dialog('socorro', 'Los del Khan', [
    'titoh',
    'Somos pocos. Voy a llamar a los que se quedaron en el bosque.',
  ]),
  dialog(
    'primer-totem',
    'Uno de tres',
    ['titoh', 'Uno menos. Los que no obedecen a este obedecen a los otros dos.'],
    ['rolca', 'Qué lío.'],
  ),
  dialog(
    'contraataque',
    'Lo que viene del norte',
    ['can', '¡Querberos por el camino del norte! ¡Muchos!'],
    ['titoh', '¿Muchos? Contadnos a nosotros.'],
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
const actor = (id: string, kind: string, team: string, [x, y]: Point) => ({ id, kind, team, x, y });
const move = (at: number, duration: number, id: string, [x, y]: Point) => ({
  type: 'move',
  at,
  duration,
  actor: id,
  x,
  y,
});

const TITOH_AT: Point = [START[0] + 0.5, START[1] - 1.5];
const ROLCA_AT: Point = [START[0] + 2.5, START[1] - 0.5];
/** Los que se ven en el cruce al acabar, detrás de los dos. */
const CROWD: readonly (readonly [string, number, number])[] = [
  ['can', -3, 1],
  ['can', -2, 2],
  ['can', -1, 3],
  ['colmillo-alto', 0, 4],
  ['colmillo-alto', 1, 5],
  ['colmillar', -4, 2],
  ['colmillar', -3, 3],
  ['colmillar', -2, 4],
  ['jinete-de-caos', -1, 5],
  ['jinete-de-caos', 0, 6],
  ['can', -5, 3],
  ['can', -4, 4],
  ['colmillo-alto', -3, 5],
  ['colmillar', -2, 6],
  ['cerberin', -5, 6],
];
const END: Point = [58.5, 24.5];

const cinematics = [
  {
    id: 'entrada',
    name: 'Semanas antes',
    actors: [
      { ...actor('titoh', 'titoh', WOLF_TEAM, TITOH_AT), fromMap: true },
      { ...actor('rolca', 'rolca', WOLF_TEAM, ROLCA_AT), fromMap: true },
    ],
    events: [
      fade(0, 0, 1),
      show(0, 'titoh'),
      show(0, 'rolca'),
      camera(0, 0, [START[0] + 0.5, START[1] + 0.5], 2),
      fade(0.2, 1.4, 0),
      line(
        1,
        5.6,
        'narrador',
        'Semanas antes del asedio, al sur de Gonzard. Donde se acaban los bosques del Khan.',
      ),
      camera(6.8, 2, [START[0] + 1.4, START[1] - 1], 2),
      line(
        7.2,
        5.4,
        'titoh',
        'Durotan nos sacó los tótems de la cabeza. En Gonzard quedan manadas que los llevan puestos.',
      ),
      line(13, 2.4, 'rolca', '¿Y está lejos Gonzard?'),
      line(15.8, 1.8, 'titoh', 'Es eso de ahí.'),
      line(18, 2.2, 'rolca', '¿Y la capital?'),
      line(20.6, 1.8, 'titoh', 'Eso ya, sí.'),
      line(22.8, 2.6, 'rolca', '¿Hay comida por el camino?'),
      line(25.8, 1.8, 'titoh', 'Hay Querberos.'),
      line(28, 2.2, 'rolca', 'Eso no es comida.'),
      fade(30.4, 0.6, 1),
      camera(31, 0, [52.5, 124], 1),
      fade(31.1, 0.8, 0),
      line(
        31.4,
        5.2,
        'narrador',
        'Al otro lado del vado los esperaba la primera manada. Pero no los esperaba a ellos.',
      ),
      fade(37, 0.8, 1),
      camera(37.9, 0, [START[0] + 0.5, START[1] - 1], 1),
      fade(38, 0.8, 0),
    ],
  },
  {
    id: 'cruce',
    name: 'Tres tótems',
    actors: [],
    events: [
      fade(0, 0, 0),
      camera(0, 0, [CROSS[0], CROSS[1] + 1], 1),
      line(0.4, 3, 'can', 'La gran manada. Está en medio, y los tótems por fuera.'),
      camera(3.6, 2.4, [TOTEMS.tropa[0] + 1, TOTEMS.tropa[1] + 2], 2),
      line(4, 3.8, 'titoh', 'Cada uno manda en unos cuantos. Rodeadla. De uno en uno.'),
      camera(8, 2.4, [TOTEMS.grandes[0] + 1, TOTEMS.grandes[1] + 4], 2),
      line(10.6, 2.6, 'rolca', '¿Y los grandes?'),
      line(13.4, 2.4, 'titoh', 'Los grandes, al final.'),
      fade(16, 0.4, 0),
    ],
  },
  {
    id: 'final',
    name: 'Una cocina',
    actors: [
      actor('titoh', 'titoh', WOLF_TEAM, [END[0], END[1] + 6]),
      actor('rolca', 'rolca', WOLF_TEAM, [END[0] + 2.4, END[1] + 7]),
      ...CROWD.map(([kind, dx, dy], k) =>
        actor(`lobo-${k}`, kind, WOLF_TEAM, [END[0] + dx + 0.5, END[1] + dy + 6]),
      ),
    ],
    events: [
      fade(0, 0, 1),
      show(0, 'titoh'),
      show(0, 'rolca'),
      ...CROWD.map((_, k) => show(0, `lobo-${k}`)),
      camera(0, 0, [END[0], END[1] + 2], 2),
      fade(0.2, 1.2, 0),
      move(0.4, 4.6, 'titoh', END),
      move(0.6, 4.8, 'rolca', [END[0] + 2.2, END[1] + 0.8]),
      ...CROWD.map(([, dx, dy], k) =>
        move(0.6 + (k % 5) * 0.15, 4.6, `lobo-${k}`, [END[0] + dx + 0.5, END[1] + dy + 0.6]),
      ),
      line(
        1,
        5,
        'narrador',
        'Desde el cruce ya se veía la capital. Y delante de la capital, un cerco.',
      ),
      camera(6.2, 1.8, [END[0] + 1, END[1] - 0.6], 2),
      line(6.8, 2, 'rolca', '¿Queda mucho?'),
      line(9.2, 3, 'titoh', 'Lo mismo que antes. Pero cuesta arriba.'),
      line(12.6, 2.2, 'rolca', '¿Y cuántos somos ya?'),
      line(15.2, 2.2, 'titoh', 'Muchos.'),
      line(17.8, 3.2, 'rolca', 'Pues con tantas bocas hace falta una cocina.'),
      line(21.4, 2, 'titoh', 'Una aldea.'),
      line(23.8, 2.8, 'rolca', 'Eso. Una cocina con una aldea.'),
      camera(26.8, 2.4, [END[0] - 2, END[1] + 3], 1),
      line(
        27.2,
        5.4,
        'narrador',
        'Y en mitad de Gonzard, los lobos hicieron una cosa que no habían hecho nunca. Quedarse.',
      ),
      fade(33, 1.8, 1),
    ],
  },
];

// --- Triggers ------------------------------------------------------------------------------

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const second = at(1, true);
const spawn = (player: number, troops: Troops, where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const order = (player: number, from: string | null, to: string, attack = true) => ({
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
const stands = (id: keyof typeof TOTEMS) => count(2, 'totem-del-culto', `totem-${id}`, '>=', 1);
const fallen = (id: keyof typeof TOTEMS) => count(2, 'totem-del-culto', `totem-${id}`, '=', 0);
const arrives = (where: string, op = '>=', n = 1) => count(1, null, where, op, n);
const join = (player: number, kind: string | null = null) => ({
  type: 'changeOwner',
  player,
  kind,
  region: null,
  to: 1,
  buildings: false,
});

const NAMES: Record<Pack, string> = {
  vado: 'La manada del vado',
  cantera: 'La manada de la cantera',
  loma: 'La manada de la loma',
  perrera: 'La manada de la perrera',
};
/** Los sitios del mapa, para saber dónde anda Titoh: allí van a cazarlo y allí vuelve su gente. */
const PLACES = [
  'linde',
  'vado',
  'cantera',
  'terraza',
  'cerca-loma',
  'granero',
  'ante-portazgo',
  'portazgo',
  'cerca-perrera',
  'perrera',
  'cruce',
] as const;
/** Lo que sale a cazar, según cuántas manadas se han soltado ya. */
const HUNTS: readonly Troops[] = [
  [
    ['acolito-despertado', 3],
    ['blodpum', 1],
  ],
  [
    ['acolito-despertado', 4],
    ['blodpum', 2],
  ],
  [
    ['acolito-despertado', 5],
    ['blodpum', 2],
    ['portaplagas', 1],
  ],
  [
    ['acolito-despertado', 7],
    ['sangriento', 2],
    ['blodpum', 3],
    ['portaplagas', 1],
  ],
];
const LAST_WAVES: readonly Troops[] = [
  [
    ['acolito-despertado', 8],
    ['blodpum', 2],
  ],
  [
    ['acolito-despertado', 8],
    ['flagelante', 6],
    ['portaplagas', 3],
  ],
  [
    ['acolito-despertado', 10],
    ['flagelante', 5],
    ['sangriento', 2],
    ['blodpum', 3],
    ['portaplagas', 1],
    ['portador-de-brasas', 1],
  ],
];
const CROSS_KINDS: Record<(typeof CROSS_TOTEMS)[number], readonly string[]> = {
  canes: ['can'],
  tropa: ['colmillo-alto', 'colmillar'],
  grandes: ['cerberin', 'rompehuesos', 'carcelero-de-bestias'],
};

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('inicio')],
  },
  {
    id: 'consejo',
    name: 'Consejo: los lobos se curan solos',
    event: at(20),
    actions: [message('Sin aldea no hay repuestos. Pero un lobo al que no pegan se cura solo')],
  },
  {
    id: 'cerca-vado',
    name: 'Al pasar el vado',
    event: { type: 'enterRegion', player: 1, kind: null, region: 'vado' },
    actions: [say('vado')],
  },

  // --- Las cuatro manadas ---
  ...PACKS.flatMap((pack) => [
    {
      id: `libre-${pack}`,
      name: `${NAMES[pack]} queda libre`,
      event: second,
      conditions: [fallen(pack), count(OWNER[pack], null, null, '>=', 1)],
      actions: [
        join(OWNER[pack]),
        set(`libre-${pack}`, 1),
        say(`${pack}-libre`),
        message(`${NAMES[pack]} se une a Titoh`),
      ],
    },
    {
      id: `tarde-${pack}`,
      name: `${NAMES[pack]}: no queda ninguno`,
      event: second,
      conditions: [
        fallen(pack),
        variable(`libre-${pack}`, '=', 0),
        count(OWNER[pack], null, null, '=', 0),
      ],
      actions: [set(`libre-${pack}`, 1), say('tarde')],
    },
    {
      id: `cuenta-${pack}`,
      name: `${NAMES[pack]}: cuenta`,
      event: { type: 'variable', name: `libre-${pack}`, op: '>=', value: 1 },
      actions: [add('libres', 1)],
    },
  ]),

  // --- La cantera ---
  {
    id: 'cantera-pista',
    name: 'La senda de la cantera',
    event: { type: 'variable', name: 'libre-vado', op: '>=', value: 1 },
    conditions: [stands('cantera'), count(1, 'can', null, '>=', 1)],
    actions: [say('cantera-pista')],
  },
  {
    id: 'terraza',
    name: 'Los ven en la terraza',
    event: { type: 'enterRegion', player: 1, kind: null, region: 'terraza' },
    conditions: [stands('cantera'), count(4, null, null, '>=', 1)],
    actions: [say('terraza')],
  },
  {
    id: 'terraza-cuenta',
    name: 'Lo que tardan en subir',
    event: second,
    once: false,
    conditions: [stands('cantera'), arrives('terraza')],
    actions: [add('terraza', 1)],
  },
  {
    id: 'terraza-suben',
    name: 'Sube la manada de la cantera',
    event: { type: 'variable', name: 'terraza', op: '>=', value: CLIMB },
    conditions: [stands('cantera')],
    actions: [order(4, null, 'terraza'), message('La manada de la cantera sube a la terraza')],
  },

  // --- La loma ---
  {
    id: 'loma-pista',
    name: 'Se ve la loma',
    event: { type: 'enterRegion', player: 1, kind: null, region: 'cerca-loma' },
    conditions: [stands('loma')],
    actions: [say('loma-pista'), set('loma-vista', 1), set('sed', THIRST - 12)],
  },
  {
    id: 'sed',
    name: 'La sed (desde que se ve la loma)',
    event: second,
    once: false,
    conditions: [stands('loma'), variable('loma-vista', '=', 1)],
    actions: [add('sed', 1)],
  },
  {
    id: 'bajan',
    name: 'Bajan a beber',
    event: second,
    once: false,
    conditions: [stands('loma'), variable('sed', '=', THIRST), count(5, null, null, '>=', 1)],
    actions: [
      order(5, null, 'abrevadero', false),
      message('La manada de la loma baja a beber al estanque'),
    ],
  },
  {
    id: 'suben',
    name: 'Vuelven a la loma',
    event: second,
    once: false,
    conditions: [stands('loma'), variable('sed', '>=', THIRST + DRINKS)],
    actions: [
      set('sed', 0),
      order(5, null, 'loma'),
      message('La manada de la loma vuelve a subir'),
    ],
  },

  // --- Los vecinos y el portazgo ---
  {
    id: 'vecinos',
    name: 'Los vecinos del granero',
    event: second,
    conditions: [arrives('granero'), count(2, null, 'granero', '=', 0)],
    actions: [
      set('vecinos', 1),
      say('vecinos'),
      {
        type: 'changeOwner',
        player: 2,
        kind: 'puerta',
        region: 'portillo',
        to: 8,
        buildings: true,
      },
      message('El portillo del este está abierto'),
    ],
  },
  {
    id: 'portazgo',
    name: 'Delante del portazgo',
    event: { type: 'enterRegion', player: 1, kind: null, region: 'ante-portazgo' },
    conditions: [variable('vecinos', '=', 0), count(2, 'puerta', 'puerta', '=', 3)],
    actions: [say('portazgo')],
  },

  {
    id: 'portazgo-libre',
    name: 'El portazgo se queda sin Querberos',
    event: second,
    conditions: [arrives('portazgo'), count(2, null, 'portazgo', '=', 0)],
    actions: [
      {
        type: 'changeOwner',
        player: 2,
        kind: null,
        region: 'paso',
        to: 8,
        buildings: true,
      },
      message('Los vecinos se quedan con el portazgo: la puerta está abierta'),
    ],
  },

  // --- La perrera ---
  {
    id: 'perrera-pista',
    name: 'Se ve la perrera',
    event: { type: 'enterRegion', player: 1, kind: null, region: 'cerca-perrera' },
    conditions: [stands('perrera'), count(6, null, null, '>=', 1)],
    actions: [say('perrera-pista')],
  },
  {
    id: 'huelen',
    name: 'Salen a oler a RolCa',
    event: second,
    once: false,
    conditions: [
      stands('perrera'),
      count(1, 'rolca', 'prado', '>=', 1),
      count(6, null, null, '>=', 1),
      variable('olor', '<', SNIFF),
    ],
    actions: [add('olor', 1), order(6, null, 'prado', false)],
  },
  {
    id: 'olor',
    name: 'Los tiene encima',
    event: { type: 'variable', name: 'olor', op: '>=', value: 9 },
    conditions: [stands('perrera')],
    actions: [say('olor')],
  },
  {
    id: 'hambre',
    name: 'Se cansan de oler',
    event: { type: 'variable', name: 'olor', op: '>=', value: SNIFF },
    conditions: [stands('perrera')],
    actions: [order(6, null, 'prado'), say('hambre')],
  },
  {
    id: 'vuelven',
    name: 'Vuelven a la perrera',
    event: second,
    once: false,
    conditions: [
      stands('perrera'),
      variable('olor', '>=', 1),
      count(1, 'rolca', 'prado', '=', 0),
      count(1, null, 'cerca-perrera', '=', 0),
    ],
    actions: [set('olor', 0), order(6, null, 'perrera', false)],
  },

  // --- El cruce ---
  {
    id: 'cruce',
    name: 'Se ve el cruce',
    event: { type: 'enterRegion', player: 1, kind: null, region: 'cruce' },
    actions: [{ type: 'cinematic', cinematic: 'cruce' }],
  },
  // El cuerno: si los ven junto a un tótem, al rato acude la manada del centro.
  ...CROSS_TOTEMS.flatMap((id) => [
    {
      id: `cuerno-${id}`,
      name: `Los ven junto a un tótem del cruce: ${id}`,
      event: second,
      once: false,
      conditions: [stands(id), arrives(`cerca-${id}`)],
      actions: [add(`cuerno-${id}`, 1)],
    },
    {
      id: `acude-${id}`,
      name: `Acude la gran manada: ${id}`,
      event: { type: 'variable', name: `cuerno-${id}`, op: '>=', value: HORN },
      conditions: [stands(id), count(7, null, null, '>=', 1)],
      actions: [order(7, null, `cerca-${id}`), message('Suena el cuerno: acude la gran manada')],
    },
  ]),
  ...CROSS_TOTEMS.map((id) => ({
    id: `cruce-${id}`,
    name: `Cae el tótem del cruce: ${id}`,
    event: second,
    conditions: [fallen(id)],
    actions: [...CROSS_KINDS[id].map((kind) => join(7, kind)), add('cruce', 1)],
  })),
  {
    id: 'primer-totem',
    name: 'El primero de los tres',
    event: { type: 'variable', name: 'cruce', op: '>=', value: 1 },
    conditions: [variable('cruce', '<', 3)],
    actions: [say('primer-totem')],
  },
  {
    id: 'contraataque',
    name: 'Lo que viene del norte',
    event: { type: 'variable', name: 'cruce', op: '>=', value: 3 },
    // El objetivo, a la vez que cae el último: un segundo sin ninguno y se daría por ganada.
    actions: [{ type: 'showObjective', objective: 'aguantar' }, say('contraataque')],
  },
  {
    id: 'reloj',
    name: 'El reloj del final',
    event: second,
    once: false,
    conditions: [variable('cruce', '>=', 3)],
    actions: [add('reloj', 1)],
  },
  ...WAVES.map((after, k) => ({
    id: `oleada-${k + 1}`,
    name: `Oleada ${k + 1} del norte`,
    event: { type: 'variable', name: 'reloj', op: '>=', value: after },
    actions: [
      ...spawn(2, LAST_WAVES[k]!, 'norte'),
      order(2, 'norte', 'centro-cruce'),
      message(`Oleada ${k + 1} de ${WAVES.length} por el camino del norte`),
    ],
  })),
  {
    // Los rezagados también acuden: que nadie tenga que buscar al último por las esquinas.
    id: 'rezagados',
    name: 'Los que quedan en el cruce van al centro',
    event: second,
    once: false,
    conditions: [variable('reloj', '>=', WAVES[2] + 25)],
    actions: [order(2, 'cruce', 'centro-cruce'), set('reloj', WAVES[2] + 10)],
  },
  {
    id: 'aguantado',
    name: 'No queda ninguno en el cruce',
    event: second,
    conditions: [
      variable('reloj', '>=', WAVES[2] + 10),
      count(2, null, 'cruce', '=', 0),
      count(2, null, 'norte', '=', 0),
    ],
    actions: [set('aguantado', 1)],
  },
  {
    id: 'muchos',
    name: `Con ${MANY} lobos o más`,
    event: { type: 'variable', name: 'aguantado', op: '>=', value: 1 },
    conditions: [count(1, null, null, '>=', MANY)],
    actions: [set('muchos', 1)],
  },

  // --- Dónde anda Titoh ---
  ...PLACES.map((place, k) => ({
    id: `rastro-${place}`,
    name: `Titoh está en: ${place}`,
    event: second,
    once: false,
    conditions: [count(1, 'titoh', place, '>=', 1)],
    actions: [set('rastro', k)],
  })),

  // --- Las partidas de caza ---
  {
    id: 'caza-reloj',
    name: 'Cada cuánto salen a cazar',
    event: second,
    once: false,
    conditions: [variable('libres', '>=', 1), variable('cruce', '<', 3)],
    actions: [add('caza', 1)],
  },
  ...HUNTS.map((troops, k) => ({
    id: `caza-${k + 1}`,
    name: `Partida de caza ${k + 1}`,
    event: second,
    once: false,
    conditions: [variable('caza', '>=', HUNT_EVERY), variable('libres', '=', k + 1)],
    actions: [...spawn(2, troops, 'caseta'), set('sale', 1)],
  })),
  ...PLACES.map((place, k) => ({
    id: `caza-va-${place}`,
    name: `La partida va hacia: ${place}`,
    event: second,
    once: false,
    conditions: [variable('sale', '>=', 1), variable('rastro', '=', k)],
    actions: [order(2, 'caseta', place)],
  })),
  {
    id: 'caceria',
    name: 'La primera partida',
    event: second,
    conditions: [variable('sale', '>=', 1)],
    actions: [say('caceria')],
  },
  {
    id: 'caza-sale',
    name: 'Sale la partida',
    event: second,
    once: false,
    conditions: [variable('sale', '>=', 1)],
    actions: [set('sale', 0), set('caza', 0), message('Sale una partida de caza detrás de Titoh')],
  },

  // --- RolCa y los refuerzos del Khan ---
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
  ...PLACES.map((where, k) => ({
    id: `rolca-vuelve-${k}`,
    name: `RolCa se despierta: ${where}`,
    event: second,
    once: false,
    conditions: [variable('siesta', '>', NAP), variable('rastro', '=', k)],
    actions: [
      set('siesta', 0),
      ...spawn(1, [['rolca', 1]], where),
      message('RolCa se ha despertado y ha ido a buscar a Titoh'),
    ],
  })),
  {
    id: 'rolca-vuelve',
    name: 'La primera vez que vuelve',
    event: { type: 'variable', name: 'siesta', op: '>=', value: NAP },
    actions: [say('rolca-vuelve')],
  },
  {
    id: 'socorro-espera',
    name: 'Lo que tardan los del Khan en poder bajar otra vez',
    event: second,
    once: false,
    conditions: [variable('socorro', '<', HELP_EVERY)],
    actions: [add('socorro', 1)],
  },
  {
    id: 'socorro-primero',
    name: 'La primera vez que bajan',
    event: second,
    conditions: [variable('socorro', '>=', HELP_EVERY), count(1, null, null, '<=', FEW)],
    actions: [say('socorro')],
  },
  ...PLACES.map((where, k) => ({
    id: `socorro-${k}`,
    name: `Bajan seis del Khan: ${where}`,
    event: second,
    once: false,
    conditions: [
      variable('socorro', '>=', HELP_EVERY),
      variable('rastro', '=', k),
      count(1, null, null, '<=', FEW),
    ],
    actions: [
      set('socorro', 0),
      ...spawn(
        1,
        [
          ['can', 4],
          ['colmillo-alto', 2],
        ],
        where,
      ),
      message('Llegan seis lobos más del Khan'),
    ],
  })),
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
  age: string | null = 'etapa-serrana',
) => ({
  id,
  name,
  team,
  race,
  side,
  resources: { comida: 0, madera: 0, oro: 0 },
  ai: null,
  age,
});

// El portazgo, las casas y la cantera son de Gonzard: la torre del cruce la han puesto los Querberos.
s.builtBy('sergones', (b) => b.owner === 2 && (b.kind !== 'torre' || b.y > 48));

writeMap(
  'src/data/campaigns/durotan/desde-el-sur.json',
  s.map({
    name: 'Desde el sur',
    description:
      'Acto 3, misión 29. Semanas antes del asedio, Titoh sale de los bosques del Khan con unos pocos lobos. En el sur de Gonzard quedan manadas con los ojos rojos: rompe sus tótems y se te unirán los que sigan en pie. Sin aldea y sin repuestos.',
    heights,
    players: [
      player(1, 'La manada de Titoh', WOLF_TEAM, 'lohloboh', 1),
      player(2, 'Los Querberos del sur', CULT_TEAM, 'querberos', 2),
      // Sin edad: las manadas pequeñas pelean a medias, y mejoran al pasarse a la de Titoh.
      ...PACKS.map((pack) => player(OWNER[pack], NAMES[pack], CULT_TEAM, 'lohloboh', 2, null)),
      player(7, 'La gran manada', CULT_TEAM, 'lohloboh', 2),
      player(8, 'Los vecinos', 'amarillo', 'sergones', 1),
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'titoh' }],
    variables: Object.fromEntries(
      [
        'libres',
        'rastro',
        ...PACKS.map((pack) => `libre-${pack}`),
        'terraza',
        'loma-vista',
        'sed',
        'olor',
        'vecinos',
        'cruce',
        ...CROSS_TOTEMS.map((id) => `cuerno-${id}`),
        'reloj',
        'aguantado',
        'muchos',
        'caza',
        'sale',
        'siesta',
        'socorro',
      ].map((name) => [name, 0]),
    ),
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
