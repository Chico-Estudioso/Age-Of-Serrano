/**
 * M14, misión 12 «La guarida de Elma» (acto 2, solo héroes). El rastro de los
 * claros lleva a Durotan y a RolCa a una guarida entre rocas: un cañón estrecho
 * que sube haciendo eses, con cuatro salas por medio, hasta el tótem que
 * controla a Elma.
 *
 * Uso: node tools/campaign-maps/la-guarida-de-elma.ts && npm test
 *
 * - Solo Durotan y RolCa (y Milo, que va con Durotan), sin base ni recursos.
 * - La gran manada (jugador 2, Lohloboh sin IA) está en la Etapa Serrana: sus
 *   lobos se curan solos si no les pegan.
 * - En cada sala espera algo: dos lobos en la boca; en el paso de los huesos
 *   salen tres lobos del escondrijo que queda atrás; en la cornisa, dos lobos y
 *   dos colmillares en la repisa; en la antesala, la guardia de Elma y, cuando le
 *   queda uno en pie, Elma aúlla y bajan dos lobos más de la guarida.
 * - En la guarida, el tótem con Elma delante, dos acólitos y un BlodPum. Desde que
 *   entráis, cada 20 segundos el tótem llama a dos lobos. Si cae Elma, a
 *   los 20 segundos el tótem lo levanta: hay que romper el tótem.
 * - Se gana al romperlo (cinemática «Elma vuelve en sí»); se pierde si cae Durotan.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';

const W = 64;
const H = 64;
const s = new Sketch(W, H, 'r', 14);
const random = seeded(1414);

/** La boca del cañón, en el bosque del sur. */
const ENTRANCE: Point = [12, 56];
/** Las cuatro salas: centro y radio. */
const SALAS = {
  'sala-1': { at: [22, 44] as Point, r: 3.5, name: 'La boca de la guarida' },
  'sala-2': { at: [39, 41] as Point, r: 3, name: 'El paso de los huesos' },
  'sala-3': { at: [47, 29] as Point, r: 3.5, name: 'La cornisa' },
  'sala-4': { at: [36, 17] as Point, r: 4, name: 'La antesala' },
} as const;
type Sala = keyof typeof SALAS;
const SALA_IDS = Object.keys(SALAS) as Sala[];
/** El escondrijo de los huesos: un hueco al lado del camino, con un paso de una casilla. */
const HIDEOUT: Point = [29, 50];
/** La repisa: en alto, sobre la cornisa, con su rampa. */
const LEDGE: Point = [54, 31];
/** Por donde bajan los lobos de la guarida. */
const DEN_EXIT: Point = [27, 12];
/** La guarida, al fondo del cañón. */
const DEN: Point = [17, 9];

const ROUTE: Point[] = [
  [ENTRANCE[0], ENTRANCE[1] + 6],
  ENTRANCE,
  [15, 50],
  SALAS['sala-1'].at,
  [30, 45],
  SALAS['sala-2'].at,
  [45, 37],
  SALAS['sala-3'].at,
  [44, 22],
  SALAS['sala-4'].at,
  DEN_EXIT,
  DEN,
];

// --- El terreno -----------------------------------------------------------

// El bosque del sur, de donde se viene: hierba con árboles.
s.paint((x, y) => (y >= 57 + Math.round(1.5 * Math.sin(x / 5)) ? 'h' : null));
// El cañón, estrecho, y las salas.
s.band(ROUTE, [[1.6, 't']]);
for (const id of SALA_IDS) {
  const { at, r } = SALAS[id];
  s.ellipse(at[0] + 0.5, at[1] + 0.5, r, r, 't');
}
// El escondrijo: un hueco con un paso de una casilla hasta el cañón.
s.ellipse(HIDEOUT[0] + 0.5, HIDEOUT[1] + 0.5, 2.2, 2, 't');
s.rect([29, 46, 29, 48], 't');
// La repisa y su rampa desde la cornisa.
s.ellipse(LEDGE[0] + 0.5, LEDGE[1] + 0.5, 2.2, 2.2, 't');
s.band(
  [
    [50.5, 29.5],
    [LEDGE[0] + 0.5, LEDGE[1] + 0.5],
  ],
  [[0.8, 't']],
);
// La bajada y la guarida.
s.ellipse(DEN_EXIT[0] + 0.5, DEN_EXIT[1] + 0.5, 2.5, 2.2, 't');
s.ellipse(DEN[0] + 0.5, DEN[1] + 1, 6, 5, 't');

// --- Las piezas -----------------------------------------------------------

