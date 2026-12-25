/**
 * M21 «La costa del oeste» (acto 3, misión 21): el desembarco de Durotan y el
 * Carterista, y la primera aldea libre de Gonzard. Las puertas malditas cierran el
 * norte de la península: se entra por mar, en dos frentes. Este es el del oeste; el
 * de Gominolo y Trofollo, por el este, es el M22.
 *
 * Uso: node tools/campaign-maps/la-costa-del-oeste.ts && npm test
 *
 * Una costa de 144 x 128, con el mar al oeste y al norte. La flota de Gonzard
 * encalla en un banco de arena: de ahí a la playa se cruza andando por agua somera,
 * con las galeras delante. Tomada la playa (la guarda la guarnición sevix, jugador 3,
 * sin IA), hay que levantar un centro urbano en el asentamiento del prado. Al norte,
 * detrás de unas peñas con dos pasos, está el cabo: la base de los Sevix (jugador 2,
 * con IA) y su teletransportador, por el que les llega gente cada pocos minutos. Se
 * gana al destruir el teletransportador y todos sus centros urbanos. El cabo también
 * se ataca desde el mar.
 *
 * Por el camino del este llegan de vez en cuando refuerzos de los Querberos (jugador
 * 4, sin IA), mientras aguante su puesto. De secundario, quemar ese puesto y liberar
 * dos caseríos, que se pasan a Durotan con sus vecinos.
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 144;
const H = 128;
const s = new Sketch(W, H, 'h', 21);
const random = seeded(2121);
const { squad } = placer(s);

// --- Sitios ---------------------------------------------------------------------

/** El banco de arena donde encalla la flota (centro) y sus radios. */
const BANK = { at: [21, 88] as Point, r: [7, 9] as Point };
/** El asentamiento del prado, para la primera aldea (esquina de arriba a la izquierda). */
const SETTLEMENT: Point = [60, 86];
/** El cabo de los Sevix: su centro urbano y su puerta. */
const TOWN: Point = [66, 20];
const GATE: Point = [44, 18];
/** El puesto de los Querberos, junto al camino del este. */
const POST: Point = [122, 84];
/** Los dos caseríos: el de la costa del sur y el del camino. */
const SOUTH: Point = [66, 114];
const EAST: Point = [98, 98];

// --- Terreno --------------------------------------------------------------------

/** Dónde empieza la tierra en cada fila (el mar está al oeste). */
const shore = (y: number): number => {
  if (y < 40) return 36 + 3 * Math.sin(y / 5) + (y < 14 ? (14 - y) * 1.5 : 0);
  if (y < 56) return 36 + 20 * Math.sin(((y - 40) / 16) * Math.PI) + (y - 40) * 0.5;
  return 44 + 3 * Math.sin((y - 56) / 9);
};
/** Dónde empieza la tierra en cada columna (el mar está también al norte). */
const northShore = (x: number): number => 8 + 2 * Math.sin(x / 9);

s.paint((x, y) => {
  const inland = Math.min(x - shore(y), (y - northShore(x)) * 1.2);
  if (inland < -3) return 'p';
  if (inland < 0) return 's';
  if (inland < 4) return 'a';
  return null;
});

// El banco de arena y el agua somera por la que se cruza hasta la playa.
s.rect([BANK.at[0], BANK.at[1] - 5, 48, BANK.at[1] + 5], 's', 'p');
s.ellipse(BANK.at[0], BANK.at[1], BANK.r[0] + 2, BANK.r[1] + 2, 's', 'p');
s.ellipse(BANK.at[0], BANK.at[1], BANK.r[0], BANK.r[1], 'a', 'sp');

// Las peñas entre el prado y el cabo, de la cala al este, con dos pasos.
/** Los dos pasos: el de la costa, junto a la cala, y el del camino. */
const COAST_PASS: Rect = [62, 51, 68, 59];
const ROAD_PASS: Rect = [100, 49, 106, 58];
// Por el oeste llegan hasta el agua honda: por la orilla no se rodean.
s.band(
  [
    [46, 53],
    [58, 54],
  ],
  [[2.6, 'r', 'has']],
);
s.band(
  [
    [58, 54],
    [80, 58],
    [104, 53],
    [124, 57],
    [W, 54],
  ],
  [[3.2, 'r', 'h']],
);
for (const [x0, y0, x1, y1] of [COAST_PASS, ROAD_PASS]) s.rect([x0, y0, x1, y1], 't', 'rh');

