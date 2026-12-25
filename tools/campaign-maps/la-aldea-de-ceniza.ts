/**
 * M05 «La aldea de ceniza» (acto 1, misión 3): liberar una aldea minera y aguantarla
 * cuando su capataz viene a recuperarla. El mapa (96 x 96) lo dibujó el hermano del
 * autor (originales/la-aldea-de-ceniza.json): un rincón verde con su asentamiento al
 * suroeste, un camino que sube entre un monte y un lago de lava, gira al este y
 * acaba en otro rincón verde al noreste, el monte de las minas en el centro y un
 * valle verde escondido al sureste, cerrado por la roca.
 *
 * Uso: node tools/campaign-maps/la-aldea-de-ceniza.ts && npm test
 *
 * Retoques al original: las paredes de los montes son de roca (no se sube por
 * ellas), una rampa sube desde la aldea a las minas, un paso estrecho entra en el
 * valle escondido y los animales son de la naturaleza.
 *
 * Se empieza en el rincón del suroeste con un campamento en marcha. La aldea está
 * en el codo del camino, entre los montes del norte y el de las minas, con su
 * guarnición querbera; hay dos guardias por el camino y, de vez en cuando, bajan
 * querberos al campamento. Al acabar con la guarnición, la aldea y sus mineros son
 * de Durotan. Entonces llega el capataz desde el noreste, en oleadas: hay que
 * aguantar la aldea y acabar con él. De secundario, quemar su cuartel (una oleada
 * menos) y encontrar el valle escondido.
 */
import { cliffs, loadOriginal, placeOriginal, ramp, sketchOf } from './original.ts';
import { dialog, type Point, type Rect, writeMap } from './sketch.ts';

const original = loadOriginal('la-aldea-de-ceniza');
const s = sketchOf(original, 5);

// --- Terreno --------------------------------------------------------------

/** La rampa de la aldea a las minas, por el entrante del norte del monte. */
const RAMP: Rect = [55, 41, 57, 46];
const heights = ramp(original.heights, RAMP, 1, 9);
cliffs(s, heights, 3);
s.rect(RAMP, 't', 'cr');
s.rect([55, 38, 57, 40], 't', 'c');

/** El paso del valle escondido, entre las rocas. */
s.band(
  [
    [73, 85.5],
    [77, 84.5],
    [80, 82.5],
    [83, 82.5],
  ],
  [[1.1, 'c', 'r']],
);

/** El asentamiento del campamento (esquina de arriba a la izquierda). */
const CAMP: Point = [4, 87];
placeOriginal(
  s,
  original,
  (thing) =>
    // Encima va ya el centro urbano.
    !(thing.kind === 'asentamiento' && thing.x === CAMP[0] && thing.y === CAMP[1]),
);

// --- El campamento de Durotan ----------------------------------------------------

s.building(1, 'centro-urbano', ...CAMP);
s.building(1, 'almacen', 9, 82);
s.buildingNear(1, 'casa', 9, 88);
s.buildingNear(1, 'casa', 9, 91);
s.buildingNear(1, 'cuartel', 13, 86);

const DUROTAN: Point = [15.5, 82.5];
s.unit(1, 'durotan', ...DUROTAN);
s.row(1, 'soldado', 14.5, 80.5, 4);
s.row(1, 'arquero', 14.5, 79.5, 3);
s.row(1, 'pistolero', 18.5, 80.5, 2);
s.row(1, 'aldeano', 4.5, 84.5, 4);
s.row(1, 'aldeano', 4.5, 83.5, 4);

// --- La aldea y su guarnición querbera -------------------------------------------

s.building(2, 'almacen', 58, 38);
s.building(2, 'almacen', 60, 47);
s.building(2, 'torre', 51, 33);
s.building(2, 'granero', 66, 36);
s.building(2, 'granja', 66, 33);
s.building(2, 'granja', 69, 35);
for (const [x, y] of [
  [60, 35],
  [61, 32],
  [63, 30],
  [66, 29],
  [63, 34],
  [52, 30],
] as const)
  s.building(2, 'casa', x, y);

s.row(2, 'acolito-despertado', 53.5, 35.5, 4);
s.row(2, 'blodpum', 58.5, 33.5, 2);
s.row(2, 'sangriento', 57.5, 36.5, 2);
s.row(2, 'acolito-despertado', 54.5, 47.5, 2);

