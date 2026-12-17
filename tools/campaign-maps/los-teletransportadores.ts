/**
 * M18 «Los teletransportadores» (acto 2, misión 18): contrarreloj en el Yacimiento
 * del 4, la mañana después de «Los escudos». Perla dijo que su flota llegaba en
 * quince minutos por tres puertas: Gominolo y Trofollo las han encontrado.
 *
 * Uso: node tools/campaign-maps/los-teletransportadores.ts && npm test
 *
 * Un desierto de 96 x 96. El campamento, al sur. Las tres puertas (los
 * teletransportadores sevix), cada una con su guardia: en la meseta del oeste
 * (un cerco de roca más alto, con una entrada), en la arena de cristal del norte
 * (detrás de la cresta, que se cruza por el desfiladero del centro o rodeándola)
 * y en la hondonada del este (un hoyo con dos bocas). Hay que romperlas las tres
 * antes del minuto 15, cuando llega la flota. Mientras una siga en pie, saca una
 * oleada cada minuto y medio hacia el campamento; cuando cae una, la flota empuja
 * por las que quedan y llegan más a defenderlas. Perla guarda la del norte, y Yeti,
 * la del este. Se pierde si cae Gominolo o Trofollo, o al llegar el minuto 15. Al
 * ganar, la flota llega tarde y un Sevix huye hacia su colonia (hacia el M19).
 */
import {
  distanceToPath,
  dialog,
  type Point,
  type Rect,
  seeded,
  Sketch,
  writeMap,
} from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 96;
const H = 96;
const LIMIT = 15;

const s = new Sketch(W, H, 'a', 18);
const random = seeded(1818);
const { squad } = placer(s);

// --- Las tres puertas -----------------------------------------------------------

/** Cada puerta: dónde va el teletransportador (esquina de arriba a la izquierda) y su cerco. */
const GATES = {
  oeste: { name: 'La puerta de la meseta', at: [13, 43] as Point },
  norte: { name: 'La puerta de la arena de cristal', at: [47, 12] as Point },
  este: { name: 'La puerta de la hondonada', at: [81, 46] as Point },
} as const;
type Gate = keyof typeof GATES;
const GATE_IDS = Object.keys(GATES) as Gate[];
const centreOf = (gate: Gate): Point => [GATES[gate].at[0] + 1.5, GATES[gate].at[1] + 1.5];

// La meseta del oeste: un cerco de roca con la entrada al sureste, hacia el campamento.
const MESETA = { at: centreOf('oeste'), r: [9, 8] as Point };
const MESETA_MOUTH: Point = [22, 50];
// La hondonada del este: un hoyo con un anillo de roca y dos bocas, al oeste y al norte.
const HONDONADA = { at: centreOf('este'), r: [9, 8] as Point };
const HONDONADA_MOUTHS: readonly Point[] = [
  [72.5, 49],
  [82.5, 38],
];
// La arena de cristal, al norte.
const CRISTAL = { at: centreOf('norte'), r: [14, 8] as Point };

// La cresta: una pared de roca de oeste a este que deja la arena de cristal detrás.
// Se cruza por el desfiladero del centro o rodeándola por los extremos.
const CRESTA: readonly Point[] = [
  [27, 33],
  [34, 31],
  [41, 33],
  [48, 31],
  [56, 33],
  [63, 30],
  [70, 32],
];
const DESFILADERO = [46.5, 50] as const;
const isCresta = (x: number, y: number) =>
  distanceToPath(x, y, CRESTA) < 2.4 && !(x >= DESFILADERO[0] && x <= DESFILADERO[1]);

const rho = (place: { at: Point; r: Point }, x: number, y: number) =>
  Math.sqrt(((x - place.at[0]) / place.r[0]) ** 2 + ((y - place.at[1]) / place.r[1]) ** 2);
const near = (points: readonly Point[], x: number, y: number, radius: number) =>
  points.some(([px, py]) => Math.hypot(x - px, y - py) < radius);

