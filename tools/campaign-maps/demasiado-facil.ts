/**
 * M26 «Demasiado fácil» (acto 3, misión 26): el Carterista ha vuelto y ayuda a Gominolo y
 * Trofollo a tomar el depósito de los Sevix. Es fácil a propósito, y ellos lo notan.
 *
 * Uso: node tools/campaign-maps/demasiado-facil.ts && npm test
 *
 * El depósito está al oeste, con dos murallas y una fortaleza; delante, tres puestos. Por
 * qué es tan fácil (y por qué no cuadra):
 * - En los puestos, cuando cae la mitad de la guardia, la otra mitad se va. Los que se van
 *   pasan al jugador 5, del bando de Gonzard, para que nadie los persiga.
 * - El contraataque (jugador 6) también se va en cuanto cae la mitad.
 * - El Carterista pide un minuto a solas delante de la puerta, y se abre, con su muralla. La
 *   segunda, en cuanto se acerca. Sin él, el depósito se defiende como siempre.
 * - Una columna de Querberos llega, lo huele y se da la vuelta. Es del jugador 3, del bando
 *   de Gonzard, porque no llega a atacar.
 * - Lo único que defienden de verdad son las pistas.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 132;
const H = 92;
const s = new Sketch(W, H, 'h', 26);
const random = seeded(2626);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

const ROAD = 46;
const START: Point = [120, ROAD];
/** Los tres puestos que guardan el camino. */
const POSTS = {
  loma: [103, 25],
  cruce: [94, 47],
  hornos: [105, 71],
} as const satisfies Record<string, Point>;
/** El depósito: la muralla de fuera, la de dentro (su columna) y las puertas. */
const DEPOT: Rect = [22, 22, 66, 70];
const INNER = 43;
const GATE = [ROAD - 1, ROAD, ROAD + 1] as const;
const FORT: Point = [29, 44];
/** Las pistas: la jaula de los Querberos, la garita del sur y el almacén vacío. */
const CAGE: Point = [87, 13];
const HUT: Point = [76, 80];
const STORE: Point = [53, 63];

// --- Terreno --------------------------------------------------------------------

s.paint((x, y) => {
  const edge = Math.min(y, H - 1 - y) - (1.5 + 1.2 * Math.sin(x / 5) + Math.sin(x / 2.1));
  return edge < 0 ? 'r' : null;
});
// El camino, y los que van a los puestos y a las pistas.
const ROADS: readonly (readonly Point[])[] = [
  [
    [W, ROAD],
    [0, ROAD],
  ],
  [
    [112, ROAD],
    [106, 36],
    [POSTS.loma[0] + 1, POSTS.loma[1] + 4],
  ],
  [
    [112, ROAD],
    [110, 60],
    [POSTS.hornos[0] + 2, POSTS.hornos[1] + 3],
  ],
  [
    [POSTS.loma[0], POSTS.loma[1] + 4],
    [96, 19],
    [CAGE[0], CAGE[1] + 2],
  ],
  [
    [POSTS.hornos[0], POSTS.hornos[1] + 3],
    [90, 79],
    [HUT[0], HUT[1]],
  ],
];
for (const path of ROADS) s.band(path, [[1.2, 't', 'h']]);
for (const [x, y] of Object.values(POSTS)) s.ellipse(x + 1, y + 1, 8, 6, 't', 'h');
s.rect([DEPOT[0], DEPOT[1], DEPOT[2], DEPOT[3]], 't', 'h');
s.ellipse(CAGE[0], CAGE[1], 6, 4, 'c', 'ht');
s.ellipse(HUT[0], HUT[1], 5, 3, 't', 'h');
// Peñas sueltas, para que no sea un prado.
for (const [x, y, rx, ry] of [
  [84, 33, 4, 3],
  [86, 62, 5, 3],
  [118, 24, 4, 3],
  [120, 70, 4, 4],
  [70, 30, 2, 4],
  [72, 64, 2, 3],
  [12, 28, 4, 5],
  [11, 66, 4, 4],
] as const) {
  s.ellipse(x, y, rx, ry, 'r', 'h');
}

