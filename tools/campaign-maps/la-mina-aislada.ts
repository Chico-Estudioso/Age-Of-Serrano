/**
 * M08 «La mina aislada» (acto 1, misión 6): comando, sin base. La mina de
 * poniente está en lo alto de una meseta de roca, cercada por una muralla con
 * dos puertas (la del sur y la del este), y solo se sube por dos caminos
 * estrechos. Durotan llega con 12 soldados por el sur.
 *
 * Uso: node tools/campaign-maps/la-mina-aislada.ts && npm test
 *
 * Hay que romper una de las puertas y acabar con el capataz (un PortaPlagas,
 * el único del mapa), que está con la mina en un patio con su propia muralla y
 * su puerta. Al caer la primera puerta llegan refuerzos de Gonzard (4 soldados
 * y 2 arqueros, abajo), pero también querberos de la fortaleza de VINAGRE (al
 * este), y al rato suben más por detrás. De secundario, liberar a los mineros
 * presos: los encierran en un corral con su puerta en una esquina del recinto;
 * al romperla salen y se unen a Durotan. Al ganar se ven las dos minas fortificadas de VINAGRE, al otro
 * lado de la lava, con sus puntos débiles (los del final del M07).
 */
import { dialog, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 80;
const H = 80;
const s = new Sketch(W, H, 'c', 8);

// --- Terreno --------------------------------------------------------------

// La meseta: un macizo de roca con la cima llana, donde está la mina.
const MASSIF = { x: 34, y: 27, rx: 27, ry: 21 };
s.ellipse(MASSIF.x, MASSIF.y, MASSIF.rx, MASSIF.ry, 'r');
const PLATEAU: Rect = [17, 11, 51, 41];
s.rect(PLATEAU, 'c');

// Los dos caminos que suben, estrechos: el del sur y el del este.
const PATH_SOUTH: Point[] = [
  [24, 61],
  [27, 53],
  [31, 48],
  [33, 44],
  [34.5, 41.5],
];
const PATH_EAST: Point[] = [
  [69, 37],
  [62, 31],
  [57, 28],
  [52, 26.5],
];
for (const path of [PATH_SOUTH, PATH_EAST]) s.band(path, [[1.1, 'c', 'r']]);

// Lava al pie de la meseta y en la llanura.
s.ellipse(12, 56, 5, 3, 'l');
s.ellipse(56, 58, 4, 3, 'l');
s.ellipse(70, 66, 3, 4, 'l');

// Al noreste, al otro lado de un río de lava, la fortaleza de VINAGRE (solo se ve).
s.rect([64, 0, 65, 23], 'l');
s.rect([64, 22, W - 1, 23], 'l');
s.rect([66, 0, W - 1, 21], 't');
// El arroyo que entra en la fortaleza (su punto débil: el agua no cubre).
s.rect([76, 0, 77, 21], 's');

// --- La mina aislada (jugador 2) ------------------------------------------------

// La muralla del recinto, con sus dos puertas.
const WALL: Rect = [19, 13, 49, 39];
const GATE_SOUTH: Point = [34, 39];
const GATE_EAST: Point = [49, 26];
s.wall(2, WALL, [GATE_SOUTH, GATE_EAST]);

// El corral de los presos, en la esquina noroeste del recinto, con su puerta.
const PEN: Rect = [20, 14, 25, 20];
const PEN_GATE: Point = [23, 20];
for (let y = 14; y <= 20; y++) s.building(2, 'muralla', 26, y);
for (let x = 20; x <= 25; x++) s.building(2, x === PEN_GATE[0] ? 'puerta' : 'muralla', x, 20);
s.building(2, 'casa', 21, 15);

// La mina, en un patio con su propia muralla y su puerta (la segunda que hay que romper).
const YARD: Rect = [28, 13, 42, 25];
const YARD_GATE: Point = [35, 25];
for (let y = 14; y <= 25; y++) {
  s.building(2, 'muralla', YARD[0], y);
  s.building(2, 'muralla', YARD[2], y);
}
for (let x = YARD[0] + 1; x < YARD[2]; x++) {
  s.building(2, x === YARD_GATE[0] ? 'puerta' : 'muralla', x, YARD[3]);
}
s.node('mina-oro', 33, 15);
s.building(2, 'almacen', 37, 15);
s.building(2, 'casa', 29, 15);
s.building(2, 'casa', 43, 16);
s.building(2, 'casa', 22, 31);
s.building(2, 'almacen', 43, 33);
s.building(2, 'casa', 27, 35);

// El capataz (el único PortaPlagas) y su guardia, al fondo del patio, y un
// blodpum detrás de su puerta.
const BOSS: Point = [36.5, 17.5];
s.unit(2, 'portaplagas', BOSS[0], BOSS[1]);
s.unit(2, 'sangriento', 34.5, 18.5);
s.unit(2, 'acolito-despertado', 38.5, 18.5);
s.unit(2, 'blodpum', 35.5, 22.5);
// En cada puerta, un blodpum detrás de la muralla y quien sale a pelear.
s.unit(2, 'blodpum', 34.5, 37.5);
s.row(2, 'acolito-despertado', 33.5, 36.5, 2, [2, 0]);
s.unit(2, 'blodpum', 47.5, 26.5);
s.unit(2, 'acolito-despertado', 46.5, 25.5);
s.unit(2, 'sangriento', 46.5, 27.5);
// Ante el corral.
s.row(2, 'acolito-despertado', 22.5, 22.5, 2);
// En lo estrecho de cada camino.
s.row(2, 'acolito-despertado', 31.5, 46.5, 2);
s.unit(2, 'sangriento', 32.5, 44.5);
s.row(2, 'acolito-despertado', 58.5, 28.5, 2);

// La fortaleza de VINAGRE: dos minas con su muralla, la puerta pequeña de poniente
// y el arroyo.
s.node('mina-oro', 69, 3);
s.node('mina-oro', 71, 15);
s.building(2, 'almacen', 72, 4);
s.building(2, 'casa', 68, 9);
s.building(2, 'casa', 73, 10);
s.building(2, 'almacen', 68, 17);
for (let y = 0; y <= 21; y++) s.building(2, y === 12 ? 'puerta' : 'muralla', 66, y);
for (let x = 67; x <= 75; x++) s.building(2, 'muralla', x, 21);

// --- Durotan y sus soldados (jugador 1), abajo -------------------------------

const DUROTAN: Point = [36.5, 69.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'soldado', 31.5, 71.5, 6);
s.row(1, 'soldado', 37.5, 71.5, 6);

// Algo de vida en la llanura: árboles secos y rocas sueltas.
s.forest(10, 70, 7, 5, 0.5, { kind: 'arbol-seco', on: 'c' });
s.forest(62, 74, 8, 4, 0.5, { kind: 'arbol-seco', on: 'c' });
s.forest(72, 50, 5, 6, 0.45, { kind: 'arbol-seco', on: 'c' });

// --- Relieve: la meseta en lo alto, el macizo baja hasta la llanura -----------

const insideRect = ([x0, y0, x1, y1]: Rect, x: number, y: number) =>
  x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1;
const heights = s.heights((x, y) => {
  if (insideRect(PLATEAU, x, y)) return 5;
  const d = Math.hypot((x - MASSIF.x) / MASSIF.rx, (y - MASSIF.y) / MASSIF.ry);
  return d >= 1 ? 1 : 1 + 5 * (1 - d) ** 0.5;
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
  region('inicio', 'Donde empieza Durotan', [28, 64, 46, 76]),
  region('refuerzos', 'Llegan los refuerzos de Gonzard', [32, 73, 41, 77]),
  region('recinto', 'Dentro de la muralla', [20, 14, 48, 38]),
  region('mina', 'El patio de la mina', [29, 14, 41, 24]),
  region('puerta-patio', 'La puerta del patio', [32, 25, 38, 29]),
  region('presos', 'Presos', PEN),
  region('puerta-sur', 'La puerta del sur', [31, 37, 37, 42]),
  region('puerta-este', 'La puerta del este', [46, 23, 52, 29]),
  region('llegada-este', 'Llegan de la fortaleza', [69, 34, 76, 40]),
  region('detras', 'Suben por detrás', [16, 62, 24, 68]),
];

const objectives = [
  {
    id: 'brecha',
    text: 'Rompe una de las dos puertas de la muralla',
    type: 'variable',
    name: 'brecha',
    op: '>=',
    value: 1,
  },
  {
    id: 'capataz',
    text: 'Acaba con el capataz de la mina',
    type: 'destroy',
    player: 2,
    kind: 'portaplagas',
  },
  {
    id: 'presos',
    text: 'Libera a los mineros presos (rompe la puerta de su corral)',
    type: 'variable',
    name: 'presos',
    op: '>=',
    value: 1,
    optional: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'sargento', name: 'Sargento', portrait: { unit: 'soldado', team: 'azul' } },
  { id: 'capataz', name: 'El capataz', portrait: { unit: 'portaplagas', team: 'rojo' } },
  { id: 'minero', name: 'Minero', portrait: { unit: 'aldeano', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'El plan',
    ['durotan', 'Sin base y sin máquinas: doce soldados y yo. Rompemos una puerta y entramos.'],
    ['sargento', 'Hay dos: la del sur, por este camino, y la del este, rodeando la meseta.'],
    ['durotan', 'Detrás de las dos hay blodpums. Pegad a la puerta todos a la vez, sin pararos.'],
    ['sargento', 'Dicen que tienen a mineros presos en un corral, en la esquina del noroeste.'],
    ['durotan', 'Si podemos, los sacamos. Pero lo primero es el capataz.'],
  ),
  dialog(
    'brecha',
    'La puerta cae',
    [
      'durotan',
      '¡La puerta ha caído! ¡Adentro! La mina está al fondo, en su patio, tras otra puerta.',
    ],
    ['sargento', 'Abajo han llegado los refuerzos de Gonzard, mi señor: soldados y arqueros.'],
    ['sargento', 'Pero por el camino del este suben querberos de la fortaleza.'],
    ['durotan', 'Que suban los nuestros. Los arqueros, para el blodpum del patio.'],
  ),
  dialog('detras', 'Por detrás', [
    'sargento',
    '¡Suben también por el camino del sur, por detrás! Nos quieren cerrar la salida.',
  ]),
  dialog(
    'capataz',
    'El capataz',
    ['capataz', '¿Gonzardianos aquí arriba? VINAGRE os colgará de su muralla.'],
    ['durotan', 'VINAGRE va a tener que buscarse otro capataz.'],
  ),
  dialog(
    'presos',
    'Los presos',
    ['minero', '¡Gracias, señor! Llevamos meses picando para ellos.'],
    ['minero', 'Nosotros conocemos la mina. Si la tomáis, trabajaremos para Gonzard.'],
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
    name: 'La mina en lo alto',
    actors: [
      {
        id: 'durotan',
        kind: 'durotan',
        team: 'azul',
        x: DUROTAN[0],
        y: DUROTAN[1],
        fromMap: true,
      },
      { id: 'sargento', kind: 'soldado', team: 'azul', x: 34.5, y: 69.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 34, y: 20, zoom: 1 },
      line(
        0.8,
        5,
        'narrador',
        'La mina de poniente está en lo alto de una meseta, cercada por una muralla.',
      ),
      { type: 'camera', at: 6, duration: 2.5, x: GATE_SOUTH[0] + 0.5, y: GATE_SOUTH[1], zoom: 2 },
      line(6.2, 4, 'narrador', 'Solo se sube por dos caminos estrechos: uno por el sur…'),
      { type: 'camera', at: 10.4, duration: 2.4, x: GATE_EAST[0], y: GATE_EAST[1] + 0.5, zoom: 2 },
      line(10.6, 4.2, 'narrador', '…y otro por el este. Los dos acaban en una puerta con guardia.'),
      { type: 'camera', at: 15, duration: 3.6, x: DUROTAN[0], y: DUROTAN[1], zoom: 2 },
      { type: 'show', at: 15.2, actor: 'durotan' },
      { type: 'show', at: 15.2, actor: 'sargento' },
      line(18.8, 3.6, 'sargento', 'Ahí arriba está, mi señor. Y no parece que nos esperen.'),
      line(
        22.6,
        4.2,
        'durotan',
        'Mejor. Sin ruido hasta la puerta, y luego todo el ruido del mundo.',
      ),
      { type: 'fade', at: 27.2, duration: 1, to: 1 },
      { type: 'fade', at: 28.2, duration: 1, to: 0 },
    ],
  },
  {
    id: 'final',
    name: 'Las dos minas de VINAGRE',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 44.5, y: 16.5 },
      { id: 'sargento', kind: 'soldado', team: 'azul', x: 45.5, y: 18.5 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 0, x: 44.5, y: 17.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'sargento' },
      line(0.6, 3, 'sargento', 'La mina es nuestra, mi señor.'),
      line(3.8, 3, 'durotan', 'Es la pequeña. Mira al este.'),
      { type: 'camera', at: 7, duration: 4, x: 71, y: 10, zoom: 1 },
      line(
        7.4,
        4.6,
        'narrador',
        'Al otro lado de la lava, las dos minas de VINAGRE, juntas tras su muralla.',
      ),
      { type: 'camera', at: 12.4, duration: 2.6, x: 66.5, y: 12, zoom: 2 },
      line(12.6, 3.6, 'sargento', 'La puerta pequeña de poniente…'),
      { type: 'camera', at: 16.6, duration: 2.6, x: 77, y: 18, zoom: 2 },
      line(16.8, 3.4, 'sargento', '…y el arroyo. Como dijo el minero.'),
      { type: 'camera', at: 20.6, duration: 3, x: 44.5, y: 17.5, zoom: 2 },
      line(
        21,
        4.4,
        'durotan',
        'Para esas no bastan doce soldados. Que venga todo Gonzard: allí montaremos el campamento.',
      ),
      { type: 'fade', at: 25.8, duration: 1.5, to: 1 },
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
const count = (
  player: number,
  kind: string | null,
  where: string | null,
  op: string,
  value: number,
) => ({
  type: 'count',
  player,
  kind,
  region: where,
  op,
  value,
});
const message = (text: string) => ({ type: 'message', text });
const variable = (name: string, op: string, value: number) => ({
  type: 'variable',
  name,
  op,
  value,
});
const set = (name: string, value: number) => ({ type: 'setVariable', name, op: 'set', value });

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
  // Al caer cualquiera de las dos puertas de la muralla (la del corral no cuenta).
  ...(['sur', 'este'] as const).map((side) => ({
    id: `rota-${side}`,
    name: `Cae la puerta del ${side}`,
    event: at(1, true),
    conditions: [count(2, 'puerta', `puerta-${side}`, '=', 0)],
    actions: [set('brecha', 1)],
  })),
  {
    id: 'brecha',
    name: 'Llegan refuerzos',
    event: variable('brecha', '=', 1),
    actions: [
      { type: 'dialog', dialog: 'brecha' },
      // Los de Gonzard, abajo, donde empezó Durotan (los manda el jugador).
      { type: 'spawn', player: 1, kind: 'soldado', count: 4, region: 'refuerzos' },
      { type: 'spawn', player: 1, kind: 'arquero', count: 2, region: 'refuerzos' },
      message('Han llegado refuerzos de Gonzard: 4 soldados y 2 arqueros, abajo.'),
      // Y de la fortaleza de VINAGRE, los querberos.
      spawn('acolito-despertado', 2, 'llegada-este'),
      spawn('sangriento', 1, 'llegada-este'),
      attack('llegada-este', 'puerta-patio'),
    ],
  },
  // Desde que cae, se cuenta el tiempo: al minuto y cuarto suben más por detrás.
  {
    id: 'tras-brecha',
    name: 'Cuenta desde la brecha',
    once: false,
    event: at(1, true),
    conditions: [variable('brecha', '>=', 1)],
    actions: [{ type: 'setVariable', name: 'tras', op: 'add', value: 1 }],
  },
  {
    id: 'detras',
    name: 'Suben por detrás',
    event: variable('tras', '=', 75),
    actions: [
      spawn('acolito-despertado', 2, 'detras'),
      spawn('sangriento', 1, 'detras'),
      attack('detras', 'puerta-patio'),
      { type: 'dialog', dialog: 'detras' },
    ],
  },
  {
    id: 'capataz',
    name: 'El capataz os ve',
    event: { type: 'enterRegion', region: 'puerta-patio', player: 1, kind: null },
    actions: [{ type: 'dialog', dialog: 'capataz' }],
  },
  // El corral: al romper su puerta, los presos salen y se unen a Durotan.
  {
    id: 'presos',
    name: 'Liberar a los presos',
    once: true,
    event: at(1, true),
    conditions: [count(2, 'puerta', 'presos', '=', 0)],
    actions: [
      { type: 'spawn', player: 1, kind: 'aldeano', count: 5, region: 'presos' },
      {
        type: 'changeOwner',
        player: 2,
        kind: 'casa',
        region: 'presos',
        to: 1,
        buildings: true,
      },
      set('presos', 1),
      { type: 'dialog', dialog: 'presos' },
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
  'src/data/campaigns/durotan/la-mina-aislada.json',
  s.map({
    name: 'La mina aislada',
    description:
      'Acto 1, misión 6. La primera mina de Surtur está sola en lo alto de una meseta, tras una muralla con dos puertas. Durotan sube con doce soldados, sin base, a romper una puerta y acabar con su capataz.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        ai: null,
        age: null,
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
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: { brecha: 0, tras: 0, presos: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