// Las dos guardias del camino: en el paso junto a la lava y en la curva del oeste.
s.row(2, 'acolito-despertado', 20.5, 45.5, 2);
s.row(2, 'acolito-despertado', 39.5, 31.5, 2);
s.row(2, 'blodpum', 40.5, 32.5, 1);

// El puesto del capataz, al final del camino.
s.building(2, 'cuartel', 85, 6);
s.building(2, 'casa', 84, 11);
s.building(2, 'casa', 90, 7);
s.building(2, 'casa', 92, 4);
s.row(2, 'acolito-despertado', 84.5, 9.5, 3);
s.row(2, 'blodpum', 85.5, 10.5, 1);

// --- Misión ---------------------------------------------------------------

/** Segundos desde que se libera la aldea hasta cada oleada del capataz. */
const FIRST_WAVE = 100;
const SECOND_WAVE = 190;
const LAST_WAVE = 280;
/** Segundos con la aldea en manos querberas hasta perderla, y cuándo se avisa. */
const FALL = 40;
const FALL_WARNING = 10;

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});

const regions = [
  region('campamento', 'El campamento', [4, 80, 17, 92]),
  region('aldea', 'La aldea de ceniza', [48, 28, 72, 48]),
  region('plaza', 'La plaza de la aldea', [55, 34, 60, 39]),
  region('camino', 'El camino del oeste', [40, 30, 47, 36]),
  region('noreste', 'El final del camino', [74, 10, 80, 15]),
  region('valle', 'El valle escondido', [81, 80, 90, 92]),
];