// --- Gonzard ---------------------------------------------------------------------

const GOMINOLO: Point = [START[0] - 1.5, START[1] - 1.5];
const TROFOLLO: Point = [START[0] - 1.5, START[1] + 1.5];
const CARTERISTA: Point = [START[0] - 4.5, START[1] + 0.5];
s.unit(1, 'gominolo', ...GOMINOLO);
s.unit(1, 'trofollo', ...TROFOLLO);
s.unit(1, 'carterista', ...CARTERISTA);
squad(1, 'soldado', START[0] + 1.5, START[1] - 3.5, 8, [0, 1]);
squad(1, 'lancero', START[0] + 2.5, START[1] - 1.5, 4, [0, 1]);
squad(1, 'arquero', START[0] + 3.5, START[1] - 3.5, 8, [0, 1]);
squad(1, 'jinete', START[0] - 0.5, START[1] + 5.5, 3, [1, 0]);
squad(1, 'sanitas', START[0] + 5.5, START[1] - 0.5, 2, [0, 1]);

// --- Los puestos --------------------------------------------------------------------

for (const [x, y] of Object.values(POSTS)) {
  s.building(2, 'torre', x - 4, y);
  s.building(2, 'cuartel', x + 1, y - 3);
  s.building(2, 'casa', x - 1, y + 4);
  squad(2, 'sixseven', x + 0.5, y + 1.5, 7);
  squad(2, 'punta-asteroidal', x + 5.5, y - 0.5, 2, [0, 1]);
  squad(2, 'orbital', x - 1.5, y + 0.5, 3, [0, 1]);
}

// --- El depósito ----------------------------------------------------------------------

s.wall(2, DEPOT, [
  ...GATE.map((y): Point => [DEPOT[2], y]),
  ...GATE.map((y): Point => [DEPOT[0], y]),
]);
for (let y = DEPOT[1] + 1; y < DEPOT[3]; y++) {
  s.building(2, GATE.some((g) => g === y) ? 'puerta' : 'muralla', INNER, y);
}
// El patio de fuera: almacenes y más almacenes.
for (const y of [ROAD - 6, ROAD + 5]) s.building(2, 'torre', DEPOT[2] - 4, y);
for (const [x, y] of [
  [48, 26],
  [53, 26],
  [58, 26],
  [48, 31],
  [58, 31],
  [48, 66],
  [58, 66],
  [48, 60],
] as const) {
  s.building(2, 'almacen', x, y);
}
s.building(2, 'almacen', ...STORE);
s.building(2, 'granero', 60, 58);
s.building(2, 'cuartel', 52, 36);
s.building(2, 'cuartel', 52, 53);
squad(2, 'sixseven', 58.5, ROAD - 2.5, 8, [0, 1]);
squad(2, 'orbital', 56.5, ROAD - 1.5, 5, [0, 1]);
squad(2, 'punta-asteroidal', STORE[0] + 3.5, STORE[1] - 1.5, 4);
squad(2, 'orbital', STORE[0] + 0.5, STORE[1] - 1.5, 3);
// El patio de dentro, con la fortaleza.
s.building(2, 'fortaleza', ...FORT);
for (const y of [ROAD - 7, ROAD + 6]) s.building(2, 'torre', INNER - 5, y);
for (const [x, y] of [
  [26, 27],
  [31, 27],
  [36, 27],
  [26, 64],
  [31, 64],
  [36, 64],
] as const) {
  s.building(2, 'casa', x, y);
}
squad(2, 'sixseven', INNER - 5.5, ROAD - 2.5, 8, [0, 1]);
squad(2, 'orbital', INNER - 7.5, ROAD - 2.5, 6, [0, 1]);
squad(2, 'antropomorfo', INNER - 8.5, ROAD - 4.5, 2, [0, 9]);

