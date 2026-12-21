/**
 * M07 «Los miradores del volcán» (acto 1, misión 5): control de zonas. El
 * volcán de Surtur ocupa el centro del mapa, con laderas de roca y lava en el
 * cráter. En lo alto hay tres miradores (oeste, norte y este) a los que se sube
 * por caminos estrechos; tu base está abajo, al sur, y hay un campamento
 * querbero a cada lado.
 *
 * Uso: node tools/campaign-maps/los-miradores-del-volcan.ts && npm test
 *
 * Hay que tener los tres miradores a la vez durante 5 minutos. El reloj es la
 * variable `reloj`: cada segundo sube 1 si en los tres hay alguien tuyo y nadie
 * querbero; si un mirador se queda sin nadie tuyo, vuelve a 0 (con un enemigo
 * dentro, solo se para). Los campamentos mandan tropas a sus miradores cada
 * 90 segundos mientras les quede el cuartel, y del norte suben a por el mirador
 * alto cada 2 minutos y medio (solo si arriba tienen menos de 4, para que no se
 * amontonen). Con el reloj en marcha contraatacan cinco veces, cada una solo la
 * primera vez que el reloj llega a ese punto (si se repitieran a cada reinicio,
 * no habría forma de salir): a los 0:30 y a los 2:40, al alto; a los 1:40 y a
 * los 3:40, por los lados; y a los 4:30, la última carga, por los tres sitios.
 *
 * Duración (Fase 13): con los campamentos destruidos y unos veinte soldados
 * arriba, un bot sencillo aguanta los 5 minutos sin reinicios; con los
 * campamentos en pie, las tandas de los lados lo desgastan y pierde. Un jugador
 * debería tardar unos 20–25 minutos. Al
 * ganar, desde los miradores se ven las tres minas (al otro lado de la lava, al
 * norte): la de la misión siguiente y las dos de la fortaleza de VINAGRE.
 */
