/**
 * M19 «La colonia» (acto 2, misión 19): construir y conquistar en el Yacimiento
 * del 4. El sixseven que huyó al final de «Los teletransportadores» llevó a
 * Gominolo y Trofollo hasta la colonia sevix, al noreste del Yacimiento.
 *
 * Uso: node tools/campaign-maps/la-colonia.ts && npm test
 *
 * Un desierto de 160 x 160. Gonzard monta su campamento en la esquina del
 * suroeste, ya en la Etapa Serrana, junto a un oasis. La colonia ocupa la
 * esquina del noreste, contra los riscos: un recinto amurallado (la guarnición,
 * jugador 3, sin IA, guarda la muralla y sus dos puertas) con dos centros
 * urbanos, cuarteles y granjas (los Sevix, jugador 2, con IA: recogen, entrenan
 * y atacan). También en la Etapa Serrana: sus cimientos se levantan solos
 * (Teletransporte). Cada puerta tiene dos torres, y mientras aguante, la
 * guarnición le repone la guardia cada minuto (fase 13: la misión dura 40–60
 * minutos). En medio, un asentamiento libre con oro. Hay que destruir todos sus
 * centros urbanos. Al caer el primero, salen del otro a recuperarlo.
 * Se pierde si cae Gominolo o Trofollo. Al ganar, los que quedan huyen hacia el
 * monte del observatorio (hacia el M20).
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 160;
const H = 160;

/** La guardia que la guarnición repone en cada puerta, cada minuto, mientras aguante. */
const GATE_GUARD = 10;
const s = new Sketch(W, H, 'a', 19);
const random = seeded(1919);
const { squad } = placer(s);

// --- La colonia, al noreste ---------------------------------------------------------

/** La muralla de la colonia (el borde del rectángulo) y sus dos puertas, de dos casillas. */
const COLONY: Rect = [98, 10, 150, 58];
const WEST_GATE: readonly Point[] = [
  [98, 33],
  [98, 34],
];
const SOUTH_GATE: readonly Point[] = [
  [118, 58],
  [119, 58],
];
/** Los dos centros urbanos (esquina de arriba a la izquierda): el corazón y el del este. */
const HEART: Point = [118, 22];
const EAST_TOWN: Point = [136, 42];
const BIG_GATE: Point = [139, 14];

// --- El campamento de Gonzard, al suroeste --------------------------------------------

const CAMP: Rect = [6, 112, 50, 153];
const TOWN: Point = [24, 132];
const OASIS = { at: [14, 116] as Point, r: [9, 6] as Point };

/** El asentamiento libre, en medio, con su oro. */
const SETTLEMENT: Point = [74, 82];

// --- Terreno ----------------------------------------------------------------------

// Los riscos del norte y del este: la colonia se apoya en ellos (por detrás no se entra).
s.rect([COLONY[0] - 8, 0, W - 1, COLONY[1] - 1], 'r');
s.rect([COLONY[2] + 1, 0, W - 1, COLONY[3] + 8], 'r');
s.ellipse(COLONY[0] - 6, 4, 10, 6, 'r');
s.ellipse(W - 2, COLONY[3] + 10, 6, 8, 'r');

// El monte del norte (al que huyen al final), a la izquierda de la colonia.
s.ellipse(70, 0, 22, 12, 'r');

// Dentro de la colonia, tierra apisonada.
s.rect([COLONY[0] + 1, COLONY[1] + 1, COLONY[2] - 1, COLONY[3] - 1], 't');

// El oasis del campamento: hierba con árboles de verdad.
s.ellipse(OASIS.at[0], OASIS.at[1], OASIS.r[0], OASIS.r[1], 'h', 'a');
s.ellipse(32, 134, 13, 10, 't', 'a');

// Rocas sueltas por el desierto: [centro x, centro y, radio x, radio y].
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [50, 100, 5, 3],
  [40, 62, 4, 6],
  [90, 112, 6, 4],
  [70, 140, 5, 3],
  [118, 96, 5, 7],
  [140, 120, 6, 5],
  [64, 46, 6, 4],
  [24, 36, 5, 5],
  [86, 70, 3, 3],
  [104, 78, 3, 4],
  [10, 80, 4, 6],
  [140, 150, 5, 4],
];
for (const [x, y, rx, ry] of ROCKS) s.ellipse(x, y, rx, ry, 'r', 'a');

