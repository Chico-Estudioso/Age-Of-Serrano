/**
 * M17 «Tierra extraña» (acto 2, misión 16): exploración en el Yacimiento del 4.
 * Gominolo y Trofollo, los hijos de Durotan, llegan con una avanzadilla y un
 * asentamiento abandonado para fundar.
 *
 * Uso: node tools/campaign-maps/tierra-extrana.ts && npm test
 *
 * Hay que llegar a cuatro lugares raros, y cada uno descubre el siguiente: el
 * cráter (al este del asentamiento), las piedras que zumban (al noroeste), la
 * arena de cristal (al norte) y el pozo del Yacimiento (al este, detrás de la
 * Sierra). Los une un rastro de ceniza. En cada uno cavan querberos: un lugar
 * cuenta cuando lo ve Gominolo o Trofollo y ya no queda ninguno dentro. Tienen
 * además dos campamentos al norte y uno junto al pozo. Al descubrir las piedras
 * llega una partida querbera al asentamiento por el oeste, y al descubrir la
 * arena de cristal, otra por el sur. Fundarlo (un centro urbano encima) es
 * secundario. Se pierde si cae Gominolo o Trofollo. Al llegar al pozo, el primer
 * Sevix.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import {
  H,
  PLACES,
  paintYacimiento,
  placeCrystals,
  SETTLEMENT,
  W,
  yacimientoHeights,
} from './yacimiento-del-4.ts';

const s = new Sketch(W, H, 'a', 17);
const random = seeded(1716);
paintYacimiento(s);

// --- El asentamiento y lo que hay alrededor ---------------------------------

const [SX, SY] = SETTLEMENT;
s.node('asentamiento', SX, SY);
s.node('mina-oro', 30, 94, { amount: 2000 });
s.node('mina-oro', 12, 98, { amount: 1500 });
for (const [x, y] of [
  [28, 105],
  [29, 106],
  [30, 105],
  [29, 104],
  [31, 106],
] as const) {
  s.node('arbusto-bayas', x, y);
}
// Palmeras en el oasis y árboles secos al sur y al oeste.
s.forest(8, 112, 6, 5, 0.4, { on: 'h' });
s.forest(34, 114, 4, 3, 0.7, { on: 'a', kind: 'arbol-seco' });
s.forest(5, 92, 3, 4, 0.7, { on: 'a', kind: 'arbol-seco' });
s.forest(40, 104, 3, 3, 0.6, { on: 'a', kind: 'arbol-seco' });

// --- La avanzadilla, en el camino del sur -------------------------------------

const GOMINOLO: Point = [19.5, 113.5];
const TROFOLLO: Point = [21.5, 113.5];
s.unit(1, 'gominolo', GOMINOLO[0], GOMINOLO[1]);
s.unit(1, 'trofollo', TROFOLLO[0], TROFOLLO[1]);
s.row(1, 'aldeano', 16.5, 116.5, 3);
s.row(1, 'aldeano', 16.5, 117.5, 3);
s.row(1, 'soldado', 20.5, 115.5, 5);
s.row(1, 'arquero', 20.5, 116.5, 4);
s.row(1, 'jinete', 23.5, 112.5, 2);

// --- Los querberos: los que cavan en los lugares y dos campamentos al norte ----

const CAMP_A: Point = [33, 14];
const CAMP_B: Point = [92, 8];
s.building(2, 'cuartel', CAMP_A[0], CAMP_A[1]);
s.building(2, 'casa', CAMP_A[0] + 4, CAMP_A[1] + 1);
s.building(2, 'cuartel', CAMP_B[0], CAMP_B[1]);
s.building(2, 'casa', CAMP_B[0] - 3, CAMP_B[1] + 1);
s.building(2, 'casa', CAMP_B[0] + 4, CAMP_B[1]);
const POZO_CAMP: Point = [108, 64];
s.building(2, 'cuartel', POZO_CAMP[0], POZO_CAMP[1]);

// Los cristales, lejos del asentamiento y de la avanzadilla (antes que las unidades,
// para que ninguna quede encerrada).
placeCrystals(s, random, [[10, 90, 36, 127]]);

/** Una unidad en (x, y) o, si hay un cristal, en la casilla libre más cercana. */
const OFFSETS: readonly Point[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
  [2, 0],
  [0, 2],
  [-2, 0],
  [0, -2],
];
const stand = (owner: number, kind: string, x: number, y: number) => {
  for (const [dx, dy] of OFFSETS) {
    try {
      s.unit(owner, kind, x + dx, y + dy);
      return;
    } catch {
      // Ocupada: la siguiente.
    }
  }
  throw new Error(`No cabe ${kind} cerca de ${x},${y}`);
};
const squad = (
  owner: number,
  kind: string,
  x: number,
  y: number,
  n: number,
  [sx, sy]: Point = [1, 0],
) => {
  for (let k = 0; k < n; k++) stand(owner, kind, x + k * sx, y + k * sy);
};