// El tótem al fondo de la guarida.
const TOTEM: Point = [DEN[0] - 1, DEN[1] - 1];
s.building(2, 'totem-del-culto', TOTEM[0], TOTEM[1]);

// Unos árboles secos y unos huesos (carne) por los rincones, de adorno.
for (const [x, y] of [
  [19, 41],
  [25, 46],
  [36, 43],
  [42, 39],
  [44, 27],
  [33, 19],
  [40, 15],
  [12, 6],
  [22, 6],
] as const) {
  s.node('arbol-seco', x, y, { strict: false });
}
for (const [x, y] of [
  [30, 51],
  [28, 49],
  [41, 42],
] as const) {
  s.node('carne', x, y, { strict: false });
}
// Los árboles del bosque del sur, sin tapar la boca del cañón.
for (let y = 55; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (s.at(x, y) !== 'h') continue;
    if (Math.abs(x + 0.5 - ENTRANCE[0]) < 4.5 && y < 62) continue;
    if (random() < 0.4) s.node('arbol', x, y, { strict: false });
  }
}

// Durotan y RolCa, en la boca del cañón.
s.unit(1, 'durotan', ENTRANCE[0] + 0.5, ENTRANCE[1] + 1.5);
s.unit(1, 'rolca', ENTRANCE[0] + 1.5, ENTRANCE[1] + 2.5);

// La boca: dos lobos de guardia.
const [S1X, S1Y] = SALAS['sala-1'].at;
s.unit(2, 'can', S1X - 0.5, S1Y - 0.5);
s.unit(2, 'can', S1X + 1.5, S1Y + 0.5);
// La cornisa: dos lobos, y dos colmillares arriba, en la repisa.
const [S3X, S3Y] = SALAS['sala-3'].at;
s.unit(2, 'can', S3X - 0.5, S3Y - 0.5);
s.unit(2, 'can', S3X + 1.5, S3Y + 0.5);
s.unit(2, 'colmillar', LEDGE[0] - 0.5, LEDGE[1] - 0.5);
s.unit(2, 'colmillar', LEDGE[0] + 1.5, LEDGE[1] + 0.5);
// La antesala: la guardia de Elma.
const [S4X, S4Y] = SALAS['sala-4'].at;
s.unit(2, 'colmillo-alto', S4X - 1.5, S4Y - 0.5);
s.unit(2, 'colmillo-alto', S4X + 1.5, S4Y - 0.5);
s.unit(2, 'can', S4X + 0.5, S4Y + 1.5);
s.unit(2, 'colmillar', S4X + 0.5, S4Y - 2.5);
// La guarida: Elma delante del tótem y la guardia del culto (dos acólitos y un BlodPum:
// con un sangriento más, ni jugando con cuidado se llega a romper el tótem).
const [DX, DY] = DEN;
s.unit(2, 'elma', DX + 0.5, DY + 2.5);
s.unit(2, 'acolito-despertado', DX - 2.5, DY + 1.5);
s.unit(2, 'acolito-despertado', DX + 3.5, DY + 1.5);
s.unit(2, 'blodpum', DX + 3.5, DY - 1.5);