// Dos manchas de ceniza con cristales, como en el resto del Yacimiento.
const ASH: readonly (readonly [number, number, number, number])[] = [
  [56, 26, 10, 6],
  [126, 136, 10, 7],
];
for (const [x, y, rx, ry] of ASH) s.ellipse(x, y, rx, ry, 'c', 'a');

// --- La colonia: la muralla (guarnición) y la base sevix --------------------------------

s.wall(3, COLONY, [...WEST_GATE, ...SOUTH_GATE]);

s.building(2, 'centro-urbano', ...HEART);
s.building(2, 'centro-urbano', ...EAST_TOWN);
s.building(2, 'cuartel', 106, 40);
s.building(2, 'cuartel', 126, 32);
for (const [x, y] of [
  [112, 14],
  [124, 14],
  [104, 22],
  [130, 22],
  [110, 30],
  [142, 34],
  [130, 50],
  [144, 50],
] as const) {
  s.building(2, 'casa', x, y);
}
s.building(2, 'almacen', 104, 14);
s.building(2, 'almacen', 140, 26);
s.building(2, 'granero', 116, 46);
for (const [x, y] of [
  [110, 48],
  [113, 52],
  [120, 50],
  [123, 54],
] as const) {
  s.building(2, 'granja', x, y);
}
s.building(2, 'teletransportador', ...BIG_GATE);
s.node('mina-oro', 101, 11, { amount: 3000 });
s.node('mina-oro', 146, 12, { amount: 3000 });
s.node('mina-oro', 146, 44, { amount: 3000 });
for (const [x, y] of [
  [134, 54],
  [135, 55],
  [136, 54],
  [137, 55],
  [138, 54],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.forest(104, 52, 4, 4, 0.6, { kind: 'arbol-seco', on: 't' });
s.forest(132, 14, 3, 2, 0.6, { kind: 'arbol-seco', on: 't' });

// Los aldeanos de la colonia y TheHitano, que la manda.
squad(2, 'aldeano', 116.5, 26.5, 4);
squad(2, 'aldeano', 103.5, 17.5, 2);
squad(2, 'aldeano', 134.5, 46.5, 3);
squad(2, 'aldeano', 112.5, 50.5, 3);
const HITANO: Point = [121.5, 27.5];
squad(2, 'thehitano', HITANO[0], HITANO[1], 1);

// Dos torres de la guarnición en cada puerta, por dentro y a los lados (antes que su guardia).
s.building(3, 'torre', WEST_GATE[0]![0] + 2, WEST_GATE[0]![1] - 5);
s.building(3, 'torre', WEST_GATE[0]![0] + 2, WEST_GATE[0]![1] + 5);
s.building(3, 'torre', SOUTH_GATE[0]![0] - 6, SOUTH_GATE[0]![1] - 3);
s.building(3, 'torre', SOUTH_GATE[0]![0] + 3, SOUTH_GATE[0]![1] - 3);
// La guarnición: mucha gente en las dos puertas y un corro alrededor del corazón.
const guardGate = ([gx, gy]: Point, [dx, dy]: Point) => {
  // (dx, dy) apunta hacia dentro de la colonia.
  const across: Point = [dy, dx];
  const at = (k: number, depth: number): Point => [
    gx + 0.5 + across[0] * k + dx * depth,
    gy + 0.5 + across[1] * k + dy * depth,
  ];
  for (const [kind, k, depth] of [
    ['ocno', -0.5, 2],
    ['ocno', 1.5, 2],
    ['sixseven', -1.5, 3],
    ['sixseven', 0, 3],
    ['sixseven', 1.5, 3],
    ['sixseven', 3, 3],
    ['punta-asteroidal', -0.5, 4],
    ['punta-asteroidal', 1.5, 4],
    ['orbital', -1, 5],
    ['orbital', 2, 5],
  ] as const) {
    squad(3, kind, ...at(k, depth), 1);
  }
};
guardGate(WEST_GATE[0]!, [1, 0]);
guardGate(SOUTH_GATE[0]!, [0, -1]);
for (const [kind, x, y] of [
  ['ocno', 116.5, 26.5 + 2],
  ['ocno', 124.5, 21.5],
  ['sixseven', 117.5, 20.5],
  ['sixseven', 122.5, 20.5],
  ['orbital', 115.5, 23.5],
  ['orbital', 125.5, 25.5],
] as const) {
  squad(3, kind, x, y, 1);
}

// --- El campamento: edificios, recursos y tropas ------------------------------------------

s.building(1, 'centro-urbano', ...TOWN);
s.building(1, 'casa', 18, 128);
s.building(1, 'casa', 18, 136);
s.building(1, 'casa', 30, 128);
s.building(1, 'cuartel', 30, 136);
s.building(1, 'almacen', 12, 124);
s.node('mina-oro', 36, 124, { amount: 2500 });
s.node('mina-oro', 14, 144, { amount: 2500 });
for (const [x, y] of [
  [36, 142],
  [37, 143],
  [38, 142],
  [39, 143],
  [37, 141],
  [40, 142],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.forest(OASIS.at[0], OASIS.at[1] - 1, 7, 4, 0.7, { on: 'h', keep: [[10, 119, 16, 123]] });
s.forest(6, 150, 5, 5, 0.6, { on: 'a', kind: 'arbol-seco' });
s.forest(44, 150, 5, 4, 0.55, { on: 'a', kind: 'arbol-seco' });

const GOMINOLO: Point = [28.5, 131.5];
const TROFOLLO: Point = [29.5, 132.5];
s.unit(1, 'gominolo', ...GOMINOLO);
s.unit(1, 'trofollo', ...TROFOLLO);
squad(1, 'aldeano', 20.5, 131.5, 3, [0, 1]);
squad(1, 'aldeano', 27.5, 136.5, 4);
squad(1, 'aldeano', 14.5, 128.5, 3, [0, 1]);
squad(1, 'soldado', 32.5, 131.5, 6);
squad(1, 'lancero', 32.5, 132.5, 4);
squad(1, 'arquero', 32.5, 130.5, 6);
squad(1, 'jinete', 38.5, 132.5, 3, [0, 1]);

// --- Lo de en medio: el asentamiento libre, oro, madera y comida ------------------------

s.node('asentamiento', ...SETTLEMENT);
s.node('mina-oro', SETTLEMENT[0] + 5, SETTLEMENT[1] - 1, { amount: 3000 });
s.node('mina-oro', SETTLEMENT[0] - 4, SETTLEMENT[1] + 4, { amount: 3000 });
s.forest(SETTLEMENT[0] + 2, SETTLEMENT[1] + 8, 4, 3, 0.55, { on: 'a', kind: 'arbol-seco' });
for (const [x, y] of [
  [SETTLEMENT[0] + 6, SETTLEMENT[1] + 4],
  [SETTLEMENT[0] + 7, SETTLEMENT[1] + 5],
  [SETTLEMENT[0] + 8, SETTLEMENT[1] + 4],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.node('mina-oro', 60, 120, { amount: 2500 });
s.node('mina-oro', 22, 90, { amount: 2500 });
s.node('mina-oro', 104, 120, { amount: 2500 });
s.forest(62, 128, 5, 3, 0.5, { on: 'a', kind: 'arbol-seco' });
s.forest(24, 98, 4, 4, 0.5, { on: 'a', kind: 'arbol-seco' });
s.forest(96, 90, 4, 3, 0.5, { on: 'a', kind: 'arbol-seco' });
s.forest(80, 60, 4, 3, 0.5, { on: 'a', kind: 'arbol-seco' });

// Los cristales: en las manchas de ceniza y sueltos por el desierto.
for (const [cx, cy, rx, ry] of ASH) {
  for (let k = 0; k < 24; k++) {
    const x = Math.round(cx + (random() - 0.5) * 2 * rx);
    const y = Math.round(cy + (random() - 0.5) * 2 * ry);
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 0.9) continue;
    s.node('cristales', x, y, { strict: false });
  }
}
for (let k = 0; k < 70; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'a') continue;
  if (x <= CAMP[2] + 4 && y >= CAMP[1] - 4) continue;
  if (x >= COLONY[0] - 6 && y <= COLONY[3] + 6) continue;
  if (Math.hypot(x - SETTLEMENT[0], y - SETTLEMENT[1]) < 10) continue;
  s.node('cristales', x, y, { strict: false });
}

// --- Alturas: la colonia, en alto ----------------------------------------------------------

const heights = s.heights((x, y) => {
  // La colonia sube poco a poco hacia los riscos.
  const dx = Math.max(0, COLONY[0] - 6 - x);
  const dy = Math.max(0, y - COLONY[3] - 6);
  const fromColony = Math.max(dx, dy);
  const t = s.inside(x, y) ? s.at(x, y) : s.at(Math.min(x, W - 1), Math.min(y, H - 1));
  if (fromColony === 0 && x >= COLONY[0] - 6 && y <= COLONY[3] + 6) return t === 'r' ? 3 : 2;
  if (fromColony < 6) return 1;
  if (t === 'r') return 2;
  return 0 + (Math.sin(x / 13) + Math.sin(y / 17) > 1.4 ? 1 : 0);
});

// --- Misión ---------------------------------------------------------------------------

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});
const around = ([x, y]: Point, rx: number, ry = rx): Rect => [
  Math.round(x - rx),
  Math.round(y - ry),
  Math.round(x + rx) - 1,
  Math.round(y + ry) - 1,
];

const regions = [
  region('campamento', 'El campamento de Gonzard', CAMP),
  region('colonia', 'La colonia sevix', [
    COLONY[0] + 1,
    COLONY[1] + 1,
    COLONY[2] - 1,
    COLONY[3] - 1,
  ]),
  region('corazon', 'El corazón de la colonia', around([HEART[0] + 1.5, HEART[1] + 1.5], 9, 8)),
  region(
    'barrio-este',
    'El barrio del este',
    around([EAST_TOWN[0] + 1.5, EAST_TOWN[1] + 1.5], 9, 8),
  ),
  region('puerta-oeste', 'La puerta del oeste', around([98.5, 34], 6)),
  region('puerta-sur', 'La puerta del sur', around([119, 58.5], 6)),
  region(
    'asentamiento',
    'El asentamiento libre',
    around([SETTLEMENT[0] + 1.5, SETTLEMENT[1] + 1.5], 8),
  ),
];

const objectives = [
  {
    id: 'colonia',
    text: 'Destruye todos los centros urbanos de la colonia sevix',
    type: 'destroy',
    player: 2,
    kind: 'centro-urbano',
  },
  {
    id: 'hitano',
    text: 'Derrota a TheHitano, que manda la colonia',
    type: 'destroy',
    player: 2,
    kind: 'thehitano',
    optional: true,
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'hitano', name: 'TheHitano', portrait: { unit: 'thehitano', team: SEVIX_TEAM } },
  { id: 'sevix', name: 'Sixseven', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'objetivos',
    'El plan',
    [
      'gominolo',
      'Una colonia entera. Con lo que traemos no basta: hay que levantar el campamento.',
    ],
    [
      'trofollo',
      'Oro y madera hay de sobra, en el oasis y en medio del desierto. Y allí hay un asentamiento libre.',
    ],
    [
      'gominolo',
      'Sus cimientos se levantan solos. Si no les quemamos los centros urbanos, volverán a crecer.',
    ],
    ['trofollo', 'La muralla tiene dos puertas, al oeste y al sur. Las dos, con mucha guardia.'],
    [
      'gominolo',
      'Y con dos torres cada una. Mientras aguante una puerta, le mandan más guardia: hay que ir con todo.',
    ],
  ),
  dialog('ataque', 'Atacan el campamento', [
    'trofollo',
    '¡Sevix en el campamento! ¡Todos a defenderlo!',
  ]),
  dialog(
    'muralla',
    'La muralla',
    ['gominolo', 'Ahí está la puerta. Romped la puerta y entramos todos a la vez.'],
    ['trofollo', 'Que no se queden atrás los heridos: con sus escudos, a por el mismo.'],
  ),
  dialog(
    'dentro',
    'Dentro de la colonia',
    ['hitano', '¿Unos críos de Gonzard en mi colonia? ¡Echadlos!'],
    ['gominolo', 'Ese es el que manda. Si cae, se les acaba la cabeza.'],
  ),
  dialog(
    'queda-uno',
    'Queda un centro urbano',
    ['trofollo', '¡Uno menos! Solo les queda un centro urbano.'],
    ['sevix', '¡Recuperad el centro! ¡Todos al centro!'],
    ['gominolo', 'Vienen a recuperarlo. Aguantad y luego, a por el otro.'],
  ),
  dialog(
    'hitano',
    'TheHitano cae',
    ['hitano', 'La flota… vendrá… algún día…'],
    ['trofollo', 'Sin TheHitano, ya no hay quien los mande.'],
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

const HEART_CENTRE: Point = [HEART[0] + 1.5, HEART[1] + 1.5];
const MONTE: Point = [70, 10];
const cinematics = [
  {
    id: 'colonia',
    name: 'La colonia desde lejos',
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
      camera(0, 0, [GOMINOLO[0] + 0.5, GOMINOLO[1]], 2),
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      line(
        0.8,
        5,
        'narrador',
        'Siguiendo al sixseven que huyó, Gominolo y Trofollo cruzan el Yacimiento hasta su esquina más lejana.',
      ),
      line(6, 3.4, 'trofollo', 'Allí, al otro lado del desierto. ¿Lo ves?'),
      camera(9.6, 7, [112, 48], 0.5),
      line(
        10,
        5.8,
        'narrador',
        'Al pie de los riscos del noreste, detrás de una muralla, se levanta la colonia de los Sevix.',
      ),
      camera(16.8, 3.4, HEART_CENTRE, 1),
      line(17.2, 4, 'gominolo', 'Casas, cuarteles, granjas… No es un campamento. Viven aquí.'),
      camera(21.4, 3, [BIG_GATE[0] + 1.5, BIG_GATE[1] + 1.5], 2),
      line(
        21.8,
        4.4,
        'trofollo',
        'Y esa es su puerta. Ya no se abre: su flota se quedó al otro lado.',
      ),
      camera(26.4, 4, [GOMINOLO[0] + 0.5, GOMINOLO[1]], 2),
      line(
        30.6,
        4.6,
        'gominolo',
        'Entonces los que hay son todos los que habrá. Levantemos el campamento.',
      ),
      { type: 'fade', at: 35.4, duration: 1.2, to: 1 },
    ],
  },
  {
    id: 'huida',
    name: 'Hacia el observatorio',
    actors: [
      {
        id: 'gominolo',
        kind: 'gominolo',
        team: 'azul',
        x: HEART_CENTRE[0] - 1.5,
        y: HEART_CENTRE[1] + 3,
      },
      {
        id: 'trofollo',
        kind: 'trofollo',
        team: 'azul',
        x: HEART_CENTRE[0] + 0.5,
        y: HEART_CENTRE[1] + 3.5,
      },
      {
        id: 'sevix',
        kind: 'sixseven',
        team: SEVIX_TEAM,
        x: HEART_CENTRE[0] - 6,
        y: HEART_CENTRE[1] - 2,
      },
      {
        id: 'sevix2',
        kind: 'orbital',
        team: SEVIX_TEAM,
        x: HEART_CENTRE[0] - 7,
        y: HEART_CENTRE[1],
      },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      camera(0, 0, [HEART_CENTRE[0] - 2, HEART_CENTRE[1] + 1], 2),
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      { type: 'show', at: 0, actor: 'sevix' },
      { type: 'show', at: 0, actor: 'sevix2' },
      { type: 'explosion', at: 0.6, x: HEART_CENTRE[0], y: HEART_CENTRE[1], size: 2 },
      line(
        1.2,
        4.6,
        'narrador',
        'La colonia sevix cae. Los pocos que quedan escapan por la muralla hacia el monte del norte.',
      ),
      { type: 'move', at: 1.4, duration: 6, actor: 'sevix', x: COLONY[0] - 2, y: 18 },
      { type: 'move', at: 1.8, duration: 6, actor: 'sevix2', x: COLONY[0] - 3, y: 20 },
      camera(6, 5, [86, 16], 1),
      line(6.4, 3.6, 'trofollo', 'Mira: suben al monte. ¿Qué hay allí arriba?'),
      { type: 'hide', at: 8, actor: 'sevix' },
      { type: 'hide', at: 8.2, actor: 'sevix2' },
      camera(11, 3, MONTE, 1),
      line(
        10.4,
        5,
        'gominolo',
        'El viejo observatorio. Padre decía que desde su cima se ve toda la península.',
      ),
      line(15.8, 3.6, 'trofollo', 'Pues si suben ellos, subimos nosotros.'),
      line(
        19.8,
        4.8,
        'gominolo',
        'Y desde allí arriba, una señal para padre. Que sepa adónde van los que quedan.',
      ),
      { type: 'fade', at: 25, duration: 1.5, to: 1 },
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (player: number, troops: readonly (readonly [string, number])[], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const charge = (player: number, from: string, to: string) => ({
  type: 'order',
  player,
  kind: null,
  from,
  to,
  attack: true,
});
const townsIn = (where: string, op: string, value: number) => ({
  type: 'count',
  player: 2,
  kind: 'centro-urbano',
  region: where,
  op,
  value,
});

/** Los que salen del centro urbano que queda a recuperar el que cayó. */
const COUNTER = [
  ['ocno', 2],
  ['sixseven', 4],
  ['punta-asteroidal', 2],
  ['orbital', 2],
] as const;

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'colonia' }],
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
  ...['puerta-oeste', 'puerta-sur'].map((gate) => ({
    id: `muralla-${gate}`,
    name: `Llegan a ${gate === 'puerta-oeste' ? 'la puerta del oeste' : 'la puerta del sur'}`,
    event: { type: 'enterRegion', region: gate, player: 1, kind: null },
    conditions: [{ type: 'variable', name: 'muralla', op: '=', value: 0 }],
    actions: [
      { type: 'setVariable', name: 'muralla', op: 'set', value: 1 },
      { type: 'dialog', dialog: 'muralla' },
    ],
  })),
  {
    id: 'dentro',
    name: 'Dentro de la colonia',
    event: { type: 'enterRegion', region: 'colonia', player: 1, kind: null },
    conditions: [{ type: 'count', player: 2, kind: 'thehitano', region: null, op: '>=', value: 1 }],
    actions: [{ type: 'dialog', dialog: 'dentro' }],
  },
  // Al caer uno de los dos centros urbanos, del otro salen a recuperarlo.
  ...(
    [
      ['corazon', 'barrio-este'],
      ['barrio-este', 'corazon'],
    ] as const
  ).map(([fallen, other]) => ({
    id: `cae-${fallen}`,
    name: `Cae ${fallen === 'corazon' ? 'el corazón de la colonia' : 'el barrio del este'}`,
    event: at(1, true),
    conditions: [
      townsIn(fallen, '=', 0),
      townsIn(other, '>=', 1),
      { type: 'variable', name: 'caido', op: '=', value: 0 },
    ],
    actions: [
      { type: 'setVariable', name: 'caido', op: 'set', value: 1 },
      ...spawn(2, COUNTER, other),
      charge(2, other, fallen),
      { type: 'dialog', dialog: 'queda-uno' },
    ],
  })),
  // Mientras aguante su puerta, la guarnición repone cada minuto la guardia de cada una,
  // de dos en dos, hasta 10 (las torres no cuentan: son edificios).
  ...(['puerta-oeste', 'puerta-sur'] as const).map((gate) => ({
    id: `repone-${gate}`,
    name: `La guarnición repone la guardia de ${gate === 'puerta-oeste' ? 'la puerta del oeste' : 'la puerta del sur'}`,
    once: false,
    event: at(60, true),
    conditions: [
      { type: 'count', player: 3, kind: 'puerta', region: gate, op: '>=', value: 1 },
      { type: 'count', player: 3, kind: null, region: gate, op: '<', value: GATE_GUARD },
    ],
    actions: [...spawn(3, [['sixseven', 2]], gate)],
  })),
  {
    id: 'hitano',
    name: 'TheHitano cae',
    event: { type: 'unitDies', player: 2, kind: 'thehitano' },
    actions: [{ type: 'dialog', dialog: 'hitano' }],
  },
  {
    id: 'huida',
    name: 'Hacia el observatorio',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'huida' }],
  },
];

// Su establo y su campo de tiro junto al cuartel (la IA entrena en ellos jinetes y tropa
// a distancia). Al final, cuando ya está todo colocado, para que no choquen con nada.
s.buildingNear(2, 'establo', 126, 32);
s.buildingNear(2, 'campo-de-tiro', 126, 32);
s.buildingNear(2, 'herreria', 126, 32);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro junto al cuartel.
// Al final, cuando ya está todo colocado, para que no choquen con nada.
s.buildingNear(1, 'establo', 30, 136);
s.buildingNear(1, 'campo-de-tiro', 30, 136);
s.buildingNear(1, 'herreria', 30, 136);

writeMap(
  'src/data/campaigns/durotan/la-colonia.json',
  s.map({
    name: 'La colonia',
    description:
      'Acto 2, misión 19. La colonia de los Sevix, detrás de su muralla en el noreste del Yacimiento. Gominolo y Trofollo levantan su campamento en la otra punta del desierto y tienen que destruir todos sus centros urbanos.',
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
        name: 'La colonia sevix',
        team: SEVIX_TEAM,
        race: 'sevix',
        side: 2,
        resources: { comida: 250, madera: 250, oro: 200 },
        ai: 'normal',
        age: 'etapa-serrana',
      },
      {
        id: 3,
        name: 'La guarnición',
        team: SEVIX_TEAM,
        race: 'sevix',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'etapa-serrana',
      },
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'gominolo' },
      { type: 'lose', kind: 'trofollo' },
    ],
    variables: { muralla: 0, caido: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