// En cada lugar cavan unos cuantos, y hay que echarlos para mirarlo con calma.
const [CX, CY] = PLACES.crater.at;
stand(2, 'acolito-despertado', CX - 1.5, CY - 0.5);
stand(2, 'acolito-despertado', CX + 2.5, CY + 1.5);
stand(2, 'sangriento', CX + 0.5, CY - 2.5);
const [SPX, SPY] = PLACES.piedras.at;
stand(2, 'acolito-despertado', SPX - 1.5, SPY - 0.5);
stand(2, 'acolito-despertado', SPX + 2.5, SPY + 1.5);
stand(2, 'blodpum', SPX + 0.5, SPY - 2.5);
const [GX, GY] = PLACES.cristal.at;
squad(2, 'acolito-despertado', GX - 4.5, GY - 1.5, 3, [4, 1]);
squad(2, 'sangriento', GX - 2.5, GY + 2.5, 2, [5, 0]);
stand(2, 'blodpum', GX + 0.5, GY - 3.5);
const [PX, PY] = PLACES.pozo.at;
squad(2, 'acolito-despertado', PX - 6.5, PY - 6.5, 4, [4, 0]);
squad(2, 'sangriento', PX - 7.5, PY + 4.5, 3, [7, 0]);
squad(2, 'blodpum', PX - 1.5, PY - 8.5, 2, [3, 0]);
stand(2, 'portaplagas', PX + 8.5, PY - 0.5);
// La guardia de los campamentos.
squad(2, 'acolito-despertado', CAMP_A[0] - 2.5, CAMP_A[1] + 7.5, 3);
squad(2, 'sangriento', CAMP_A[0] - 2.5, CAMP_A[1] + 8.5, 2);
stand(2, 'blodpum', CAMP_A[0] + 1.5, CAMP_A[1] + 8.5);
squad(2, 'acolito-despertado', CAMP_B[0] - 3.5, CAMP_B[1] + 4.5, 3);
squad(2, 'sangriento', CAMP_B[0] - 3.5, CAMP_B[1] + 5.5, 2);
squad(2, 'blodpum', CAMP_B[0] - 0.5, CAMP_B[1] + 5.5, 2);
squad(2, 'acolito-despertado', POZO_CAMP[0] - 1.5, POZO_CAMP[1] + 4.5, 2);
stand(2, 'sangriento', POZO_CAMP[0] + 1.5, POZO_CAMP[1] + 4.5);

const heights = yacimientoHeights(s);

// --- Misión ---------------------------------------------------------------

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});
const around = (place: { at: Point; r: Point }, grow = 0): Rect => [
  Math.round(place.at[0] - place.r[0] - grow),
  Math.round(place.at[1] - place.r[1] - grow),
  Math.round(place.at[0] + place.r[0] + grow),
  Math.round(place.at[1] + place.r[1] + grow),
];

const regions = [
  region('asentamiento', 'El asentamiento', [12, 90, 36, 110]),
  region('crater', 'El cráter', around(PLACES.crater)),
  region('piedras', 'Las piedras que zumban', around(PLACES.piedras)),
  region('cristal', 'La arena de cristal', around(PLACES.cristal)),
  region('pozo', 'El pozo del Yacimiento', around(PLACES.pozo, -2)),
  // Por dónde llegan las partidas querberas que van a por el asentamiento.
  region('oeste', 'El desierto del oeste', [1, 71, 8, 75]),
  region('sur', 'El desierto del sur', [46, 120, 58, 126]),
];

