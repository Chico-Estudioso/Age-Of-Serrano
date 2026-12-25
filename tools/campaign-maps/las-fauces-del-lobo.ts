/**
 * M16 «Las Fauces del Lobo» (acto 2, misión 15): el gran asedio. La gran ciudad
 * de los Lohloboh está al fondo de un valle entre dos paredes de roca que se
 * cierran como unas fauces. Tres murallas, una dentro de otra, cruzan el valle;
 * al fondo, la capital, donde LaYahYah tiene a Titoh con los ojos rojos.
 *
 * Uso: node tools/campaign-maps/las-fauces-del-lobo.ts && npm test
 *
 * - Durotan acampa al sur, fuera de la primera muralla, ya en la Etapa Serrana,
 *   con RolCa, Elma y Ledal.
 * - Los lobos de Titoh (jugador 3, sin IA, en la Nueva Era: no se regeneran)
 *   guardan las dos primeras murallas y su ciudad; los querberos de LaYahYah
 *   (jugador 2) tienen la capital, con su muralla. Su IA es la fácil: sus
 *   ataques son pequeños, porque lo duro son las murallas.
 * - Cada muralla abre el objetivo de la siguiente: romper una puerta de la
 *   primera, una de la segunda y la de la capital. Al caer cada una, salen de
 *   la siguiente a recuperarla; y, mientras Titoh no vuelva en sí, cada cuatro
 *   minutos baja una manada al campamento desde la muralla que aguante, más
 *   grande a los 15 minutos y otra vez a los 30.
 * - Es la gran batalla del acto (fase 13: 50–60 minutos). Hay torres en las
 *   puertas y, en la capital, la fortaleza de Titoh. Mientras aguanten todas sus
 *   puertas, cada muralla repone su guardia cada minuto, y la capital, hasta el
 *   aullido, repone la suya (como mucho 15 veces). Durotan empieza con poca
 *   tropa, pero con oro y madera para una partida larga.
 * - Con la capital abierta, RolCa, Elma y Ledal tienen que llegar los tres hasta
 *   Titoh y aullarle (cinemática «El aullido»): vuelve en sí y se pasa a
 *   Durotan con sus lobos y su ciudad. Queda destruir el centro urbano querbero
 *   de la capital. Si cae uno de los tres, vuelve al campamento al minuto; se
 *   pierde si cae Durotan.
 * - Al ganar, LaYahYah huye por detrás de la capital (cinemática «La huida»).
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';

const W = 192;
const H = 192;
const s = new Sketch(W, H, 'h', 16);
const random = seeded(1616);

// --- Las Fauces: el valle entre dos paredes de roca ------------------------------

const MID = 96;
/** Dónde acaba el valle por el norte y dónde se abre al llano. */
const TOP = 28;
const MOUTH = 146;
/** Medio ancho del valle en cada fila: se abre hacia el sur, con la pared algo torcida. */
const halfWidth = (y: number) => 20 + ((y - 30) * 16) / 110 + 1.5 * Math.sin(y / 6);
const inValley = (x: number, y: number) =>
  y >= TOP && y <= MOUTH && Math.abs(x + 0.5 - MID) <= halfWidth(y);
/** Lo ancha que es la pared de roca a cada lado. */
const CLIFF = 8;

s.paint((x, y) => {
  if (inValley(x, y)) return null;
  const dx = Math.abs(x + 0.5 - MID);
  // Las dos mandíbulas, con la punta redondeada sobre el llano.
  if (y >= TOP - CLIFF && y <= MOUTH && dx <= halfWidth(Math.max(y, TOP)) + CLIFF) return 'r';
  if (y > MOUTH && y <= MOUTH + 5) {
    const tip = halfWidth(MOUTH) + CLIFF / 2;
    const r = Math.hypot((dx - tip) / (CLIFF / 2 + 0.5), (y - MOUTH) / 5);
    if (r <= 1) return 'r';
  }
  return null;
});

// Caminos de tierra: del campamento a la primera muralla y, por dentro, de puerta en puerta.
const ROAD: Point[] = [
  [MID, 168],
  [MID, 134],
  [MID, 116],
  [82, 104],
  [82, 98],
  [MID, 84],
  [110, 98],
  [110, 104],
  [MID, 116],
];
s.band(ROAD.slice(0, 3), [[1.4, 't', 'h']]);
s.band(ROAD.slice(2, 6), [[1.2, 't', 'h']]);
s.band(ROAD.slice(5), [[1.2, 't', 'h']]);
s.band(
  [
    [MID, 84],
    [MID, 60],
  ],
  [[1.2, 't', 'h']],
);
s.band(
  [
    [74, 134],
    [74, 146],
    [86, 156],
  ],
  [[1, 't', 'h']],
);
s.band(
  [
    [118, 134],
    [118, 146],
    [106, 156],
  ],
  [[1, 't', 'h']],
);

// --- Las tres murallas --------------------------------------------------------

/** Las casillas del valle en una fila, de pared a pared. */
const across = (y: number): [number, number] => {
  let x0 = 0;
  while (!inValley(x0, y)) x0++;
  let x1 = W - 1;
  while (!inValley(x1, y)) x1--;
  return [x0, x1];
};

/** Una muralla que cruza el valle de pared a pared, con sus puertas. */
const crossWall = (owner: number, y: number, gates: readonly number[]) => {
  const [x0, x1] = across(y);
  for (let x = x0; x <= x1; x++) {
    s.set(x, y, 'h');
    s.building(owner, gates.includes(x) ? 'puerta' : 'muralla', x, y);
  }
};

