/**
 * M11 «La linde del Khan» (acto 2, misión 9): traición. Durotan entra por los
 * bosques del Khan y monta su campamento en la linde, al lado del de los
 * Lohloboh, que lo reciben como aliados. Detrás, el bosque profundo, tan espeso
 * que solo se cruza por dos sendas.
 *
 * Uso: node tools/campaign-maps/la-linde-del-khan.ts && npm test
 *
 * Los Lohloboh de la linde (jugador 3, del bando de Durotan, con la IA fácil)
 * crecen a su lado. En el minuto 8 se les ponen los ojos rojos (cinemática) y
 * todo lo suyo pasa a «Los lobos de LaYahYah» (jugador 4, del bando querbero,
 * con la IA fácil, que no entrena héroes), que hasta entonces no tiene nada. Después bajan querberos
 * por las sendas del bosque, cada 2 minutos y medio y cada vez más (seis veces,
 * mientras los lobos tengan su centro urbano). Hay que destruir el centro urbano
 * de los lobos; al caer, a los que quedan se les va el rojo de los ojos y vuelven
 * a ser aliados. Se pierde si cae Durotan.
 *
 * Duración (fase 13, objetivo 30–40 min): jugando de Gonzard, la IA normal del
 * juego gana 2 de cada 3 partidas en unos 36 minutos (con tres incursiones, en
 * 25–33). Con torres en el campamento de los lobos o una manada más al traicionar,
 * pierde siempre.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';

const W = 96;
const H = 96;
const s = new Sketch(W, H, 'h', 11);
const random = seeded(1111);

// --- Terreno --------------------------------------------------------------

// Las dos sendas del bosque, de tierra: bajan del norte a la linde.
const PATH_WEST: Point[] = [
  [26, 0],
  [24, 12],
  [30, 24],
  [32, 36],
];
const PATH_EAST: Point[] = [
  [72, 0],
  [76, 12],
  [68, 24],
  [64, 36],
];
s.band(PATH_WEST, [[1.6, 't']]);
s.band(PATH_EAST, [[1.6, 't']]);
// Caminos de tierra por la linde, entre los dos campamentos.
s.band(
  [
    [32, 36],
    [44, 46],
    [46, 62],
  ],
  [[1, 't']],
);
s.band(
  [
    [64, 36],
    [52, 46],
  ],
  [[1, 't']],
);

/** Dónde acaba el bosque profundo en cada columna (la linde, irregular). */
const edge = (x: number) =>
  30 + Math.round(3 * Math.sin(x / 7) + 2 * Math.sin(x / 3.1 + 1) + (x < 20 || x > 80 ? 6 : 0));

// --- Los campamentos ------------------------------------------------------

// Los Lohloboh, en la linde, con el bosque detrás.
const WOLF_TOWN: Point = [46, 40];
s.building(3, 'centro-urbano', WOLF_TOWN[0], WOLF_TOWN[1]);
for (const [x, y] of [
  [40, 38],
  [52, 38],
  [39, 43],
  [54, 43],
] as const) {
  s.building(3, 'casa', x, y);
}
s.building(3, 'cuartel', 57, 39);
s.building(3, 'cuartel', 35, 39);
// Su establo y su campo de tiro, detrás del centro urbano (la IA entrena en ellos jinetes
// y tropa a distancia): junto a los cuarteles se saldrían del campamento.
s.buildingNear(3, 'establo', 46, 39);
s.buildingNear(3, 'campo-de-tiro', 46, 39);
s.building(3, 'granero', 50, 45);
s.building(3, 'granja', 42, 46);
s.building(3, 'granja', 46, 47);

// Gonzard, al sur, a tiro de piedra.
const TOWN: Point = [44, 66];
s.building(1, 'centro-urbano', TOWN[0], TOWN[1]);
for (const [x, y] of [
  [38, 64],
  [38, 68],
  [50, 64],
] as const) {
  s.building(1, 'casa', x, y);
}
s.building(1, 'cuartel', 50, 69);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro, junto al cuartel.
s.buildingNear(1, 'establo', 50, 69);
s.buildingNear(1, 'campo-de-tiro', 50, 69);
s.building(1, 'almacen', 40, 72);
s.building(1, 'granja', 44, 71);

// --- Recursos -------------------------------------------------------------