// --- El campamento --------------------------------------------------------------

const CAMP: Rect = [36, 74, 62, 95];
/** Los rastros de tierra del campamento a cada puerta (por donde fueron los exploradores). */
const TRACKS: Record<Gate, readonly Point[]> = {
  oeste: [
    [44, 78],
    [34, 66],
    [26, 55],
    [MESETA_MOUTH[0] - 2, MESETA_MOUTH[1] - 2],
  ],
  norte: [
    [48, 76],
    [48, 56],
    [48.2, 40],
    [48.2, 26],
    [48.5, 20],
  ],
  este: [
    [53, 78],
    [62, 64],
    [68, 54],
    [HONDONADA_MOUTHS[0]![0] + 1, HONDONADA_MOUTHS[0]![1]],
  ],
};

/** Rocas sueltas: [centro x, centro y, radio x, radio y]. */
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [8, 70, 4, 6],
  [28, 84, 3, 4],
  [70, 84, 4, 3],
  [88, 70, 4, 6],
  [36, 52, 3, 2],
  [62, 46, 3, 2],
  [12, 10, 5, 4],
  [86, 12, 5, 5],
  [26, 20, 3, 3],
  [70, 18, 3, 3],
];

// --- Terreno --------------------------------------------------------------------

s.paint((x, y) => (isCresta(x + 0.5, y + 0.5) ? 'r' : null));
for (const [x, y, rx, ry] of ROCKS) s.ellipse(x, y, rx, ry, 'r', 'a');
s.paint((x, y, now) => {
  const [cx, cy] = [x + 0.5, y + 0.5];
  // El cerco de la meseta (con su entrada) y su suelo de tierra.
  const m = rho(MESETA, cx, cy);
  if (m < 0.82) return 't';
  if (m < 1.08 && !near([MESETA_MOUTH], cx, cy, 3.2)) return 'r';
  // La hondonada: el anillo con sus dos bocas y el fondo de ceniza.
  const h = rho(HONDONADA, cx, cy);
  if (h < 0.82) return 'c';
  if (h < 1.08 && !near(HONDONADA_MOUTHS, cx, cy, 3)) return 'r';
  // La arena de cristal, quemada.
  if (rho(CRISTAL, cx, cy) < 1 && now === 'a') return 'c';
  return null;
});
for (const track of Object.values(TRACKS)) s.band(track, [[0.8, 't', 'a']]);

// El campamento, sobre tierra apisonada.
s.ellipse(48, 85, 10, 8, 't', 'a');

// --- El campamento: edificios y recursos ------------------------------------------

