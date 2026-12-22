/**
 * M04 «Aguas hirvientes» (acto 1, misión 2): fundar un campamento en la costa de
 * Surtur. El mapa (96 x 96) lo dibujó el hermano del autor
 * (originales/costa-de-surtur.json): la costa de agua hirviendo al suroeste, el
 * asentamiento abandonado junto a la playa, una sierra que lo cierra por el norte,
 * el volcán en el centro, el valle verde de las cabras al norte y otro
 * asentamiento con mucho oro al noreste.
 *
 * Uso: node tools/campaign-maps/aguas-hirvientes.ts && npm test
 *
 * Retoques al original: las paredes de los montes son de roca (no se sube por
 * ellas), un cerro al sur de la punta de la sierra deja un desfiladero de unas
 * siete casillas, la única entrada al campamento por tierra, y los animales son
 * de la naturaleza.
 *
 * Los barcos de Durotan se deshacen al llegar. Se empieza en la playa con lo justo
 * para un almacén: hay que juntar madera y oro para el centro urbano, levantarlo en
 * el asentamiento y reunir 300 de oro, con los que se arman los marineros, antes
 * del minuto 10, cuando llega la patrulla querbera (sale en el 9 de su puesto, en
 * el asentamiento del noreste). Después hay que acabar con ella. De secundario,
 * encontrar el valle verde: sus cabras son de quien las encuentre y se llevan
 * andando al campamento.
 */
import { cliffs, hill, loadOriginal, placeOriginal, sketchOf } from './original.ts';
import { dialog, type Point, type Rect, writeMap } from './sketch.ts';

const original = loadOriginal('costa-de-surtur');
const s = sketchOf(original, 4);

// --- Terreno --------------------------------------------------------------

/** El cerro de la costa: con la punta de la sierra, cierra el desfiladero. */
const heights = hill(original.heights, [34.5, 63.5, 5.5, 7], 6);
s.ellipse(34.5, 63.5, 4.6, 6.6, 'r', 'cta');
cliffs(s, heights, 3);

/** El asentamiento abandonado junto a la playa (esquina de arriba a la izquierda). */
const SETTLEMENT: Point = [11, 52];
placeOriginal(s, original);

// --- El desembarco, en la playa -------------------------------------------------

const DUROTAN: Point = [12.5, 58.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'aldeano', 9.5, 56.5, 7);
s.row(1, 'soldado', 15.5, 57.5, 4);
s.row(1, 'arquero', 15.5, 58.5, 3);

// --- El puesto de la patrulla querbera, en el asentamiento del noreste -----------

s.building(2, 'cuartel', 76, 7);
s.building(2, 'casa', 67, 7);
s.building(2, 'casa', 72, 10);
s.building(2, 'casa', 81, 6);

// --- Misión ---------------------------------------------------------------

/** Minuto en el que llega la patrulla (y se pierde si no están los marineros armados). */
const DEADLINE = 10 * 60;
/** Segundo en el que sale de su puesto: tarda un minuto en llegar al desfiladero. */
const DEPARTURE = 9 * 60;
const GOLD = 300;

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});

const regions = [
  region('asentamiento', 'El asentamiento', [9, 50, 16, 57]),
  region('playa', 'La playa', [8, 57, 17, 58]),
  region('desfiladero', 'El desfiladero', [31, 51, 37, 56]),
  region('boca', 'La boca del desfiladero', [40, 48, 46, 56]),
  region('puesto', 'El puesto querbero', [68, 13, 78, 18]),
  region('valle', 'El valle verde', [21, 1, 26, 8]),
  region('playa-sur', 'La playa del sur', [62, 86, 68, 95]),
];