// --- Las pistas: aquí sí se defienden ----------------------------------------------------

s.building(4, 'casa', CAGE[0] - 5, CAGE[1] - 2);
squad(4, 'acolito-despertado', CAGE[0] - 1.5, CAGE[1] + 1.5, 5);
squad(4, 'sangriento', CAGE[0] - 1.5, CAGE[1] + 2.5, 3);
squad(4, 'blodpum', CAGE[0] - 0.5, CAGE[1] - 0.5, 3);
s.building(2, 'torre', HUT[0] - 5, HUT[1] - 2);
s.building(2, 'casa', HUT[0] + 1, HUT[1] - 4);
squad(2, 'sixseven', HUT[0] - 1.5, HUT[1] + 0.5, 5);
squad(2, 'orbital', HUT[0] - 0.5, HUT[1] + 1.5, 4);

// --- Bosques ----------------------------------------------------------------------

s.forest(114, 12, 7, 4, 0.65);
s.forest(122, 34, 4, 4, 0.6);
s.forest(94, 34, 4, 3, 0.5);
s.forest(118, 82, 7, 4, 0.65);
s.forest(92, 60, 3, 3, 0.55);
s.forest(76, 38, 3, 4, 0.5);
s.forest(76, 56, 3, 4, 0.5);
s.forest(60, 12, 8, 4, 0.6);
s.forest(36, 12, 8, 4, 0.6);
s.forest(56, 80, 7, 4, 0.6);
s.forest(32, 80, 8, 4, 0.6);
s.forest(10, 12, 6, 5, 0.6);
s.forest(10, 82, 6, 4, 0.6);
for (let k = 0; k < 50; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'h' || Math.hypot(x - START[0], y - START[1]) < 9) continue;
  s.node('arbol', x, y, { strict: false });
}

const heights = s.heights((x, y) => {
  const i = Math.min(x, W - 1);
  const j = Math.min(y, H - 1);
  if (s.at(i, j) === 'r') return 4;
  const hill = Math.hypot((x - POSTS.loma[0] - 1) / 1.4, y - POSTS.loma[1] - 1);
  return hill < 7 ? 3 : hill < 9 ? 2 : 1;
});

// --- Misión -----------------------------------------------------------------------

/** Cuántos quedan en un puesto cuando los demás salen corriendo. */
const BREAK = 7;
/** Cuántos quedan del contraataque cuando se vuelven a su casa. */
const BREAK_ATTACK = 9;
/** El rato que pide el Carterista en la puerta, en segundos. */
const WHISTLE = 60;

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

const post = ([x, y]: Point): Rect => around([x + 1, y + 1], 9, 7);
const regions = [
  region('loma', 'El puesto de la loma', post(POSTS.loma)),
  region('cruce', 'El puesto del cruce', post(POSTS.cruce)),
  region('hornos', 'El puesto de los hornos', post(POSTS.hornos)),
  region('jaula', 'La jaula de los Querberos', around(CAGE, 7, 5)),
  region('garita', 'La garita del sur', around(HUT, 6, 5)),
  region('almacen', 'El almacén vacío', around([STORE[0] + 2, STORE[1]], 6, 5)),
  region('ante-puerta', 'Delante del depósito', [68, 41, 76, 51]),
  region('puerta', 'La guardia de la puerta', [50, 38, 66, 54]),
  region('dentro', 'Dentro del depósito', [51, 40, 63, 52]),
  region('fuera', 'El primer patio, con su muralla', [
    INNER + 1,
    DEPOT[1],
    DEPOT[2] + 1,
    DEPOT[3] + 1,
  ]),
  region('ante-patio', 'Delante de la segunda puerta', [44, 41, 51, 51]),
  region('patio', 'El patio de la fortaleza, con su muralla', [
    DEPOT[0],
    DEPOT[1],
    INNER + 1,
    DEPOT[3] + 1,
  ]),
  region('fortaleza', 'Junto a la fortaleza', around([FORT[0] + 2, FORT[1] + 2], 6, 6)),
  region('oeste', 'El camino de la ciudad', [2, 41, 9, 51]),
  region('cruce-ancho', 'El camino, pasado el cruce', [80, 38, 98, 56]),
  region('norte', 'El camino del norte', [68, 13, 74, 19]),
  region('campo', 'El campo del depósito', [76, 40, 82, 47]),
];