// Unas peñas sueltas, para que el prado no sea liso.
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [84, 76, 5, 3],
  [110, 106, 6, 4],
  [84, 112, 4, 5],
  [90, 34, 5, 4],
  [118, 30, 6, 5],
  [134, 112, 6, 6],
];
for (const [x, y, rx, ry] of ROCKS) s.ellipse(x, y, rx, ry, 'r', 'h');

// Los caminos: del prado al paso de la costa, al del camino y al este, y al sur.
const PATHS: readonly (readonly Point[])[] = [
  [
    [48, 88],
    [62, 84],
    [65, 70],
    [65, 48],
    [66, 28],
  ],
  [
    [64, 84],
    [84, 86],
    [103, 80],
    [122, 80],
    [W, 82],
  ],
  [
    [103, 80],
    [103, 46],
    [88, 28],
    [70, 26],
  ],
  [
    [62, 90],
    [68, 104],
    [68, 112],
  ],
  [
    [90, 86],
    [97, 96],
  ],
];
for (const path of PATHS) s.band(path, [[1.1, 't', 'h']]);

// Tierra pisada: el asentamiento, la base del cabo, el puesto y los caseríos.
s.ellipse(SETTLEMENT[0] + 1.5, SETTLEMENT[1] + 1.5, 5, 4, 't', 'h');
s.ellipse(TOWN[0] + 1.5, TOWN[1] + 1.5, 13, 8, 't', 'h');
s.ellipse(GATE[0] + 1.5, GATE[1] + 1.5, 5, 5, 'c', 'ha');
s.ellipse(POST[0] + 1.5, POST[1], 8, 6, 't', 'h');
s.ellipse(SOUTH[0] + 1, SOUTH[1] + 1, 7, 5, 't', 'h');
s.ellipse(EAST[0] + 1, EAST[1] + 1, 7, 5, 't', 'h');

// --- La flota de Gonzard, en el banco de arena --------------------------------------

const DUROTAN: Point = [23.5, 87.5];
const CARTERISTA: Point = [23.5, 89.5];
s.unit(1, 'durotan', ...DUROTAN);
s.unit(1, 'carterista', ...CARTERISTA);
squad(1, 'soldado', 25.5, 84.5, 8, [0, 1]);
squad(1, 'lancero', 24.5, 84.5, 3, [0, 1]);
squad(1, 'arquero', 22.5, 85.5, 6, [0, 1]);
squad(1, 'pistolero', 21.5, 87.5, 3, [0, 1]);
squad(1, 'sanitas', 20.5, 88.5, 1);
squad(1, 'aldeano', 17.5, 85.5, 6, [0, 1]);
squad(1, 'aldeano', 16.5, 86.5, 4, [0, 1]);
for (const [x, y] of [
  [33.5, 78.5],
  [35.5, 80.5],
  [33.5, 97.5],
  [35.5, 95.5],
] as const) {
  s.ship(1, 'galera', x, y);
}

// --- La playa y su guardia (guarnición) ----------------------------------------------

squad(3, 'sixseven', 47.5, 84.5, 8, [0, 1]);
squad(3, 'punta-asteroidal', 48.5, 86.5, 4, [0, 1]);
squad(3, 'orbital', 49.5, 84.5, 5, [0, 1.5]);
squad(3, 'ocno', 51.5, 87.5, 1);

// --- El prado: el asentamiento y sus recursos ------------------------------------------

