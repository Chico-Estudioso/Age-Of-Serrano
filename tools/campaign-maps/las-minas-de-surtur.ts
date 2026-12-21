/**
 * M09 «Las minas de Surtur» (acto 1, misión 7): asedio con base. La fortaleza
 * de VINAGRE ocupa el norte, contra los riscos: dos minas, cada una en su
 * recinto amurallado con su base querbera, y un muro entre las dos (como se ve
 * desde los miradores en el M07 y desde la mina aislada en el M08).
 *
 * Uso: node tools/campaign-maps/las-minas-de-surtur.ts && npm test
 *
 * Durotan monta su campamento al suroeste, ya en la Nueva Era, con mucho oro y
 * poca madera. Hay que destruir los dos centros urbanos de VINAGRE (jugador 2,
 * IA normal). La guarnición de la fortaleza (jugador 3, sin IA: se queda en su
 * sitio) guarda las murallas y las puertas. Cada mina tiene su punto débil, los
 * del final del M07: la del oeste, una puerta pequeña en el lado de poniente,
 * con poca guardia; la del este, el arroyo, que entra por donde no hay muralla.
 * Pero junto al centro urbano del este la guarnición tiene una fortaleza: hacen
 * falta arietes (Etapa Serrana), y la madera para el taller y los arietes es lo
 * que escasea. Al caer una mina, VINAGRE manda a recuperarla desde la otra. Al
 * ganar, Durotan funda su aldea en las minas (la campaña pasa por la aldea).
 *
 * Duración (fase 13, objetivo 45–60 min): jugando de Gonzard, la IA difícil del
 * juego gana en 30–51 min (media ~41) y la normal pierde casi siempre. Una
 * persona que conoce el juego, unos 45–55 min.
 */