s.building(1, 'centro-urbano', 46, 83);
s.building(1, 'casa', 41, 80);
s.building(1, 'casa', 41, 84);
s.building(1, 'casa', 52, 80);
s.building(1, 'casa', 55, 83);
s.building(1, 'cuartel', 51, 87);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro, junto al cuartel.
s.buildingNear(1, 'establo', 51, 87);
s.buildingNear(1, 'campo-de-tiro', 51, 87);
s.buildingNear(1, 'herreria', 51, 87);
s.building(1, 'almacen', 42, 89);
s.node('mina-oro', 36, 80, { amount: 2500 });
for (const [x, y] of [
  [58, 88],
  [59, 89],
  [60, 88],
  [59, 87],
  [61, 89],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.forest(36, 92, 5, 3, 0.6, { on: 'at', kind: 'arbol-seco' });
s.forest(64, 80, 3, 4, 0.6, { on: 'a', kind: 'arbol-seco' });

// --- Los teletransportadores ------------------------------------------------------

for (const gate of GATE_IDS) s.building(2, 'teletransportador', ...GATES[gate].at);

// Los cristales de la arena de cristal, sin cerrar el rastro ni la puerta.
for (let k = 0; k < 40; k++) {
  const [cx, cy] = CRISTAL.at;
  const x = Math.round(cx + (random() - 0.5) * 2 * CRISTAL.r[0]);
  const y = Math.round(cy + (random() - 0.5) * 2 * CRISTAL.r[1]);
  if (rho(CRISTAL, x + 0.5, y + 0.5) > 0.95) continue;
  if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 5) continue;
  if (distanceToPath(x + 0.5, y + 0.5, TRACKS.norte) < 3) continue;
  s.node('cristales', x, y, { strict: false });
}
// Y unos pocos en el fondo de la hondonada y sueltos por el desierto.
for (let k = 0; k < 8; k++) {
  const a = (k / 8) * 2 * Math.PI + 0.3;
  const [cx, cy] = HONDONADA.at;
  s.node('cristales', Math.round(cx + 5.5 * Math.cos(a)), Math.round(cy + 4.8 * Math.sin(a)), {
    strict: false,
  });
}
for (let k = 0; k < 40; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'a') continue;
  const [cx, cy] = [x + 0.5, y + 0.5];
  if (Object.values(TRACKS).some((t) => distanceToPath(cx, cy, t) < 4)) continue;
  if (distanceToPath(cx, cy, CRESTA) < 5) continue;
  if (cx >= CAMP[0] - 2 && cx <= CAMP[2] + 2 && cy >= CAMP[1] - 2) continue;
  s.node('cristales', x, y, { strict: false });
}

// --- Los de Gominolo y Trofollo -----------------------------------------------------

const GOMINOLO: Point = [49.5, 78.5];
const TROFOLLO: Point = [50.5, 78.5];
s.unit(1, 'gominolo', GOMINOLO[0], GOMINOLO[1]);
s.unit(1, 'trofollo', TROFOLLO[0], TROFOLLO[1]);
squad(1, 'aldeano', 39.5, 79.5, 3, [0, 1]);
squad(1, 'aldeano', 57.5, 86.5, 3, [0, 1]);
squad(1, 'aldeano', 38.5, 90.5, 2);
squad(1, 'soldado', 44.5, 76.5, 7);
squad(1, 'lancero', 44.5, 77.5, 4);
squad(1, 'arquero', 44.5, 75.5, 6);
squad(1, 'jinete', 53.5, 76.5, 4);

// --- Las guardias de las puertas ----------------------------------------------------

/** Tropas en corro alrededor de un punto. */
const ring = (
  owner: number,
  troops: readonly (readonly [string, number])[],
  [cx, cy]: Point,
  r: number,
) => {
  const kinds = troops.flatMap(([kind, n]) => Array<string>(n).fill(kind));
  for (const [k, kind] of kinds.entries()) {
    const a = (k / kinds.length) * 2 * Math.PI + 0.4;
    squad(owner, kind, cx + r * Math.cos(a), cy + r * Math.sin(a), 1);
  }
};
ring(
  2,
  [
    ['sixseven', 5],
    ['punta-asteroidal', 1],
    ['orbital', 2],
  ],
  centreOf('oeste'),
  3.8,
);
ring(
  2,
  [
    ['perla', 1],
    ['sixseven', 6],
    ['orbital', 2],
    ['ocno', 3],
  ],
  centreOf('norte'),
  4,
);
ring(
  2,
  [
    ['yeti', 1],
    ['sixseven', 5],
    ['punta-asteroidal', 2],
    ['orbital', 2],
  ],
  centreOf('este'),
  3.8,
);

// --- Alturas ----------------------------------------------------------------------

const heights = s.heights((x, y) => {
  if (rho(MESETA, x, y) < 0.85) return 3;
  if (rho(HONDONADA, x, y) < 0.8) return 0;
  const t = s.inside(x, y) ? s.at(x, y) : s.at(Math.min(x, W - 1), Math.min(y, H - 1));
  if (t === 'r') return isCresta(x, y) ? 4 : 3;
  return 1 + (Math.sin(x / 9) + Math.sin(y / 11) > 1.3 ? 1 : 0);
});

