/**
 * M10 «Emboscada en el Yacimiento» (acto 2, misión 8): defensa por oleadas con
 * el Carterista. En el Gran Yacimiento del 4 (arena, roca y cristales), su gente
 * se ha hecho fuerte en una loma junto al mar, cercada por un anillo de roca con
 * tres pasos: el del norte, el del este y el del sur.
 *
 * Uso: node tools/campaign-maps/emboscada-en-el-yacimiento.ts && npm test
 *
 * Hay que aguantar 20 minutos, hasta que lleguen los barcos de Gonzard. Las
 * oleadas querberas salen de tres campamentos, uno delante de cada paso, y son
 * cada vez más grandes: primero por un paso, luego por dos y al final por los
 * tres a la vez, con blodpums, luego portaplagas y, en las dos últimas, arietes
 * (van a por las murallas y las casas: hay que salir a por ellos). La última,
 * a las 18:00. Un campamento sin su cuartel ya no manda a nadie (destruirlos es
 * secundario).
 * Se pierde si cae el Carterista. Al ganar, zarpan en los barcos, que explotan
 * en el mar: nadie sabe qué ha pasado.
 */
import { dialog, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 80;
const H = 80;
const s = new Sketch(W, H, 'a', 10);

// --- Terreno --------------------------------------------------------------

// El mar al oeste, con la orilla recta frente a la loma (para el muelle).
const coastAt = (y: number) => (y >= 28 && y <= 52 ? 12 : 12 + Math.round(2 * Math.sin(y / 6)));
s.paint((x, y) => {
  const coast = coastAt(y);
  if (x < coast - 1) return 'p';
  if (x < coast + 1) return 's';
  return null;
});

// La loma: un anillo de roca alrededor, con tres pasos. La roca entra también en
// el agua somera, para que no se pueda rodear por la orilla.
const HILL = { x: 30, y: 40, rx: 25, ry: 24 };
// Los pasos, en medio del anillo: al norte, al este y al sur.
const PASSES: readonly Point[] = [
  [30, 13.6],
  [57.5, 40],
  [30, 66.4],
];
/** Cuánto se aleja un punto del centro de la loma (1, el borde de dentro del anillo). */
const rho = (x: number, y: number) =>
  Math.sqrt(((x - HILL.x) / HILL.rx) ** 2 + ((y - HILL.y) / HILL.ry) ** 2);
const RING = [1, 1.2] as const;
const nearPass = (x: number, y: number, radius: number) =>
  PASSES.some(([px, py]) => Math.hypot(x - px, y - py) < radius);
s.paint((x, y, now) => {
  if (now !== 'a' && now !== 's') return null;
  const r = rho(x + 0.5, y + 0.5);
  if (r < RING[0] || r > RING[1] || nearPass(x + 0.5, y + 0.5, 3.2)) return null;
  return 'r';
});

// Rocas sueltas fuera de la loma.
for (const [x, y, rx, ry] of [
  [66, 12, 4, 3],
  [70, 64, 5, 3],
  [48, 72, 3, 2],
  [62, 28, 2, 2],
  [64, 52, 2, 3],
  [16, 6, 3, 2],
] as const) {
  s.ellipse(x, y, rx, ry, 'r', 'a');
}

// --- Los Querberos: un campamento delante de cada paso ----------------------

const CAMPS: Record<'norte' | 'este' | 'sur', { barracks: Point; guards: Point; spawn: Rect }> = {
  norte: { barracks: [37, 2], guards: [35.5, 7.5], spawn: [26, 1, 33, 4] },
  este: { barracks: [74, 44], guards: [71.5, 42.5], spawn: [73, 33, 78, 38] },
  sur: { barracks: [37, 75], guards: [35.5, 73.5], spawn: [26, 75, 33, 78] },
};
for (const camp of Object.values(CAMPS)) {
  s.building(2, 'cuartel', camp.barracks[0], camp.barracks[1]);
  const [gx, gy] = camp.guards;
  s.row(2, 'acolito-despertado', gx, gy, 3);
  s.row(2, 'sangriento', gx, gy + 1, 2);
  s.unit(2, 'blodpum', gx + 2, gy + 1);
}

// --- La loma del Carterista ---------------------------------------------------

const TOWN: Point = [25, 38];
s.building(1, 'centro-urbano', TOWN[0], TOWN[1]);
s.building(1, 'casa', 20, 33);
s.building(1, 'casa', 20, 45);
s.building(1, 'casa', 30, 32);
s.building(1, 'cuartel', 34, 44);
s.building(1, 'almacen', 36, 30);
s.building(1, 'granja', 29, 46);
s.dock(1, 10, 40);

s.node('mina-oro', 40, 31, { amount: 2500 });
s.node('mina-oro', 38, 52, { amount: 2000 });
for (const [x, y] of [
  [41, 38],
  [42, 39],
  [42, 41],
  [41, 42],
  [43, 40],
  [40, 40],
] as const) {
  s.node('arbusto-bayas', x, y);
}
for (const [x, y] of [
  [5, 34],
  [4, 44],
  [7, 48],
  [3, 30],
  [6, 52],
] as const) {
  s.node('pez', x, y);
}

// La madera, en dos bosquecillos junto a la orilla y uno detrás de la granja.
s.forest(18, 25, 4, 3, 0.65, { on: 'a' });
s.forest(19, 55, 4, 3, 0.65, { on: 'a' });
s.forest(30, 52, 3, 2, 0.6, { on: 'a', keep: [[29, 46, 31, 48]] });

// Los cristales del Yacimiento, dentro y fuera de la loma.
for (const [x, y] of [
  [45, 27],
  [46, 28],
  [44, 48],
  [45, 49],
  [24, 28],
  [48, 40],
  [14, 47],
  [52, 18],
  [53, 19],
  [60, 34],
  [61, 47],
  [62, 46],
  [50, 63],
  [44, 68],
  [20, 70],
  [21, 71],
  [18, 12],
  [24, 10],
  [58, 6],
  [70, 24],
  [71, 25],
  [76, 56],
  [56, 74],
  [66, 70],
] as const) {
  s.node('cristales', x, y);
}

const CARTERISTA: Point = [28.5, 42.5];
s.unit(1, 'carterista', CARTERISTA[0], CARTERISTA[1]);
s.row(1, 'aldeano', 24.5, 42.5, 4);
s.row(1, 'aldeano', 24.5, 43.5, 4);
s.row(1, 'soldado', 31.5, 40.5, 6);
s.row(1, 'lancero', 31.5, 41.5, 2);
s.row(1, 'arquero', 33.5, 41.5, 5);

// --- Relieve: la loma en alto y el anillo de roca por encima, como una cresta ----

const heights = s.heights((x, y) => {
  const r = rho(x, y);
  if (r < RING[0]) return 1;
  if (r > RING[1]) return 0;
  // En los pasos, una rampa de la loma a la arena.
  if (nearPass(x, y, 4)) return r < (RING[0] + RING[1]) / 2 ? 1 : 0;
  return 3;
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
  region('loma', 'La loma', [14, 22, 50, 58]),
  region('paso-norte', 'El paso del norte', [26, 12, 34, 20]),
  region('paso-este', 'El paso del este', [51, 36, 59, 44]),
  region('paso-sur', 'El paso del sur', [26, 60, 34, 68]),
  ...(['norte', 'este', 'sur'] as const).flatMap((side) => {
    const camp = CAMPS[side];
    const [bx, by] = camp.barracks;
    return [
      region(`sale-${side}`, `Salen del campamento del ${side}`, camp.spawn),
      region(`campamento-${side}`, `El campamento del ${side}`, [
        Math.max(0, bx - 4),
        Math.max(0, by - 4),
        Math.min(W - 1, bx + 6),
        Math.min(H - 1, by + 6),
      ]),
    ];
  }),
  region('muelle', 'El muelle', [8, 38, 14, 44]),
];

const objectives = [
  {
    id: 'aguantar',
    text: 'Aguanta en la loma hasta que lleguen los barcos',
    type: 'survive',
    minutes: 20,
  },
  {
    id: 'campamentos',
    text: 'Destruye los cuarteles de los campamentos querberos',
    type: 'destroy',
    player: 2,
    kind: 'cuartel',
    optional: true,
  },
];

const characters = [
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  { id: 'vigia', name: 'Vigía', portrait: { unit: 'soldado', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Aguantar en la loma',
    [
      'carterista',
      'Los barcos de Gonzard llegan en veinte minutos. Hasta entonces, nadie se mueve de la loma.',
    ],
    ['vigia', 'A la loma solo se sube por tres pasos: el del norte, el del este y el del sur.'],
    ['carterista', 'Pues cerradlos. Muralla y puerta en cada paso, y la tropa detrás.'],
    ['vigia', 'Oro hay en la loma, madera junto a la orilla y peces en el mar.'],
  ),
  dialog('primera', 'La primera oleada', ['vigia', '¡Por el paso del norte! ¡Ya vienen!']),
  dialog(
    'blodpums',
    'Llegan los blodpums',
    ['vigia', '¡Blodpums! Disparan desde lejos y hacen daño a la infantería.'],
    ['carterista', 'Los jinetes llegan a ellos antes de que vuelvan a cargar.'],
  ),
  dialog('portaplagas', 'Llegan los portaplagas', [
    'vigia',
    '¡Y ahora portaplagas! ¡Lanceros, delante!',
  ]),
  dialog('tres', 'Por los tres pasos', [
    'vigia',
    '¡Por los tres pasos a la vez! ¡Que nadie se quede sin defender!',
  ]),
  dialog(
    'arietes',
    'Llegan los arietes',
    ['vigia', '¡Arietes! ¡Vienen a por las murallas y las casas!'],
    [
      'carterista',
      'Con tropa encima no se defienden: salid a por ellos, y los jinetes, los primeros.',
    ],
  ),
  dialog('ultima', 'La última oleada', [
    'carterista',
    '¡La última, muchachos! ¡Ya se ven las velas de los barcos!',
  ]),
  dialog('campamento', 'Cae un campamento', [
    'vigia',
    '¡Ese campamento ya no manda a nadie por su paso!',
  ]),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

// Los barcos de la huida: llegan desde el oeste, esperan junto al muelle y,
// al volver mar adentro, cada uno explota donde se para.
const BOATS = [
  { id: 'barco-1', from: [0.8, 34.5], dock: [8.5, 38], blast: [3.5, 37], at: 12.2 },
  { id: 'barco-2', from: [0.8, 41], dock: [7.5, 41], blast: [2.5, 41], at: 11.4 },
  { id: 'barco-3', from: [0.8, 47.5], dock: [8.5, 44], blast: [3.5, 45], at: 13 },
] as const;
const SAIL = 8.6;

const cinematics = [
  {
    id: 'entrada',
    name: 'Acorralado',
    actors: [
      {
        id: 'carterista',
        kind: 'carterista',
        team: 'azul',
        x: CARTERISTA[0],
        y: CARTERISTA[1],
        fromMap: true,
      },
      { id: 'vigia', kind: 'soldado', team: 'azul', x: 30.5, y: 43.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 40, y: 40, zoom: 0.5 },
      line(
        0.8,
        5,
        'narrador',
        'Al este de Gonzard está el Gran Yacimiento del 4: arena, roca y unos cristales que nadie sabe de dónde salen.',
      ),
      line(
        6.2,
        5,
        'narrador',
        'El Carterista llegó hace meses y tomó varios puntos. Pero los Querberos le han ido comiendo terreno.',
      ),
      // Cada paso, con su campamento delante.
      { type: 'camera', at: 11, duration: 3, x: 33, y: 10, zoom: 1 },
      line(11.4, 3.4, 'vigia', 'Hay querberos delante de los tres pasos: el del norte…'),
      { type: 'camera', at: 14.8, duration: 3, x: 64, y: 41, zoom: 1 },
      line(15.2, 2.6, 'vigia', '…el del este…'),
      { type: 'camera', at: 18, duration: 3, x: 33, y: 70, zoom: 1 },
      line(18.4, 3.2, 'vigia', '…y el del sur. Nos tienen rodeados.'),
      { type: 'camera', at: 21.8, duration: 3.4, x: CARTERISTA[0], y: CARTERISTA[1], zoom: 2 },
      { type: 'show', at: 22, actor: 'carterista' },
      { type: 'show', at: 22, actor: 'vigia' },
      line(25.4, 3.6, 'carterista', 'Rodeados no: emboscados, que no es lo mismo.'),
      line(
        29.2,
        4.4,
        'carterista',
        'Los barcos vienen a por nosotros. Solo hay que aguantar hasta que lleguen.',
      ),
      { type: 'fade', at: 34, duration: 1, to: 1 },
      { type: 'fade', at: 35, duration: 1, to: 0 },
    ],
  },
  {
    id: 'final',
    name: 'Los barcos',
    actors: [
      { id: 'carterista', kind: 'carterista', team: 'azul', x: 16.5, y: 40.5 },
      { id: 'soldado-1', kind: 'soldado', team: 'azul', x: 17.5, y: 39.5 },
      { id: 'soldado-2', kind: 'soldado', team: 'azul', x: 17.5, y: 41.5 },
      ...BOATS.map((b) => ({ id: b.id, kind: 'galera', team: 'azul', x: b.from[0], y: b.from[1] })),
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 10, y: 40.5, zoom: 1 },
      { type: 'show', at: 0, actor: 'carterista' },
      { type: 'show', at: 0, actor: 'soldado-1' },
      { type: 'show', at: 0, actor: 'soldado-2' },
      ...BOATS.flatMap((b) => [
        { type: 'show', at: 0, actor: b.id },
        { type: 'move', at: 0.5, duration: 4.5, actor: b.id, x: b.dock[0], y: b.dock[1] },
      ]),
      line(1, 4, 'narrador', 'Al caer la tarde llegaron los barcos de Gonzard.'),
      line(5.2, 2.8, 'carterista', '¡Arriba todos! Nos vamos a casa.'),
      { type: 'move', at: 5.6, duration: 2.2, actor: 'carterista', x: 12.5, y: 40.5 },
      { type: 'move', at: 5.8, duration: 2.2, actor: 'soldado-1', x: 12.5, y: 39.5 },
      { type: 'move', at: 5.8, duration: 2.2, actor: 'soldado-2', x: 12.5, y: 41.5 },
      { type: 'hide', at: 8, actor: 'carterista' },
      { type: 'hide', at: 8.1, actor: 'soldado-1' },
      { type: 'hide', at: 8.1, actor: 'soldado-2' },
      { type: 'camera', at: 8.4, duration: 3, x: 6, y: 41, zoom: 1 },
      ...BOATS.flatMap((b) => [
        {
          type: 'move',
          at: SAIL,
          duration: b.at - SAIL,
          actor: b.id,
          x: b.blast[0],
          y: b.blast[1],
        },
        { type: 'explosion', at: b.at, x: b.blast[0], y: b.blast[1], size: 2 },
        { type: 'hide', at: b.at + 0.12, actor: b.id },
      ]),
      line(14.4, 3, 'narrador', 'Ninguno llegó a Gonzard.'),
      line(17.8, 4, 'narrador', 'Nadie sabe qué pasó aquel día en el mar.'),
      { type: 'fade', at: 22.4, duration: 1.5, to: 1 },
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
type Side = keyof typeof CAMPS;
type Troops = readonly (readonly [kind: string, count: number])[];

/** Mientras el campamento tenga su cuartel, manda la oleada por su paso. */
const campStands = (side: Side) => ({
  type: 'count',
  player: 2,
  kind: 'cuartel',
  region: `campamento-${side}`,
  op: '>=',
  value: 1,
});

/** Una oleada: a su hora, por esos pasos, esas tropas en cada uno, hacia la loma. */
const wave = (n: number, seconds: number, sides: readonly Side[], troops: Troops) =>
  sides.map((side) => ({
    id: `oleada-${n}-${side}`,
    name: `Oleada ${n} (paso del ${side})`,
    event: at(seconds),
    conditions: [campStands(side)],
    actions: [
      ...troops.map(([kind, count]) => ({
        type: 'spawn',
        player: 2,
        kind,
        count,
        region: `sale-${side}`,
      })),
      {
        type: 'order',
        player: 2,
        kind: null,
        from: `sale-${side}`,
        to: 'loma',
        attack: true,
      },
    ],
  }));

const N: Side[] = ['norte'];
const E: Side[] = ['este'];
const S: Side[] = ['sur'];
const ALL: Side[] = ['norte', 'este', 'sur'];
const acolitos = (n: number) => ['acolito-despertado', n] as const;
const sangrientos = (n: number) => ['sangriento', n] as const;
const blodpums = (n: number) => ['blodpum', n] as const;
const portaplagas = (n: number) => ['portaplagas', n] as const;
const ariete = ['ariete', 1] as const;
/**
 * Las oleadas, en orden: por qué pasos y qué sale en cada uno. Primero por un
 * paso, luego por dos y al final por los tres; blodpums desde la 4.ª,
 * portaplagas desde la 7.ª y arietes en las dos últimas.
 */
const WAVES: readonly (readonly [sides: Side[], troops: Troops])[][] = [
  [[N, [acolitos(3)]]],
  [[E, [acolitos(4)]]],
  [[S, [acolitos(4), sangrientos(1)]]],
  [
    [
      [...N, ...E],
      [acolitos(3), sangrientos(1), blodpums(1)],
    ],
  ],
  [
    [
      [...E, ...S],
      [acolitos(3), sangrientos(2), blodpums(1)],
    ],
  ],
  [
    [
      [...N, ...S],
      [acolitos(4), sangrientos(2), blodpums(1)],
    ],
  ],
  [[ALL, [acolitos(3), sangrientos(1), blodpums(1), portaplagas(1)]]],
  [[ALL, [acolitos(3), sangrientos(2), blodpums(1), portaplagas(1)]]],
  [
    [
      [...N, ...S],
      [acolitos(3), sangrientos(2), blodpums(1), portaplagas(1), ariete],
    ],
    [E, [acolitos(3), sangrientos(2), blodpums(2), portaplagas(1)]],
  ],
  [[ALL, [acolitos(4), sangrientos(2), blodpums(2), portaplagas(1), ariete]]],
];
/**
 * La primera oleada, a los 2 minutos, y la última, a las 18:00 (quedan 2 para
 * limpiar la loma); entre una y otra, algo menos de 2 minutos. Con oleadas cada 2
 * minutos, un bot sencillo acababa sin apuros; con once, perdía casi siempre.
 */
const FIRST = 120;
const LAST = 18 * 60;
const GAP = (LAST - FIRST) / (WAVES.length - 1);
const waveAt = (n: number) => Math.round(FIRST + (n - 1) * GAP);
/** La primera oleada en la que sale cada cosa, y la primera por los tres pasos (para avisar). */
const firstWith = (kind: string) =>
  1 + WAVES.findIndex((w) => w.some(([, troops]) => troops.some(([k]) => k === kind)));
const firstOnAll = 1 + WAVES.findIndex((w) => new Set(w.flatMap(([sides]) => sides)).size === 3);

const say = (id: string, seconds: number, dialogId = id) => ({
  id,
  name: dialogs.find((d) => d.id === dialogId)?.name ?? id,
  event: at(seconds),
  actions: [{ type: 'dialog', dialog: dialogId }],
});

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }],
  },
  say('objetivos', 2),
  ...WAVES.flatMap((parts, i) =>
    parts.flatMap(([sides, troops]) => wave(i + 1, waveAt(i + 1), sides, troops)),
  ),
  say('primera', waveAt(1) + 2),
  say('blodpums', waveAt(firstWith('blodpum')) + 2),
  say('portaplagas', waveAt(firstWith('portaplagas')) + 2),
  say('tres', waveAt(firstOnAll) + 10),
  say('arietes', waveAt(firstWith('ariete')) + 2),
  say('ultima', waveAt(WAVES.length) + 2),
  ...(['norte', 'este', 'sur'] as const).map((side) => ({
    id: `cae-campamento-${side}`,
    name: `Cae el campamento del ${side}`,
    event: at(1, true),
    conditions: [{ ...campStands(side), op: '=', value: 0 }],
    actions: [{ type: 'dialog', dialog: 'campamento' }],
  })),
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

// Los jinetes y la tropa a distancia, en su establo y su campo de tiro junto al cuartel.
// Al final, cuando ya está todo colocado, para que no choquen con nada.
s.buildingNear(1, 'establo', 34, 44);
s.buildingNear(1, 'campo-de-tiro', 34, 44);
s.buildingNear(1, 'herreria', 34, 44);

writeMap(
  'src/data/campaigns/durotan/emboscada-en-el-yacimiento.json',
  s.map({
    name: 'Emboscada en el Yacimiento',
    description:
      'Acto 2, misión 8. En el Gran Yacimiento del 4, los Querberos tienen al Carterista acorralado en una loma junto al mar. Hay que aguantar 20 minutos, hasta que lleguen los barcos de Gonzard, mientras las oleadas suben por los tres pasos.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 400, madera: 500, oro: 300 },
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
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'carterista' }],
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