s.node('mina-oro', 33, 74, { amount: 2000 });
s.node('mina-oro', 58, 76, { amount: 2000 });
s.node('mina-oro', 62, 46, { amount: 2000 });
s.node('mina-oro', 22, 56, { amount: 2500 });
s.node('mina-oro', 74, 60, { amount: 2500 });
for (const [x, y] of [
  [52, 58],
  [53, 59],
  [54, 58],
  [52, 60],
  [36, 52],
  [37, 53],
  [35, 53],
] as const) {
  s.node('arbusto-bayas', x, y);
}
for (const [x, y] of [
  [28, 66],
  [64, 68],
  [70, 50],
  [18, 70],
  [80, 74],
  [30, 86],
  [60, 88],
] as const) {
  s.node('carne', x, y);
}

// Bosquecillos sueltos por la linde.
s.forest(24, 80, 5, 4, 0.6);
s.forest(70, 82, 5, 4, 0.6);
s.forest(12, 46, 4, 6, 0.6);
s.forest(86, 44, 4, 6, 0.6);
s.forest(60, 56, 3, 2, 0.5);

// El bosque profundo: macizo hasta tres casillas antes de la linde y, en la linde,
// cada vez más claro. Las sendas y los campamentos quedan libres.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const depth = edge(x) - y;
    if (depth < 0 || s.at(x, y) !== 'h') continue;
    const chance = depth >= 3 ? 1 : 0.35 + 0.2 * depth;
    if (random() < chance) s.node('arbol', x, y, { strict: false });
  }
}

// --- Unidades -------------------------------------------------------------

const DUROTAN: Point = [47.5, 70.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'aldeano', 42.5, 69.5, 4);
s.row(1, 'aldeano', 42.5, 70.5, 4, [0, 1]);
s.row(1, 'aldeano', 39.5, 70.5, 3);
s.row(1, 'soldado', 46.5, 62.5, 6);
s.row(1, 'lancero', 46.5, 61.5, 2);
s.row(1, 'arquero', 48.5, 61.5, 4);

const CHIEF: Point = [47.5, 44.5];
s.unit(3, 'jinete-de-caos', CHIEF[0], CHIEF[1]);
s.row(3, 'jinete-de-caos', 49.5, 44.5, 2);
s.row(3, 'aldeano', 43.5, 50.5, 6);
s.row(3, 'aldeano', 49.5, 50.5, 6);
s.row(3, 'can', 40.5, 52.5, 6);
s.row(3, 'colmillo-alto', 48.5, 52.5, 3);
s.row(3, 'colmillar', 40.5, 53.5, 5);

// --- Relieve: llano, con el bosque algo más alto ---------------------------

// La herrería, junto al cuartel, después de todo lo que va en sitio fijo.
s.buildingNear(1, 'herreria', 50, 69);

const heights = s.heights((x, y) => (y < edge(x) - 6 ? 1 : 0));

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
  region('campamento', 'El campamento de Durotan', [32, 58, 60, 80]),
  region('campamento-lobo', 'El campamento de los Lohloboh', [33, 35, 61, 54]),
  region('senda-oeste', 'Bajan por la senda del oeste', [23, 0, 29, 4]),
  region('senda-este', 'Bajan por la senda del este', [69, 0, 75, 4]),
];