const objectives = [
  {
    id: 'centro',
    text: 'Levanta un centro urbano en el asentamiento abandonado (300 de madera y 200 de oro)',
    type: 'build',
    kind: 'centro-urbano',
    count: 1,
  },
  {
    id: 'oro',
    text: `Reúne ${GOLD} de oro para armar a los marineros antes del minuto 10, cuando llega la patrulla querbera`,
    type: 'variable',
    name: 'fase',
    op: '>=',
    value: 2,
    hidden: true,
  },
  {
    id: 'patrulla',
    text: 'Acaba con la patrulla querbera: llega en el minuto 10 por el desfiladero del este',
    type: 'variable',
    name: 'patrulla',
    op: '>=',
    value: 1,
    hidden: true,
  },
  {
    id: 'valle',
    text: 'Encuentra el valle verde del norte: sus cabras se pueden llevar al campamento',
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
  { id: 'patrullero', name: 'Jefe de la patrulla', portrait: { unit: 'sangriento', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Empezar de cero',
    [
      'contramaestre',
      'Con los tablones que hemos salvado hay para un almacén, mi señor. Nada más.',
    ],
    [
      'durotan',
      'Pues un almacén, entre los árboles y las minas. Y luego, a cortar y a picar para el centro urbano.',
    ],
    [
      'contramaestre',
      'El vigía ha visto una patrulla querbera tierra adentro. En diez minutos la tenemos aquí.',
    ],
    [
      'durotan',
      `Con ${GOLD} de oro armo a tus marineros. Sin ese oro, nos echan al agua. Y ya has visto cómo está el agua.`,
    ],
  ),
  dialog('almacen', 'El almacén', [
    'contramaestre',
    '¡El almacén está listo! Hacen falta 300 de madera y 200 de oro para el centro urbano.',
  ]),
  dialog('tablones', 'Más tablones', [
    'contramaestre',
    'La marea ha traído más tablones, mi señor. Esta vez, para el almacén.',
  ]),
  dialog(
    'exploradores',
    'Exploradores',
    ['contramaestre', '¡Exploradores querberos en el desfiladero, al este!'],
    ['durotan', 'Que no vuelvan a contarlo.'],
  ),
  dialog(
    'fundado',
    'El centro urbano',
    [
      'durotan',
      `¡Ya tenemos techo! Ahora, el oro: ${GOLD}, y los marineros tendrán con qué pelear.`,
    ],
    [
      'contramaestre',
      'Si hay comida, el centro urbano entrena más aldeanos. Hay bayas junto a la playa, y ciervos.',
    ],
  ),
  dialog('dos-minutos', 'Dos minutos', [
    'contramaestre',
    '¡Dos minutos, mi señor, y la patrulla está aquí!',
  ]),
  dialog(
    'marineros',
    'Los marineros',
    ['contramaestre', '¡Trescientos justos! Mis marineros ya tienen espada y pistola.'],
    [
      'durotan',
      'Al desfiladero todos. Es la única entrada por tierra: que la patrulla no pase de ahí.',
    ],
  ),
  dialog(
    'valle',
    'El valle verde',
    ['durotan', 'Hierba, agua y cabras. En Surtur. Esto no me lo creo ni viéndolo.'],
    ['durotan', 'Llevadlas al campamento: esta gente lleva dos días comiendo galletas.'],
  ),
  dialog(
    'karuna',
    'La playa del sur',
    ['durotan', '¿Tres pastores alemanes guardando la carne de una barbacoa?'],
    ['durotan', 'Media vuelta. Contra los Querberos, lo que haga falta. Contra Karuna, no.'],
  ),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

/** Los barcos: de dónde vienen, dónde los coge el agua hirviendo y cuándo se deshacen. */
const SHIPS = [
  { id: 'barco-1', from: [3.5, 84.5], at: [10.5, 65.5], sinks: 13.6 },
  { id: 'barco-2', from: [10.5, 88.5], at: [16.5, 67.5], sinks: 12.4 },
  { id: 'barco-3', from: [1.5, 78.5], at: [4.5, 64.5], sinks: 14.6 },
] as const satisfies readonly { id: string; from: Point; at: Point; sinks: number }[];
/** Segundo en el que entran en el agua hirviendo. */
const BOIL = 8.6;

const [SX, SY] = [SETTLEMENT[0] + 1.5, SETTLEMENT[1] + 1.5];

const cinematics = [
  {
    id: 'entrada',
    name: 'El desembarco',
    actors: [
      ...SHIPS.map((b) => ({
        id: b.id,
        kind: 'galera',
        team: 'azul',
        x: b.from[0],
        y: b.from[1],
      })),
      { id: 'durotan', kind: 'durotan', team: 'azul', x: DUROTAN[0], y: DUROTAN[1], fromMap: true },
      { id: 'contramaestre', kind: 'pistolero', team: 'azul', x: 11.5, y: 57.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 6, y: 84, zoom: 1 },
      { type: 'camera', at: 1, duration: 9, x: 11, y: 67, zoom: 1 },
      ...SHIPS.flatMap((b) => {
        const half: Point = [(b.from[0] + b.at[0]) / 2, (b.from[1] + b.at[1]) / 2 + 1];
        return [
          { type: 'show', at: 0, actor: b.id },
          { type: 'move', at: 0.4, duration: BOIL - 0.4, actor: b.id, x: half[0], y: half[1] },
          {
            type: 'move',
            at: BOIL,
            duration: b.sinks - BOIL,
            actor: b.id,
            x: b.at[0],
            y: b.at[1],
          },
          { type: 'explosion', at: b.sinks - 1.4, x: b.at[0], y: b.at[1] - 0.6, size: 0.6 },
          { type: 'explosion', at: b.sinks, x: b.at[0], y: b.at[1], size: 1.4 },
          { type: 'hide', at: b.sinks + 0.12, actor: b.id },
        ];
      }),
      line(
        1,
        5,
        'narrador',
        'La flota de Durotan navegó hacia el oeste, hasta donde el mar empieza a echar humo.',
      ),
      line(6.4, 3.6, 'contramaestre', '¡El agua hierve, mi señor! ¡Los cascos se deshacen!'),
      line(10.4, 3.4, 'durotan', '¡A la playa! ¡Todos a la playa, y salvad lo que podáis!'),
      line(16, 4.2, 'narrador', 'Ningún barco llegó a la arena. Ya no había vuelta atrás.'),
      { type: 'show', at: 17, actor: 'durotan' },
      { type: 'show', at: 17, actor: 'contramaestre' },
      { type: 'camera', at: 17, duration: 3.2, x: 12.5, y: 57.5, zoom: 2 },
      line(
        20.8,
        4.4,
        'contramaestre',
        'Estamos todos, mi señor. Los barcos, no: cuatro tablones y poco más.',
      ),
      line(25.6, 2.8, 'durotan', 'Pues con cuatro tablones empezamos.'),
      { type: 'camera', at: 28.4, duration: 2, x: SX, y: SY, zoom: 1 },
      line(
        29,
        4.6,
        'durotan',
        'Alguien vivió aquí antes. Encima de esas ruinas irá nuestro campamento.',
      ),
      { type: 'fade', at: 34, duration: 1.2, to: 1 },
    ],
  },
  {
    id: 'sale-la-patrulla',
    name: 'Humo en la costa',
    actors: [
      { id: 'jefe', kind: 'sangriento', team: 'rojo', x: 72.5, y: 14.5 },
      { id: 'q-1', kind: 'acolito-despertado', team: 'rojo', x: 74.5, y: 14.5 },
      { id: 'q-2', kind: 'acolito-despertado', team: 'rojo', x: 74.5, y: 15.8 },
      { id: 'q-3', kind: 'blodpum', team: 'rojo', x: 75.8, y: 15.2 },
      { id: 'q-4', kind: 'acolito-despertado', team: 'rojo', x: 75.8, y: 13.8 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 73, y: 14, zoom: 1 },
      { type: 'camera', at: 0.2, duration: 8, x: 70, y: 17, zoom: 2 },
      ...['jefe', 'q-1', 'q-2', 'q-3', 'q-4'].map((actor) => ({ type: 'show', at: 0, actor })),
      line(0.8, 4.2, 'patrullero', 'Hay humo en la costa. Y en esa costa no vive nadie.'),
      line(5.4, 3, 'patrullero', 'Vamos a ver quién es. Y que no lo sea mucho tiempo.'),
      { type: 'move', at: 5.8, duration: 3.4, actor: 'jefe', x: 68.5, y: 18.5 },
      { type: 'move', at: 6, duration: 3.4, actor: 'q-1', x: 70, y: 18.5 },
      { type: 'move', at: 6.1, duration: 3.4, actor: 'q-2', x: 70, y: 19.8 },
      { type: 'move', at: 6.2, duration: 3.4, actor: 'q-3', x: 71.5, y: 19.2 },
      { type: 'move', at: 6.2, duration: 3.4, actor: 'q-4', x: 71.5, y: 17.8 },
      { type: 'fade', at: 8.8, duration: 0.9, to: 1 },
    ],
  },
  {
    id: 'tarde',
    name: 'Demasiado tarde',
    actors: [
      { id: 'jefe', kind: 'sangriento', team: 'rojo', x: 38.5, y: 53.5 },
      { id: 'q-1', kind: 'acolito-despertado', team: 'rojo', x: 40, y: 52.5 },
      { id: 'q-2', kind: 'acolito-despertado', team: 'rojo', x: 40, y: 54.5 },
      { id: 'q-3', kind: 'blodpum', team: 'rojo', x: 41.5, y: 53.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 36, y: 53.5, zoom: 1 },
      { type: 'camera', at: 0.2, duration: 6, x: 28, y: 53.5, zoom: 1 },
      ...['jefe', 'q-1', 'q-2', 'q-3'].flatMap((actor, k) => [
        { type: 'show', at: 0, actor },
        {
          type: 'move',
          at: 0.4,
          duration: 6.4,
          actor,
          x: 28 + (k > 0 ? 1.5 : 0) + (k === 3 ? 1.5 : 0),
          y: 53.5 + (k === 1 ? -1 : k === 2 ? 1 : 0),
        },
      ]),
      line(
        1,
        5,
        'narrador',
        'La patrulla cruzó el desfiladero antes que el oro. En la playa no quedaba con qué pararla.',
      ),
      { type: 'fade', at: 6.4, duration: 1.2, to: 1 },
    ],
  },
  {
    id: 'final',
    name: 'El campamento de la costa',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 16.5, y: 55.5 },
      { id: 'contramaestre', kind: 'pistolero', team: 'azul', x: 18.5, y: 55.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.4, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 15.5, y: 54.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'contramaestre' },
      line(
        0.8,
        4.4,
        'contramaestre',
        'La patrulla no vuelve a su puesto. El campamento es nuestro, mi señor.',
      ),
      line(5.6, 4, 'durotan', 'Los echarán de menos. ¿De dónde venían?'),
      line(
        10,
        4.8,
        'contramaestre',
        'De una aldea minera, al otro lado del volcán. La tienen presa.',
      ),
      { type: 'camera', at: 15, duration: 6, x: 60, y: 44, zoom: 0.5 },
      line(
        15.4,
        5.4,
        'narrador',
        'Allí, entre montes de ceniza, una aldea entera picaba oro para los Querberos.',
      ),
      line(21.2, 3.6, 'durotan', 'Pues mañana esa aldea va a tener visita. De la buena.'),
      { type: 'fade', at: 24.8, duration: 1.5, to: 1 },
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
/** Van a por el campamento, peleando con lo que encuentren. */
const attack = (from?: string) => ({
  type: 'order',
  player: 2,
  kind: null,
  ...(from ? { from } : {}),
  to: 'asentamiento',
  attack: true,
});
const say = (id: string) => ({ type: 'dialog', dialog: id });
const phase = (op: string, value: number) => ({ type: 'variable', name: 'fase', op, value });
const setPhase = (value: number) => ({ type: 'setVariable', name: 'fase', op: 'set', value });

/** Exploradores antes de la patrulla: pocos, para que no haya que descuidar la guardia. */
const scouts = (n: number, seconds: number, troops: readonly (readonly [string, number])[]) => ({
  id: `exploradores-${n}`,
  name: `Exploradores (${n})`,
  event: at(seconds),
  actions: [
    ...troops.map(([kind, count]) => spawn(kind, count, 'boca')),
    attack('boca'),
    ...(n === 1
      ? [say('exploradores')]
      : [{ type: 'message', text: 'Más exploradores querberos' }]),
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
    id: 'almacen',
    name: 'El almacén, listo',
    event: { type: 'buildingBuilt', player: 1, kind: 'almacen' },
    conditions: [phase('=', 0)],
    actions: [say('almacen')],
  },
  {
    // Con la misma condición que cumple su objetivo, para que el siguiente salga a la vez.
    id: 'fundado',
    name: 'Fase 1: el centro urbano, en pie',
    event: at(1, true),
    conditions: [
      phase('=', 0),
      { type: 'count', player: 1, kind: 'centro-urbano', op: '>=', value: 1 },
    ],
    actions: [setPhase(1), { type: 'showObjective', objective: 'oro' }, say('fundado')],
  },
  {
    id: 'marineros',
    name: 'Fase 2: 300 de oro, y los marineros armados',
    event: at(1, true),
    conditions: [
      phase('=', 1),
      { type: 'resource', player: 1, resource: 'oro', op: '>=', value: GOLD },
    ],
    actions: [
      { type: 'resources', player: 1, resource: 'oro', amount: -GOLD },
      { type: 'showObjective', objective: 'patrulla' },
      setPhase(2),
      spawn('soldado', 5, 'playa', 1),
      spawn('pistolero', 4, 'playa', 1),
      say('marineros'),
    ],
  },
  {
    // Sin almacén no hay dónde dejar la madera: si se la ha gastado en otra cosa, que
    // pueda empezar igual.
    id: 'tablones',
    name: 'Más tablones, si no le llega para el almacén',
    event: at(150),
    conditions: [
      phase('=', 0),
      { type: 'count', player: 1, kind: 'almacen', op: '=', value: 0 },
      { type: 'resource', player: 1, resource: 'madera', op: '<', value: 100 },
    ],
    actions: [{ type: 'resources', player: 1, resource: 'madera', amount: 100 }, say('tablones')],
  },
  scouts(1, 200, [['acolito-despertado', 2]]),
  scouts(2, 390, [
    ['acolito-despertado', 2],
    ['blodpum', 1],
  ]),
  {
    id: 'cinco-minutos',
    name: 'Quedan 5 minutos',
    event: at(DEADLINE - 300),
    actions: [{ type: 'message', text: 'La patrulla querbera llega en 5 minutos' }],
  },
  {
    id: 'dos-minutos',
    name: 'Quedan 2 minutos',
    event: at(DEADLINE - 120),
    conditions: [phase('<', 2)],
    actions: [say('dos-minutos')],
  },
  {
    id: 'sale-la-patrulla',
    name: 'Sale la patrulla',
    event: at(DEPARTURE),
    actions: [
      { type: 'cinematic', cinematic: 'sale-la-patrulla' },
      spawn('acolito-despertado', 6, 'puesto'),
      spawn('sangriento', 3, 'puesto'),
      spawn('blodpum', 3, 'puesto'),
      spawn('portaplagas', 1, 'puesto'),
      { type: 'setVariable', name: 'salida', op: 'set', value: 1 },
      attack(),
      { type: 'message', text: 'La patrulla querbera viene por el desfiladero' },
    ],
  },
  {
    // Si alguno se queda por el camino, vuelve a salir hacia el campamento.
    id: 'siguen',
    name: 'La patrulla sigue adelante',
    event: at(20, true),
    once: false,
    conditions: [{ type: 'variable', name: 'salida', op: '=', value: 1 }],
    actions: [attack()],
  },
  {
    id: 'tarde',
    name: 'Minuto 10 sin los marineros armados: derrota',
    event: at(DEADLINE),
    conditions: [phase('<', 2)],
    actions: [{ type: 'setVariable', name: 'tarde', op: 'set', value: 1 }, { type: 'defeat' }],
  },
  {
    id: 'vencida',
    name: 'La patrulla, vencida',
    event: at(1, true),
    conditions: [
      { type: 'variable', name: 'salida', op: '=', value: 1 },
      { type: 'count', player: 2, kind: null, op: '=', value: 0 },
    ],
    actions: [{ type: 'setVariable', name: 'patrulla', op: 'set', value: 1 }],
  },
  {
    id: 'valle',
    name: 'El valle verde',
    event: { type: 'enterRegion', region: 'valle', player: 1, kind: null },
    actions: [say('valle')],
  },
  {
    id: 'karuna',
    name: 'La playa del sur',
    event: { type: 'enterRegion', region: 'playa-sur', player: 1, kind: null },
    actions: [say('karuna')],
  },
  {
    id: 'final-tarde',
    name: 'Final: demasiado tarde',
    event: { type: 'missionEnd', result: 'derrota' },
    conditions: [{ type: 'variable', name: 'tarde', op: '=', value: 1 }],
    actions: [{ type: 'cinematic', cinematic: 'tarde' }],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/aguas-hirvientes.json',
  s.map({
    name: 'Aguas hirvientes',
    description:
      'Acto 1, misión 2. El agua hirviendo de Surtur deshace los barcos de Durotan. En la playa, sin nada, hay que fundar un campamento en un asentamiento abandonado y armar a los marineros antes de que llegue la patrulla querbera.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 100, madera: 150, oro: 50 },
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
        age: null,
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: { fase: 0, salida: 0, patrulla: 0, tarde: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