s.node('asentamiento', ...SETTLEMENT);
s.node('mina-oro', 70, 92, { amount: 3000 });
s.node('mina-oro', 56, 76, { amount: 2500 });
s.node('mina-oro', 84, 92, { amount: 2500 });
for (const [x, y] of [
  [56, 94],
  [57, 95],
  [58, 94],
  [59, 95],
  [57, 93],
  [60, 94],
] as const) {
  s.node('arbusto-bayas', x, y);
}
for (const [x, y] of [
  [40, 72],
  [38, 74],
  [41, 104],
  [39, 106],
  [38, 102],
  [30, 70],
] as const) {
  s.node('pez', x, y);
}
for (const [x, y] of [
  [76, 80],
  [78, 81],
  [77, 78],
  [80, 100],
  [78, 102],
] as const) {
  s.unit(0, 'ciervo', x + 0.5, y + 0.5);
}

// --- Los caseríos: casas, granjas y su guardia ----------------------------------------

/** Lo que tiene cada caserío: sus vecinos salen al liberarlo. */
const hamlet = ([x, y]: Point) => {
  s.building(3, 'granero', x, y);
  s.building(3, 'casa', x - 4, y - 1);
  s.building(3, 'casa', x + 4, y + 2);
  s.building(3, 'granja', x - 1, y + 3);
  s.building(3, 'granja', x + 3, y - 2);
};
hamlet(SOUTH);
hamlet(EAST);
squad(3, 'sixseven', SOUTH[0] - 2.5, SOUTH[1] - 3.5, 3);
squad(3, 'orbital', SOUTH[0] - 1.5, SOUTH[1] - 2.5, 2);
squad(3, 'sixseven', EAST[0] - 4.5, EAST[1] - 3.5, 4);
squad(3, 'punta-asteroidal', EAST[0] - 3.5, EAST[1] - 2.5, 2);
squad(3, 'orbital', EAST[0] - 1.5, EAST[1] - 4.5, 2);

// --- Los pasos del cabo: dos torres y guardia en cada uno -------------------------------

const guardPass = ([x0, y0, x1]: Rect) => {
  const mid = (x0 + x1 + 1) / 2;
  s.building(3, 'torre', x0 - 2, y0 - 5);
  s.building(3, 'torre', x1 + 1, y0 - 5);
  squad(3, 'sixseven', mid - 2, y0 - 1.5, 4);
  squad(3, 'punta-asteroidal', mid - 1, y0 - 2.5, 2);
  squad(3, 'orbital', mid - 2, y0 - 4.5, 3, [1.5, 0]);
};
guardPass(COAST_PASS);
guardPass(ROAD_PASS);

// --- El cabo: la base de los Sevix --------------------------------------------------

s.building(2, 'centro-urbano', ...TOWN);
s.building(2, 'teletransportador', ...GATE);
s.building(2, 'cuartel', 74, 14);
s.building(2, 'almacen', 58, 14);
s.building(2, 'granero', 76, 24);
for (const [x, y] of [
  [56, 22],
  [60, 28],
  [54, 27],
  [80, 18],
  [70, 12],
  [84, 22],
] as const) {
  s.building(2, 'casa', x, y);
}
for (const [x, y] of [
  [74, 28],
  [78, 28],
  [80, 24],
] as const) {
  s.building(2, 'granja', x, y);
}
s.dock(2, 54, 45);
s.node('mina-oro', 56, 17, { amount: 3000 });
s.node('mina-oro', 90, 18, { amount: 3000 });
s.node('mina-oro', 106, 36, { amount: 3000 });
squad(2, 'aldeano', 64.5, 25.5, 3);
squad(2, 'aldeano', 58.5, 17.5, 3);
squad(2, 'aldeano', 76.5, 27.5, 3);
const PERLA: Point = [69.5, 25.5];
squad(2, 'perla', PERLA[0], PERLA[1], 1);
squad(2, 'sixseven', 50.5, 19.5, 3, [0, 1]);
squad(2, 'orbital', 51.5, 19.5, 2, [0, 1.5]);

// --- El puesto de los Querberos, en el camino del este ------------------------------------

s.building(4, 'cuartel', POST[0], POST[1] - 1);
s.building(4, 'casa', POST[0] + 5, POST[1] - 1);
s.building(4, 'casa', POST[0] + 5, POST[1] + 3);
s.building(4, 'torre', POST[0] - 4, POST[1] - 1);
squad(4, 'acolito-despertado', POST[0] - 3.5, POST[1] + 2.5, 5);
squad(4, 'sangriento', POST[0] - 2.5, POST[1] + 3.5, 3);
squad(4, 'blodpum', POST[0] - 1.5, POST[1] + 4.5, 3);

