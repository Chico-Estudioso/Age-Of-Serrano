/**
 * M01 «Lecciones en la granja» (prólogo, misión P1): el Carterista enseña a
 * jugar. Campo verde con un río que solo se cruza por un vado; tu granja abajo
 * a la izquierda y el campamento de los espías querberos al otro lado.
 *
 * Uso: node tools/campaign-maps/lecciones-en-la-granja.ts && npm test
 *
 * Los objetivos salen de uno en uno (aprender, recoger, construir, entrenar,
 * echar a los espías). Cada trigger que enseña el siguiente mira lo mismo que el
 * objetivo de antes, cada segundo: así nunca se queda la misión sin un objetivo
 * por cumplir antes de tiempo (se ganaría sin acabar). docs/DECISIONS.md.
 */
import { dialog, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 64;
const H = 64;
const s = new Sketch(W, H, 'h', 1);

// --- Terreno --------------------------------------------------------------

// El río baja en diagonal: tu lado (abajo a la izquierda) y el de los espías.
const RIVER: Point[] = [
  [-3, -4],
  [10, 8],
  [20, 18],
  [27, 25],
  [33, 30],
  [40, 36],
  [49, 45],
  [57, 53],
  [68, 64],
];
s.band(RIVER, [
  [1.4, 'p'],
  [2.3, 's'],
  [3.1, 'a', 'h'],
]);
// El vado: agua somera de orilla a orilla, por donde se cruza.
const FORD: Point = [32, 30];
s.ellipse(FORD[0], FORD[1], 3.4, 3.4, 's', 'p');

// Caminos de tierra: de donde llega el Carterista a la granja, y de la granja al vado y al campamento.
const road = (points: Point[]) => s.band(points, [[0.9, 't', 'ha']]);
road([
  [2, 30],
  [8, 38],
  [12, 45],
]);
road([
  [17, 49],
  [22, 42],
  [27, 36],
  [30, 32],
]);
road([
  [34, 28],
  [39, 23],
  [44, 18],
]);

// --- Tu granja (jugador 1) ------------------------------------------------

const BASE: Rect = [8, 43, 19, 54];
s.rect([11, 46, 16, 51], 't', 'h');
s.building(1, 'centro-urbano', 12, 47);
s.node('mina-oro', 4, 52);
for (const [x, y] of [
  [20, 55],
  [21, 54],
  [21, 56],
  [22, 55],
  [20, 57],
] as Point[]) {
  s.node('arbusto-bayas', x, y);
}
s.row(1, 'aldeano', 11.5, 51.5, 4, [1.1, 0]);
for (const [x, y] of [
  [24.5, 49.5],
  [25.3, 50.4],
  [24.2, 51.3],
  [26.1, 49.2],
] as Point[]) {
  s.unit(0, 'ciervo', x, y);
}

// El Carterista y sus tres lanceros llegan por el camino del oeste.
const START: Point = [3.5, 31.5];
s.unit(1, 'carterista', START[0], START[1]);
s.unit(1, 'lancero', 4.5, 30.7);
s.unit(1, 'lancero', 2.7, 32.4);
s.unit(1, 'lancero', 4.4, 32.6);

// --- El campamento de los espías (jugador 2) -------------------------------

const CAMP: Rect = [40, 9, 55, 22];
s.rect([43, 13, 51, 19], 't', 'h');
s.building(2, 'cuartel', 46, 14);
s.building(2, 'casa', 43, 12);
s.building(2, 'casa', 50, 17);
s.unit(2, 'acolito-despertado', 45.5, 18.5);
s.unit(2, 'acolito-despertado', 47.5, 18.5);
s.unit(2, 'acolito-despertado', 44.5, 16.5);
s.unit(2, 'sangriento', 49.5, 15.5);

// --- Bosques pequeños -----------------------------------------------------

const keep: Rect[] = [
  BASE,
  CAMP,
  [0, 27, 9, 36], // por donde llega el Carterista
  [27, 25, 37, 35], // el vado
  [3, 51, 7, 55], // la mina
  [19, 53, 23, 58], // las bayas
  [23, 47, 28, 53], // los ciervos
];
s.forest(4, 42, 4, 6, 0.85, { keep }); // junto a la granja: la madera de la misión
s.forest(13, 60, 7, 3, 0.75, { keep });
s.forest(6, 16, 4, 5, 0.7, { keep });
s.forest(36, 58, 8, 4, 0.7, { keep });
s.forest(22, 4, 7, 3, 0.7, { keep });
s.forest(58, 30, 5, 9, 0.75, { keep });
s.forest(56, 5, 5, 4, 0.6, { keep });
s.forest(30, 46, 3, 3, 0.55, { keep });

// --- Relieve: el campamento en una loma; el resto, llano --------------------

const heights = s.heights((x, y) => {
  const hill = 2.6 - Math.hypot(x - 47.5, y - 15.5) / 6;
  return Math.max(1, hill);
});

// --- Misión ---------------------------------------------------------------

const regions = [
  { id: 'granja', name: 'La granja', x: 9, y: 44, width: 10, height: 10 },
  { id: 'vado', name: 'El vado', x: 29, y: 27, width: 7, height: 7 },
  { id: 'campamento', name: 'Campamento de los espías', x: 41, y: 10, width: 14, height: 12 },
];

const objective = (id: string, text: string, rest: Record<string, unknown>, hidden = true) => ({
  id,
  text,
  hidden,
  ...rest,
});

const objectives = [
  objective(
    'granja',
    'Lleva al Carterista a la granja',
    { type: 'reach', region: 'granja', kind: 'carterista' },
    false,
  ),
  objective('madera', 'Reúne 100 de madera', { type: 'gather', resource: 'madera', amount: 100 }),
  objective('comida', 'Reúne 100 de comida', { type: 'gather', resource: 'comida', amount: 100 }),
  objective('casa', 'Construye una casa', { type: 'build', kind: 'casa', count: 1 }),
  objective('cuartel', 'Construye un cuartel', { type: 'build', kind: 'cuartel', count: 1 }),
  objective('soldados', 'Entrena 5 soldados', { type: 'units', kind: 'soldado', count: 5 }),
  objective('espias', 'Echa a los espías de su campamento, al otro lado del vado', {
    type: 'conquer',
    player: 2,
  }),
];

const characters = [
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  { id: 'espia', name: 'Espía querbero', portrait: { unit: 'acolito-despertado', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'mover',
    'Primeros pasos',
    [
      'carterista',
      '¡Hola! Soy el Carterista, primo de Durotan. Hoy te enseño a mandar en Gonzard.',
    ],
    [
      'carterista',
      'Elígenos a mis lanceros y a mí: arrastra una caja alrededor de nosotros, o tócanos uno a uno.',
    ],
    [
      'carterista',
      'Luego toca el suelo de la granja, ahí abajo, junto al centro urbano (en el ordenador, clic derecho).',
    ],
  ),
  dialog(
    'recoger',
    'A trabajar',
    ['carterista', 'Esta es nuestra granja. Los aldeanos recogen todo lo que necesitamos.'],
    [
      'carterista',
      'Elige un aldeano y toca un árbol: traerá madera. Toca las bayas, o caza un ciervo, y traerá comida.',
    ],
    ['carterista', 'Junta 100 de madera y 100 de comida. Arriba ves cuánto tienes.'],
  ),
  dialog(
    'construir',
    'A construir',
    ['carterista', '¡Bien hecho! Ahora, a construir.'],
    [
      'carterista',
      'Con un aldeano elegido, toca la casa en la botonera y ponla en el suelo. Con más casas cabe más gente.',
    ],
    [
      'carterista',
      'Y un cuartel, donde se entrenan los soldados. Cuesta 150 de madera: que sigan cortando.',
    ],
  ),
  dialog(
    'entrenar',
    'El cuartel',
    [
      'carterista',
      'Cuando esté el cuartel, elígelo y entrena cinco soldados. Cada uno cuesta comida y un poco de oro.',
    ],
    [
      'carterista',
      'Si te falta comida, más bayas o más ciervos. Si te falta oro, la mina de al lado de la granja.',
    ],
  ),
  dialog(
    'atacar',
    'Los espías',
    ['carterista', '¡Ya tenemos un buen grupo! Es hora de echar a esos espías.'],
    ['carterista', 'Su campamento está al otro lado del río, y el río solo se cruza por el vado.'],
    [
      'carterista',
      'Elige a todos los soldados (el botón Ejército los coge de golpe) y toca a un enemigo para atacarlo.',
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

const cinematics = [
  {
    id: 'entrada',
    name: 'Gonzard',
    actors: [
      {
        id: 'carterista',
        kind: 'carterista',
        team: 'azul',
        x: START[0],
        y: START[1],
        fromMap: true,
      },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 22, y: 40, zoom: 0.5 },
      { type: 'camera', at: 0.5, duration: 9, x: 14, y: 48, zoom: 1 },
      line(
        1,
        4.8,
        'narrador',
        'Gonzard era una península rica, en la que nadie tenía más que nadie y todos se ayudaban.',
      ),
      line(
        6,
        4.6,
        'narrador',
        'La gobernaba un solo señor feudal, tan justo que trabajaba codo con codo con su pueblo.',
      ),
      { type: 'camera', at: 10.8, duration: 6, x: 32, y: 30, zoom: 1 },
      line(
        10.8,
        4.6,
        'narrador',
        'Algunas personas nacen con una marca que les da un poder. Son los héroes de su pueblo.',
      ),
      line(
        15.6,
        5,
        'narrador',
        'En la quinta sucesión nació Durotan, el heredero, con la primera marca maldita: la calvicie suprema.',
      ),
      line(
        20.8,
        4.2,
        'narrador',
        'Su calva recoge la luz del sol y la convierte en patadas brutales.',
      ),
      { type: 'camera', at: 21, duration: 5, x: 47, y: 16, zoom: 1 },
      line(
        25.2,
        5.2,
        'narrador',
        'Los pueblos vecinos temen que Gonzard se haga demasiado fuerte. Los Querberos ya han mandado espías.',
      ),
      { type: 'camera', at: 30.6, duration: 4, x: START[0] + 1, y: START[1], zoom: 2 },
      { type: 'show', at: 30.6, actor: 'carterista' },
      line(
        34.8,
        4.6,
        'carterista',
        'Y aquí estoy yo, el Carterista, primo de Durotan. Alguien tendrá que echarlos.',
      ),
      { type: 'fade', at: 39.6, duration: 1, to: 1 },
      { type: 'fade', at: 40.6, duration: 1, to: 0 },
    ],
  },
  {
    id: 'final',
    name: 'El espía escapa',
    actors: [
      { id: 'espia', kind: 'acolito-despertado', team: 'rojo', x: 52.5, y: 12.5 },
      { id: 'carterista', kind: 'carterista', team: 'azul', x: 45.5, y: 19.5 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 0, x: 48, y: 15, zoom: 2 },
      { type: 'show', at: 0, actor: 'carterista' },
      { type: 'show', at: 0.6, actor: 'espia' },
      line(0.8, 3.4, 'carterista', '¡Eh! ¡Queda uno escondido detrás del cuartel!'),
      { type: 'move', at: 2.4, duration: 5, actor: 'espia', x: 60.5, y: 4.5 },
      { type: 'camera', at: 2.4, duration: 5, x: 56, y: 8, zoom: 2 },
      line(
        4.4,
        5.2,
        'espia',
        '¡Corred lo que queráis! Los Querberos ya se han quedado con una de vuestras aldeas.',
      ),
      { type: 'hide', at: 8, actor: 'espia' },
      { type: 'camera', at: 8.6, duration: 2, x: 46, y: 18, zoom: 2 },
      line(9.8, 4.2, 'carterista', '¿Una aldea de Gonzard? Hay que avisar al señor feudal.'),
      { type: 'fade', at: 14.4, duration: 1.5, to: 1 },
    ],
  },
];

const every = (id: string, name: string, conditions: unknown[], actions: unknown[]) => ({
  id,
  name,
  event: { type: 'time', seconds: 1, repeat: true },
  conditions,
  actions,
});
const step = (value: number) => ({ type: 'variable', name: 'paso', op: '=', value });

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }],
  },
  {
    id: 'primeros-pasos',
    name: 'Primeros pasos',
    event: { type: 'time', seconds: 1 },
    actions: [{ type: 'dialog', dialog: 'mover' }],
  },
  {
    id: 'en-la-granja',
    name: 'En la granja: a recoger',
    event: { type: 'enterRegion', region: 'granja', player: 1, kind: 'carterista' },
    actions: [
      { type: 'setVariable', name: 'paso', value: 1 },
      { type: 'showObjective', objective: 'madera' },
      { type: 'showObjective', objective: 'comida' },
      { type: 'dialog', dialog: 'recoger' },
    ],
  },
  // Lo mismo que mira cada objetivo de recoger: queda apuntado aunque luego se gaste.
  every(
    'madera-lista',
    'Madera reunida',
    [step(1), { type: 'resource', player: 1, resource: 'madera', op: '>=', value: 100 }],
    [{ type: 'setVariable', name: 'madera', value: 1 }],
  ),
  every(
    'comida-lista',
    'Comida reunida',
    [step(1), { type: 'resource', player: 1, resource: 'comida', op: '>=', value: 100 }],
    [{ type: 'setVariable', name: 'comida', value: 1 }],
  ),
  every(
    'a-construir',
    'A construir',
    [
      step(1),
      { type: 'variable', name: 'madera', op: '=', value: 1 },
      { type: 'variable', name: 'comida', op: '=', value: 1 },
    ],
    [
      { type: 'setVariable', name: 'paso', value: 2 },
      { type: 'showObjective', objective: 'casa' },
      { type: 'showObjective', objective: 'cuartel' },
      { type: 'dialog', dialog: 'construir' },
    ],
  ),
  every(
    'a-entrenar',
    'A entrenar',
    [step(2), { type: 'count', player: 1, kind: 'cuartel', op: '>=', value: 1 }],
    [
      { type: 'setVariable', name: 'paso', value: 3 },
      { type: 'showObjective', objective: 'soldados' },
      { type: 'dialog', dialog: 'entrenar' },
    ],
  ),
  every(
    'a-por-los-espias',
    'A por los espías',
    [step(3), { type: 'count', player: 1, kind: 'soldado', op: '>=', value: 5 }],
    [
      { type: 'setVariable', name: 'paso', value: 4 },
      { type: 'showObjective', objective: 'espias' },
      { type: 'dialog', dialog: 'atacar' },
    ],
  ),
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/lecciones-en-la-granja.json',
  s.map({
    name: 'Lecciones en la granja',
    description:
      'Prólogo, misión 1. Los Querberos han mandado espías a Gonzard. El Carterista, primo de Durotan, enseña a mover las tropas, recoger, construir y entrenar soldados para echarlos de su campamento.',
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
        resources: { comida: 0, madera: 0, oro: 100 },
      },
      {
        id: 2,
        name: 'Espías querberos',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        ai: null,
        age: null,
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'carterista' }],
    variables: { paso: 0, madera: 0, comida: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