const objectives = [
  {
    id: 'soldados',
    text: 'Entrena 10 soldados para entrar en el bosque',
    type: 'units',
    kind: 'soldado',
    count: 10,
    optional: true,
  },
  // Los lobos no tienen nada hasta la traición: se cuenta con una variable.
  {
    id: 'campamento',
    text: 'Destruye el centro urbano de los lobos de LaYahYah',
    type: 'variable',
    name: 'libres',
    op: '>=',
    value: 1,
    hidden: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'jefe', name: 'Jefe de la linde', portrait: { unit: 'jinete-de-caos', team: 'verde' } },
  { id: 'lobo', name: 'Lobo de la linde', portrait: { unit: 'can', team: 'verde' } },
  { id: 'vigia', name: 'Vigía', portrait: { unit: 'soldado', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Junto a los Lohloboh',
    [
      'jefe',
      'Montad el campamento junto al nuestro. El bosque del Khan es espeso: os hará falta un buen ejército.',
    ],
    [
      'durotan',
      'Ya habéis oído. Madera de la linde, oro de las minas y diez soldados listos para entrar.',
    ],
  ),
  dialog(
    'voces',
    'Voces en el bosque',
    ['lobo', 'Algunos de los nuestros oyen voces de noche, en lo hondo del bosque.'],
    ['durotan', '¿Voces? ¿De quién?'],
    ['lobo', 'No lo sé. Pero los que las oyen ya no hablan con nadie.'],
  ),
  dialog('quietos', 'Los lobos, quietos', [
    'vigia',
    'Durotan, los lobos se han quedado muy quietos. Todos mirando al bosque.',
  ]),
  dialog(
    'traicion',
    'La traición',
    ['durotan', '¡Que nadie se separe! Su campamento está aquí al lado.'],
    ['durotan', 'Si cae su centro urbano, quizá se les pase lo que tienen.'],
  ),
  dialog(
    'querberos',
    'Querberos por las sendas',
    ['vigia', '¡Querberos por las sendas del bosque!'],
    ['durotan', 'Así que eran ellos. Que no lleguen al campamento.'],
  ),
  dialog(
    'mas-querberos',
    'Cada vez bajan más',
    ['vigia', '¡Portaplagas por las sendas! Cada vez bajan más.'],
    [
      'durotan',
      'Mientras el campamento de los lobos aguante, seguirán bajando. Hay que acabar con él.',
    ],
  ),
];

/** Donde se para el jefe con dos de los suyos, mirando al bosque: un claro entre los campamentos. */
const MEETING: Point = [46.5, 56.5];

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
    name: 'El informe',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: DUROTAN[0], y: DUROTAN[1], fromMap: true },
      // El jefe de verdad, que baja a saludar (no se ve doble).
      {
        id: 'jefe',
        kind: 'jinete-de-caos',
        team: 'verde',
        x: CHIEF[0],
        y: CHIEF[1],
        fromMap: true,
      },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 48, y: 30, zoom: 0.5 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'jefe' },
      line(
        0.8,
        5,
        'narrador',
        'Con las minas de Surtur, Gonzard volvía a tener oro. Pero el informe que le llegó a Durotan no era bueno.',
      ),
      line(
        6,
        5.4,
        'narrador',
        'Los Querberos dominaban casi toda la península, con el triple de fuerza. Atacar solo con la gente de las minas sería un suicidio.',
      ),
      { type: 'camera', at: 10, duration: 6, x: 48, y: 48, zoom: 1 },
      line(
        11.6,
        5,
        'narrador',
        'Así que entró por los terrenos prohibidos: los bosques del Khan, la tierra de los Lohloboh.',
      ),
      { type: 'camera', at: 16.8, duration: 3, x: 47.5, y: 66, zoom: 2 },
      { type: 'move', at: 13, duration: 8, actor: 'jefe', x: 47.5, y: 66.5 },
      line(
        21.4,
        4.4,
        'jefe',
        'Bienvenido a la linde, Durotan. Los Lohloboh tampoco queremos a los Querberos en nuestros bosques.',
      ),
      line(
        26,
        4,
        'durotan',
        'Entonces acamparemos a vuestro lado, y entraremos juntos en el bosque.',
      ),
      { type: 'move', at: 30, duration: 4, actor: 'jefe', x: CHIEF[0], y: CHIEF[1] },
      { type: 'fade', at: 31, duration: 1, to: 1 },
      { type: 'hide', at: 32, actor: 'jefe' },
      { type: 'camera', at: 32, duration: 0, x: 47.5, y: 66, zoom: 1 },
      { type: 'fade', at: 32, duration: 1, to: 0 },
    ],
  },
  {
    id: 'giro',
    name: 'Los ojos rojos',
    actors: [
      ...(
        [
          ['jefe', 'jinete-de-caos', MEETING[0], MEETING[1]],
          ['lobo-1', 'can', MEETING[0] - 1.5, MEETING[1] - 1],
          ['lobo-2', 'colmillar', MEETING[0] + 1.5, MEETING[1] - 1],
        ] as const
      ).flatMap(([id, kind, x, y]) => [
        { id, kind, team: 'verde', x, y },
        { id: `${id}-rojo`, kind, team: 'rojo', x, y },
      ]),
      { id: 'vigia', kind: 'soldado', team: 'azul', x: MEETING[0] + 0.5, y: MEETING[1] + 3 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 0, x: MEETING[0] + 0.3, y: MEETING[1] + 1, zoom: 2 },
      { type: 'show', at: 0, actor: 'jefe' },
      { type: 'show', at: 0, actor: 'lobo-1' },
      { type: 'show', at: 0, actor: 'lobo-2' },
      { type: 'show', at: 0, actor: 'vigia' },
      line(0.4, 3.6, 'vigia', 'Jefe, ¿qué os pasa? Lleváis un buen rato sin moveros.'),
      line(4.2, 3.8, 'jefe', 'La voz… otra vez la voz. Nos llama desde el bosque.'),
      // Un fogonazo oscuro y, al volver la luz, los ojos rojos (el color querbero).
      { type: 'sound', at: 8, sound: 'alarma' },
      { type: 'fade', at: 8, duration: 0.3, to: 0.9 },
      { type: 'hide', at: 8.3, actor: 'jefe' },
      { type: 'hide', at: 8.3, actor: 'lobo-1' },
      { type: 'hide', at: 8.3, actor: 'lobo-2' },
      { type: 'show', at: 8.3, actor: 'jefe-rojo' },
      { type: 'show', at: 8.3, actor: 'lobo-1-rojo' },
      { type: 'show', at: 8.3, actor: 'lobo-2-rojo' },
      { type: 'fade', at: 8.4, duration: 0.8, to: 0 },
      line(9.4, 3, 'vigia', '¡Sus ojos! ¡Se les han puesto rojos!'),
      {
        type: 'move',
        at: 10,
        duration: 1.6,
        actor: 'vigia',
        x: MEETING[0] + 0.5,
        y: MEETING[1] + 5,
      },
      { type: 'animate', at: 12.4, duration: 1.6, actor: 'jefe-rojo', anim: 'atacar' },
      line(12.6, 3.6, 'jefe', 'Gonzard no entrará en el bosque del Khan.'),
      line(16.4, 3.4, 'durotan', '¡A las armas! ¡Defended el campamento!'),
      { type: 'fade', at: 19.6, duration: 0.8, to: 1 },
      { type: 'fade', at: 20.4, duration: 0.8, to: 0 },
    ],
  },
  {
    id: 'final',
    name: 'El control mental',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 46.5, y: 50.5 },
      { id: 'lobo', kind: 'can', team: 'verde', x: 47.5, y: 46.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 47, y: 47, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'lobo' },
      line(
        0.8,
        4.4,
        'narrador',
        'Al caer su campamento, a los lobos que quedaban se les fue el rojo de los ojos.',
      ),
      line(5.6, 4.2, 'lobo', '¿Qué hemos hecho? Había una voz en la cabeza: la voz de LaYahYah.'),
      { type: 'move', at: 6, duration: 2.4, actor: 'durotan', x: 47, y: 48 },
      line(10.2, 3.4, 'durotan', 'Os controlaba. Por eso os volvisteis contra nosotros.'),
      line(
        14,
        4.6,
        'lobo',
        'Hay muchos más como nosotros en el bosque. Y los héroes de la manada también la oyen.',
      ),
      line(
        19,
        4,
        'durotan',
        'Entonces los liberaremos uno a uno, hasta llegar a las Fauces del Lobo.',
      ),
      { type: 'camera', at: 23, duration: 5, x: 48, y: 20, zoom: 1 },
      line(
        23.4,
        5.2,
        'narrador',
        'Así descubrió Durotan el control mental de los Querberos: el bosque del Khan estaba lleno de lobos que ya no eran dueños de sí mismos.',
      ),
      { type: 'fade', at: 29, duration: 1.5, to: 1 },
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const say = (id: string, seconds: number) => ({
  id,
  name: dialogs.find((d) => d.id === id)?.name ?? id,
  event: at(seconds),
  actions: [{ type: 'dialog', dialog: id }],
});