// --- Misión ---------------------------------------------------------------------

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
  region('campamento', 'El campamento', CAMP),
  ...GATE_IDS.map((gate) =>
    region(`puerta-${gate}`, GATES[gate].name, around(centreOf(gate), 7, 6)),
  ),
  // De dónde salen las oleadas: delante de cada puerta, hacia el campamento.
  region('salida-oeste', 'Salida de la meseta', around([18, 48], 2.5)),
  region('salida-norte', 'Salida de la arena de cristal', around([48.5, 20], 2.5)),
  region('salida-este', 'Salida de la hondonada', around([76, 49], 2.5)),
];

const objectives = [
  {
    id: 'puertas',
    text: `Destruye los tres teletransportadores sevix antes del minuto ${LIMIT}, cuando llega su flota`,
    type: 'destroy',
    player: 2,
    kind: 'teletransportador',
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'yeti', name: 'Yeti', portrait: { unit: 'yeti', team: SEVIX_TEAM } },
  { id: 'perla', name: 'Perla', portrait: { unit: 'perla', team: SEVIX_TEAM } },
  { id: 'sevix', name: 'Sixseven', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Las tres puertas',
    [
      'trofollo',
      'Las flechas no les hacen nada: hay que llegar hasta las puertas y romperlas a golpes.',
    ],
    [
      'gominolo',
      'Y mientras sigan abiertas, por ellas saldrán más Sevix hacia el campamento. Que el cuartel no pare.',
    ],
    [
      'trofollo',
      'A la del norte se llega por el desfiladero, en medio de la cresta, o rodeándola por un lado.',
    ],
  ),
  dialog(
    'quedan-dos',
    'Quedan dos',
    ['gominolo', '¡Una menos! Quedan dos.'],
    ['trofollo', 'Mira las otras: ahora la flota empuja por ellas, y llegan más a defenderlas.'],
  ),
  dialog(
    'queda-una',
    'Queda una',
    ['trofollo', '¡Solo queda una!'],
    ['gominolo', 'Toda la flota empuja por esa. ¡Todos a por ella!'],
  ),
  dialog('perla', 'Perla', [
    'perla',
    '¿Otra vez vosotros? Llegáis tarde: la flota ya está cruzando.',
  ]),
  dialog('yeti', 'Yeti', ['yeti', '¡Grraaah! ¡Puerta de Yeti! ¡Fuera!']),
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

const [NX, NY] = centreOf('norte');
const cinematics = [
  {
    id: 'puertas',
    name: 'Las tres puertas',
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
        4.4,
        'narrador',
        'Al amanecer, los exploradores de Gonzard encuentran las tres puertas de los Sevix.',
      ),
      camera(5.2, 3, centreOf('oeste'), 1),
      line(5.6, 3.6, 'gominolo', 'Una, en la meseta del oeste...'),
      camera(9.2, 3, centreOf('norte'), 1),
      line(9.6, 4, 'trofollo', '...otra en la arena de cristal, detrás de la cresta...'),
      camera(13.6, 3, centreOf('este'), 1),
      line(14, 3.6, 'gominolo', '...y la tercera en la hondonada del este.'),
      camera(17.6, 3, [GOMINOLO[0] + 0.5, GOMINOLO[1]], 2),
      line(
        18,
        4.6,
        'trofollo',
        'Quince minutos, dijo Perla. Hay que cerrarlas antes de que llegue su flota.',
      ),
      { type: 'fade', at: 22.8, duration: 1.2, to: 1 },
    ],
  },
  {
    id: 'tarde',
    name: 'La flota llega tarde',
    actors: [
      { id: 'gominolo', kind: 'gominolo', team: 'azul', x: NX - 1.5, y: NY + 4.5 },
      { id: 'trofollo', kind: 'trofollo', team: 'azul', x: NX + 1, y: NY + 5 },
      { id: 'sevix', kind: 'sixseven', team: SEVIX_TEAM, x: NX + 3, y: NY + 1 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      camera(0, 0, [NX, NY + 2.5], 2),
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      { type: 'show', at: 0, actor: 'sevix' },
      { type: 'explosion', at: 0.8, x: NX, y: NY, size: 2 },
      line(
        1.4,
        5,
        'narrador',
        'Al otro lado, la flota sevix llega a su hora. Pero ya no queda ninguna puerta abierta.',
      ),
      line(6.6, 3.2, 'sevix', '¡Las puertas! ¡Sin puertas no pasa la flota!'),
      line(10, 2.6, 'sevix', '¡A la colonia! ¡A la colonia!'),
      { type: 'move', at: 10.2, duration: 3, actor: 'sevix', x: NX + 14, y: NY - 2 },
      { type: 'hide', at: 13.2, actor: 'sevix' },
      line(13, 3, 'trofollo', '¿La colonia? ¿Tienen una colonia aquí?'),
      line(
        16.2,
        4.4,
        'gominolo',
        'Pues si de ahí salen, ahí hay que ir. Que padre lo sepa: esto no ha acabado.',
      ),
      { type: 'fade', at: 21, duration: 1.5, to: 1 },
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
const gateIn = (gate: Gate, op = '>=', value = 1) => ({
  type: 'count',
  player: 2,
  kind: 'teletransportador',
  region: `puerta-${gate}`,
  op,
  value,
});
const message = (text: string) => ({ type: 'message', text });

/** Lo que saca cada puerta en cada oleada, una cada minuto y medio desde el 1:30. */
const WAVES: readonly (readonly (readonly [string, number])[])[] = [
  [['sixseven', 2]],
  [
    ['sixseven', 2],
    ['orbital', 1],
  ],
  [
    ['sixseven', 3],
    ['orbital', 1],
  ],
  [
    ['sixseven', 3],
    ['punta-asteroidal', 1],
    ['orbital', 1],
  ],
  [
    ['sixseven', 3],
    ['punta-asteroidal', 1],
    ['orbital', 2],
  ],
  [
    ['ocno', 1],
    ['sixseven', 3],
    ['orbital', 2],
  ],
  [
    ['ocno', 1],
    ['sixseven', 4],
    ['punta-asteroidal', 1],
    ['orbital', 2],
  ],
  [
    ['ocno', 2],
    ['sixseven', 4],
    ['orbital', 2],
  ],
  [
    ['ocno', 2],
    ['sixseven', 4],
    ['punta-asteroidal', 2],
    ['orbital', 2],
  ],
];
const WAVE_EVERY = 90;

/** Los que llegan a defender las puertas que quedan al caer la primera y la segunda. */
const PUSH: Record<1 | 2, readonly (readonly [string, number])[]> = {
  1: [['sixseven', 2]],
  2: [
    ['ocno', 1],
    ['sixseven', 2],
    ['orbital', 1],
  ],
};

/** Los que llegan por una puerta mientras la atacan, cada 20 segundos. */
const DEFENDERS = [['sixseven', 2]] as const;
const DEFEND_EVERY = 20;

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'puertas' }],
  },
  {
    id: 'objetivos',
    name: 'Las tres puertas',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  ...GATE_IDS.flatMap((gate) =>
    WAVES.map((troops, k) => ({
      id: `oleada-${gate}-${k + 1}`,
      name: `Oleada ${k + 1} de ${GATES[gate].name.toLowerCase()}`,
      event: at(WAVE_EVERY * (k + 1)),
      conditions: [gateIn(gate)],
      actions: [...spawn(2, troops, `salida-${gate}`), charge(2, `salida-${gate}`, 'campamento')],
    })),
  ),
  // Al llegar a la puerta, por ella llegan dos Sevix a defenderla. Una sola vez por
  // puerta: se mira cada 20 segundos hasta que hay alguien tuyo. La dificultad se
  // ajustó así; saliendo cada 20 segundos mientras la atacan, el bot perdía a
  // Gominolo en seis de siete partidas.
  ...GATE_IDS.map((gate) => ({
    id: `defienden-${gate}`,
    name: `Llegan por ${GATES[gate].name.toLowerCase()} a defenderla`,
    once: true,
    event: at(DEFEND_EVERY, true),
    conditions: [
      gateIn(gate),
      { type: 'count', player: 1, kind: null, region: `puerta-${gate}`, op: '>=', value: 1 },
    ],
    actions: [
      ...spawn(2, DEFENDERS, `puerta-${gate}`),
      charge(2, `puerta-${gate}`, `puerta-${gate}`),
    ],
  })),
  // Cada puerta que cae suma una a `rotas`.
  ...GATE_IDS.map((gate) => ({
    id: `cae-${gate}`,
    name: `Cae ${GATES[gate].name.toLowerCase()}`,
    event: at(1, true),
    conditions: [gateIn(gate, '=', 0)],
    actions: [{ type: 'setVariable', name: 'rotas', op: 'add', value: 1 }],
  })),
  {
    id: 'quedan-dos',
    name: 'Quedan dos',
    event: { type: 'variable', name: 'rotas', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'quedan-dos' }],
  },
  {
    id: 'queda-una',
    name: 'Queda una',
    event: { type: 'variable', name: 'rotas', op: '=', value: 2 },
    actions: [{ type: 'dialog', dialog: 'queda-una' }],
  },
  // La flota empuja por las que quedan: llegan más a defenderlas.
  ...([1, 2] as const).flatMap((n) =>
    GATE_IDS.map((gate) => ({
      id: `empuja-${n}-${gate}`,
      name: `La flota empuja por ${GATES[gate].name.toLowerCase()} (${n === 1 ? 'quedan dos' : 'queda una'})`,
      event: { type: 'variable', name: 'rotas', op: '=', value: n },
      conditions: [gateIn(gate)],
      actions: spawn(2, PUSH[n], `puerta-${gate}`),
    })),
  ),
  {
    id: 'perla',
    name: 'Perla',
    event: { type: 'enterRegion', region: 'puerta-norte', player: 1, kind: null },
    conditions: [
      { type: 'count', player: 2, kind: 'perla', region: 'puerta-norte', op: '>=', value: 1 },
    ],
    actions: [{ type: 'dialog', dialog: 'perla' }],
  },
  {
    id: 'yeti',
    name: 'Yeti',
    event: { type: 'enterRegion', region: 'puerta-este', player: 1, kind: null },
    conditions: [
      { type: 'count', player: 2, kind: 'yeti', region: 'puerta-este', op: '>=', value: 1 },
    ],
    actions: [{ type: 'dialog', dialog: 'yeti' }],
  },
  ...[10, 5, 2, 1].map((left) => ({
    id: `quedan-${left}`,
    name: `Quedan ${left} minutos`,
    event: at((LIMIT - left) * 60),
    actions: [
      message(
        left === 1
          ? '¡Queda un minuto para que llegue la flota sevix!'
          : `Quedan ${left} minutos para que llegue la flota sevix.`,
      ),
    ],
  })),
  {
    id: 'tarde',
    name: 'La flota llega tarde',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'tarde' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/los-teletransportadores.json',
  s.map({
    name: 'Los teletransportadores',
    description: `Acto 2, misión 18. La flota sevix llega en ${LIMIT} minutos por tres puertas: Gominolo y Trofollo tienen que romperlas antes.`,
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 500, madera: 400, oro: 400 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'Los Sevix',
        team: SEVIX_TEAM,
        race: 'sevix',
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
      { type: 'timeLimit', minutes: LIMIT },
    ],
    variables: { rotas: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