// El cañón sube hacia la guarida; la repisa queda por encima de la cornisa y la roca, en alto.
const heights = s.heights((x, y) => {
  const i = Math.min(W - 1, x);
  const j = Math.min(H - 1, y);
  if (s.at(i, j) === 'r') return 5;
  const floor = Math.max(0, Math.min(3, (58 - y) / 15));
  const ledge = Math.hypot(x - LEDGE[0] - 0.5, y - LEDGE[1] - 0.5) < 2.5 ? 1 : 0;
  return floor + ledge;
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
const around = (id: string, name: string, [x, y]: Point, r: number) =>
  region(id, name, [x - r, y - r, x + r - 1, y + r - 1]);

const regions = [
  around('entrada', 'La entrada del cañón', ENTRANCE, 4),
  ...SALA_IDS.map((id) => around(id, SALAS[id].name, SALAS[id].at, 5)),
  around('escondrijo', 'El escondrijo de los huesos', HIDEOUT, 2),
  around('repisa', 'La repisa', LEDGE, 2),
  around('bajada', 'La bajada de la guarida', DEN_EXIT, 3),
  around('guarida', 'La guarida de Elma', DEN, 6),
];

const objectives = [
  {
    id: 'totem',
    text: 'Rompe el tótem que controla a Elma, al fondo de la guarida',
    type: 'destroy',
    player: 2,
    kind: 'totem-del-culto',
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'rolca', name: 'RolCa', portrait: { unit: 'rolca', team: 'azul' } },
  { id: 'elma', name: 'Elma', portrait: { unit: 'elma', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'La guarida',
    ['rolca', 'Las huellas suben por ese cañón. Ahí arriba está la guarida de Elma.'],
    ['durotan', 'Pues subimos. Tú y yo solos: la tropa no cabe por ahí.'],
    ['rolca', 'Si alguien sale herido, le doy pizza. Pero no me pidas mucha: aquí no hay horno.'],
  ),
  dialog('boca', 'La boca de la guarida', [
    'rolca',
    'Dos lobos de guardia. Si no les pegáis, se curan enseguida: de uno en uno y sin parar.',
  ]),
  dialog(
    'huesos',
    'El paso de los huesos',
    ['durotan', 'Cuánto hueso… ¿Esto era tu despensa?'],
    ['rolca', '¡Cuidado! Salen del escondrijo de atrás.'],
  ),
  dialog('cornisa', 'La cornisa', [
    'rolca',
    'Arriba, en la repisa, hay colmillares. Se sube por la rampa del fondo.',
  ]),
  dialog(
    'antesala',
    'Elma aúlla',
    ['elma', '¡Auuuuuh!'],
    ['rolca', 'Es Elma. Está llamando a la manada: bajan más lobos de la guarida.'],
  ),
  dialog(
    'guarida',
    'La guarida de Elma',
    ['elma', 'Nadie entra en la guarida. Nadie toca el tótem.'],
    ['rolca', 'Elma, soy yo, RolCa. ¿No me conoces?'],
    ['durotan', 'Tiene los ojos rojos, como tú en el bosque. Hay que romper ese tótem.'],
  ),
  dialog('llamada', 'El tótem llama a la manada', [
    'rolca',
    'El tótem llama a la manada: mientras sigamos aquí dentro, bajarán lobos. ¡Rápido!',
  ]),
  dialog(
    'tumbado',
    'Elma, tumbado',
    ['rolca', '¡No le hagáis daño! Bueno… mientras el tótem siga en pie, lo volverá a levantar.'],
    ['durotan', 'Entonces, al tótem mientras está en el suelo.'],
  ),
  dialog('levanta', 'Elma se levanta', [
    'rolca',
    'Ya está otra vez en pie. ¡El tótem, Durotan, el tótem!',
  ]),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const [GX, GY] = [DX + 0.5, DY + 3];
const cinematics = [
  {
    id: 'libre',
    name: 'Elma vuelve en sí',
    actors: [
      { id: 'elma-rojo', kind: 'elma', team: 'rojo', x: GX, y: GY - 1 },
      { id: 'elma', kind: 'elma', team: 'azul', x: GX, y: GY - 1 },
      { id: 'durotan', kind: 'durotan', team: 'azul', x: GX - 1.5, y: GY + 2 },
      { id: 'rolca', kind: 'rolca', team: 'azul', x: GX + 1.5, y: GY + 2 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: GX, y: GY + 0.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'elma-rojo' },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'rolca' },
      line(
        0.8,
        4,
        'narrador',
        'Al caer el tótem, Elma se quedó quieto, como si alguien le hubiera soltado de golpe.',
      ),
      // Un fogonazo y se le va el rojo de los ojos.
      { type: 'fade', at: 4.8, duration: 0.3, to: 0.85 },
      { type: 'hide', at: 5.1, actor: 'elma-rojo' },
      { type: 'show', at: 5.1, actor: 'elma' },
      { type: 'fade', at: 5.2, duration: 0.8, to: 0 },
      line(6.2, 3.4, 'elma', '¿RolCa? ¿Qué haces tú aquí? ¿Y quién es ese calvo?'),
      line(9.8, 3.2, 'rolca', 'Durotan. Nos ha sacado a los dos de los tótems.'),
      line(
        13.2,
        4.4,
        'elma',
        '¡Ledal! Se la llevan río abajo, hacia las Fauces. Mi hermana, mi gemela…',
      ),
      { type: 'animate', at: 17.8, duration: 1.6, actor: 'elma', anim: 'atacar' },
      line(17.8, 3.8, 'elma', 'Liberad a mi gemela y os sigo adonde haga falta.'),
      line(21.8, 3, 'durotan', 'Pues al río. Vamos los tres.'),
      { type: 'fade', at: 25.2, duration: 1.5, to: 1 },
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
const set = (name: string, value: number, op = 'set') => ({
  type: 'setVariable',
  name,
  op,
  value,
});
const enter = (id: string, dialogId: string, actions: unknown[] = []) => ({
  id: dialogId,
  name: dialogs.find((d) => d.id === dialogId)?.name ?? dialogId,
  event: { type: 'enterRegion', region: id, player: 1, kind: null },
  actions: [{ type: 'dialog', dialog: dialogId }, ...actions],
});
const totemStands = (op = '>=', value = 1) => ({
  type: 'count',
  player: 2,
  kind: 'totem-del-culto',
  region: null,
  op,
  value,
});
const charge = (count: number, from: string, to: string) => [
  { type: 'spawn', player: 2, kind: 'can', count, region: from },
  { type: 'order', player: 2, kind: 'can', from, to, attack: true },
];

/** Cuánto tarda el tótem en levantar a Elma, y cada cuánto llama a la manada. */
const RISE = 20;
const CALL = 20;

const triggers = [
  {
    id: 'objetivos',
    name: 'La guarida',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  enter('sala-1', 'boca'),
  // En el paso de los huesos salen tres lobos del escondrijo, que ya queda atrás.
  enter('sala-2', 'huesos', charge(3, 'escondrijo', 'sala-2')),
  enter('sala-3', 'cornisa'),
  // En la antesala, cuando a su guardia le queda uno en pie, Elma aúlla y bajan dos
  // lobos de la guarida (si bajaran al entrar, serían seis a la vez contra dos héroes).
  {
    id: 'antesala',
    name: 'Elma aúlla',
    event: at(1, true),
    conditions: [
      { type: 'count', player: 1, kind: null, region: 'sala-4', op: '>=', value: 1 },
      { type: 'count', player: 2, kind: null, region: 'sala-4', op: '<=', value: 1 },
    ],
    actions: [{ type: 'dialog', dialog: 'antesala' }, ...charge(2, 'bajada', 'sala-4')],
  },
  enter('guarida', 'guarida', [set('dentro', 1)]),
  // Desde que entráis, el tótem llama a dos lobos cada CALL segundos (`reloj` cuenta).
  {
    id: 'reloj',
    name: 'El tótem cuenta',
    once: false,
    event: at(1, true),
    conditions: [variable('dentro', '=', 1), totemStands()],
    actions: [set('reloj', 1, 'add')],
  },
  {
    id: 'llama',
    name: 'El tótem llama a la manada',
    once: false,
    event: at(1, true),
    conditions: [variable('reloj', '>=', CALL), totemStands()],
    actions: [...charge(2, 'bajada', 'guarida'), set('reloj', 0), set('llamadas', 1, 'add')],
  },
  {
    id: 'llamada',
    name: 'El tótem llama a la manada (aviso)',
    event: { type: 'variable', name: 'llamadas', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'llamada' }],
  },
  // Si cae Elma, el tótem lo levanta a los RISE segundos.
  {
    id: 'tumbado',
    name: 'Elma, tumbado',
    event: { type: 'unitDies', player: 2, kind: 'elma' },
    actions: [{ type: 'dialog', dialog: 'tumbado' }],
  },
  {
    id: 'espera',
    name: 'Elma, en el suelo',
    once: false,
    event: at(1, true),
    conditions: [{ type: 'count', player: 2, kind: 'elma', region: null, op: '=', value: 0 }],
    actions: [set('espera', 1, 'add')],
  },
  {
    id: 'levanta-elma',
    name: 'El tótem levanta a Elma',
    once: false,
    event: at(1, true),
    conditions: [variable('espera', '>=', RISE), totemStands()],
    actions: [
      { type: 'spawn', player: 2, kind: 'elma', count: 1, region: 'guarida' },
      set('espera', 0),
      set('levantado', 1, 'add'),
    ],
  },
  {
    id: 'levanta',
    name: 'Elma se levanta (aviso)',
    event: { type: 'variable', name: 'levantado', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'levanta' }],
  },
  // Al romper el tótem: Elma vuelve en sí y se une a Durotan.
  {
    id: 'libre',
    name: 'Elma vuelve en sí',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [
      { type: 'changeOwner', player: 2, kind: 'elma', region: null, to: 1, buildings: false },
      { type: 'cinematic', cinematic: 'libre' },
    ],
  },
];

writeMap(
  'src/data/campaigns/durotan/la-guarida-de-elma.json',
  s.map({
    name: 'La guarida de Elma',
    description:
      'Acto 2, misión 12. El rastro lleva a una guarida entre rocas. Durotan y RolCa suben solos por el cañón, sala a sala, hasta el tótem que controla a Elma.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'La gran manada',
        team: 'rojo',
        race: 'lohloboh',
        side: 2,
        ai: null,
        age: 'etapa-serrana',
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: { espera: 0, levantado: 0, dentro: 0, reloj: 0, llamadas: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