const objectives = [
  {
    id: 'aldea',
    text: 'Acaba con la guarnición querbera de la aldea minera, siguiendo el camino',
    type: 'variable',
    name: 'fase',
    op: '>=',
    value: 1,
  },
  {
    id: 'capataz',
    text: 'Aguanta la aldea y acaba con el capataz: viene por el camino del noreste',
    type: 'variable',
    name: 'capataz',
    op: '>=',
    value: 5,
    hidden: true,
  },
  {
    id: 'cuartel',
    text: 'Quema el cuartel del capataz, al final del camino: vendrá una oleada menos',
    type: 'destroy',
    player: 2,
    kind: 'cuartel',
    optional: true,
    hidden: true,
  },
  {
    id: 'valle',
    text: 'Encuentra el valle escondido tras las rocas del sureste',
    type: 'reach',
    region: 'valle',
    optional: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  {
    id: 'contramaestre',
    name: 'Contramaestre',
    portrait: { unit: 'pistolero', team: 'azul' },
  },
  { id: 'minero', name: 'Minero', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'capataz', name: 'El capataz', portrait: { unit: 'portaplagas', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'El camino de ceniza',
    [
      'contramaestre',
      'El camino lleva derecho a la aldea, mi señor, y tiene dos guardias. En la entrada hay una torre.',
    ],
    ['durotan', 'Pues antes de subir, más gente. El cuartel no está de adorno.'],
    [
      'contramaestre',
      'También se puede rodear el monte de las minas por el sur. No hay nadie, pero es el doble de camino.',
    ],
  ),
  dialog('bajan', 'Bajan querberos', [
    'contramaestre',
    '¡Bajan querberos por el camino! ¡Vienen al campamento!',
  ]),
  dialog(
    'aldea-a-la-vista',
    'La aldea',
    ['durotan', 'Ahí está. Y ahí están los que pican, sin levantar la cabeza.'],
    ['durotan', 'A los Querberos, todo. A la aldea, ni una ventana rota.'],
  ),
  dialog(
    'preparad',
    'La aldea es libre',
    ['minero', 'El capataz tarda poco, señor. Minuto y medio, o menos si se enfada.'],
    ['minero', 'La torre es vuestra, y nosotros también. Hay oro arriba, por la rampa: usadlo.'],
    ['durotan', 'Todos a la entrada del noreste. Y traed del campamento a los que queden.'],
    ['minero', 'Su cuartel está al final del camino. Si alguien lo quemara, vendrían menos.'],
  ),
  dialog('segunda-oleada', 'Otra oleada', [
    'minero',
    '¡Otra oleada del cuartel del capataz! ¡Y él, detrás, contando los muertos!',
  ]),
  dialog('sin-cuartel', 'Sin cuartel', [
    'durotan',
    'Su cuartel arde. De ahí ya no sale nadie más.',
  ]),
  dialog(
    'viene',
    'El capataz',
    ['capataz', '¡Mis minas! ¡Mi oro! ¡Y todos esos, a picar otra vez!'],
    ['durotan', '¡Ese es! ¡Sin él no hay quien los mande!'],
  ),
  dialog('peligro', 'La aldea, en peligro', [
    'minero',
    '¡No queda nadie que nos defienda, señor! ¡Volved a la aldea o nos encadenan otra vez!',
  ]),
  dialog(
    'huyen',
    'Se van',
    ['minero', '¡El capataz ha caído! ¡Se van! ¡Se van todos!'],
    ['durotan', 'Dejadlos correr. Que lo cuenten.'],
  ),
  dialog(
    'valle',
    'El valle escondido',
    ['contramaestre', 'Otro valle verde, mi señor. Y este no lo había visto ni el vigía.'],
    [
      'durotan',
      'Cabras, ciervos y bayas. Con esto comen el campamento y la aldea lo que queda de año.',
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
const move = (at: number, duration: number, actor: string, [x, y]: Point) => ({
  type: 'move',
  at,
  duration,
  actor,
  x,
  y,
});

/** Los mineros de las cinemáticas: en la rampa de la mina y, bajando, en la plaza. */
const MINERS: readonly { ramp: Point; square: Point }[] = [
  { ramp: [55.8, 41.6], square: [54.4, 38.4] },
  { ramp: [56.8, 42.4], square: [55.6, 38.9] },
  { ramp: [55.6, 43], square: [53, 38.2] },
  { ramp: [56.6, 44], square: [52.4, 36.9] },
];
const minerActors = (team: string, place: 'ramp' | 'square', dy = 0) =>
  MINERS.map((m, k) => ({
    id: `minero-${k + 1}`,
    kind: 'aldeano',
    team,
    x: m[place][0],
    y: m[place][1] + dy,
  }));

const cinematics = [
  {
    id: 'entrada',
    name: 'El camino de ceniza',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: DUROTAN[0], y: DUROTAN[1], fromMap: true },
      { id: 'contramaestre', kind: 'pistolero', team: 'azul', x: 17.5, y: 82.5 },
      ...minerActors('gris', 'ramp', 2.5),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 2, 0),
      camera(0, 0, [20, 70], 1),
      camera(0.5, 7, [21, 44], 1),
      line(
        1,
        5.6,
        'narrador',
        'Al otro lado del volcán, un camino de ceniza sube entre el monte y la lava.',
      ),
      camera(7.5, 5.5, [44, 32], 1),
      line(
        7.6,
        5.4,
        'narrador',
        'Arriba, en el codo del camino, hay una aldea que antes no tenía dueño.',
      ),
      ...MINERS.flatMap((m, k) => [
        show(12, `minero-${k + 1}`),
        move(13 + k * 0.5, 8, `minero-${k + 1}`, m.square),
      ]),
      camera(13, 7, [58, 40], 1),
      line(
        14,
        6,
        'narrador',
        'Ahora tiene un capataz. Se pica de sol a sol, y el oro se va por el camino.',
      ),
      fade(20.4, 0.8, 1),
      camera(21.3, 0, [12, 83.5], 1),
      camera(24, 4, [16.5, 82], 2),
      show(21.3, 'durotan'),
      show(21.3, 'contramaestre'),
      fade(21.6, 0.8, 0),
      line(
        22.4,
        4.2,
        'contramaestre',
        'Media jornada de marcha y ni un árbol en condiciones. Esto sí es verde.',
      ),
      line(27, 4, 'durotan', 'Pues aquí se queda el campamento. Y allí arriba, los Querberos.'),
      line(
        31.4,
        4.6,
        'durotan',
        'Si esa aldea deja de picar para ellos, LaYahYah se entera hoy mismo.',
      ),
      fade(36.2, 1.2, 1),
    ],
  },
  {
    id: 'liberada',
    name: 'La aldea es libre',
    actors: [
      ...minerActors('azul', 'ramp'),
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 52.5, y: 35.2 },
      { id: 'huye', kind: 'blodpum', team: 'rojo', x: 60.5, y: 30.5 },
      { id: 'capataz', kind: 'portaplagas', team: 'rojo', x: 78.5, y: 11 },
      { id: 'q-1', kind: 'acolito-despertado', team: 'rojo', x: 80, y: 10.6 },
      { id: 'q-2', kind: 'acolito-despertado', team: 'rojo', x: 79.6, y: 12.2 },
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.2, 0),
      camera(0, 0, [54.6, 37.8], 2),
      show(0, 'durotan'),
      move(0.4, 2.2, 'durotan', [54, 36.4]),
      ...MINERS.flatMap((m, k) => [
        show(0, `minero-${k + 1}`),
        move(0.6 + k * 0.3, 3, `minero-${k + 1}`, m.square),
      ]),
      line(1, 3.6, 'minero', '¿Se han ido? ¿De verdad se han ido?'),
      line(5, 3.4, 'durotan', 'Se han ido. Esta aldea vuelve a ser vuestra.'),
      line(8.8, 4.2, 'minero', 'Pues con vos nos quedamos. Picar, sabemos. Pegar, aprenderemos.'),
      show(12.6, 'huye'),
      camera(13.4, 2.4, [66, 25], 1),
      move(13, 6.4, 'huye', [70, 20]),
      line(13.6, 4.2, 'minero', '¡Uno se escapa! ¡Va a avisar al capataz!'),
      fade(18.2, 0.7, 1),
      camera(19, 0, [78, 12], 2),
      show(19, 'capataz'),
      show(19, 'q-1'),
      show(19, 'q-2'),
      fade(19.2, 0.8, 0),
      line(19.8, 4.2, 'capataz', '¿Que la aldea es de quién? ¡La aldea es mía!'),
      line(24.4, 3.6, 'capataz', '¡Todo el mundo al camino! ¡Y que alguien traiga cadenas!'),
      move(25, 3.4, 'capataz', [73.5, 15.5]),
      move(25.3, 4, 'q-1', [75.5, 14.6]),
      move(25.4, 4, 'q-2', [75, 16.2]),
      fade(28, 1, 1),
    ],
  },
  {
    id: 'cae',
    name: 'La aldea cae',
    actors: [
      ...minerActors('gris', 'square'),
      { id: 'capataz', kind: 'portaplagas', team: 'rojo', x: 59.5, y: 33.5 },
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.2, 0),
      camera(0, 0, [57, 39], 1),
      camera(0.4, 7, [57, 43], 2),
      show(0, 'capataz'),
      move(0.4, 3, 'capataz', [57.5, 37.5]),
      ...MINERS.flatMap((m, k) => [
        show(0, `minero-${k + 1}`),
        move(1.4 + k * 0.3, 5.4, `minero-${k + 1}`, [m.ramp[0], m.ramp[1] + 2]),
      ]),
      line(
        1,
        5.4,
        'narrador',
        'La aldea volvió a tener dueño. Y al día siguiente hubo que picar el doble.',
      ),
      fade(6.8, 1.2, 1),
    ],
  },
  {
    id: 'final',
    name: 'El bosque que cierra el paso',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 54, y: 36.4 },
      { id: 'contramaestre', kind: 'pistolero', team: 'azul', x: 55.6, y: 35.6 },
      ...minerActors('azul', 'square'),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.4, 0),
      camera(0, 0, [54.6, 37.4], 2),
      ...['durotan', 'contramaestre'].map((a) => show(0, a)),
      ...MINERS.map((_, k) => show(0, `minero-${k + 1}`)),
      line(
        0.8,
        4.4,
        'minero',
        'Este era solo un capataz, señor. Las minas grandes están más allá, y son de VINAGRE.',
      ),
      line(5.6, 2.6, 'durotan', 'Pues dinos por dónde se va.'),
      line(
        8.6,
        5,
        'minero',
        'No se va. Un bosque seco cierra el paso, de lado a lado, y no cabe ni un gato.',
      ),
      line(14, 3, 'durotan', 'Seco, has dicho.'),
      line(17.4, 2.4, 'minero', 'Como la paja, señor.'),
      line(
        20.2,
        5,
        'contramaestre',
        'Del barco no salvé los toneles, mi señor. Pero sí los planos del gran lanzallamas.',
      ),
      line(25.6, 3, 'durotan', 'Contramaestre, hoy cenáis doble.'),
      fade(28.8, 1.5, 1),
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (kind: string, count: number, where: string, player = 2) => ({
  type: 'spawn',
  player,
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
const count = (player: number, op: string, value: number, where: string | null, kind?: string) => ({
  type: 'count',
  player,
  kind: kind ?? null,
  ...(where ? { region: where } : {}),
  op,
  value,
});

/** Los que bajan al campamento mientras la aldea es querbera. */
const raid = (n: number, seconds: number, troops: readonly (readonly [string, number])[]) => ({
  id: `bajan-${n}`,
  name: `Bajan querberos (${n})`,
  event: at(seconds),
  conditions: [variable('fase', '=', 0)],
  actions: [
    ...troops.map(([kind, many]) => spawn(kind, many, 'camino')),
    attack('camino', 'campamento'),
    ...(n === 1 ? [say('bajan')] : [message('Bajan querberos al campamento')]),
  ],
});

/** Una oleada del capataz, `seconds` después de liberar la aldea. */
const wave = (
  id: string,
  name: string,
  seconds: number,
  troops: readonly (readonly [string, number])[],
  extra: { conditions?: object[]; actions?: object[] } = {},
) => ({
  id,
  name,
  event: variable('reloj', '>=', seconds),
  ...(extra.conditions ? { conditions: extra.conditions } : {}),
  actions: [
    ...troops.map(([kind, many]) => spawn(kind, many, 'noreste')),
    attack('noreste', 'plaza'),
    ...(extra.actions ?? []),
  ],
});

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('objetivos')],
  },
  raid(1, 210, [
    ['acolito-despertado', 2],
    ['blodpum', 1],
  ]),
  raid(2, 420, [
    ['acolito-despertado', 3],
    ['blodpum', 2],
  ]),
  raid(3, 660, [
    ['acolito-despertado', 4],
    ['sangriento', 2],
    ['blodpum', 2],
  ]),
  {
    id: 'aldea-a-la-vista',
    name: 'La aldea, a la vista',
    event: { type: 'enterRegion', region: 'aldea', player: 1, kind: null },
    conditions: [variable('fase', '=', 0)],
    actions: [say('aldea-a-la-vista')],
  },
  {
    id: 'quedan-pocos',
    name: 'Quedan pocos: mirar en la mina',
    event: at(5, true),
    conditions: [
      variable('fase', '=', 0),
      count(2, '<=', 2, 'aldea'),
      count(2, '>=', 1, 'aldea'),
      count(1, '>=', 1, 'aldea'),
    ],
    actions: [message('Quedan pocos querberos: mira también en la mina, subiendo la rampa')],
  },
  {
    // Con la misma condición que cumple su objetivo, para que el siguiente salga a la vez.
    id: 'liberada',
    name: 'Fase 1: la guarnición cae y la aldea se une a Durotan',
    event: at(1, true),
    conditions: [variable('fase', '=', 0), count(2, '=', 0, 'aldea'), count(1, '>=', 1, 'aldea')],
    actions: [
      set('fase', 1),
      { type: 'changeOwner', player: 2, kind: null, region: 'aldea', to: 1, buildings: true },
      spawn('aldeano', 8, 'plaza', 1),
      { type: 'showObjective', objective: 'capataz' },
      { type: 'showObjective', objective: 'cuartel' },
      { type: 'cinematic', cinematic: 'liberada' },
      say('preparad'),
    ],
  },
  {
    id: 'reloj',
    name: 'Segundos desde que la aldea es libre',
    event: at(1, true),
    once: false,
    conditions: [variable('fase', '=', 1)],
    actions: [add('reloj', 1)],
  },
  wave(
    'oleada-1',
    'Primera oleada',
    FIRST_WAVE,
    [
      ['acolito-despertado', 6],
      ['blodpum', 3],
    ],
    { actions: [message('Los hombres del capataz vienen por el camino del noreste')] },
  ),
  wave(
    'oleada-2',
    'Segunda oleada, si su cuartel sigue en pie',
    SECOND_WAVE,
    [
      ['acolito-despertado', 5],
      ['sangriento', 3],
      ['blodpum', 4],
    ],
    {
      conditions: [count(2, '>=', 1, null, 'cuartel')],
      actions: [say('segunda-oleada')],
    },
  ),
  wave(
    'oleada-3',
    'Última oleada, con el capataz detrás',
    LAST_WAVE,
    [
      ['acolito-despertado', 7],
      ['sangriento', 4],
      ['blodpum', 4],
    ],
    { actions: [say('viene')] },
  ),
  {
    // Va a caballo: sale después para no llegar solo.
    id: 'capataz',
    name: 'El capataz',
    event: variable('reloj', '>=', LAST_WAVE + 8),
    actions: [
      spawn('portaplagas', 1, 'noreste'),
      attack('noreste', 'plaza'),
      message('El capataz viene con los suyos'),
    ],
  },
  {
    // Quien se quede por el camino vuelve a salir hacia la aldea.
    id: 'siguen',
    name: 'Las oleadas siguen adelante',
    event: at(20, true),
    once: false,
    conditions: [variable('reloj', '>=', FIRST_WAVE), variable('capataz', '=', 0)],
    actions: [attack('noreste', 'plaza'), attack('aldea', 'plaza')],
  },
  {
    id: 'cuartel',
    name: 'El cuartel del capataz, quemado',
    event: at(1, true),
    conditions: [variable('fase', '=', 1), count(2, '=', 0, null, 'cuartel')],
    actions: [say('sin-cuartel')],
  },
  // La aldea cae si se queda sin nadie de Durotan y con querberos dentro un rato.
  {
    id: 'cayendo',
    name: 'La aldea, en manos querberas',
    event: at(1, true),
    once: false,
    conditions: [variable('fase', '=', 1), count(1, '=', 0, 'aldea'), count(2, '>=', 1, 'aldea')],
    actions: [add('caida', 1)],
  },
  {
    id: 'aguanta',
    name: 'La aldea vuelve a tener defensa',
    event: at(1, true),
    once: false,
    conditions: [variable('caida', '>', 0), count(1, '>=', 1, 'aldea')],
    actions: [set('caida', 0)],
  },
  {
    id: 'peligro',
    name: 'Aviso: la aldea se pierde',
    event: variable('caida', '>=', FALL_WARNING),
    once: false,
    actions: [say('peligro'), message('La aldea se pierde: vuelve con tropa')],
  },
  {
    id: 'cae',
    name: 'La aldea cae: derrota',
    event: variable('caida', '>=', FALL),
    actions: [{ type: 'defeat' }],
  },
  {
    // Al caer el capataz, los suyos se van y, unos segundos después, se gana.
    id: 'muere-el-capataz',
    name: 'El capataz cae y los suyos huyen',
    event: { type: 'unitDies', player: 2, kind: 'portaplagas' },
    conditions: [variable('fase', '=', 1)],
    actions: [
      set('fase', 2),
      set('caida', 0),
      set('capataz', 1),
      { type: 'order', player: 2, kind: null, from: 'aldea', to: 'noreste', attack: false },
      say('huyen'),
    ],
  },
  {
    id: 'se-van',
    name: 'Segundos desde que cae el capataz',
    event: at(1, true),
    once: false,
    conditions: [variable('capataz', '>=', 1)],
    actions: [add('capataz', 1)],
  },
  {
    id: 'valle',
    name: 'El valle escondido',
    event: { type: 'enterRegion', region: 'valle', player: 1, kind: null },
    actions: [say('valle')],
  },
  {
    id: 'final-cae',
    name: 'Final: la aldea cae',
    event: { type: 'missionEnd', result: 'derrota' },
    conditions: [variable('caida', '>=', FALL)],
    actions: [{ type: 'cinematic', cinematic: 'cae' }],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

// La aldea es de los mineros: de los Querberos solo es la torre.
s.builtBy('sergones', (b) => b.owner === 2 && b.x < 72 && b.kind !== 'torre');

writeMap(
  'src/data/campaigns/durotan/la-aldea-de-ceniza.json',
  s.map({
    name: 'La aldea de ceniza',
    description:
      'Acto 1, misión 3. Una aldea entera pica oro para los Querberos al otro lado del volcán. Durotan sube por el camino de ceniza a liberarla, y después hay que aguantarla: su capataz viene a recuperarla.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 250, madera: 200, oro: 150 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'Querberos',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        resources: {},
        ai: null,
        age: 'nueva-era',
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: { fase: 0, reloj: 0, caida: 0, capataz: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