const goal = (
  id: string,
  text: string,
  name: string,
  value: number,
  extra: Record<string, unknown> = {},
) => ({ id, text, type: 'variable', name, op: '>=', value, ...extra });
const objectives = [
  goal('puestos', 'Toma los tres puestos que guardan el camino', 'puestos', 3),
  goal('puerta', 'Entra en el depósito: deja al Carterista un minuto ante la puerta', 'puerta', 1, {
    hidden: true,
  }),
  goal('fortaleza', 'Toma la fortaleza del depósito', 'fortaleza', 1, { hidden: true }),
  goal('pistas', 'Averigua por qué es tan fácil: encuentra las tres pistas', 'pistas', 3, {
    optional: true,
    hidden: true,
  }),
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  { id: 'sevix', name: 'Sevix', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
  { id: 'capitan', name: 'Capitán sevix', portrait: { unit: 'antropomorfo', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'inicio',
    'Antes de comer',
    ['gominolo', '¿Y tu escolta?'],
    ['carterista', 'Se cansaron.'],
    ['trofollo', '¿Todos?'],
    ['carterista', 'Todos. Venga, primero los puestos: la loma, el cruce y los hornos.'],
  ),
  dialog(
    'puesto-1',
    'El primer puesto',
    ['sevix', '¡Qué fuertes son! ¡Vámonos!'],
    ['trofollo', 'Pero si hemos dado dos golpes.'],
    [
      'gominolo',
      'Esto no cuadra. Id con los ojos abiertos: al norte de la loma hay una jaula, y al sur del camino, una garita. Quiero ver qué hay.',
    ],
    ['carterista', 'Ahí no hay nada que ver.'],
  ),
  dialog(
    'puesto-2',
    'El segundo puesto',
    ['sevix', '¡Retirada! …¿Lo he dicho bien?'],
    ['gominolo', '¿A quién le está preguntando?'],
  ),
  dialog(
    'puesto-3',
    'El tercer puesto',
    ['sevix', '¡Nos rendimos! No, espera. ¡Nos vamos!'],
    ['trofollo', 'Este ni ha sacado la espada.'],
    ['carterista', 'Pues al depósito. Dejadme ir delante, que tengo buena mano con las puertas.'],
  ),
  dialog(
    'contraataque',
    'Contraataque',
    ['capitan', '¡Contraataque! ¡Con todo lo que tenemos!'],
    ['trofollo', '¡Por fin! ¡Ahora sí!'],
  ),
  dialog(
    'atras',
    'Ya está bien',
    ['capitan', '¡Bueno, ya está bien! ¡Atrás todos!'],
    ['trofollo', '¿Cómo que ya está bien?'],
    ['gominolo', 'Llegan, pegan dos gritos y se van.'],
  ),
  dialog(
    'minuto',
    'Un minuto a solas',
    ['carterista', 'Dadme un minuto aquí. Yo solo. Y no miréis.'],
    ['trofollo', 'Las torres no nos disparan.'],
    ['gominolo', 'Ya. Por eso estoy mirando.'],
  ),
  dialog(
    'querberos',
    'Querberos por el norte',
    ['trofollo', '¡Querberos! ¡Por el norte! ¡Y vienen derechos!'],
    ['carterista', 'Tranquilos. Quietos ahí.'],
  ),
  dialog(
    'huelen',
    'Se van',
    ['gominolo', 'Nos han olido. Y se van.'],
    ['trofollo', '¡Si los Querberos no se van nunca!'],
    ['carterista', 'Me habré echado mucha colonia.'],
  ),
  dialog(
    'antes',
    'Todavía no',
    ['carterista', 'Por aquí todavía no. Primero, los tres puestos.'],
    ['trofollo', '¿Y si no?'],
    ['carterista', 'Si no, no están avisados. Los del depósito, digo. De que somos muchos.'],
  ),
  dialog(
    'puerta',
    'La puerta',
    ['sevix', '¡Abrid! Digo… ¡cerrad! ¡Ay, que se ha abierto!'],
    ['trofollo', '¿Cómo lo has hecho?'],
    ['carterista', 'Práctica.'],
  ),
  dialog(
    'patio',
    'La segunda puerta',
    ['capitan', '¡Oh, no! ¡La fortaleza no! ¡Con la de cosas importantísimas que hay dentro!'],
    ['trofollo', 'Qué mal actúa.'],
    ['gominolo', 'Chist. Entrad, antes de que se arrepientan.'],
  ),
  dialog(
    'pista-1',
    'La jaula',
    [
      'gominolo',
      'Una silla con correas. Un brasero todavía caliente. Y esto… Carterista, ¿no es tu pañuelo?',
    ],
    ['carterista', 'Lo perdí por el camino. Con lo que corrí.'],
    ['trofollo', 'Pues lo llevas puesto.'],
    ['carterista', 'Tengo dos.'],
  ),
  dialog(
    'pista-2',
    'La garita',
    ['trofollo', 'Un papel con las órdenes de hoy. Dice: «Cuando lleguen, corred».'],
    ['gominolo', '¿Quién firma eso?'],
    ['trofollo', 'No se lee. Hay una mancha.'],
    ['carterista', 'Será un cobarde. Trae, que lo tiro.'],
  ),
  dialog(
    'pista-3',
    'El almacén',
    ['trofollo', 'Está vacío. Lo han vaciado esta semana: mirad las marcas de los carros.'],
    ['gominolo', 'Estamos conquistando un almacén vacío.'],
    ['carterista', 'Mejor. Menos que cargar.'],
  ),
  dialog(
    'todas',
    'Tres cosas que no cuadran',
    ['gominolo', 'Se van, nos abren y no guardan nada. Alguien quiere que lleguemos al centro.'],
    ['trofollo', '¿Y eso es malo?'],
    ['gominolo', 'Todavía no lo sé. No le quites ojo a nadie.'],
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
const actor = (id: string, kind: string, team: string, [x, y]: Point) => ({ id, kind, team, x, y });

const cinematics = [
  {
    id: 'entrada',
    name: 'Sin un rasguño',
    actors: [
      { ...actor('gominolo', 'gominolo', 'azul', GOMINOLO), fromMap: true },
      { ...actor('trofollo', 'trofollo', 'azul', TROFOLLO), fromMap: true },
      { ...actor('carterista', 'carterista', 'azul', CARTERISTA), fromMap: true },
    ],
    events: [
      fade(0, 0, 1),
      fade(0.4, 1.8, 0),
      show(0, 'gominolo'),
      show(0, 'trofollo'),
      show(0, 'carterista'),
      camera(0, 0, [START[0] - 2.5, START[1]], 2),
      line(
        1,
        4.4,
        'narrador',
        'El Carterista llegó al amanecer. Solo, sonriendo y sin un rasguño.',
      ),
      line(5.8, 2.6, 'gominolo', '¿Has cruzado Gonzard tú solo?'),
      line(8.6, 1.8, 'carterista', 'De punta a punta.'),
      line(
        10.8,
        4.2,
        'trofollo',
        '¡Carterista! Cuidado con los bolsillos, que siempre que viene me falta una moneda.',
      ),
      line(
        15.4,
        4.6,
        'carterista',
        'Vuestro padre os espera en el centro. Pero en medio está el depósito.',
      ),
      camera(20.4, 3, [DEPOT[2] - 2, ROAD], 1),
      line(
        20.8,
        6,
        'narrador',
        'El depósito de los Sevix: tres puestos, dos murallas y una fortaleza. De ahí comen todas las torres de la ciudad.',
      ),
      camera(25, 2.6, [FORT[0] + 4, FORT[1] + 2], 1),
      camera(28.4, 2.2, [START[0] - 2.5, START[1]], 2),
      line(30, 2.6, 'gominolo', 'Eso nos va a llevar una semana.'),
      line(33, 2.6, 'carterista', 'Yo digo que antes de comer.'),
      fade(36, 1.2, 1),
    ],
  },
  {
    id: 'final',
    name: 'Demasiado fácil',
    // Al sur del patio: junto a la fortaleza estará el ejército.
    actors: [
      actor('gominolo', 'gominolo', 'azul', [FORT[0] + 1.4, FORT[1] + 13.4]),
      actor('trofollo', 'trofollo', 'azul', [FORT[0] + 4.4, FORT[1] + 12.4]),
      actor('carterista', 'carterista', 'azul', [FORT[0] + 4.6, FORT[1] + 14.6]),
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.6, 0),
      show(0, 'gominolo'),
      show(0, 'trofollo'),
      show(0, 'carterista'),
      camera(0, 0, [FORT[0] + 3, FORT[1] + 7], 1),
      camera(1.4, 2.4, [FORT[0] + 3.4, FORT[1] + 13.2], 2),
      line(2.4, 1.4, 'gominolo', 'Ya está.'),
      line(4.2, 1.4, 'trofollo', '¿Ya está?'),
      line(6.6, 2.4, 'gominolo', 'Ha sido demasiado fácil.'),
      line(9.4, 3, 'trofollo', 'Yo no me quejo. Bueno, un poco sí.'),
      line(12.8, 2.4, 'carterista', 'Será que somos muy buenos.'),
      line(16.6, 1.4, 'gominolo', 'Será.'),
      fade(18.4, 2, 0.45),
      line(
        19,
        5.6,
        'narrador',
        'Mandaron un mensaje a Durotan y recogieron el campamento. El centro de Gonzard quedaba a un día de camino.',
      ),
      line(
        25.2,
        4.6,
        'narrador',
        'Esa noche, antes de dormir, Trofollo contó sus monedas. Estaban todas.',
      ),
      fade(29.4, 1.6, 1),
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (player: number, troops: readonly (readonly [string, number])[], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const order = (player: number, from: string, to: string, attack = true) => ({
  type: 'order',
  player,
  kind: null,
  from,
  to,
  attack,
});
const say = (id: string) => ({ type: 'dialog', dialog: id });
const variable = (name: string, op: string, value: number) => ({
  type: 'variable',
  name,
  op,
  value,
});
const set = (name: string, value: number) => ({ type: 'setVariable', name, op: 'set', value });
const add = (name: string, value: number) => ({ type: 'setVariable', name, op: 'add', value });
const count = (
  player: number,
  kind: string | null,
  where: string | null,
  op: string,
  value: number,
) => ({ type: 'count', player, kind, region: where, op, value });
const reveal = (objective: string) => ({ type: 'showObjective', objective });
const second = at(1, true);

const swap = (
  from: number,
  to: number,
  where: string | null,
  { kind = null, buildings = true }: { kind?: string | null; buildings?: boolean } = {},
) => ({ type: 'changeOwner', player: from, kind, region: where, to, buildings });
/** Se van corriendo a la ciudad: solo la tropa; los edificios se quedan. */
const flee = (where: string) => [
  swap(2, 5, where, { buildings: false }),
  order(5, where, 'oeste', false),
];
/** Los edificios de una región pasan a Gonzard, sin la tropa. */
const take = (where: string, kinds: readonly string[]) =>
  kinds.map((kind) => swap(2, 1, where, { kind }));

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }, say('inicio')],
  },
  // En cada puesto, al caer la mitad, los demás se van.
  ...(['loma', 'cruce', 'hornos'] as const).map((id) => ({
    id: `puesto-${id}`,
    name: `Se van de: ${id}`,
    event: second,
    conditions: [count(2, null, id, '<=', BREAK), count(1, null, id, '>=', 1)],
    actions: [
      add('puestos', 1),
      ...flee(id),
      ...take(id, ['torre', 'cuartel', 'casa']),
      ...spawn(1, [[id === 'loma' ? 'arquero' : 'soldado', 2]], id),
    ],
  })),
  ...[1, 2, 3].map((n) => ({
    id: `puestos-${n}`,
    name: `Han tomado ${n} de los tres`,
    event: { type: 'variable', name: 'puestos', op: '>=', value: n },
    actions: [
      say(`puesto-${n}`),
      ...(n === 1 ? [reveal('pistas')] : []),
      ...(n === 3 ? [reveal('puerta')] : []),
    ],
  })),
  // El contraataque: sale del depósito, y a la mitad se vuelven a la ciudad.
  {
    id: 'contraataque',
    name: 'El contraataque',
    event: second,
    conditions: [variable('puestos', '>=', 3), count(1, null, 'cruce-ancho', '>=', 1)],
    actions: [
      ...spawn(
        6,
        [
          ['sixseven', 9],
          ['punta-asteroidal', 3],
          ['orbital', 4],
        ],
        'ante-puerta',
      ),
      order(6, 'ante-puerta', 'cruce'),
      set('contra', 1),
      say('contraataque'),
    ],
  },
  {
    id: 'atras',
    name: 'El contraataque se va',
    event: second,
    conditions: [variable('contra', '=', 1), count(6, null, null, '<=', BREAK_ATTACK)],
    actions: [
      set('contra', 2),
      swap(6, 5, null, { buildings: false }),
      { ...order(5, 'cruce', 'oeste', false), from: null },
      say('atras'),
    ],
  },
  {
    id: 'antes',
    name: 'Van a la puerta antes de tiempo',
    event: { type: 'enterRegion', region: 'ante-puerta', player: 1, kind: null },
    conditions: [variable('puestos', '<', 3)],
    actions: [say('antes')],
  },
  {
    id: 'puerta',
    name: 'El Carterista se acerca a la puerta',
    event: second,
    conditions: [variable('contra', '>=', 2), count(1, 'carterista', 'ante-puerta', '>=', 1)],
    actions: [
      // Los de la primera puerta se meten en el patio de la fortaleza.
      order(2, 'puerta', 'fortaleza', false),
      ...take('fuera', ['torre', 'muralla']),
      set('minuto', 1),
      say('minuto'),
    ],
  },
  {
    id: 'reloj',
    name: 'El minuto del Carterista, mientras siga allí',
    event: second,
    once: false,
    conditions: [
      variable('minuto', '>=', 1),
      variable('minuto', '<=', WHISTLE),
      count(1, 'carterista', 'ante-puerta', '>=', 1),
    ],
    actions: [add('minuto', 1)],
  },
  // Los Querberos llegan, lo huelen y se van.
  {
    id: 'querberos',
    name: 'Llega una columna de Querberos',
    event: { type: 'variable', name: 'minuto', op: '>=', value: 12 },
    actions: [
      ...spawn(
        3,
        [
          ['acolito-despertado', 6],
          ['sangriento', 3],
          ['blodpum', 3],
        ],
        'norte',
      ),
      order(3, 'norte', 'campo', false),
      say('querberos'),
    ],
  },
  {
    id: 'huelen',
    name: 'Lo huelen y se dan la vuelta',
    event: second,
    conditions: [count(3, null, 'campo', '>=', 7)],
    actions: [{ ...order(3, 'campo', 'oeste', false), from: null }, say('huelen')],
  },
  {
    id: 'abren',
    name: 'Se abre la puerta',
    event: { type: 'variable', name: 'minuto', op: '>', value: WHISTLE },
    actions: [
      set('abierta', 1),
      ...take('fuera', ['puerta', 'cuartel', 'almacen', 'granero']),
      say('puerta'),
    ],
  },
  {
    id: 'dentro',
    name: 'Entran en el depósito',
    event: { type: 'enterRegion', region: 'dentro', player: 1, kind: null },
    actions: [reveal('puerta'), reveal('fortaleza'), set('puerta', 1)],
  },
  {
    id: 'patio',
    name: 'El Carterista se acerca a la segunda puerta',
    event: second,
    conditions: [variable('puerta', '=', 1), count(1, 'carterista', 'ante-patio', '>=', 1)],
    actions: [
      ...take('patio', ['torre', 'puerta', 'muralla', 'casa', 'fortaleza']),
      ...flee('patio'),
      say('patio'),
    ],
  },
  {
    id: 'fortaleza',
    name: 'Toman la fortaleza',
    event: second,
    conditions: [
      variable('puerta', '=', 1),
      count(2, 'fortaleza', null, '=', 0),
      count(1, null, 'fortaleza', '>=', 1),
      count(2, null, 'fortaleza', '=', 0),
    ],
    actions: [set('fortaleza', 1)],
  },
  // Las pistas: sin guardia y con alguno de los tres allí.
  ...(
    [
      ['pista-1', 'La jaula', 'jaula'],
      ['pista-2', 'La garita', 'garita'],
      ['pista-3', 'El almacén vacío', 'almacen'],
    ] as const
  ).map(([id, name, where]) => ({
    id,
    name,
    event: second,
    conditions: [
      count(2, null, where, '=', 0),
      count(4, null, where, '=', 0),
      count(1, null, where, '>=', 1),
    ],
    actions: [reveal('pistas'), add('pistas', 1), say(id)],
  })),
  {
    id: 'todas',
    name: 'Las tres pistas',
    event: { type: 'variable', name: 'pistas', op: '>=', value: 3 },
    actions: [say('todas')],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

const player = (id: number, name: string, team: string, race: string, side: number) => ({
  id,
  name,
  team,
  race,
  side,
  resources: { comida: 0, madera: 0, oro: 0 },
  ai: null,
  age: 'etapa-serrana',
});

writeMap(
  'src/data/campaigns/durotan/demasiado-facil.json',
  s.map({
    name: 'Demasiado fácil',
    description:
      'Acto 3, misión 26. El Carterista ha vuelto, y sabe cómo llegar al centro de Gonzard: por el depósito de los Sevix, con sus tres puestos, sus dos murallas y su fortaleza. Parece imposible. Lo raro es que no lo sea.',
    heights,
    players: [
      player(1, 'Gonzard', 'azul', 'sergones', 1),
      player(2, 'Los Sevix del depósito', SEVIX_TEAM, 'sevix', 2),
      player(3, 'Los Querberos que huelen', 'rojo', 'querberos', 1),
      player(4, 'Los Querberos de la jaula', 'rojo', 'querberos', 2),
      player(5, 'Los Sevix que se van', SEVIX_TEAM, 'sevix', 1),
      player(6, 'El contraataque', SEVIX_TEAM, 'sevix', 2),
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'gominolo' },
      { type: 'lose', kind: 'trofollo' },
      { type: 'lose', kind: 'carterista' },
    ],
    variables: { puestos: 0, contra: 0, minuto: 0, abierta: 0, puerta: 0, fortaleza: 0, pistas: 0 },
    characters,
    dialogs,
    cinematics,
    triggers,
  }),
);