const objectives = [
  {
    id: 'fundar',
    text: 'Funda el asentamiento: levanta encima un centro urbano',
    type: 'build',
    kind: 'centro-urbano',
    count: 1,
    optional: true,
  },
  {
    id: 'lugar-1',
    text: 'Echa a los querberos del cráter, al este del asentamiento, y llega con Gominolo o Trofollo',
    type: 'variable',
    name: 'lugares',
    op: '>=',
    value: 1,
  },
  {
    id: 'lugar-2',
    text: 'Sigue las huellas al norte: echa a los querberos de las piedras y llega con uno de los dos',
    type: 'variable',
    name: 'lugares',
    op: '>=',
    value: 2,
    hidden: true,
  },
  {
    id: 'lugar-3',
    text: 'Sigue el rastro al este: echa a los querberos de la arena de cristal y llega con uno de los dos',
    type: 'variable',
    name: 'lugares',
    op: '>=',
    value: 3,
    hidden: true,
  },
  {
    id: 'lugar-4',
    text: 'Baja al pozo del Yacimiento, detrás de la Sierra: échalos y llega con uno de los dos',
    type: 'variable',
    name: 'lugares',
    op: '>=',
    value: 4,
    hidden: true,
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'sevix', name: '¿?', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Tierra extraña',
    [
      'gominolo',
      'El Yacimiento del 4. Padre quiere saber qué ayuda aquí a los Querberos, y nos ha mandado a mirar.',
    ],
    ['trofollo', 'El Carterista dijo que lo raro empieza en un cráter, al este del asentamiento.'],
    [
      'gominolo',
      'Antes, fundamos: con un centro urbano en el asentamiento tendremos dónde volver.',
    ],
    [
      'trofollo',
      'Y lo raro lo miramos nosotros dos, con calma. Con los querberos encima no hay quien mire nada.',
    ],
  ),
  dialog('fundado', 'Ya tenemos casa', [
    'trofollo',
    '¡Ya tenemos casa en el Yacimiento! Ahora, a mirar.',
  ]),
  dialog(
    'lugar-1',
    'El cráter',
    ['trofollo', 'Un cráter. Como si algo hubiera caído del cielo.'],
    [
      'gominolo',
      'Y salen huellas de él: de tres dedos, y hundidas como si pesaran mucho. Van hacia el norte, por la ceniza.',
    ],
  ),
  dialog(
    'lugar-2',
    'Las piedras que zumban',
    ['gominolo', 'Piedras en corro, y zumban. Escucha: como un enjambre.'],
    [
      'trofollo',
      'Los querberos las vigilaban. ¡Y nos han visto: va una partida suya al asentamiento, por el oeste!',
    ],
    [
      'gominolo',
      'Que la paren allí. Nosotros, a lo nuestro: el rastro de ceniza sigue hacia el este.',
    ],
  ),
  dialog(
    'lugar-3',
    'La arena de cristal',
    ['trofollo', 'La arena se ha hecho cristal. ¿Qué quema así?'],
    [
      'gominolo',
      'Los querberos cavan aquí: buscan algo. Y el rastro baja hacia el sur, detrás de la Sierra.',
    ],
    ['trofollo', 'Al pozo del Yacimiento. Ahí es donde cavó LaYahYah.'],
    ['gominolo', 'Y otra partida va a por el asentamiento, esta vez por el sur. Que se preparen.'],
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
    id: 'llegada',
    name: 'La avanzadilla',
    actors: [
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
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      {
        type: 'camera',
        at: 0,
        duration: 0,
        x: PLACES.crater.at[0],
        y: PLACES.crater.at[1],
        zoom: 0.5,
      },
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      line(
        0.8,
        5,
        'narrador',
        'El Yacimiento del 4: arena, roca y unos cristales que brillan solos, de noche y de día.',
      ),
      { type: 'camera', at: 3, duration: 5, x: GOMINOLO[0] + 1, y: GOMINOLO[1] - 1, zoom: 2 },
      line(
        6,
        4.6,
        'narrador',
        'Hasta aquí llega la avanzadilla de Gonzard, con los hijos de Durotan.',
      ),
      line(11, 3.6, 'trofollo', 'Qué calor. Y qué silencio: aquí no hay ni pájaros.'),
      line(
        14.8,
        4.4,
        'gominolo',
        'Ni pájaros ni nadie. Por eso dice padre que es buen sitio para mirar sin que nos vean.',
      ),
      { type: 'camera', at: 19.4, duration: 2.5, x: SX + 1.5, y: SY + 1.5, zoom: 1 },
      line(20.2, 3.6, 'gominolo', 'Ahí está el asentamiento del que habló el Carterista.'),
      { type: 'fade', at: 24.2, duration: 1.5, to: 1 },
    ],
  },
  {
    id: 'primer-sevix',
    name: 'El primer Sevix',
    actors: [
      { id: 'gominolo', kind: 'gominolo', team: 'azul', x: PX - 2, y: PY + 4.5 },
      { id: 'trofollo', kind: 'trofollo', team: 'azul', x: PX + 1, y: PY + 5 },
      { id: 'sevix', kind: 'sixseven', team: SEVIX_TEAM, x: PX, y: PY },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: PX, y: PY + 2.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      line(0.8, 4, 'narrador', 'En el fondo del pozo, entre los cristales, algo se mueve.'),
      { type: 'sound', at: 4.6, sound: 'edad' },
      { type: 'show', at: 4.8, actor: 'sevix' },
      line(5.4, 3.2, 'trofollo', 'Gominolo… ¿eso es un querbero?'),
      line(8.8, 4, 'gominolo', 'No. Eso no es de aquí. Ni de ningún sitio que yo conozca.'),
      { type: 'move', at: 12.6, duration: 1.6, actor: 'sevix', x: PX, y: PY + 1.5 },
      line(13, 2.6, 'sevix', 'Six… seven.'),
      { type: 'animate', at: 15.6, duration: 1.2, actor: 'sevix', anim: 'atacar' },
      { type: 'sound', at: 16.8, sound: 'edad' },
      { type: 'hide', at: 17, actor: 'sevix' },
      line(17.4, 3.6, 'trofollo', '¡Se ha esfumado! Como si nunca hubiera estado aquí.'),
      line(21.2, 4, 'gominolo', 'Los Sevix. Lo que le contó el Carterista a padre era verdad.'),
      line(25.4, 4, 'gominolo', 'Vuelve al asentamiento, Trofollo. Si hay uno, habrá más.'),
      { type: 'fade', at: 29.6, duration: 1.5, to: 1 },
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

/** Los que bajan al asentamiento al descubrir las piedras y la arena de cristal. */
const RAID_A: [string, number][] = [
  ['acolito-despertado', 3],
  ['sangriento', 2],
];
const RAID_B: [string, number][] = [
  ['acolito-despertado', 3],
  ['sangriento', 2],
  ['blodpum', 2],
];

/**
 * Descubrir el lugar n (cuando ya se ha descubierto el anterior): tiene que verlo
 * uno de los dos hermanos, y sin querberos dentro. Un trigger por hermano: el
 * primero que salta cambia `lugares` y el otro ya no.
 */
const reach = (n: number, where: string, actions: Record<string, unknown>[]) =>
  ['gominolo', 'trofollo'].map((brother) => ({
    id: `lugar-${n}-${brother}`,
    name: `Descubren el lugar ${n} (${brother === 'gominolo' ? 'Gominolo' : 'Trofollo'})`,
    event: at(1, true),
    conditions: [
      variable('lugares', '=', n - 1),
      { type: 'count', player: 1, kind: brother, region: where, op: '>=', value: 1 },
      { type: 'count', player: 2, kind: null, region: where, op: '=', value: 0 },
    ],
    actions: [set('lugares', n), ...actions],
  }));

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'llegada' }],
  },
  {
    id: 'objetivos',
    name: 'Tierra extraña',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  {
    id: 'fundado',
    name: 'Fundan el asentamiento',
    event: { type: 'buildingBuilt', player: 1, kind: 'centro-urbano' },
    actions: [{ type: 'dialog', dialog: 'fundado' }],
  },
  ...reach(1, 'crater', [
    { type: 'dialog', dialog: 'lugar-1' },
    { type: 'showObjective', objective: 'lugar-2' },
  ]),
  ...reach(2, 'piedras', [
    { type: 'dialog', dialog: 'lugar-2' },
    { type: 'showObjective', objective: 'lugar-3' },
    ...spawn(2, RAID_A, 'oeste'),
    charge(2, 'oeste', 'asentamiento'),
  ]),
  ...reach(3, 'cristal', [
    { type: 'dialog', dialog: 'lugar-3' },
    { type: 'showObjective', objective: 'lugar-4' },
    ...spawn(2, RAID_B, 'sur'),
    charge(2, 'sur', 'asentamiento'),
  ]),
  ...reach(4, 'pozo', []),
  {
    id: 'primer-sevix',
    name: 'El primer Sevix',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'primer-sevix' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/tierra-extrana.json',
  s.map({
    name: 'Tierra extraña',
    description:
      'Acto 2, misión 16. Gominolo y Trofollo llegan con una avanzadilla al Yacimiento del 4: un asentamiento abandonado para fundar y cuatro lugares raros que descubrir.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 300, madera: 450, oro: 300 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'Querberos',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'nueva-era',
      },
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'gominolo' },
      { type: 'lose', kind: 'trofollo' },
    ],
    variables: { lugares: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