import { dialog, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 96;
const H = 96;
/** Segundos que hay que tener los tres miradores a la vez. */
const HOLD = 300;
const s = new Sketch(W, H, 'c', 7);

/** Lo del oeste, en el este (el mapa es simétrico de izquierda a derecha). */
const mirrorX = (x: number) => W - x;
const mirrorRect = ([x0, y0, x1, y1]: Rect): Rect => [W - 1 - x1, y0, W - 1 - x0, y1];
const mirrorPath = (points: readonly Point[]): Point[] => points.map(([x, y]) => [mirrorX(x), y]);
/** Casilla de un edificio de `w` de ancho, al otro lado. */
const mirrorBuilding = (x: number, w: number) => W - x - w;

// --- Terreno --------------------------------------------------------------

// El volcán: laderas de roca (no se pasa) con el cráter de lava en medio.
const VOLCANO = { x: 48, y: 38, rx: 27, ry: 24 };
const CRATER = { x: 48, y: 38, rx: 9, ry: 7 };
s.ellipse(VOLCANO.x, VOLCANO.y, VOLCANO.rx, VOLCANO.ry, 'r');
s.ellipse(CRATER.x, CRATER.y, CRATER.rx, CRATER.ry, 'l');
// Dos ríos de lava bajan del cráter por las laderas (entre las subidas).
s.band(
  [
    [41, 44],
    [39, 52],
    [41, 59],
  ],
  [[0.8, 'l', 'r']],
);
s.band(
  mirrorPath([
    [41, 44],
    [39, 52],
    [41, 59],
  ]),
  [[0.8, 'l', 'r']],
);

// Los tres miradores: rellanos de tierra en lo alto.
const M1: Rect = [26, 35, 32, 40];
const M2: Rect = [45, 20, 50, 24];
const M3 = mirrorRect(M1);
for (const m of [M1, M2, M3]) s.rect(m, 't');

// Las subidas, estrechas: desde tu base a los de los lados, desde cada
// campamento a su mirador, de los de los lados al alto por el borde del cráter
// y desde el norte al alto.
const CLIMB_BASE: Point[] = [
  [36, 66],
  [33, 56],
  [30, 47],
  [29, 40],
];
const CLIMB_CAMP: Point[] = [
  [15, 41],
  [21, 40],
  [27, 38],
];
const RIM: Point[] = [
  [29, 35],
  [33, 27],
  [40, 22],
  [45, 22],
];
const CLIMB_NORTH: Point[] = [
  [48, 9],
  [48, 14],
  [48, 20],
];
for (const path of [CLIMB_BASE, CLIMB_CAMP, RIM]) {
  const width = path === RIM ? 0.9 : 1.1;
  s.band(path, [[width, 'c', 'r']]);
  s.band(mirrorPath(path), [[width, 'c', 'r']]);
}
s.band(CLIMB_NORTH, [[1, 'c', 'r']]);

// Al norte, más allá de un río de lava, las minas de Surtur (solo se ven).
s.rect([0, 5, W - 1, 6], 'l');
s.rect([0, 0, 17, 4], 't');
s.rect([66, 0, W - 1, 4], 't');
// El arroyo que entra en la fortaleza (su punto débil: el agua no cubre).
s.rect([92, 0, 93, 4], 's');

// --- Las minas del norte (jugador 2): se ven en la cinemática final ---------

// La mina aislada (la del M08), sola en su meseta.
s.node('mina-oro', 7, 1);
s.building(2, 'casa', 11, 1);
s.building(2, 'almacen', 14, 2);
// Las dos minas de la fortaleza de VINAGRE (las del M09).
s.node('mina-oro', 69, 1);
s.node('mina-oro', 87, 1);
s.building(2, 'almacen', 73, 1);
s.building(2, 'casa', 76, 2);
s.building(2, 'casa', 80, 1);
s.building(2, 'almacen', 83, 2);
// La muralla de la fortaleza, mirando al río de lava, con un muro entre las
// dos minas. Sus puntos débiles (los del M09, que se ven en el final): una
// puerta pequeña en el lado de poniente y el arroyo, por donde no hay muralla.
for (let x = 66; x < W; x++) if (s.at(x, 4) !== 's') s.building(2, 'muralla', x, 4);
for (let y = 0; y < 4; y++) s.building(2, y === 2 ? 'puerta' : 'muralla', 66, y);
for (let y = 0; y < 4; y++) s.building(2, 'muralla', 79, y);

// --- Los campamentos querberos (jugador 2), a los dos lados ----------------

const CAMP: Rect = [1, 31, 18, 51];
const CAMP_EXIT: Rect = [14, 39, 18, 43];
const campBuildings: [string, number, number, number][] = [
  // tipo, x, y, ancho
  ['cuartel', 5, 36, 3],
  ['casa', 11, 34, 2],
  ['casa', 4, 44, 2],
  ['almacen', 10, 46, 2],
];
for (const [kind, x, y, w] of campBuildings) {
  s.building(2, kind, x, y);
  s.building(2, kind, mirrorBuilding(x, w), y);
}
for (const [kind, x, y] of [
  ['acolito-despertado', 9.5, 40.5],
  ['acolito-despertado', 10.5, 40.5],
  ['sangriento', 9.5, 41.5],
] as const) {
  s.unit(2, kind, x, y);
  s.unit(2, kind, mirrorX(x), y);
}

// La guardia de cada mirador.
const guard = (m: Rect, kinds: readonly string[]) => {
  kinds.forEach((kind, k) => s.unit(2, kind, m[0] + 1.5 + (k % 4), m[1] + 1.5 + Math.floor(k / 4)));
};
guard(M1, ['acolito-despertado', 'acolito-despertado', 'acolito-despertado']);
guard(M3, ['acolito-despertado', 'acolito-despertado', 'acolito-despertado']);
guard(M2, ['acolito-despertado', 'acolito-despertado', 'sangriento', 'blodpum']);

// --- Tu base (jugador 1), abajo -----------------------------------------------

s.building(1, 'centro-urbano', 47, 76);
s.building(1, 'casa', 41, 72);
s.building(1, 'casa', 55, 72);
s.building(1, 'casa', 41, 82);
s.building(1, 'cuartel', 54, 81);
s.building(1, 'almacen', 35, 70);
s.building(1, 'almacen', 60, 70);

const DUROTAN: Point = [48.5, 73.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'soldado', 43.5, 70.5, 10);
s.row(1, 'soldado', 45.5, 69.5, 2);
s.row(1, 'arquero', 45.5, 74.5, 2);
s.row(1, 'arquero', 50.5, 74.5, 2);
s.row(1, 'aldeano', 45.5, 86.5, 6);

// Oro de sobra; comida y madera, las justas.
s.node('mina-oro', 30, 78);
s.node('mina-oro', 64, 78);
s.node('mina-oro', 47, 90);
for (const [x, y] of [
  [40, 86],
  [41, 87],
  [42, 86],
  [53, 86],
  [54, 87],
  [55, 86],
] as Point[]) {
  s.node('arbusto-bayas', x, y);
}
s.forest(34, 91, 6, 3, 0.75, { kind: 'arbol-seco', on: 'c' });
s.forest(62, 91, 6, 3, 0.75, { kind: 'arbol-seco', on: 'c' });

// --- Relieve: el volcán sube hasta los miradores; el cráter, más bajo ------

const insideRect = ([x0, y0, x1, y1]: Rect, x: number, y: number) =>
  x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1;
const heights = s.heights((x, y) => {
  if (insideRect(M2, x, y)) return 6;
  if (insideRect(M1, x, y) || insideRect(M3, x, y)) return 5;
  const crater = Math.hypot((x - CRATER.x) / CRATER.rx, (y - CRATER.y) / CRATER.ry);
  if (crater < 1) return 5;
  const d = Math.hypot((x - VOLCANO.x) / VOLCANO.rx, (y - VOLCANO.y) / VOLCANO.ry);
  return d >= 1 ? 1 : 1 + 7 * (1 - d) ** 0.6;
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

const MIRADORES = ['mirador-1', 'mirador-2', 'mirador-3'] as const;
const regions = [
  region('mirador-1', 'Mirador 1', M1),
  region('mirador-2', 'Mirador 2', M2),
  region('mirador-3', 'Mirador 3', M3),
  region('base', 'Tu base', [30, 64, 65, 94]),
  region('campamento-oeste', 'Campamento oeste', CAMP),
  region('campamento-este', 'Campamento este', mirrorRect(CAMP)),
  region('salida-oeste', 'Salida del campamento oeste', CAMP_EXIT),
  region('salida-este', 'Salida del campamento este', mirrorRect(CAMP_EXIT)),
  region('norte', 'El norte', [42, 8, 53, 12]),
  region('norte-oeste', 'El noroeste', [2, 8, 13, 12]),
  region('norte-este', 'El noreste', mirrorRect([2, 8, 13, 12])),
];

const objectives = [
  {
    id: 'miradores',
    text: 'Ten a la vez los tres miradores durante 5 minutos',
    type: 'variable',
    name: 'reloj',
    op: '>=',
    value: HOLD,
  },
  {
    id: 'campamentos',
    text: 'Destruye los cuarteles de los dos campamentos querberos',
    type: 'destroy',
    player: 2,
    kind: 'cuartel',
    optional: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'minero', name: 'Minero', portrait: { unit: 'aldeano', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Los tres miradores',
    ['durotan', 'Tres miradores: el del oeste, el del este y el alto, detrás del cráter.'],
    ['minero', 'Con los tres a la vez se ve todo Surtur. Necesito cinco minutos para el plano.'],
    ['durotan', 'Un grupo en cada uno, y que ninguno se quede vacío.'],
    ['minero', 'Al alto se sube por los de los lados, por el borde del cráter.'],
    ['minero', 'Y ojo con los campamentos: mientras tengan cuartel, seguirán subiendo.'],
    ['durotan', 'Entonces, si tiramos antes sus cuarteles, arriba se aguantará mejor.'],
  ),
  dialog('blodpums', 'Blodpums', [
    'durotan',
    '¡Los campamentos mandan blodpums! Que los arqueros no se queden solos arriba.',
  ]),
  dialog('norte', 'Del norte', ['minero', '¡Del norte sube más gente! Van a por el mirador alto.']),
  dialog('lados', 'Por los lados', [
    'durotan',
    '¡Ahora por los dos lados a la vez! Que nadie suelte su mirador.',
  ]),
  dialog('norte-fuerte', 'Más del norte', [
    'minero',
    '¡Más gente del norte, y esta vez con sangrientos! El alto no aguantará solo.',
  ]),
  dialog('ultima', 'La última carga', [
    'durotan',
    '¡Es su última carga! Medio minuto más y el plano es nuestro.',
  ]),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const center = ([x0, y0, x1, y1]: Rect) => ({ x: (x0 + x1 + 1) / 2, y: (y0 + y1 + 1) / 2 });
const [c1, c2, c3] = [center(M1), center(M2), center(M3)];

const cinematics = [
  {
    id: 'entrada',
    name: 'El volcán de Surtur',
    actors: [
      {
        id: 'durotan',
        kind: 'durotan',
        team: 'azul',
        x: DUROTAN[0],
        y: DUROTAN[1],
        fromMap: true,
      },
      { id: 'minero', kind: 'aldeano', team: 'azul', x: 46.5, y: 73.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 48, y: 52, zoom: 1 },
      { type: 'camera', at: 0.5, duration: 5, x: 48, y: 38, zoom: 1 },
      line(
        1,
        5,
        'narrador',
        'El camino de las minas sube por el volcán de Surtur, entre ríos de lava.',
      ),
      { type: 'camera', at: 6.4, duration: 3, x: c1.x, y: c1.y, zoom: 1 },
      line(
        6.6,
        4.8,
        'narrador',
        'En sus laderas hay tres miradores, y los Querberos vigilan desde ellos.',
      ),
      { type: 'camera', at: 9.6, duration: 2.4, x: c2.x, y: c2.y, zoom: 1 },
      { type: 'camera', at: 12.2, duration: 2.4, x: c3.x, y: c3.y, zoom: 1 },
      { type: 'camera', at: 15, duration: 3, x: DUROTAN[0], y: DUROTAN[1], zoom: 2 },
      { type: 'show', at: 15.2, actor: 'durotan' },
      { type: 'show', at: 15.2, actor: 'minero' },
      line(
        18.2,
        4.4,
        'minero',
        'Desde los tres a la vez se ve todo el camino. Si aguantamos arriba, dibujo el plano de las minas.',
      ),
      line(22.8, 2.4, 'durotan', '¿Cuánto tiempo?'),
      line(25.4, 4, 'minero', 'Cinco minutos con los tres. Si perdemos uno, vuelta a empezar.'),
      line(29.6, 2.4, 'durotan', 'Pues a subir.'),
      { type: 'fade', at: 32.2, duration: 1, to: 1 },
      { type: 'fade', at: 33.2, duration: 1, to: 0 },
    ],
  },
  {
    id: 'final',
    name: 'Las tres minas',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: c2.x - 1, y: c2.y },
      { id: 'minero', kind: 'aldeano', team: 'azul', x: c2.x + 1, y: c2.y },
    ],
    events: [
      { type: 'camera', at: 0, duration: 0, x: c2.x, y: c2.y, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'minero' },
      line(0.6, 3, 'minero', 'Ya está. Desde aquí se ven las tres.'),
      { type: 'camera', at: 3.8, duration: 3.5, x: 10, y: 4, zoom: 1 },
      line(4.2, 4.4, 'minero', 'La de poniente está sola en su meseta, con poca guardia.'),
      { type: 'camera', at: 8.8, duration: 4, x: 79, y: 4, zoom: 1 },
      line(9.2, 4.2, 'minero', 'Las otras dos, juntas, en la fortaleza de VINAGRE.'),
      { type: 'camera', at: 13.6, duration: 2.5, x: 67, y: 2.5, zoom: 2 },
      line(
        13.8,
        4.4,
        'minero',
        'Pero tiene puntos débiles. En el lado de poniente, una puerta pequeña.',
      ),
      { type: 'camera', at: 18.4, duration: 3, x: 93, y: 2.5, zoom: 2 },
      line(18.6, 4.4, 'minero', 'Y a la otra mina se entra por el arroyo: el agua no cubre.'),
      { type: 'camera', at: 23.2, duration: 3, x: c2.x, y: c2.y, zoom: 2 },
      line(23.6, 3.6, 'durotan', 'Bien visto. Pero primero, la que está sola. Sin hacer ruido.'),
      { type: 'fade', at: 27.4, duration: 1.5, to: 1 },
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
const clock = (op: string, value: number) => ({ type: 'variable', name: 'reloj', op, value });
const message = (text: string) => ({ type: 'message', text });
const MINUTES: Record<number, string> = { 2: 'dos', 3: 'tres', 4: 'cuatro' };
const enable = (trigger: string) => ({ type: 'enableTrigger', trigger, enabled: true });

/** Que suban solo si arriba tienen menos de 4: así no se amontonan si nadie les planta cara. */
const room = (mirador: string) => count(2, null, mirador, '<', 4);

/** Las tropas que manda un campamento a su mirador mientras le quede el cuartel. */
const campWave = (
  id: string,
  name: string,
  side: 'oeste' | 'este',
  units: readonly [string, number][],
  enabled = true,
) => ({
  id,
  name,
  ...(enabled ? {} : { enabled: false }),
  once: false,
  event: at(90, true),
  conditions: [
    count(2, 'cuartel', `campamento-${side}`, '>=', 1),
    room(side === 'oeste' ? 'mirador-1' : 'mirador-3'),
  ],
  actions: [
    ...units.map(([kind, n]) => spawn(kind, n, `salida-${side}`)),
    attack(`salida-${side}`, side === 'oeste' ? 'mirador-1' : 'mirador-3'),
  ],
});

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'entrada' }],
  },
  {
    id: 'objetivos',
    name: 'Qué hay que hacer',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  // El reloj. Si un mirador se queda sin nadie tuyo, vuelve a empezar.
  ...MIRADORES.map((m, k) => ({
    id: `pierde-${k + 1}`,
    name: `Se pierde el mirador ${k + 1}`,
    once: false,
    event: at(1, true),
    conditions: [count(1, null, m, '=', 0), clock('>=', 1)],
    actions: [
      message(`Se ha perdido el mirador ${k + 1}: el tiempo vuelve a empezar.`),
      { type: 'setVariable', name: 'reloj', op: 'set', value: 0 },
    ],
  })),
  // Con los tres tuyos y ningún querbero dentro, un segundo más.
  {
    id: 'cuenta',
    name: 'Cuenta el tiempo',
    once: false,
    event: at(1, true),
    conditions: MIRADORES.flatMap((m) => [count(1, null, m, '>=', 1), count(2, null, m, '=', 0)]),
    actions: [{ type: 'setVariable', name: 'reloj', op: 'add', value: 1 }],
  },
  {
    id: 'tres',
    name: 'Los tres son nuestros',
    once: false,
    event: clock('=', 1),
    actions: [message('¡Los tres miradores son nuestros! Aguantadlos cinco minutos.')],
  },
  // Un aviso por cada minuto que queda.
  ...[4, 3, 2, 1].map((left) => ({
    id: `quedan-${left}`,
    name: left === 1 ? 'Queda un minuto' : `Quedan ${left} minutos`,
    once: false,
    event: clock('=', HOLD - left * 60),
    actions: [message(left === 1 ? 'Queda un minuto.' : `Quedan ${MINUTES[left]} minutos.`)],
  })),
  {
    id: 'diez',
    name: 'Diez segundos',
    once: false,
    event: clock('=', HOLD - 10),
    actions: [message('¡Diez segundos!')],
  },
  // Los campamentos, cada 90 segundos; desde las 6:00, con blodpums.
  campWave('oeste', 'Sube el campamento oeste', 'oeste', [
    ['acolito-despertado', 2],
    ['sangriento', 1],
  ]),
  campWave('este', 'Sube el campamento este', 'este', [
    ['acolito-despertado', 2],
    ['sangriento', 1],
  ]),
  {
    id: 'endurecer',
    name: 'Desde las 6:00, con blodpums',
    event: at(360),
    actions: [enable('oeste-blodpums'), enable('este-blodpums')],
  },
  campWave('oeste-blodpums', 'Blodpums del oeste', 'oeste', [['blodpum', 1]], false),
  campWave('este-blodpums', 'Blodpums del este', 'este', [['blodpum', 1]], false),
  {
    id: 'aviso-blodpums',
    name: 'Avisa de los blodpums',
    event: at(451),
    conditions: [count(2, 'cuartel', null, '>=', 1)],
    actions: [{ type: 'dialog', dialog: 'blodpums' }],
  },
  // Del norte, a por el mirador alto, cada 2 minutos y medio.
  {
    id: 'norte',
    name: 'Suben del norte',
    once: false,
    event: at(150, true),
    conditions: [room('mirador-2')],
    actions: [
      spawn('acolito-despertado', 2, 'norte'),
      spawn('blodpum', 1, 'norte'),
      attack('norte', 'mirador-2'),
    ],
  },
  // Con el reloj en marcha, contraatacan más fuerte.
  {
    id: 'contraataque-norte',
    name: 'Contraataque al mirador alto',
    event: clock('=', 30),
    actions: [
      spawn('acolito-despertado', 2, 'norte'),
      spawn('portaplagas', 1, 'norte'),
      attack('norte', 'mirador-2'),
    ],
  },
  {
    id: 'aviso-norte',
    name: 'Avisa del contraataque del norte',
    event: clock('=', 30),
    actions: [{ type: 'dialog', dialog: 'norte' }],
  },
  {
    id: 'contraataque-lados',
    name: 'Contraataque por los lados',
    event: clock('=', 100),
    actions: [
      spawn('acolito-despertado', 2, 'norte-oeste'),
      spawn('blodpum', 1, 'norte-oeste'),
      spawn('acolito-despertado', 2, 'norte-este'),
      spawn('blodpum', 1, 'norte-este'),
      attack('norte-oeste', 'mirador-1'),
      attack('norte-este', 'mirador-3'),
    ],
  },
  {
    id: 'aviso-lados',
    name: 'Avisa del contraataque por los lados',
    event: clock('=', 100),
    actions: [{ type: 'dialog', dialog: 'lados' }],
  },
  // A los 2:40, del norte otra vez y más fuerte.
  {
    id: 'contraataque-norte-fuerte',
    name: 'Contraataque fuerte al mirador alto',
    event: clock('=', 160),
    actions: [
      spawn('acolito-despertado', 2, 'norte'),
      spawn('sangriento', 1, 'norte'),
      attack('norte', 'mirador-2'),
    ],
  },
  {
    id: 'aviso-norte-fuerte',
    name: 'Avisa del contraataque fuerte del norte',
    event: clock('=', 160),
    actions: [{ type: 'dialog', dialog: 'norte-fuerte' }],
  },
  // A los 3:40, por los dos lados con sangrientos.
  {
    id: 'contraataque-lados-fuerte',
    name: 'Contraataque fuerte por los lados',
    event: clock('=', 220),
    actions: [
      ...(['norte-oeste', 'norte-este'] as const).flatMap((from) => [
        spawn('acolito-despertado', 2, from),
        spawn('sangriento', 1, from),
      ]),
      attack('norte-oeste', 'mirador-1'),
      attack('norte-este', 'mirador-3'),
    ],
  },
  // Al final, la última carga: por los tres sitios a la vez.
  {
    id: 'ultima-carga',
    name: 'La última carga',
    event: clock('=', HOLD - 30),
    actions: [
      spawn('acolito-despertado', 2, 'norte'),
      spawn('blodpum', 1, 'norte'),
      spawn('acolito-despertado', 2, 'norte-oeste'),
      spawn('acolito-despertado', 2, 'norte-este'),
      attack('norte', 'mirador-2'),
      attack('norte-oeste', 'mirador-1'),
      attack('norte-este', 'mirador-3'),
    ],
  },
  {
    id: 'aviso-ultima',
    name: 'Avisa de la última carga',
    event: clock('=', HOLD - 30),
    actions: [{ type: 'dialog', dialog: 'ultima' }],
  },
  // Cada campamento que cae deja de mandar tropas.
  ...(['oeste', 'este'] as const).map((side) => ({
    id: `cae-${side}`,
    name: `Cae el campamento ${side}`,
    event: at(1, true),
    conditions: [count(2, 'cuartel', `campamento-${side}`, '=', 0)],
    actions: [message(`El campamento ${side} ya no manda tropas.`)],
  })),
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/los-miradores-del-volcan.json',
  s.map({
    name: 'Los miradores del volcán',
    description:
      'Acto 1, misión 5. Desde los tres miradores del volcán de Surtur se ve el camino de las minas. Durotan tiene que tenerlos a la vez durante tres minutos mientras los Querberos intentan recuperarlos.',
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
        resources: { comida: 250, madera: 150, oro: 250 },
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
    variables: { reloj: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