// --- Bosques ----------------------------------------------------------------------

s.forest(50, 70, 5, 7, 0.7);
s.forest(76, 70, 8, 5, 0.7);
s.forest(54, 104, 6, 6, 0.7);
s.forest(84, 102, 5, 5, 0.6);
s.forest(116, 68, 10, 6, 0.65);
s.forest(112, 118, 12, 6, 0.65);
s.forest(90, 122, 8, 4, 0.6);
s.forest(134, 98, 8, 6, 0.6);
s.forest(92, 44, 7, 5, 0.65);
s.forest(84, 12, 6, 3, 0.65);
s.forest(76, 40, 7, 6, 0.65);
s.forest(108, 20, 7, 7, 0.65);
s.forest(130, 40, 9, 8, 0.65);
s.forest(130, 16, 10, 6, 0.6);
for (let k = 0; k < 60; k++) {
  const x = Math.floor(random() * W);
  const y = Math.floor(random() * H);
  if (s.at(x, y) !== 'h') continue;
  if (Math.hypot(x - SETTLEMENT[0], y - SETTLEMENT[1]) < 10) continue;
  s.node('arbol', x, y, { strict: false });
}

// --- Alturas: el prado sube poco a poco; el cabo y las peñas, en alto ----------------------

const heights = s.heights((x, y) => {
  const inland = Math.min(x - shore(y), y - northShore(x));
  if (inland < 4) return 0;
  const t = s.inside(x, y) ? s.at(x, y) : s.at(Math.min(x, W - 1), Math.min(y, H - 1));
  const base = y < 46 ? 2 : 1;
  if (t === 'r') return base + 2;
  return base;
});

// --- Misión -----------------------------------------------------------------------

/** Segundos entre dos llegadas por el teletransportador, y entre dos de los Querberos. */
const GATE_EVERY = 240;
const QUERBEROS_FIRST = 600;
const QUERBEROS_EVERY = 300;
/** Las velas moradas: cada cuánto salen barcos sevix de su muelle. */
const SAILS_EVERY = 420;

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
  region('banco', 'El banco de arena', around(BANK.at, 8, 10)),
  region('playa', 'La playa', [42, 80, 53, 96]),
  region('prado', 'El prado del asentamiento', around([61.5, 87.5], 9, 8)),
  region('puerta', 'El teletransportador del cabo', around([45.5, 19.5], 5)),
  region('cabo', 'El cabo de los Sevix', [38, 10, 92, 44]),
  region('caserio-sur', 'El caserío del sur', around([SOUTH[0] + 1, SOUTH[1] + 1], 8, 7)),
  region('caserio-este', 'El caserío del camino', around([EAST[0] + 1, EAST[1] + 1], 8, 7)),
  region('puesto', 'El puesto querbero', around([POST[0] + 1.5, POST[1] + 1], 9, 7)),
  region('camino-este', 'El final del camino', [136, 78, 142, 85]),
  region('mar-cabo', 'El mar del cabo', [24, 44, 32, 52]),
  region('bahia', 'La bahía', [30, 74, 38, 82]),
];