import { dialog, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 160;
const H = 160;
const s = new Sketch(W, H, 'c', 9);

// --- Terreno --------------------------------------------------------------

// Los riscos del norte: la fortaleza se apoya en ellos (por ahí no se entra).
s.rect([0, 0, W - 1, 8], 'r');
s.ellipse(12, 10, 14, 9, 'r');
s.ellipse(150, 12, 12, 10, 'r');
s.ellipse(80, 3, 10, 4, 'r');

// La fortaleza: el recinto del oeste y el del este, con un muro en medio.
const WEST: Rect = [38, 8, 79, 46];
const EAST: Rect = [79, 8, 120, 46];
const SMALL_GATE: Point = [38, 24];
const WEST_GATE: Point = [58, 46];
const EAST_GATE: Point = [100, 46];

// El arroyo: nace dentro del recinto del este y sale por donde no hay muralla.
const STREAM_X = 113;
s.ellipse(STREAM_X + 0.5, 11.5, 3, 2.5, 's');
s.rect([STREAM_X, 11, STREAM_X + 1, 62], 's');
s.ellipse(STREAM_X + 0.5, 64, 5, 3, 's');

// Lava suelta por la llanura y una lengua al oeste de la fortaleza.
s.ellipse(22, 72, 6, 4, 'l');
s.ellipse(124, 96, 5, 4, 'l');
s.ellipse(96, 128, 6, 3, 'l');
s.ellipse(60, 64, 4, 3, 'l');
s.ellipse(146, 58, 4, 6, 'l');

// Riscos sueltos por la llanura.
for (const [x, y, rx, ry] of [
  [64, 80, 4, 3],
  [112, 82, 5, 3],
  [142, 142, 6, 4],
  [72, 142, 5, 3],
  [6, 92, 4, 6],
  [150, 30, 3, 4],
] as const) {
  s.ellipse(x, y, rx, ry, 'r');
}

// --- La fortaleza de VINAGRE ----------------------------------------------------

// La guarnición (jugador 3) tiene las murallas y las puertas.
for (let y = WEST[1] + 1; y <= WEST[3]; y++) {
  s.building(3, y === SMALL_GATE[1] ? 'puerta' : 'muralla', WEST[0], y);
}
for (let x = WEST[0] + 1; x <= EAST[2]; x++) {
  if (s.at(x, WEST[3]) === 's') continue; // el arroyo: aquí no hay muralla
  const gate = x === WEST_GATE[0] || x === EAST_GATE[0];
  s.building(3, gate ? 'puerta' : 'muralla', x, WEST[3]);
}
for (let y = WEST[1] + 1; y < WEST[3]; y++) {
  s.building(3, 'muralla', WEST[2], y); // el muro entre las dos minas
  s.building(3, 'muralla', EAST[2], y);
}

// La mina del oeste (jugador 2): su centro urbano va primero, es la casa de la IA.
const WEST_TOWN: Point = [57, 24];
s.building(2, 'centro-urbano', WEST_TOWN[0], WEST_TOWN[1]);
s.building(2, 'cuartel', 66, 31);
// Su establo y su campo de tiro, junto al cuartel (la IA entrena en ellos jinetes y
// tropa a distancia).
s.buildingNear(2, 'establo', 66, 31);
s.buildingNear(2, 'campo-de-tiro', 66, 31);
s.buildingNear(2, 'herreria', 66, 31);
s.building(2, 'casa', 49, 18);
s.building(2, 'casa', 50, 31);
s.building(2, 'casa', 68, 19);
s.building(2, 'almacen', 46, 12);
s.node('mina-oro', 42, 11);
s.node('mina-oro', 71, 11);
for (const [x, y] of [
  [52, 38],
  [53, 39],
  [54, 38],
  [55, 39],
  [52, 40],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.forest(44, 38, 4, 4, 0.55, { kind: 'arbol-seco', on: 'c' });
s.unit(2, 'vinagre', 60.5, 28.5);
s.row(2, 'aldeano', 54.5, 28.5, 2);
s.row(2, 'aldeano', 44.5, 14.5, 2);
s.row(2, 'aldeano', 69.5, 14.5, 2);

// La mina del este (jugador 2).
const EAST_TOWN: Point = [96, 22];
s.building(2, 'centro-urbano', EAST_TOWN[0], EAST_TOWN[1]);
s.building(2, 'casa', 88, 16);
s.building(2, 'casa', 104, 30);
s.building(2, 'casa', 89, 32);
s.building(2, 'almacen', 103, 13);
s.node('mina-oro', 85, 11);
s.node('mina-oro', 106, 10);
for (const [x, y] of [
  [86, 38],
  [87, 39],
  [88, 38],
  [89, 39],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.forest(106, 39, 3, 3, 0.55, { kind: 'arbol-seco', on: 'c' });
s.row(2, 'aldeano', 94.5, 27.5, 2);
s.row(2, 'aldeano', 104.5, 15.5, 2);

// La fortaleza de la mina del este (de la guarnición), junto a su centro urbano:
// con sus flechas, hace falta asedio (arietes, en la Etapa Serrana) para tirarla.
// Solo una: con otra en la mina del oeste, ni la IA difícil jugando de Gonzard
// lograba ganar.
const EAST_FORT = s.buildingNear(3, 'fortaleza', 95, 27);

// La guarnición: mucha gente en las puertas grandes, poca en los puntos débiles.
const guardGate = (x: number) => {
  s.unit(3, 'blodpum', x - 1.5, 44.5);
  s.unit(3, 'blodpum', x + 1.5, 44.5);
  s.row(3, 'acolito-despertado', x - 1.5, 43.5, 3, [1.5, 0]);
  s.unit(3, 'sangriento', x - 0.5, 42.5);
  s.unit(3, 'sangriento', x + 1.5, 42.5);
  s.unit(3, 'portaplagas', x + 0.5, 41.5);
};
guardGate(WEST_GATE[0]);
guardGate(EAST_GATE[0]);
// La puerta pequeña de poniente: dos de guardia.
s.unit(3, 'acolito-despertado', 40.5, 23.5);
s.unit(3, 'sangriento', 40.5, 25.5);
// El arroyo: uno solo.
s.unit(3, 'acolito-despertado', 110.5, 43.5);

// Un puesto querbero en el campo de oro del centro.
s.row(3, 'acolito-despertado', 80.5, 88.5, 2);
s.unit(3, 'sangriento', 81.5, 90.5);

// --- El campamento de Gonzard (jugador 1), al suroeste -------------------------

const TOWN: Point = [30, 120];
s.building(1, 'centro-urbano', TOWN[0], TOWN[1]);
s.building(1, 'casa', 24, 115);
s.building(1, 'casa', 36, 114);
s.building(1, 'casa', 23, 126);
s.building(1, 'cuartel', 37, 126);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro, junto al cuartel.
s.buildingNear(1, 'establo', 37, 126);
s.buildingNear(1, 'campo-de-tiro', 37, 126);
s.buildingNear(1, 'herreria', 37, 126);
s.building(1, 'almacen', 21, 108);
s.node('mina-oro', 17, 109, { amount: 2000 });
s.node('mina-oro', 44, 134, { amount: 2000 });
for (const [x, y] of [
  [41, 111],
  [42, 112],
  [43, 111],
  [41, 113],
  [44, 113],
  [42, 114],
] as const) {
  s.node('arbusto-bayas', x, y);
}
const DUROTAN: Point = [34.5, 121.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'aldeano', 27.5, 124.5, 4);
s.row(1, 'aldeano', 27.5, 125.5, 4);
s.row(1, 'soldado', 36.5, 118.5, 6);
s.row(1, 'arquero', 37.5, 119.5, 4);

// Mucho oro: el campo del centro (con su puesto) y el del este.
s.node('mina-oro', 76, 91, { amount: 3000 });
s.node('mina-oro', 84, 94, { amount: 3000 });
s.node('mina-oro', 79, 97, { amount: 3000 });
s.node('mina-oro', 134, 108, { amount: 2500 });
s.node('mina-oro', 140, 115, { amount: 2500 });
s.node('mina-oro', 26, 42, { amount: 2000 });

// Poca madera: bosquecillos secos, lejos unos de otros.
s.forest(14, 133, 5, 4, 0.5, { kind: 'arbol-seco', on: 'c' });
s.forest(54, 100, 4, 3, 0.45, { kind: 'arbol-seco', on: 'c' });
s.forest(20, 54, 4, 3, 0.45, { kind: 'arbol-seco', on: 'c' });
s.forest(146, 82, 4, 3, 0.45, { kind: 'arbol-seco', on: 'c' });
s.forest(120, 142, 4, 3, 0.45, { kind: 'arbol-seco', on: 'c' });
s.forest(98, 100, 3, 3, 0.5, { kind: 'arbol-seco', on: 'c' });

// Algo de comida más, lejos del campamento.
for (const [x, y] of [
  [66, 120],
  [67, 121],
  [68, 120],
  [130, 128],
  [131, 129],
  [132, 128],
] as const) {
  s.node('arbusto-bayas', x, y);
}

// --- Relieve: la fortaleza un poco en alto ------------------------------------

const insideRect = ([x0, y0, x1, y1]: Rect, x: number, y: number) =>
  x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1;
const heights = s.heights((x, y) => {
  if (insideRect(WEST, x, y)) return 2;
  if (insideRect(EAST, x, y)) return 1;
  if (insideRect([WEST[0] - 1, WEST[1], WEST[2], WEST[3] + 1], x, y)) return 1;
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

const regions = [
  region('campamento', 'El campamento de Gonzard', [8, 100, 56, 140]),
  region('mina-oeste', 'La mina del oeste', [39, 9, 78, 45]),
  region('mina-este', 'La mina del este', [80, 9, 119, 45]),
  region('puerta-pequena', 'La puerta pequeña de poniente', [33, 20, 42, 28]),
  region('puerta-oeste', 'La puerta grande del oeste', [54, 41, 62, 51]),
  region('puerta-este', 'La puerta grande del este', [96, 41, 104, 51]),
  region('arroyo', 'El arroyo', [109, 40, 118, 56]),
  region('sale-oeste', 'Salen de la mina del oeste', [52, 34, 64, 40]),
  region('sale-este', 'Salen de la mina del este', [92, 34, 104, 40]),
  region('campo-oro', 'El campo de oro', [70, 84, 92, 102]),
];

const objectives = [
  {
    id: 'oeste',
    text: 'Destruye el centro urbano de la mina del oeste',
    type: 'variable',
    name: 'oeste',
    op: '>=',
    value: 1,
  },
  {
    id: 'este',
    text: 'Destruye el centro urbano de la mina del este',
    type: 'variable',
    name: 'este',
    op: '>=',
    value: 1,
  },
  {
    id: 'vinagre',
    text: 'Derrota a VINAGRE',
    type: 'destroy',
    player: 2,
    kind: 'vinagre',
    optional: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'sargento', name: 'Sargento', portrait: { unit: 'soldado', team: 'azul' } },
  { id: 'minero', name: 'Minero', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'vinagre', name: 'VINAGRE', portrait: { unit: 'vinagre', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'El plan',
    ['durotan', 'Dos minas, dos bases. Quemad sus dos centros urbanos y Surtur será de Gonzard.'],
    [
      'minero',
      'Oro hay de sobra, señor. La madera es lo que falta: no la gastéis en cualquier cosa.',
    ],
    ['minero', 'Y comida, poca. Las granjas cuestan madera: pensad bien dónde las ponéis.'],
    [
      'sargento',
      'En el centro hay un campo de oro con un puesto querbero. Si lo limpiamos, es nuestro.',
    ],
    [
      'sargento',
      'Y en la mina del este, junto a su centro urbano, la guarnición tiene una fortaleza. Sus flechas no perdonan.',
    ],
    [
      'minero',
      'Contra esa piedra, arietes. Salen del taller de asedio, ya en la Etapa Serrana… y piden madera.',
    ],
    ['durotan', 'Primero, preparad el campamento. VINAGRE no tardará en venir a vernos.'],
  ),
  dialog('ataque', 'Atacan el campamento', [
    'sargento',
    '¡Querberos en el campamento! ¡Todos a defenderlo!',
  ]),
  dialog(
    'oeste',
    'Cae la mina del oeste',
    ['durotan', '¡La mina del oeste es nuestra!'],
    ['vinagre', '¿Mi mina? ¡A por ellos! ¡Que no quede ni uno!'],
    ['sargento', 'Salen de la otra mina a recuperarla, mi señor. Hay que aguantar.'],
  ),
  dialog(
    'este',
    'Cae la mina del este',
    ['durotan', '¡La mina del este es nuestra!'],
    ['vinagre', '¿Mi mina? ¡A por ellos! ¡Que no quede ni uno!'],
    ['sargento', 'Salen de la otra mina a recuperarla, mi señor. Hay que aguantar.'],
  ),
  dialog(
    'vinagre',
    'VINAGRE cae',
    ['vinagre', 'Esto… no se va a quedar así…'],
    ['durotan', 'Sin VINAGRE, a sus querberos les tiembla la mano.'],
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
    name: 'El plan de ataque',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: DUROTAN[0], y: DUROTAN[1], fromMap: true },
      { id: 'minero', kind: 'aldeano', team: 'azul', x: 36.5, y: 122.5 },
      { id: 'sargento', kind: 'soldado', team: 'azul', x: 33.5, y: 123.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 79, y: 30, zoom: 0.5 },
      line(
        0.8,
        5.2,
        'narrador',
        'Con la mina aislada en sus manos, Gonzard planta su campamento al pie de la fortaleza de VINAGRE.',
      ),
      { type: 'camera', at: 6.2, duration: 3, x: WEST_GATE[0] + 0.5, y: WEST_GATE[1], zoom: 2 },
      line(
        6.4,
        4,
        'minero',
        'Cada mina tiene su base y su muralla, y las puertas grandes, mucha guardia.',
      ),
      { type: 'camera', at: 10.6, duration: 3, x: SMALL_GATE[0], y: SMALL_GATE[1] + 0.5, zoom: 2 },
      line(
        10.8,
        4.2,
        'minero',
        'Pero la del oeste tiene esa puerta pequeña en poniente. Apenas la vigilan.',
      ),
      { type: 'camera', at: 15.2, duration: 3.4, x: STREAM_X + 1, y: WEST[3], zoom: 2 },
      line(
        15.6,
        4.2,
        'minero',
        'Y a la del este se entra por el arroyo. El agua no cubre y no hay muralla.',
      ),
      { type: 'camera', at: 20, duration: 3, x: EAST_FORT[0] + 2, y: EAST_FORT[1] + 2, zoom: 2 },
      line(
        20.4,
        4.2,
        'minero',
        'Eso sí: dentro les espera una fortaleza. Sin arietes, ni os acerquéis.',
      ),
      { type: 'camera', at: 24.8, duration: 4, x: DUROTAN[0], y: DUROTAN[1], zoom: 2 },
      { type: 'show', at: 25, actor: 'durotan' },
      { type: 'show', at: 25, actor: 'minero' },
      { type: 'show', at: 25, actor: 'sargento' },
      line(29, 3.4, 'sargento', '¿Y si nos ven llegar, mi señor?'),
      line(
        32.6,
        4.8,
        'durotan',
        'Que nos vean. Que VINAGRE mire a las puertas grandes mientras entramos por las pequeñas.',
      ),
      { type: 'fade', at: 37.8, duration: 1, to: 1 },
      { type: 'fade', at: 38.8, duration: 1, to: 0 },
    ],
  },
  {
    id: 'final',
    name: 'La aldea de Durotan',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 57.5, y: 34.5 },
      { id: 'sargento', kind: 'soldado', team: 'azul', x: 55.5, y: 35.5 },
      { id: 'minero', kind: 'aldeano', team: 'azul', x: 59.5, y: 35.5 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 0, x: 57.5, y: 33.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'sargento' },
      { type: 'show', at: 0, actor: 'minero' },
      line(0.6, 3.2, 'sargento', 'Las minas de Surtur son de Gonzard, mi señor.'),
      line(4, 4, 'minero', 'Y su oro ya no llegará a los Querberos. ¿Volvemos a casa?'),
      line(8.2, 4.4, 'durotan', 'No. Nos quedamos. Levantad casas: esto ya no es un campamento.'),
      { type: 'camera', at: 12.8, duration: 5, x: 79, y: 30, zoom: 1 },
      line(
        13.2,
        5.4,
        'narrador',
        'Así nació la aldea de Durotan, sobre el oro que mantenía a los Querberos.',
      ),
      line(19, 4.4, 'narrador', 'Desde allí, Gonzard empezaría a recuperar su península.'),
      { type: 'fade', at: 23.8, duration: 1.5, to: 1 },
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
const variable = (name: string, op: string, value: number) => ({
  type: 'variable',
  name,
  op,
  value,
});
const set = (name: string, value: number) => ({ type: 'setVariable', name, op: 'set', value });
const townGone = (where: string) => ({
  type: 'count',
  player: 2,
  kind: 'centro-urbano',
  region: where,
  op: '=',
  value: 0,
});
// Al caer una mina, salen de la otra a recuperarla (si aún aguanta).
const counter = (fallen: 'oeste' | 'este') => {
  const other = fallen === 'oeste' ? 'este' : 'oeste';
  return {
    id: `contra-${fallen}`,
    name: `Van a recuperar la mina del ${fallen}`,
    event: variable(fallen, '=', 1),
    conditions: [variable(other, '=', 0)],
    actions: [
      spawn('acolito-despertado', 4, `sale-${other}`),
      spawn('blodpum', 2, `sale-${other}`),
      spawn('portaplagas', 1, `sale-${other}`),
      attack(`sale-${other}`, `mina-${fallen}`),
    ],
  };
};

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }],
  },
  {
    id: 'objetivos',
    name: 'El plan',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  {
    id: 'ataque',
    name: 'Atacan el campamento',
    event: { type: 'enterRegion', region: 'campamento', player: 2, kind: null },
    actions: [{ type: 'dialog', dialog: 'ataque' }],
  },
  ...(['oeste', 'este'] as const).map((side) => ({
    id: `cae-${side}`,
    name: `Cae la mina del ${side}`,
    event: at(1, true),
    conditions: [townGone(`mina-${side}`)],
    actions: [set(side, 1), { type: 'dialog', dialog: side }],
  })),
  counter('oeste'),
  counter('este'),
  {
    id: 'vinagre',
    name: 'VINAGRE cae',
    event: { type: 'unitDies', player: 2, kind: 'vinagre' },
    actions: [{ type: 'dialog', dialog: 'vinagre' }],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/las-minas-de-surtur.json',
  s.map({
    name: 'Las minas de Surtur',
    description:
      'Acto 1, misión 7. Las dos minas de VINAGRE, cada una con su muralla y su base querbera. Durotan monta su campamento al pie de la fortaleza, con mucho oro y poca madera, y tiene que destruir sus dos centros urbanos.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 300, madera: 250, oro: 600 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'VINAGRE',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        resources: { comida: 200, madera: 150, oro: 200 },
        ai: 'normal',
        age: 'nueva-era',
      },
      {
        id: 3,
        name: 'La guarnición',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        ai: null,
        age: 'nueva-era',
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: { oeste: 0, este: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