const WALL_1 = 134;
const GATES_1 = [74, MID, 118];
const WALL_2 = 98;
const GATES_2 = [82, 110];
/** La capital: su muralla, con una sola puerta, al sur. */
const CAPITAL: Rect = [80, 34, 112, 60];
const CAPITAL_GATE: Point = [MID, CAPITAL[3]];

// Bajo las murallas, la tierra pisada.
for (const y of [WALL_1, WALL_2]) {
  const [x0, x1] = across(y);
  s.rect([x0, y - 1, x1, y + 1], 't', 'h');
}
s.rect(CAPITAL, 't', 'h');
s.rect([CAPITAL[0] + 1, CAPITAL[1] + 1, CAPITAL[2] - 1, CAPITAL[3] - 1], 'h');

crossWall(3, WALL_1, GATES_1);
crossWall(3, WALL_2, GATES_2);
s.wall(2, CAPITAL, [CAPITAL_GATE]);
// Torres junto a las puertas, por dentro: cuatro en la primera muralla (dos en la del
// centro), una en cada puerta de la segunda y dos a los lados de la de la capital.
s.building(3, 'torre', MID - 4, WALL_1 - 3);
s.building(3, 'torre', MID + 3, WALL_1 - 3);
s.building(3, 'torre', GATES_1[0]! + 3, WALL_1 - 3);
s.building(3, 'torre', GATES_1[2]! - 4, WALL_1 - 3);
s.building(3, 'torre', GATES_2[0]! + 3, WALL_2 - 3);
s.building(3, 'torre', GATES_2[1]! - 4, WALL_2 - 3);
s.building(2, 'torre', MID - 7, CAPITAL[3] - 2);
s.building(2, 'torre', MID + 5, CAPITAL[3] - 2);
// La fortaleza de Titoh, dentro de la capital y a tiro de su puerta: es de los lobos,
// así que dispara a Durotan hasta el aullido y a los querberos después.
s.building(3, 'fortaleza', 99, 50);

// --- Dentro del valle -------------------------------------------------------------

// Bosquecillos entre las murallas: madera para quien la quiera, y algo de sombra.
for (const [x, y, rx, ry] of [
  [70, 120, 4, 3],
  [122, 118, 4, 3],
  [66, 108, 3, 3],
  [126, 108, 3, 3],
  [74, 84, 3, 3],
  [118, 86, 3, 3],
  [72, 70, 3, 2],
  [120, 72, 3, 2],
] as const) {
  s.forest(x, y, rx, ry, 0.6);
}

// La ciudad de los lobos (jugador 3), entre la segunda muralla y la capital.
s.building(3, 'cuartel', 86, 76);
s.building(3, 'casa', 78, 88);
s.building(3, 'casa', 112, 88);
s.building(3, 'casa', 104, 74);
s.building(3, 'almacen', 114, 66);
s.node('mina-oro', 80, 66, { amount: 2500 });
s.node('mina-oro', 108, 90, { amount: 2500 });
// Las madrigueras, entre la primera y la segunda muralla.
s.building(3, 'casa', 80, 124);
s.building(3, 'casa', 110, 124);
s.building(3, 'casa', 88, 110);
s.node('mina-oro', 104, 108, { amount: 2000 });
for (const [x, y] of [
  [100, 126],
  [101, 127],
  [102, 126],
  [92, 126],
  [91, 127],
] as const) {
  s.node('arbusto-bayas', x, y);
}