/** Mientras los lobos tengan su centro urbano. */
const wolvesStand = {
  type: 'count',
  player: 4,
  kind: 'centro-urbano',
  region: null,
  op: '>=',
  value: 1,
};

/** Querberos por las dos sendas, camino del campamento de Durotan. */
const raid = (n: number, seconds: number, troops: readonly (readonly [string, number])[]) => ({
  id: `querberos-${n}`,
  name: `Querberos por las sendas (${n})`,
  event: at(seconds),
  conditions: [wolvesStand],
  actions: (['senda-oeste', 'senda-este'] as const).flatMap((from) => [
    ...troops.map(([kind, count]) => ({ type: 'spawn', player: 2, kind, count, region: from })),
    { type: 'order', player: 2, kind: null, from, to: 'campamento', attack: true },
  ]),
});

const BETRAYAL = 8 * 60;
/** Las incursiones querberas por las dos sendas: una cada 2 minutos y medio desde la traición. */
const RAID_GAP = 150;
const RAIDS: (readonly (readonly [string, number])[])[] = [
  [
    ['acolito-despertado', 3],
    ['sangriento', 1],
  ],
  [
    ['acolito-despertado', 4],
    ['sangriento', 1],
    ['blodpum', 1],
  ],
  [
    ['acolito-despertado', 4],
    ['sangriento', 2],
    ['blodpum', 1],
  ],
  [
    ['acolito-despertado', 4],
    ['sangriento', 2],
    ['blodpum', 2],
  ],
  [
    ['acolito-despertado', 5],
    ['sangriento', 2],
    ['blodpum', 2],
    ['portaplagas', 1],
  ],
  [
    ['acolito-despertado', 5],
    ['sangriento', 3],
    ['blodpum', 2],
    ['portaplagas', 1],
  ],
];
/** La primera incursión en la que baja cada cosa (para avisar). */
const firstWith = (kind: string) => 1 + RAIDS.findIndex((r) => r.some(([k]) => k === kind));

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }],
  },
  say('objetivos', 2),
  say('voces', 4 * 60),
  say('quietos', BETRAYAL - 40),
  {
    id: 'giro',
    name: 'Los ojos rojos',
    event: at(BETRAYAL),
    actions: [{ type: 'cinematic', cinematic: 'giro' }],
  },
  // Al acabar la cinemática (la partida se para mientras), todo lo de los Lohloboh
  // pasa a los lobos de LaYahYah.
  {
    id: 'traicion',
    name: 'Se pasan a los Querberos',
    event: at(BETRAYAL + 1),
    actions: [
      { type: 'changeOwner', player: 3, kind: null, region: null, to: 4, buildings: true },
      { type: 'resources', player: 4, resource: 'comida', amount: 400 },
      { type: 'resources', player: 4, resource: 'madera', amount: 400 },
      { type: 'resources', player: 4, resource: 'oro', amount: 300 },
      { type: 'setVariable', name: 'traicion', op: 'set', value: 1 },
      { type: 'showObjective', objective: 'campamento' },
      { type: 'dialog', dialog: 'traicion' },
    ],
  },
  {
    id: 'cae-campamento',
    name: 'Cae el campamento de los lobos',
    event: at(1, true),
    conditions: [
      { type: 'variable', name: 'traicion', op: '=', value: 1 },
      { ...wolvesStand, op: '=', value: 0 },
    ],
    actions: [{ type: 'setVariable', name: 'libres', op: 'set', value: 1 }],
  },
  ...RAIDS.map((troops, i) => raid(i + 1, BETRAYAL + (i + 1) * RAID_GAP, troops)),
  {
    id: 'aviso-querberos',
    name: 'Querberos por las sendas',
    event: at(BETRAYAL + RAID_GAP + 2),
    conditions: [wolvesStand],
    actions: [{ type: 'dialog', dialog: 'querberos' }],
  },
  {
    id: 'aviso-mas-querberos',
    name: 'Cada vez bajan más',
    event: at(BETRAYAL + firstWith('portaplagas') * RAID_GAP + 2),
    conditions: [wolvesStand],
    actions: [{ type: 'dialog', dialog: 'mas-querberos' }],
  },
  // Al caer su campamento se les pasa: lo que queda vuelve a ser de los Lohloboh.
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [
      { type: 'changeOwner', player: 4, kind: null, region: null, to: 3, buildings: true },
      { type: 'cinematic', cinematic: 'final' },
    ],
  },
];

writeMap(
  'src/data/campaigns/durotan/la-linde-del-khan.json',
  s.map({
    name: 'La linde del Khan',
    description:
      'Acto 2, misión 9. Durotan entra por los bosques del Khan y acampa en la linde, al lado de los Lohloboh, que lo reciben como aliados. Pero en lo hondo del bosque algunos oyen voces…',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 300, madera: 300, oro: 300 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'Querberos',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 3,
        name: 'Lohloboh de la linde',
        team: 'verde',
        race: 'lohloboh',
        side: 1,
        resources: { comida: 200, madera: 200, oro: 100 },
        ai: 'facil',
        age: 'nueva-era',
      },
      {
        id: 4,
        name: 'Los lobos de LaYahYah',
        team: 'rojo',
        race: 'lohloboh',
        side: 2,
        ai: 'facil',
        age: 'nueva-era',
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: { traicion: 0, libres: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