const objectives = [
  {
    id: 'playa',
    text: 'Toma la playa: cruza por el agua somera y acaba con la guardia sevix',
    type: 'variable',
    name: 'fase',
    op: '>=',
    value: 1,
  },
  {
    id: 'aldea',
    text: 'Levanta un centro urbano: la primera aldea libre de Gonzard',
    type: 'build',
    kind: 'centro-urbano',
    count: 1,
    hidden: true,
  },
  {
    id: 'puerta',
    text: 'Destruye el teletransportador del cabo: por él les llega gente',
    type: 'destroy',
    player: 2,
    kind: 'teletransportador',
    hidden: true,
  },
  {
    id: 'cabo',
    text: 'Destruye todos los centros urbanos de los Sevix',
    type: 'destroy',
    player: 2,
    kind: 'centro-urbano',
    hidden: true,
  },
  {
    id: 'caserios',
    text: 'Libera los dos caseríos: sus vecinos se unirán a ti',
    type: 'variable',
    name: 'caserios',
    op: '>=',
    value: 2,
    optional: true,
    hidden: true,
  },
  {
    id: 'puesto',
    text: 'Quema el cuartel de los Querberos, en el camino del este: dejarán de venir',
    type: 'destroy',
    player: 4,
    kind: 'cuartel',
    optional: true,
    hidden: true,
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'carterista', name: 'Carterista', portrait: { unit: 'carterista', team: 'azul' } },
  { id: 'vecina', name: 'Vecina', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'vecino', name: 'Vecino', portrait: { unit: 'aldeano', team: 'azul' } },
  { id: 'sevix', name: 'Sixseven', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
  { id: 'perla', name: 'Perla', portrait: { unit: 'perla', team: SEVIX_TEAM } },
  { id: 'emisario', name: 'Emisario querbero', portrait: { unit: 'portaplagas', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'A la playa',
    [
      'narrador',
      'Empieza el acto 3, el más difícil de todos. Guarda la partida a menudo: aquí nadie regala nada.',
    ],
    [
      'carterista',
      'De aquí a la playa cubre por la rodilla: se cruza andando. Pero sus Orbitales tiran de lejos.',
    ],
    [
      'durotan',
      'Pues las galeras, delante, que limpien la orilla. Y los aldeanos, aquí, hasta que sea nuestra.',
    ],
  ),
  dialog(
    'playa',
    'La playa es nuestra',
    ['durotan', 'La playa es nuestra. Arriba, en el prado, hay un asentamiento de los de antes.'],
    ['carterista', 'El centro urbano, lo primero. Luego, el cuartel. Y no te fíes: nos han visto.'],
    [
      'durotan',
      '¿Y esa puerta del cabo? Cada pocos minutos saldrá más gente de ella. No podemos dormirnos.',
    ],
    [
      'carterista',
      'Hay dos pasos entre las peñas, con torres. O por mar: con un muelle, haremos más galeras.',
    ],
  ),
  dialog(
    'fundada',
    'La primera aldea',
    ['durotan', 'Primera aldea libre de Gonzard. Que se vea el humo desde lejos.'],
    [
      'carterista',
      'Por aquí hay dos caseríos con guardia sevix, uno al sur y otro en el camino. Los vecinos nos ayudarán.',
    ],
  ),
  dialog(
    'querberos',
    'Refuerzos querberos',
    ['carterista', '¡Por el camino del este! Esos no son Sevix, primo: ¡son Querberos!'],
    [
      'durotan',
      'Se cubren las espaldas. Tienen un puesto en ese camino: si arde su cuartel, no vendrán más.',
    ],
  ),
  dialog('sin-puesto', 'El camino, cortado', [
    'carterista',
    'El puesto querbero arde. Por ese camino ya no viene nadie.',
  ]),
  dialog(
    'caserio-sur',
    'El caserío del sur',
    ['vecina', '¿Durotan? ¿El hijo del señor feudal? ¡Si nos dijeron que se lo tragó el mar!'],
    ['durotan', 'Lo intentó. Coged lo que tengáis: hoy se come en vuestra mesa.'],
  ),
  dialog(
    'caserio-este',
    'El caserío del camino',
    ['vecino', 'Años sembrando para ellos. Hoy la cosecha es vuestra, señor.'],
    ['carterista', 'De todos, como antes. Y a mí no me mires así, que hoy no he cogido nada.'],
  ),
  dialog('velas', 'Velas moradas', [
    'carterista',
    '¡Velas moradas! Salen de su muelle y vienen a la bahía. ¡Cuidado con los barcos!',
  ]),
  dialog(
    'cabo',
    'El cabo',
    ['perla', 'Six… seven. La costa es nuestra, calvito. Llegas unos años tarde.'],
    ['durotan', 'Los que hagan falta. Esta calva ya estaba aquí antes que vosotros.'],
  ),
  dialog(
    'puerta-rota',
    'La puerta se apaga',
    ['carterista', '¡La puerta se apaga! Ya no les llega nadie por ahí.'],
    ['durotan', 'Pues los que quedan son los que hay.'],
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

const GATE_CENTRE: Point = [GATE[0] + 1.5, GATE[1] + 1.5];
/** Los barcos de la entrada: de dónde vienen y dónde encallan. */
const SHIPS = [
  { id: 'barco-1', from: [3, 74], to: [18, 79] },
  { id: 'barco-2', from: [2, 84], to: [12.5, 87] },
  { id: 'barco-3', from: [3, 98], to: [18, 98] },
] as const satisfies readonly { id: string; from: Point; to: Point }[];

const cinematics = [
  {
    id: 'entrada',
    name: 'Dos frentes',
    actors: [
      ...SHIPS.map((b) => ({
        id: b.id,
        kind: 'galera',
        team: 'azul',
        x: b.from[0],
        y: b.from[1],
      })),
      { id: 'durotan', kind: 'durotan', team: 'azul', x: DUROTAN[0], y: DUROTAN[1], fromMap: true },
      {
        id: 'carterista',
        kind: 'carterista',
        team: 'azul',
        x: CARTERISTA[0],
        y: CARTERISTA[1],
        fromMap: true,
      },
    ],
    events: [
      fade(0, 0, 1),
      line(0.8, 3.4, 'narrador', 'Acto 3. La reconquista de Gonzard.'),
      fade(4, 2, 0),
      camera(0, 0, [8, 86], 1),
      camera(5, 9, [18, 88], 1),
      ...SHIPS.flatMap((b, k) => [show(0, b.id), move(4.2 + k * 0.3, 11, b.id, b.to)]),
      line(
        5,
        6,
        'narrador',
        'Las puertas malditas siguen cerrando el norte de la península. A Gonzard solo se puede entrar por mar.',
      ),
      line(
        11.4,
        5.6,
        'narrador',
        'Así que hay dos frentes: Gominolo y Trofollo, por el este. Durotan y el Carterista, por el oeste.',
      ),
      show(15, 'durotan'),
      show(15, 'carterista'),
      camera(16.8, 2.6, [23.5, 88], 2),
      line(17.8, 3, 'carterista', '¿Cuántos años hace que no pisas esta playa, primo?'),
      line(
        21.2,
        4.2,
        'durotan',
        'Los mismos que llevan aquí los Querberos. Calvo me fui y calvo vuelvo.',
      ),
      camera(25.8, 3.4, [47.5, 88], 1),
      line(
        26.4,
        4.4,
        'carterista',
        'Pues nos esperaban. Ahora la guardia de la costa es de los Sevix.',
      ),
      camera(31.2, 4.6, GATE_CENTRE, 1),
      line(
        31.8,
        5,
        'carterista',
        'Y en el cabo han levantado una de sus puertas. Por ahí entran los que faltan.',
      ),
      camera(37.2, 3, [23.5, 88], 2),
      line(
        38.4,
        4.6,
        'durotan',
        'Una playa, una aldea y una puerta. Por ese orden. ¡Gonzard, conmigo!',
      ),
      fade(43.2, 1.2, 1),
    ],
  },
  {
    id: 'humo',
    name: 'Humo en el prado',
    actors: [
      { id: 'perla', kind: 'perla', team: SEVIX_TEAM, x: 49.5, y: 23.5 },
      { id: 'emisario', kind: 'portaplagas', team: 'rojo', x: 52.5, y: 24.5 },
      { id: 'sevix-1', kind: 'sixseven', team: SEVIX_TEAM, x: 46.5, y: 22.5 },
      { id: 'sevix-2', kind: 'orbital', team: SEVIX_TEAM, x: 45, y: 23 },
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1, 0),
      camera(0, 0, [50, 23], 2),
      show(0, 'perla'),
      show(0, 'emisario'),
      line(0.8, 3.8, 'emisario', 'Humo en el prado del oeste. Hacía años que ahí no vivía nadie.'),
      line(5, 3.2, 'perla', 'Vive alguien. Es calvo y viene con prisa.'),
      line(8.6, 3.8, 'emisario', 'LaYahYah pagará bien por esa calva. Os mando a los míos.'),
      { type: 'explosion', at: 12.4, x: GATE_CENTRE[0], y: GATE_CENTRE[1] + 1.4, size: 0.6 },
      show(12.5, 'sevix-1'),
      show(12.5, 'sevix-2'),
      line(12.8, 3, 'perla', 'Y yo, a los que hagan falta. Six… seven.'),
      move(13, 3, 'sevix-1', [54, 26]),
      move(13.2, 3, 'sevix-2', [53, 27]),
      fade(16, 1, 1),
    ],
  },
  {
    id: 'final',
    name: 'La primera aldea',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 47.5, y: 24 },
      { id: 'carterista', kind: 'carterista', team: 'azul', x: 49, y: 25 },
    ],
    events: [
      fade(0, 0, 1),
      fade(0, 1.5, 0),
      camera(0, 0, [47.5, 23], 2),
      show(0, 'durotan'),
      show(0, 'carterista'),
      { type: 'explosion', at: 0.8, x: GATE_CENTRE[0], y: GATE_CENTRE[1], size: 2 },
      line(1.4, 4.4, 'narrador', 'El cabo cae, y la costa del oeste vuelve a ser de Gonzard.'),
      line(6.2, 3.8, 'carterista', 'Una aldea libre. Nos quedan… bueno, todas las demás.'),
      line(10.4, 3.4, 'durotan', 'Si nosotros estamos aquí, ellos también habrán llegado.'),
      line(14.2, 4, 'carterista', '¿Tus hijos? Tienen tu cabeza dura. Seguro que ya van ganando.'),
      camera(18.6, 7, [118, 70], 0.5),
      line(
        19,
        5.6,
        'narrador',
        'Al otro lado de la península, esa misma noche, otros barcos se acercan con los faroles apagados.',
      ),
      fade(25, 1.5, 1),
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (player: number, troops: readonly (readonly [string, number])[], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const charge = (player: number, from: string, to: string, kind: string | null = null) => ({
  type: 'order',
  player,
  kind,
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
const count = (
  player: number,
  kind: string | null,
  where: string | null,
  op: string,
  value: number,
) => ({ type: 'count', player, kind, region: where, op, value });
const reveal = (objective: string) => ({ type: 'showObjective', objective });

/** Al caer la guardia de un caserío, sus casas y sus vecinos se pasan a Durotan. */
const free = (place: string, name: string) => ({
  id: `libre-${place}`,
  name: `${name}, libre`,
  event: at(1, true),
  conditions: [count(3, null, place, '=', 0), count(1, null, place, '>=', 1)],
  actions: [
    { type: 'changeOwner', player: 3, kind: null, region: place, to: 1, buildings: true },
    ...spawn(1, [['aldeano', 4]], place),
    add('caserios', 1),
    say(place),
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
    // Con la misma condición que cumple su objetivo, para que los siguientes salgan a la vez.
    id: 'playa',
    name: 'La playa, tomada',
    event: at(1, true),
    conditions: [count(3, null, 'playa', '=', 0), count(1, null, 'playa', '>=', 1)],
    actions: [set('fase', 1), ...['aldea', 'puerta', 'cabo'].map(reveal), say('playa')],
  },
  {
    id: 'fundada',
    name: 'La primera aldea',
    event: { type: 'buildingBuilt', player: 1, kind: 'centro-urbano' },
    actions: [
      set('fundada', 1),
      reveal('caserios'),
      { type: 'cinematic', cinematic: 'humo' },
      say('fundada'),
    ],
  },
  free('caserio-sur', 'El caserío del sur'),
  free('caserio-este', 'El caserío del camino'),
  {
    // Entran por la puerta y se quedan con la IA de los Sevix, que los manda.
    id: 'llegan',
    name: 'Llegan Sevix por el teletransportador',
    event: at(GATE_EVERY, true),
    once: false,
    conditions: [count(2, 'teletransportador', null, '>=', 1), variable('minuto', '>=', 7)],
    actions: spawn(
      2,
      [
        ['sixseven', 2],
        ['orbital', 1],
      ],
      'puerta',
    ),
  },
  {
    id: 'querberos',
    name: 'Los primeros Querberos',
    event: at(QUERBEROS_FIRST),
    conditions: [count(4, 'cuartel', null, '>=', 1)],
    actions: [
      ...spawn(
        4,
        [
          ['acolito-despertado', 3],
          ['blodpum', 2],
        ],
        'camino-este',
      ),
      charge(4, 'camino-este', 'prado'),
      reveal('puesto'),
      say('querberos'),
    ],
  },
  {
    id: 'mas-querberos',
    name: 'Más Querberos, mientras aguante su cuartel',
    event: at(QUERBEROS_EVERY, true),
    once: false,
    conditions: [count(4, 'cuartel', null, '>=', 1), variable('minuto', '>=', 14)],
    actions: [
      ...spawn(
        4,
        [
          ['acolito-despertado', 3],
          ['sangriento', 2],
          ['blodpum', 2],
          ['portaplagas', 1],
        ],
        'camino-este',
      ),
      charge(4, 'camino-este', 'prado'),
      message('Llegan más Querberos por el camino del este'),
    ],
  },
  {
    id: 'minuto',
    name: 'Los minutos que lleva',
    event: at(60, true),
    once: false,
    actions: [add('minuto', 1)],
  },
  {
    id: 'sin-puesto',
    name: 'El cuartel querbero, quemado',
    event: at(1, true),
    conditions: [count(4, 'cuartel', null, '=', 0)],
    actions: [reveal('puesto'), say('sin-puesto')],
  },
  {
    id: 'velas',
    name: 'Barcos sevix, mientras tengan muelle',
    event: at(SAILS_EVERY, true),
    once: false,
    conditions: [count(2, 'muelle', null, '>=', 1), variable('fase', '>=', 1)],
    actions: [
      ...spawn(2, [['barco-sevix', 2]], 'mar-cabo'),
      charge(2, 'mar-cabo', 'bahia', 'barco-sevix'),
      say('velas'),
    ],
  },
  {
    id: 'cabo',
    name: 'Durotan llega al cabo',
    event: { type: 'enterRegion', region: 'cabo', player: 1, kind: 'durotan' },
    conditions: [count(2, 'perla', null, '>=', 1)],
    actions: [say('cabo')],
  },
  {
    id: 'puerta-rota',
    name: 'El teletransportador, destruido',
    event: at(1, true),
    conditions: [count(2, 'teletransportador', null, '=', 0)],
    actions: [say('puerta-rota')],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

// Su campo de tiro y su establo, al final, cuando ya está todo colocado.
s.buildingNear(2, 'campo-de-tiro', 72, 18);
s.buildingNear(2, 'establo', 78, 14);

// Los caseríos son de Gonzard: la guarnición solo ha puesto las torres.
s.builtBy('sergones', (b) => b.owner === 3 && b.kind !== 'torre');

writeMap(
  'src/data/campaigns/durotan/la-costa-del-oeste.json',
  s.map({
    name: 'La costa del oeste',
    description:
      'Acto 3, misión 21. Durotan y el Carterista vuelven a Gonzard por mar. Hay que tomar la playa, levantar la primera aldea libre y acabar con la base que tienen los Sevix en el cabo, con su teletransportador.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 500, madera: 700, oro: 600 },
        ai: null,
        age: 'etapa-serrana',
      },
      {
        id: 2,
        name: 'Los Sevix del cabo',
        team: SEVIX_TEAM,
        race: 'sevix',
        side: 2,
        resources: { comida: 250, madera: 250, oro: 200 },
        ai: 'normal',
        age: 'etapa-serrana',
      },
      {
        id: 3,
        name: 'La guarnición de la costa',
        team: SEVIX_TEAM,
        race: 'sevix',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'etapa-serrana',
      },
      {
        id: 4,
        name: 'El puesto querbero',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'etapa-serrana',
      },
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'durotan' },
      { type: 'lose', kind: 'carterista' },
    ],
    variables: { fase: 0, fundada: 0, caserios: 0, minuto: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