// La capital de LaYahYah (jugador 2): su centro urbano va primero, es la casa de la IA.
const TOWN: Point = [95, 42];
s.building(2, 'centro-urbano', TOWN[0], TOWN[1]);
s.building(2, 'cuartel', 85, 50);
s.building(2, 'cuartel', 105, 50);
s.building(2, 'casa', 83, 37);
s.building(2, 'casa', 107, 37);
s.building(2, 'casa', 83, 44);
s.building(2, 'casa', 108, 44);
s.building(2, 'almacen', 101, 37);
s.building(2, 'granja', 88, 56);
s.building(2, 'granja', 103, 56);
s.building(2, 'totem-del-culto', 92, 57);
s.building(2, 'totem-del-culto', 99, 57);
s.node('mina-oro', 88, 36, { amount: 3000 });
s.node('mina-oro', 103, 46, { amount: 2000 });
for (const [x, y] of [
  [90, 46],
  [91, 47],
  [90, 48],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.row(2, 'aldeano', 92.5, 46.5, 4);
s.row(2, 'aldeano', 90.5, 38.5, 3);
s.row(2, 'aldeano', 99.5, 40.5, 3);
// La guarnición de la capital, detrás de la puerta.
s.row(2, 'acolito-despertado', 92.5, 54.5, 7);
s.row(2, 'sangriento', 93.5, 53.5, 3);
s.row(2, 'blodpum', 92.5, 52.5, 4, [1.5, 0]);
s.unit(2, 'portador-de-brasas', 89.5, 54.5);
s.unit(2, 'portaplagas', 102.5, 54.5);

// Titoh, con los ojos rojos, al fondo de la capital (jugador 3: es de los lobos).
const TITOH: Point = [96.5, 39.5];
s.unit(3, 'titoh', TITOH[0], TITOH[1]);

// La guardia de los lobos: en cada puerta y en las madrigueras.
const pack = (x: number, y: number, troops: [string, number][]) => {
  let k = 0;
  for (const [kind, count] of troops) {
    for (let n = 0; n < count; n++, k++) {
      s.unit(3, kind, x - 2 + (k % 5) * 1.2, y - 1 + Math.floor(k / 5) * 1.2);
    }
  }
};
// Primera muralla (por dentro): mucha guardia en el centro, menos a los lados.
pack(MID, WALL_1 - 4, [
  ['can', 3],
  ['aullador', 1],
  ['colmillo-alto', 2],
  ['colmillar', 3],
]);
for (const x of [GATES_1[0]!, GATES_1[2]!]) {
  pack(x, WALL_1 - 4, [
    ['can', 3],
    ['colmillo-alto', 1],
    ['colmillar', 2],
  ]);
}
// Las madrigueras.
pack(MID, 120, [
  ['can', 3],
  ['colmillar', 2],
]);
// Segunda muralla.
for (const x of GATES_2) {
  pack(x, WALL_2 - 4, [
    ['can', 2],
    ['colmillo-alto', 1],
    ['colmillar', 2],
  ]);
}
// La ciudad de los lobos, con un Rompehuesos en la plaza.
pack(MID, 80, [
  ['rompehuesos', 1],
  ['can', 1],
  ['colmillar', 2],
]);

// --- El campamento de Durotan (jugador 1), al sur ----------------------------------

const CAMP: Point = [94, 170];
s.building(1, 'centro-urbano', CAMP[0], CAMP[1]);
s.building(1, 'casa', 86, 166);
s.building(1, 'casa', 86, 172);
s.building(1, 'casa', 102, 166);
s.building(1, 'casa', 102, 172);
s.building(1, 'cuartel', 89, 160);
s.building(1, 'cuartel', 100, 160);
s.building(1, 'almacen', 80, 178);
s.building(1, 'granero', 106, 178);
s.building(1, 'granja', 90, 176);
s.building(1, 'granja', 94, 176);
s.building(1, 'granja', 98, 176);

const DUROTAN: Point = [95.5, 157.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.unit(1, 'rolca', DUROTAN[0] - 1.5, DUROTAN[1] + 1);
s.unit(1, 'elma', DUROTAN[0] + 1.5, DUROTAN[1] + 1);
s.unit(1, 'ledal', DUROTAN[0] + 3, DUROTAN[1] + 1);
s.row(1, 'aldeano', 91.5, 174.5, 7);
s.row(1, 'aldeano', 91.5, 180.5, 7);
// Poca tropa al empezar: la que haga falta se entrena en el campamento.
s.row(1, 'soldado', 88.5, 154.5, 4);
s.row(1, 'lancero', 98.5, 154.5, 2);
s.row(1, 'arquero', 88.5, 152.5, 2);
s.row(1, 'jinete', 98.5, 152.5, 2);

// Recursos del campamento, para una partida larga: oro, bayas, caza y dos bosques.
s.node('mina-oro', 76, 166, { amount: 4000 });
s.node('mina-oro', 114, 168, { amount: 4000 });
s.node('mina-oro', 96, 186, { amount: 4000 });
for (const [x, y] of [
  [108, 160],
  [109, 161],
  [110, 160],
  [108, 162],
  [111, 162],
] as const) {
  s.node('arbusto-bayas', x, y);
}
for (const [x, y] of [
  [74, 158],
  [118, 156],
  [70, 182],
] as const) {
  s.node('carne', x, y);
}
// Los bosques, a unas 20 casillas del centro urbano: a mano para los leñadores.
const campKeep: Rect[] = [[78, 150, 114, 189]];
s.forest(62, 178, 16, 11, 0.55, { keep: campKeep });
s.forest(130, 178, 16, 11, 0.55, { keep: campKeep });

// Fuera de las fauces: bosque espeso hasta la roca, con dos claros de oro a los lados
// a los que se llega por una senda desde el campamento.
const sideKeep: Rect[] = [
  [22, 112, 38, 126],
  [154, 112, 170, 126],
];
s.band(
  [
    [70, 152],
    [50, 140],
    [32, 124],
  ],
  [[1.2, 't', 'h']],
);
s.band(
  [
    [122, 152],
    [142, 140],
    [160, 124],
  ],
  [[1.2, 't', 'h']],
);
const kept = (x: number, y: number) =>
  [...sideKeep, ...campKeep].some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
for (let y = 0; y < 150; y++) {
  for (let x = 0; x < W; x++) {
    if (s.at(x, y) !== 'h' || inValley(x, y) || kept(x, y)) continue;
    if (random() < 0.42) s.node('arbol', x, y, { strict: false });
  }
}
// Dentro del valle, árboles al pie de las paredes (no junto a las murallas).
for (let y = TOP; y <= MOUTH; y++) {
  if ([WALL_1, WALL_2].some((w) => Math.abs(y - w) <= 3)) continue;
  for (let x = 0; x < W; x++) {
    if (!inValley(x, y) || s.at(x, y) !== 'h') continue;
    const edge = halfWidth(y) - Math.abs(x + 0.5 - MID);
    if (edge < 3.5 && random() < 0.6 - edge * 0.15) s.node('arbol', x, y, { strict: false });
  }
}
s.node('mina-oro', 29, 118, { amount: 3000 });
s.node('mina-oro', 161, 118, { amount: 3000 });
for (const [x, y] of [
  [26, 122],
  [27, 123],
  [166, 122],
  [165, 123],
] as const) {
  s.node('carne', x, y);
}
// Unos árboles sueltos por el llano del sur.
for (let k = 0; k < 40; k++) {
  const x = Math.floor(random() * W);
  const y = 150 + Math.floor(random() * 40);
  if (x > 68 && x < 124) continue;
  s.node('arbol', x, y, { strict: false });
}

// --- Relieve: el valle sube hacia la capital; las paredes, muy por encima ------------

const heights = s.heights((x, y) => {
  const tx = Math.min(W - 1, Math.max(0, x));
  const ty = Math.min(H - 1, Math.max(0, y));
  if (s.at(tx, ty) === 'r') return 6;
  if (inValley(tx, ty)) return Math.max(0, Math.min(3, (MOUTH - y) / 28));
  return 0;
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

const wallStrip = (y: number): Rect => {
  const [x0, x1] = across(y);
  return [x0, y - 1, x1, y + 1];
};
const regions = [
  region('campamento', 'El campamento de Durotan', [66, 148, 126, 190]),
  region('muralla-1', 'La primera muralla', wallStrip(WALL_1)),
  region('muralla-2', 'La segunda muralla', wallStrip(WALL_2)),
  region('puerta-capital', 'La puerta de la capital', [
    CAPITAL_GATE[0] - 1,
    CAPITAL_GATE[1] - 1,
    CAPITAL_GATE[0] + 1,
    CAPITAL_GATE[1] + 1,
  ]),
  region('capital', 'La capital', [CAPITAL[0] + 1, CAPITAL[1] + 1, CAPITAL[2] - 1, CAPITAL[3] - 1]),
  // De dónde salen los que bajan y adónde van.
  region('madrigueras', 'Las madrigueras', [MID - 6, 116, MID + 6, 124]),
  region('ciudad', 'La ciudad de los lobos', [MID - 6, 78, MID + 6, 86]),
  region('patio', 'El patio de la capital', [MID - 6, 47, MID + 6, 55]),
  region('ante-1', 'Delante de la primera muralla', [MID - 12, WALL_1 + 3, MID + 12, WALL_1 + 10]),
  region('ante-2', 'Delante de la segunda muralla', [MID - 12, WALL_2 + 3, MID + 12, WALL_2 + 10]),
  region('ante-3', 'Delante de la capital', [MID - 10, CAPITAL[3] + 2, MID + 10, CAPITAL[3] + 9]),
  region('guardia-1', 'La guardia de la primera muralla', [
    MID - 30,
    WALL_1 - 7,
    MID + 30,
    WALL_1 - 1,
  ]),
  region('guardia-2', 'La guardia de la segunda muralla', [
    MID - 28,
    WALL_2 - 7,
    MID + 28,
    WALL_2 - 1,
  ]),
];

const objectives = [
  {
    id: 'muralla-1',
    text: 'Rompe una puerta de la primera muralla',
    type: 'variable',
    name: 'muralla1',
    op: '>=',
    value: 1,
  },
  {
    id: 'muralla-2',
    text: 'Rompe una puerta de la segunda muralla',
    type: 'variable',
    name: 'muralla2',
    op: '>=',
    value: 1,
    hidden: true,
  },
  {
    id: 'capital',
    text: 'Rompe la puerta de la capital',
    type: 'variable',
    name: 'capital',
    op: '>=',
    value: 1,
    hidden: true,
  },
  {
    id: 'titoh',
    text: 'Lleva a RolCa, Elma y Ledal hasta Titoh, dentro de la capital',
    type: 'variable',
    name: 'titoh',
    op: '>=',
    value: 1,
    hidden: true,
  },
  {
    id: 'guarnicion',
    text: 'Destruye el centro urbano querbero de la capital',
    type: 'destroy',
    player: 2,
    kind: 'centro-urbano',
    hidden: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'rolca', name: 'RolCa', portrait: { unit: 'rolca', team: 'azul' } },
  { id: 'elma', name: 'Elma', portrait: { unit: 'elma', team: 'azul' } },
  { id: 'ledal', name: 'Ledal', portrait: { unit: 'ledal', team: 'azul' } },
  { id: 'titoh', name: 'Titoh', portrait: { unit: 'titoh', team: 'rojo' } },
  { id: 'titoh-libre', name: 'Titoh', portrait: { unit: 'titoh', team: 'azul' } },
  { id: 'layahyah', name: 'LaYahYah', portrait: { unit: 'layahyah', team: 'rojo' } },
  { id: 'sargento', name: 'Sargento', portrait: { unit: 'soldado', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Tres murallas',
    ['durotan', 'Las Fauces del Lobo. Tres murallas, una dentro de otra, y al fondo la capital.'],
    ['rolca', 'Titoh está ahí dentro, con los ojos rojos. LaYahYah lo tiene agarrado.'],
    ['elma', 'A mí me despertó romper un tótem. Con Titoh no basta: lo tiene a su lado.'],
    ['ledal', 'Pero somos su manada. Si llegamos los tres hasta él y le aullamos, nos oirá.'],
    [
      'durotan',
      'Pues abrimos las tres murallas y os llevo hasta él. Y si alguno cae, que lo traigan al campamento: os necesito a los tres.',
    ],
    [
      'rolca',
      'No será fácil: hay torres en las puertas, y cada muralla llama a más guardia si la dejamos respirar.',
    ],
    ['durotan', 'Pues arietes, y todo lo que tengamos contra una sola puerta.'],
  ),
  dialog('ataque', 'Atacan el campamento', [
    'sargento',
    '¡Lobos en el campamento! ¡Todos a defenderlo!',
  ]),
  dialog(
    'llama',
    'La muralla llama a su guardia',
    ['ledal', '¡La muralla ha llamado a más lobos! Si vamos de a poco, la guardia vuelve.'],
    ['durotan', 'Entonces juntamos más tropa antes de volver, y vamos con todo.'],
  ),
  dialog('llama-capital', 'La capital llama a su guardia', [
    'elma',
    'LaYahYah llama a los suyos al patio. Cuanto más tardemos, más habrá.',
  ]),
  dialog(
    'manadas',
    'Las manadas crecen',
    ['sargento', '¡Las manadas que bajan son cada vez más grandes!'],
    ['durotan', 'Cuanto más tardemos, peor. Hay que abrir esas murallas.'],
  ),
  dialog('manadas-2', 'Las manadas crecen más', [
    'sargento',
    '¡Otra manada, y más grande que la de antes!',
  ]),
  dialog(
    'muralla-1',
    'Cae la primera muralla',
    ['durotan', '¡La primera muralla está abierta!'],
    ['rolca', 'Bajan de la segunda a cerrarla. ¡Aguantad en la puerta!'],
  ),
  dialog(
    'muralla-2',
    'Cae la segunda muralla',
    ['elma', 'La segunda ha caído. Desde aquí ya se ve la capital.'],
    ['durotan', 'Y LaYahYah nos ve a nosotros. Preparaos: salen de la capital.'],
  ),
  dialog(
    'capital',
    'La puerta de la capital',
    ['ledal', '¡La puerta de la capital está rota! Titoh está al fondo.'],
    ['elma', 'Cuidado con la fortaleza: es de Titoh, y mientras no vuelva en sí nos dispara.'],
    ['durotan', 'RolCa, Elma, Ledal: entrad los tres juntos hasta él. Os cubrimos.'],
  ),
  dialog(
    'titoh',
    'Titoh vuelve en sí',
    ['titoh-libre', 'Lobos de las Fauces: ¡con Durotan! Echad a los querberos de mi capital.'],
    ['titoh-libre', 'Y mi fortaleza también es vuestra: ya dispara a los querberos.'],
    ['durotan', 'Su centro urbano. Si cae, LaYahYah se queda sin nada aquí.'],
  ),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const [TX, TY] = TITOH;
const cinematics = [
  {
    id: 'entrada',
    name: 'La gran potencia de los lobos',
    actors: [
      { id: 'titoh', kind: 'titoh', team: 'rojo', x: TX, y: TY, fromMap: true },
      { id: 'layahyah', kind: 'layahyah', team: 'rojo', x: TX + 2, y: TY + 1 },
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
      { type: 'camera', at: 0, duration: 0, x: MID, y: WALL_1, zoom: 0.5 },
      { type: 'show', at: 0, actor: 'titoh' },
      { type: 'show', at: 0, actor: 'layahyah' },
      { type: 'show', at: 0, actor: 'durotan' },
      line(
        0.8,
        5,
        'narrador',
        'Las Fauces del Lobo: la gran ciudad de los Lohloboh, entre dos paredes de roca.',
      ),
      { type: 'camera', at: 4, duration: 6, x: MID, y: WALL_2, zoom: 0.5 },
      line(
        6,
        5,
        'narrador',
        'Tres murallas la guardan, una dentro de otra. Nadie las ha cruzado nunca.',
      ),
      { type: 'camera', at: 10, duration: 4, x: TX, y: TY + 1, zoom: 1 },
      line(
        11.2,
        4.6,
        'narrador',
        'Y en la capital, LaYahYah tiene a Titoh, el señor de los lobos, con los ojos rojos.',
      ),
      line(16, 3.8, 'layahyah', 'Que vengan. Cada lobo de esta ciudad es mío.'),
      { type: 'camera', at: 20, duration: 0, x: DUROTAN[0], y: DUROTAN[1] - 2, zoom: 1 },
      line(20.4, 3.6, 'durotan', 'No todos. Hoy traigo a tres que no lo son.'),
      { type: 'fade', at: 24.4, duration: 1.5, to: 1 },
    ],
  },
  {
    id: 'aullido',
    name: 'El aullido',
    actors: [
      { id: 'titoh', kind: 'titoh', team: 'rojo', x: TX, y: TY, fromMap: true },
      { id: 'titoh-libre', kind: 'titoh', team: 'azul', x: TX, y: TY },
      { id: 'rolca', kind: 'rolca', team: 'azul', x: TX - 2, y: TY + 3 },
      { id: 'elma', kind: 'elma', team: 'azul', x: TX, y: TY + 3.5 },
      { id: 'ledal', kind: 'ledal', team: 'azul', x: TX + 2, y: TY + 3 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: TX, y: TY + 2, zoom: 2 },
      { type: 'show', at: 0, actor: 'titoh' },
      { type: 'show', at: 0, actor: 'rolca' },
      { type: 'show', at: 0, actor: 'elma' },
      { type: 'show', at: 0, actor: 'ledal' },
      line(0.8, 3, 'titoh', 'Grrr… Fuera de mi capital…'),
      line(4, 3.4, 'rolca', 'Titoh, soy RolCa. Y estos son Elma y Ledal. ¿Nos reconoces?'),
      line(7.6, 3, 'ledal', 'A la de tres. Una, dos…'),
      { type: 'animate', at: 10.6, duration: 1.6, actor: 'rolca', anim: 'atacar' },
      { type: 'animate', at: 10.6, duration: 1.6, actor: 'elma', anim: 'atacar' },
      { type: 'animate', at: 10.6, duration: 1.6, actor: 'ledal', anim: 'atacar' },
      line(10.6, 2.6, 'elma', '¡Auuuuuuh!'),
      { type: 'hide', at: 13.4, actor: 'titoh' },
      { type: 'show', at: 13.4, actor: 'titoh-libre' },
      line(13.6, 3.6, 'titoh-libre', '…¿RolCa? ¿Los gemelos? ¿Qué hacéis en mi ciudad?'),
      line(17.4, 3.6, 'rolca', 'Sacarte de la cabeza a LaYahYah. Mira a tus lobos.'),
      line(21.2, 3.2, 'titoh-libre', 'Lo veo. Y no me gusta nada.'),
      { type: 'fade', at: 24.6, duration: 1.2, to: 1 },
    ],
  },
  {
    id: 'huida',
    name: 'La huida',
    actors: [
      { id: 'layahyah', kind: 'layahyah', team: 'rojo', x: TX + 1, y: TY - 1 },
      { id: 'titoh', kind: 'titoh', team: 'azul', x: TX - 1, y: TY + 3 },
      { id: 'durotan', kind: 'durotan', team: 'azul', x: TX + 1, y: TY + 4 },
      { id: 'rolca', kind: 'rolca', team: 'azul', x: TX - 3, y: TY + 4.5 },
      { id: 'elma', kind: 'elma', team: 'azul', x: TX + 3, y: TY + 4.5 },
      { id: 'ledal', kind: 'ledal', team: 'azul', x: TX + 4.5, y: TY + 4 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: TX, y: TY + 1.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'layahyah' },
      { type: 'show', at: 0, actor: 'titoh' },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'rolca' },
      { type: 'show', at: 0, actor: 'elma' },
      { type: 'show', at: 0, actor: 'ledal' },
      line(0.8, 3.8, 'layahyah', 'Quedaos con vuestra ciudad de perros.'),
      line(
        4.8,
        4.6,
        'layahyah',
        'Lo que he encontrado en el Yacimiento no se para con aullidos. Ya lo veréis.',
      ),
      { type: 'move', at: 9.4, duration: 3, actor: 'layahyah', x: TX + 1, y: CAPITAL[1] + 0.5 },
      { type: 'hide', at: 12.4, actor: 'layahyah' },
      line(9.6, 2.8, 'durotan', '¡Se escapa por detrás!'),
      line(12.6, 4, 'titoh', 'Déjala. Hoy las Fauces vuelven a ser de los lobos.'),
      line(
        16.8,
        4.4,
        'titoh',
        'Durotan, la manada te debe una. Cuando la llames, vendremos todos.',
      ),
      line(21.4, 2.6, 'durotan', '¿Y cómo os llamo? ¿Auuuh?'),
      { type: 'animate', at: 24.2, duration: 1.6, actor: 'rolca', anim: 'atacar' },
      line(24.2, 3, 'rolca', '¡Ahora sí! Ya te sale.'),
      { type: 'fade', at: 27.6, duration: 1.5, to: 1 },
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const variable = (name: string, op: string, value: number) => ({
  type: 'variable',
  name,
  op,
  value,
});
const set = (name: string, value: number) => ({ type: 'setVariable', name, op: 'set', value });
const spawn = (player: number, troops: [string, number][], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const charge = (player: number, from: string, to: string) => ({
  type: 'order',
  player,
  kind: null,
  from,
  to,
  attack: true,
});
const gates = (player: number, where: string, op: string, value: number) => ({
  type: 'count',
  player,
  kind: 'puerta',
  region: where,
  op,
  value,
});
const here = (kind: string) => ({
  type: 'count',
  player: 1,
  kind,
  region: 'capital',
  op: '>=',
  value: 1,
});

/** Lo que sale a recuperar una muralla cuando cae. */
const COUNTER_1: [string, number][] = [
  ['can', 3],
  ['aullador', 1],
  ['colmillo-alto', 2],
  ['colmillar', 2],
];
const COUNTER_2: [string, number][] = [
  ['acolito-despertado', 3],
  ['flagelante', 3],
  ['blodpum', 2],
  ['portaplagas', 1],
];
/** La manada que baja cada cuatro minutos mientras Titoh no vuelva en sí. */
const RAID: [string, number][] = [
  ['can', 3],
  ['colmillar', 1],
  ['jinete-de-caos', 1],
];
const RAID_EVERY = 240;

/** Lo que tardan los lobos en llevar al campamento a uno de los tres cuando cae (s). */
const BACK = 60;
/**
 * Si cae RolCa, Elma o Ledal, los lobos se lo llevan y vuelve al campamento al
 * minuto (un contador de segundos, `herido-<quién>`). Hacen falta los tres para
 * el aullido, pero no se pierde por ellos: solo por Durotan.
 */
const comesBack = (kind: string, name: string) => {
  const hurt = `herido-${kind}`;
  return [
    {
      id: `cae-${kind}`,
      name: `Cae ${name}`,
      once: false,
      event: { type: 'unitDies', player: 1, kind },
      actions: [
        set(hurt, 1),
        {
          type: 'message',
          text: `Ha caído ${name}: los lobos se lo llevan al campamento. Volverá en un minuto.`,
        },
      ],
    },
    {
      id: `cuenta-${kind}`,
      name: `${name} se recupera`,
      once: false,
      event: at(1, true),
      conditions: [variable(hurt, '>=', 1)],
      actions: [{ type: 'setVariable', name: hurt, op: 'add', value: 1 }],
    },
    {
      id: `vuelve-${kind}`,
      name: `${name} vuelve al campamento`,
      once: false,
      event: variable(hurt, '>', BACK),
      actions: [
        set(hurt, 0),
        { type: 'spawn', player: 1, kind, count: 1, region: 'campamento' },
        { type: 'message', text: `${name} vuelve al campamento.` },
      ],
    },
  ];
};

/** La guardia de cada muralla (la que tiene al empezar): la repone mientras aguanten sus puertas. */
const GUARD_1 = 21;
const GUARD_2 = 10;
/** Cuántas veces llama la capital a su guardia, como mucho. */
const CAPITAL_CALLS = 15;
const count = (player: number, kind: string | null, where: string, op: string, value: number) => ({
  type: 'count',
  player,
  kind,
  region: where,
  op,
  value,
});
const add = (name: string) => ({ type: 'setVariable', name, op: 'add', value: 1 });
const calls = [
  // Avisos: la primera vez que una muralla o la capital llaman a su guardia.
  {
    id: 'llama',
    name: 'La muralla llama a su guardia',
    event: variable('llamadas', '>=', 1),
    actions: [{ type: 'dialog', dialog: 'llama' }],
  },
  {
    id: 'llama-capital-aviso',
    name: 'La capital llama a su guardia (aviso)',
    event: variable('llamadas-capital', '>=', 1),
    actions: [{ type: 'dialog', dialog: 'llama-capital' }],
  },
  // Cada minuto, mientras aguanten todas sus puertas, cada muralla repone su guardia de
  // dos en dos: si se la ataca de a poco, vuelve a estar llena.
  ...(
    [
      [1, 'La primera', GATES_1.length, GUARD_1],
      [2, 'La segunda', GATES_2.length, GUARD_2],
    ] as const
  ).map(([n, which, gateCount, guard]) => ({
    id: `llama-${n}`,
    name: `${which} muralla llama a su guardia`,
    once: false,
    event: at(60, true),
    conditions: [
      gates(3, `muralla-${n}`, '=', gateCount),
      count(3, null, `guardia-${n}`, '<', guard),
    ],
    actions: [...spawn(3, [['can', 2]], `guardia-${n}`), add('llamadas'), add(`llamadas-${n}`)],
  })),
  // Y cada minuto, hasta el aullido, la capital repone su guarnición: dos acólitos si le
  // quedan menos de seis, y un BlodPum si le quedan menos de cuatro; como mucho, 15 veces.
  {
    id: 'llama-capital',
    name: 'La capital llama a su guardia',
    once: false,
    event: at(60, true),
    conditions: [
      variable('titoh', '=', 0),
      variable('llamadas-capital', '<', CAPITAL_CALLS),
      count(2, 'acolito-despertado', 'capital', '<', 6),
    ],
    actions: [...spawn(2, [['acolito-despertado', 2]], 'patio'), add('llamadas-capital')],
  },
  {
    id: 'llama-capital-b',
    name: 'La capital llama a sus BlodPum',
    once: false,
    event: at(60, true),
    conditions: [
      variable('titoh', '=', 0),
      variable('llamadas-capital', '<', CAPITAL_CALLS),
      count(2, 'blodpum', 'capital', '<', 4),
    ],
    actions: [...spawn(2, [['blodpum', 1]], 'patio'), add('llamadas-capital')],
  },
];
/** Con el tiempo las manadas crecen: a los 15 minutos y a los 30, baja más con cada una. */
const RAID_MORE: [string, number][] = [
  ['can', 2],
  ['colmillo-alto', 1],
  ['colmillar', 1],
];
const growingRaids = [
  { id: 'tarde', name: 'Pasan los 15 minutos', event: at(900), actions: [set('tarde', 1)] },
  {
    id: 'muy-tarde',
    name: 'Pasan los 30 minutos',
    event: at(1800),
    actions: [set('tarde', 2)],
  },
  {
    id: 'manadas',
    name: 'Las manadas crecen',
    event: variable('tarde', '>=', 1),
    conditions: [variable('titoh', '=', 0)],
    actions: [{ type: 'dialog', dialog: 'manadas' }],
  },
  {
    id: 'manadas-2',
    name: 'Las manadas crecen más',
    event: variable('tarde', '>=', 2),
    conditions: [variable('titoh', '=', 0)],
    actions: [{ type: 'dialog', dialog: 'manadas-2' }],
  },
  ...[1, 2].flatMap((level) => [
    {
      id: `manada-1-${level}`,
      name: 'Crece la manada de las madrigueras',
      once: false,
      event: at(RAID_EVERY, true),
      conditions: [variable('muralla1', '=', 0), variable('tarde', '>=', level)],
      actions: [...spawn(3, RAID_MORE, 'madrigueras'), charge(3, 'madrigueras', 'campamento')],
    },
    {
      id: `manada-2-${level}`,
      name: 'Crece la manada de la ciudad',
      once: false,
      event: at(RAID_EVERY, true),
      conditions: [
        variable('muralla1', '=', 1),
        variable('muralla2', '=', 0),
        variable('tarde', '>=', level),
      ],
      actions: [...spawn(3, RAID_MORE, 'ciudad'), charge(3, 'ciudad', 'campamento')],
    },
    {
      id: `manada-3-${level}`,
      name: 'Crece la manada de la ciudad, con la segunda muralla abierta',
      once: false,
      event: at(RAID_EVERY, true),
      conditions: [
        variable('muralla2', '=', 1),
        variable('titoh', '=', 0),
        variable('tarde', '>=', level),
      ],
      actions: [...spawn(3, RAID_MORE, 'ciudad'), charge(3, 'ciudad', 'campamento')],
    },
  ]),
];
const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }],
  },
  {
    id: 'objetivos',
    name: 'Tres murallas',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  {
    id: 'escuderos',
    name: 'Tropa nueva: el Escudero',
    event: at(25),
    actions: [
      {
        type: 'message',
        text: 'Tropa nueva en el cuartel: el Escudero. Las flechas y las torres casi no le hacen nada.',
      },
    ],
  },
  {
    id: 'ataque',
    name: 'Atacan el campamento',
    event: { type: 'enterRegion', region: 'campamento', player: 3, kind: null },
    actions: [{ type: 'dialog', dialog: 'ataque' }],
  },
  {
    id: 'muralla-1',
    name: 'Cae la primera muralla',
    event: at(1, true),
    // Después del aullido las puertas son de Durotan: ya no cuentan como rotas.
    conditions: [
      gates(3, 'muralla-1', '<', GATES_1.length),
      gates(1, 'muralla-1', '<', GATES_1.length),
    ],
    actions: [
      set('muralla1', 1),
      { type: 'dialog', dialog: 'muralla-1' },
      { type: 'showObjective', objective: 'muralla-2' },
      ...spawn(3, COUNTER_1, 'ciudad'),
      charge(3, 'ciudad', 'ante-1'),
    ],
  },
  {
    id: 'muralla-2',
    name: 'Cae la segunda muralla',
    event: at(1, true),
    conditions: [
      gates(3, 'muralla-2', '<', GATES_2.length),
      gates(1, 'muralla-2', '<', GATES_2.length),
    ],
    actions: [
      set('muralla2', 1),
      { type: 'dialog', dialog: 'muralla-2' },
      { type: 'showObjective', objective: 'capital' },
      ...spawn(2, COUNTER_2, 'patio'),
      charge(2, 'patio', 'ante-2'),
    ],
  },
  {
    id: 'capital',
    name: 'Cae la puerta de la capital',
    event: at(1, true),
    conditions: [gates(2, 'puerta-capital', '=', 0)],
    actions: [
      set('capital', 1),
      { type: 'dialog', dialog: 'capital' },
      { type: 'showObjective', objective: 'titoh' },
    ],
  },
  // Los tres, dentro de la capital: le aúllan a Titoh y vuelve en sí, con sus lobos y su ciudad.
  {
    id: 'aullido',
    name: 'El aullido',
    event: at(1, true),
    conditions: [here('rolca'), here('elma'), here('ledal')],
    actions: [
      set('titoh', 1),
      { type: 'cinematic', cinematic: 'aullido' },
      { type: 'changeOwner', player: 3, kind: null, region: null, to: 1, buildings: true },
      { type: 'showObjective', objective: 'guarnicion' },
      { type: 'dialog', dialog: 'titoh' },
    ],
  },
  ...comesBack('rolca', 'RolCa'),
  ...comesBack('elma', 'Elma'),
  ...comesBack('ledal', 'Ledal'),
  // Mientras Titoh no vuelva en sí, baja una manada al campamento desde la muralla que aguante.
  {
    id: 'manada-1',
    name: 'Una manada baja de las madrigueras',
    once: false,
    event: at(RAID_EVERY, true),
    conditions: [variable('muralla1', '=', 0)],
    actions: [...spawn(3, RAID, 'madrigueras'), charge(3, 'madrigueras', 'campamento')],
  },
  {
    id: 'manada-2',
    name: 'Una manada baja de la ciudad',
    once: false,
    event: at(RAID_EVERY, true),
    conditions: [variable('muralla1', '=', 1), variable('muralla2', '=', 0)],
    actions: [...spawn(3, RAID, 'ciudad'), charge(3, 'ciudad', 'campamento')],
  },
  {
    id: 'manada-3',
    name: 'Una manada baja de la ciudad, con la segunda muralla abierta',
    once: false,
    event: at(RAID_EVERY, true),
    conditions: [variable('muralla2', '=', 1), variable('titoh', '=', 0)],
    actions: [...spawn(3, RAID, 'ciudad'), charge(3, 'ciudad', 'campamento')],
  },
  ...calls,
  ...growingRaids,
  {
    id: 'huida',
    name: 'La huida',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'huida' }],
  },
];

// Su establo y su campo de tiro junto al cuartel (la IA entrena en ellos jinetes y tropa
// a distancia). Al final, cuando ya está todo colocado, para que no choquen con nada.
s.buildingNear(2, 'establo', 105, 50);
s.buildingNear(2, 'campo-de-tiro', 105, 50);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro junto al cuartel.
// Al final, cuando ya está todo colocado, para que no choquen con nada.
s.buildingNear(1, 'establo', 100, 160);
s.buildingNear(1, 'campo-de-tiro', 100, 160);
s.buildingNear(1, 'herreria', 100, 160);

writeMap(
  'src/data/campaigns/durotan/las-fauces-del-lobo.json',
  s.map({
    name: 'Las Fauces del Lobo',
    description:
      'Acto 2, misión 15. La gran ciudad de los lobos, al fondo de un valle entre paredes de roca: tres murallas, una dentro de otra, y en la capital, Titoh con los ojos rojos.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 500, madera: 500, oro: 400 },
        ai: null,
        age: 'etapa-serrana',
      },
      {
        id: 2,
        name: 'LaYahYah',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        resources: { comida: 400, madera: 400, oro: 400 },
        ai: 'facil',
        age: 'etapa-serrana',
      },
      {
        id: 3,
        name: 'Los lobos de Titoh',
        team: 'rojo',
        race: 'lohloboh',
        side: 2,
        ai: null,
        age: 'nueva-era',
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: {
      muralla1: 0,
      muralla2: 0,
      capital: 0,
      titoh: 0,
      'herido-rolca': 0,
      'herido-elma': 0,
      'herido-ledal': 0,
      tarde: 0,
      llamadas: 0,
      'llamadas-1': 0,
      'llamadas-2': 0,
      'llamadas-capital': 0,
    },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
