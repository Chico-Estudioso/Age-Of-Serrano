/**
 * M12, misión 10 «Los tótems de RolCa» (acto 2, sabotaje). En el bosque del
 * Khan (el terreno, en bosque-del-khan.ts), RolCa, el cocinero de la manada,
 * está bajo el control del culto: guarda tres tótems, uno en cada claro del
 * norte. Al romper los tres vuelve en sí y se une a Durotan.
 *
 * Uso: node tools/campaign-maps/los-totems-de-rolca.ts && npm test
 *
 * - Durotan acampa en el claro grande del sur. Los Querberos (jugador 2, sin IA)
 *   tienen los tótems, su guardia (con lobos controlados: 18, 23 y 26, de oeste a
 *   este) y a RolCa. Cada minuto, el tótem que sigue en pie repone su guardia con
 *   dos acólitos (hasta su número de salida): hay que juntar tropa e ir con todo.
 * - RolCa hace la ronda de claro en claro (monta guardia un rato en cada uno) y,
 *   si entras en un claro con tótem, corre a defenderlo. Si cae, a los 25 segundos el tótem lo levanta otra vez
 *   en otro claro con tótem: no hay que matarlo, sino quitárselo de en medio.
 * - Cada claro con tótem manda querberos al campamento cada dos minutos y medio
 *   (desde el minuto 10, con un blodpum; desde el 20, también con un portaplagas).
 * - Dura unos 30–40 minutos (se ajustó con un bot y con la IA jugando por Gonzard).
 * - Se gana al romper los tres (cinemática «RolCa vuelve en sí»); se pierde si
 *   cae Durotan.
 */
import { CLEARINGS, H, paintForest, W } from './bosque-del-khan.ts';
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';

const s = new Sketch(W, H, 'h', 12);
paintForest(s, seeded(1212));

const CLAROS = ['claro-1', 'claro-2', 'claro-3'] as const;
type Claro = (typeof CLAROS)[number];
/** Dónde está cada tótem (2 x 2, en el centro de su claro). */
const TOTEM: Record<Claro, Point> = {
  'claro-1': [CLEARINGS['claro-1'].at[0] - 1, CLEARINGS['claro-1'].at[1] - 1],
  'claro-2': [CLEARINGS['claro-2'].at[0] - 1, CLEARINGS['claro-2'].at[1] - 1],
  'claro-3': [CLEARINGS['claro-3'].at[0] - 1, CLEARINGS['claro-3'].at[1] - 1],
};
/** Por dónde salen las incursiones de cada claro: el camino hacia el cruce, ya fuera del claro. */
const EXIT: Record<Claro, Rect> = {
  'claro-1': [30, 41, 34, 45],
  'claro-2': [59, 27, 63, 31],
  'claro-3': [94, 41, 98, 45],
};
const NAMES: Record<Claro, string> = {
  'claro-1': 'El claro del oeste',
  'claro-2': 'El claro del norte',
  'claro-3': 'El claro del este',
};

// --- Los claros de los tótems -------------------------------------------------

for (const claro of CLAROS) {
  const [x, y] = TOTEM[claro];
  // Tierra pisada alrededor del tótem.
  s.ellipse(x + 1, y + 1, 3.2, 3.2, 't', 'h');
  s.building(2, 'totem-del-culto', x, y);
}

// La guardia de cada claro (más grande cuanto más al este) y lobos con los ojos
// rojos: en tres corros alrededor del tótem.
const SPOTS: Point[] = [
  ...Array.from({ length: 8 }, (_, k): Point => [
    3 * Math.cos((k * Math.PI) / 4),
    3 * Math.sin((k * Math.PI) / 4),
  ]),
  ...Array.from({ length: 12 }, (_, k): Point => [
    5 * Math.cos(((k + 0.5) * Math.PI) / 6),
    5 * Math.sin(((k + 0.5) * Math.PI) / 6),
  ]),
  // Un tercer corro, solo por el lado norte (al sur están las minas de oro).
  ...Array.from({ length: 14 }, (_, k): Point => [
    7 * Math.cos(Math.PI + (k * Math.PI) / 13),
    7 * Math.sin(Math.PI + (k * Math.PI) / 13),
  ]),
];
const guard = (claro: Claro, troops: readonly (readonly [string, number])[]) => {
  const [x, y] = TOTEM[claro];
  let k = 0;
  for (const [kind, count] of troops) {
    for (let n = 0; n < count; n++) {
      const [dx, dy] = SPOTS[k++]!;
      s.unit(2, kind, Math.round((x + 1 + dx) * 2) / 2, Math.round((y + 1 + dy) * 2) / 2);
    }
  }
};
const GUARDS: Record<Claro, readonly (readonly [string, number])[]> = {
  'claro-1': [
    ['acolito-despertado', 8],
    ['sangriento', 3],
    ['can', 2],
    ['colmillar', 3],
    ['blodpum', 2],
  ],
  'claro-2': [
    ['acolito-despertado', 8],
    ['sangriento', 4],
    ['can', 2],
    ['colmillar', 4],
    ['blodpum', 3],
    ['colmillo-alto', 1],
    ['portaplagas', 1],
  ],
  'claro-3': [
    ['acolito-despertado', 9],
    ['sangriento', 4],
    ['colmillar', 3],
    ['blodpum', 4],
    ['can', 2],
    ['portaplagas', 3],
    ['colmillo-alto', 1],
  ],
};
for (const claro of CLAROS) guard(claro, GUARDS[claro]);
const guardSize = (claro: Claro) => GUARDS[claro].reduce((n, [, k]) => n + k, 0);
// RolCa empieza en el claro del norte.
const ROLCA: Point = [CLEARINGS['claro-2'].at[0] + 0.5, CLEARINGS['claro-2'].at[1] + 4.5];
s.unit(2, 'rolca', ROLCA[0], ROLCA[1]);

// --- El campamento de Durotan -------------------------------------------------

const [CX, CY] = CLEARINGS.campamento.at;
s.building(1, 'centro-urbano', CX - 2, CY - 2);
s.building(1, 'casa', CX - 8, CY - 5);
s.building(1, 'casa', CX - 8, CY + 2);
s.building(1, 'casa', CX + 6, CY - 5);
s.building(1, 'cuartel', CX + 5, CY + 1);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro, junto al cuartel.
s.buildingNear(1, 'establo', CX + 5, CY + 1);
s.buildingNear(1, 'campo-de-tiro', CX + 5, CY + 1);
s.buildingNear(1, 'herreria', CX + 5, CY + 1);
s.building(1, 'almacen', CX - 5, CY + 7);
s.building(1, 'granja', CX - 1, CY + 6);
s.building(1, 'granja', CX + 2, CY + 6);

const DUROTAN: Point = [CX + 0.5, CY - 4.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'aldeano', CX - 3.5, CY + 2.5, 5);
s.row(1, 'aldeano', CX - 3.5, CY + 3.5, 5);
s.row(1, 'soldado', CX - 3.5, CY - 7.5, 4);
s.row(1, 'lancero', CX - 3.5, CY - 6.5, 2);
s.row(1, 'arquero', CX - 1.5, CY - 6.5, 2);

// --- Recursos -------------------------------------------------------------

s.node('mina-oro', CX - 10, CY - 1, { amount: 2500 });
s.node('mina-oro', CX + 9, CY + 5, { amount: 2000 });
for (const [x, y] of [
  [CX + 6, CY - 9],
  [CX + 7, CY - 8],
  [CX + 5, CY - 8],
  [CX + 6, CY - 7],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.node('carne', CX - 9, CY + 7);
s.node('carne', CX + 8, CY + 9);
// Un poco de oro y comida en los claros y en el cruce, para quien se adelante.
s.node('mina-oro', CLEARINGS['claro-1'].at[0] + 3, CLEARINGS['claro-1'].at[1] + 4);
s.node('mina-oro', CLEARINGS['claro-3'].at[0] - 5, CLEARINGS['claro-3'].at[1] + 4);
s.node('mina-oro', CLEARINGS.cruce.at[0] + 3, CLEARINGS.cruce.at[1] - 3, { amount: 1500 });
for (const [x, y] of [
  [CLEARINGS.cruce.at[0] - 4, CLEARINGS.cruce.at[1] + 2],
  [CLEARINGS.cruce.at[0] - 4, CLEARINGS.cruce.at[1] + 3],
  [CLEARINGS.cruce.at[0] - 3, CLEARINGS.cruce.at[1] + 4],
] as const) {
  s.node('arbusto-bayas', x, y);
}

const heights = s.heights(() => 0);

// --- Misión ---------------------------------------------------------------

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});
const around = (id: string, name: string, [x, y]: Point, r: number) =>
  region(id, name, [x - r, y - r, x + r - 1, y + r - 1]);

const regions = [
  around('campamento', 'El campamento de Durotan', CLEARINGS.campamento.at, 13),
  around('cruce', 'El cruce', CLEARINGS.cruce.at, 6),
  ...CLAROS.map((claro) => around(claro, NAMES[claro], CLEARINGS[claro].at, 9)),
  ...CLAROS.map((claro) =>
    region(`sale-${claro}`, `Salen de ${NAMES[claro].toLowerCase()}`, EXIT[claro]),
  ),
];

const objectives = [
  {
    id: 'totems',
    text: 'Rompe los tres tótems del culto (las flechas casi no les hacen nada)',
    type: 'destroy',
    player: 2,
    kind: 'totem-del-culto',
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'lobo', name: 'Lobo de la linde', portrait: { unit: 'can', team: 'verde' } },
  { id: 'rolca', name: 'RolCa', portrait: { unit: 'rolca', team: 'rojo' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Los tótems',
    [
      'lobo',
      'Ese que ronda los claros es RolCa, el cocinero de la manada. Nos daba de comer a todos.',
    ],
    ['durotan', 'Pues ahora tiene los ojos rojos, como los vuestros en la linde.'],
    [
      'lobo',
      'Son los tótems del culto. Hay uno en cada claro del norte: si los rompéis, quizá vuelva en sí.',
    ],
    ['durotan', 'Las flechas no les hacen nada. Habrá que llegar hasta ellos.'],
    ['lobo', 'Y cada tótem llama a su guardia. Si vais a medias, la repone antes de que volváis.'],
  ),
  dialog('rolca', '¡Fuera de mi cocina!', [
    'rolca',
    '¡Fuera de mi cocina! ¡Nadie toca los tótems!',
  ]),
  dialog(
    'tumbado',
    'RolCa, tumbado',
    ['lobo', '¡No lo matéis! Bueno… mientras quede un tótem, lo volverá a levantar.'],
    ['durotan', 'Entonces, a por los tótems mientras está en el suelo.'],
  ),
  dialog('levanta', 'RolCa se levanta', [
    'lobo',
    'Ya está otra vez en pie, junto a otro tótem. ¡Daos prisa!',
  ]),
  dialog(
    'querberos',
    'Querberos de los claros',
    ['lobo', 'Salen querberos de los claros, camino del campamento.'],
    ['durotan', 'Mientras haya tótems, seguirán viniendo. Que alguien se quede a defender.'],
  ),
  dialog(
    'primero',
    'Un tótem menos',
    ['rolca', 'Mi cabeza… ¿Quién ha apagado el horno?'],
    ['durotan', '¡Se le está pasando! A por el siguiente.'],
  ),
  dialog(
    'segundo',
    'Solo queda uno',
    ['rolca', 'Huele a… ¿pizza? ¡No! ¡Proteged el último tótem!'],
    ['lobo', '¡Ya casi lo tenemos!'],
  ),
  dialog(
    'llama',
    'El tótem llama a su guardia',
    ['lobo', '¿Lo habéis visto? El tótem ha llamado a más guardia.'],
    ['durotan', 'Entonces, nada de ir de a poco: juntamos tropa y vamos con todo.'],
  ),
  dialog('tarde', 'Blodpums', ['lobo', 'El culto se impacienta: ahora vienen también blodpums.']),
  dialog(
    'muy-tarde',
    'Portaplagas',
    ['lobo', '¡Portaplagas por los caminos! El culto ya no se guarda nada.'],
    ['durotan', 'Cuanto más tardemos, peor. A por esos tótems.'],
  ),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const [MX, MY] = CLEARINGS.cruce.at;
const cinematics = [
  {
    id: 'giro',
    name: 'RolCa vuelve en sí',
    actors: [
      { id: 'rolca-rojo', kind: 'rolca', team: 'rojo', x: MX + 0.5, y: MY - 7 },
      { id: 'rolca', kind: 'rolca', team: 'verde', x: MX + 0.5, y: MY - 1 },
      { id: 'durotan', kind: 'durotan', team: 'azul', x: MX - 1, y: MY + 1.5 },
      { id: 'lobo', kind: 'can', team: 'verde', x: MX + 1, y: MY + 2.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: MX, y: MY + 0.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'rolca-rojo' },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'lobo' },
      line(
        0.8,
        4.2,
        'narrador',
        'Al caer el último tótem, RolCa bajó del norte tambaleándose, como quien despierta de un sueño muy largo.',
      ),
      { type: 'move', at: 1, duration: 4.6, actor: 'rolca-rojo', x: MX + 0.5, y: MY - 1 },
      // Un fogonazo y se le va el rojo de los ojos.
      { type: 'fade', at: 5.6, duration: 0.3, to: 0.85 },
      { type: 'hide', at: 5.9, actor: 'rolca-rojo' },
      { type: 'show', at: 5.9, actor: 'rolca' },
      { type: 'fade', at: 6, duration: 0.8, to: 0 },
      line(7, 3.6, 'rolca', '¿Dónde estoy? ¿Y mi cocina? Tengo un hambre…'),
      line(
        10.8,
        4.2,
        'lobo',
        '¡RolCa! Llevabas meses con el culto. Te controlaban con los tótems.',
      ),
      line(
        15.2,
        4.4,
        'rolca',
        '¿El culto? ¿LaYahYah? Entonces Elma y Ledal también estarán con ellos.',
      ),
      line(19.8, 3.2, 'durotan', 'Pues vamos a buscarlos. ¿Te vienes?'),
      { type: 'animate', at: 23.2, duration: 1.6, actor: 'rolca', anim: 'atacar' },
      line(23.2, 3.4, 'rolca', 'Si hay comida por el camino, sí.'),
      { type: 'fade', at: 27, duration: 1.5, to: 1 },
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
const totemStands = (claro: Claro, op = '>=', value = 1) => ({
  type: 'count',
  player: 2,
  kind: 'totem-del-culto',
  region: claro,
  op,
  value,
});
const variable = (name: string, op: string, value: number) => ({
  type: 'variable',
  name,
  op,
  value,
});
const set = (name: string, value: number, op = 'set') => ({
  type: 'setVariable',
  name,
  op,
  value,
});

/** Cuánto monta guardia RolCa en cada claro (y cada cuánto se cuenta), y cuánto tarda un tótem en levantarlo. */
const GUARD = 20;
const GUARD_STEP = 5;
const RISE = 25;
/** Cada cuánto manda querberos cada claro con tótem, y desde cuándo con blodpums y con portaplagas. */
const RAID = 150;
const LATE = 10 * 60;
const LATER = 20 * 60;
/** Cada cuánto llama cada tótem a su guardia (si le faltan) y a cuántos acólitos. */
const CALL = 60;
const CALLED = 2;

const triggers = [
  say('objetivos', 2),
  // La ronda de RolCa: `ronda` dice a qué claro va. Cuando llega, monta guardia
  // (`guardia` suma cada GUARD_STEP segundos mientras no haya tropas de Durotan en
  // el claro) y, al cabo de GUARD segundos, sigue al siguiente.
  ...CLAROS.map((claro, k) => ({
    id: `guardia-${claro}`,
    name: `RolCa monta guardia (${NAMES[claro].toLowerCase()})`,
    once: false,
    event: at(GUARD_STEP, true),
    conditions: [
      variable('ronda', '=', k + 1),
      { type: 'count', player: 2, kind: 'rolca', region: claro, op: '>=', value: 1 },
      { type: 'count', player: 1, kind: null, region: claro, op: '=', value: 0 },
    ],
    actions: [set('guardia', GUARD_STEP, 'add')],
  })),
  ...CLAROS.map((claro, k) => ({
    id: `ronda-${claro}`,
    name: `La ronda de RolCa (sale de ${NAMES[claro].toLowerCase()})`,
    once: false,
    event: at(GUARD_STEP, true),
    conditions: [variable('ronda', '=', k + 1), variable('guardia', '>=', GUARD)],
    actions: [set('ronda', ((k + 1) % 3) + 1), set('guardia', 0)],
  })),
  // Adonde diga `ronda`, allá va (atacando lo que encuentre).
  ...CLAROS.map((claro, k) => ({
    id: `rolca-a-${claro}`,
    name: `RolCa va a ${NAMES[claro].toLowerCase()}`,
    once: false,
    event: { type: 'variable', name: 'ronda', op: '=', value: k + 1 },
    actions: [{ type: 'order', player: 2, kind: 'rolca', from: null, to: claro, attack: true }],
  })),
  // Si entras en un claro con tótem, corre a defenderlo.
  ...CLAROS.map((claro, k) => ({
    id: `defiende-${claro}`,
    name: `RolCa defiende ${NAMES[claro].toLowerCase()}`,
    once: false,
    event: { type: 'enterRegion', region: claro, player: 1, kind: null },
    conditions: [totemStands(claro)],
    actions: [set('ronda', k + 1), set('guardia', 0)],
  })),
  // La primera vez que entras en un claro, RolCa grita.
  {
    id: 'rolca-grita',
    name: 'RolCa grita',
    event: { type: 'variable', name: 'visto', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'rolca' }],
  },
  ...CLAROS.map((claro) => ({
    id: `visto-${claro}`,
    name: `Entran en ${NAMES[claro].toLowerCase()}`,
    event: { type: 'enterRegion', region: claro, player: 1, kind: null },
    actions: [set('visto', 1)],
  })),
  // Si cae RolCa, el tótem lo levanta a los RISE segundos en un claro con tótem.
  {
    id: 'tumbado',
    name: 'RolCa, tumbado',
    event: { type: 'unitDies', player: 2, kind: 'rolca' },
    once: true,
    actions: [{ type: 'dialog', dialog: 'tumbado' }],
  },
  {
    id: 'espera',
    name: 'RolCa, en el suelo',
    once: false,
    event: at(1, true),
    conditions: [{ type: 'count', player: 2, kind: 'rolca', region: null, op: '=', value: 0 }],
    actions: [set('espera', 1, 'add')],
  },
  ...(['claro-2', 'claro-1', 'claro-3'] as const).map((claro) => ({
    id: `levanta-${claro}`,
    name: `El tótem levanta a RolCa (${NAMES[claro].toLowerCase()})`,
    once: false,
    event: at(1, true),
    conditions: [variable('espera', '>=', RISE), totemStands(claro)],
    actions: [
      { type: 'spawn', player: 2, kind: 'rolca', count: 1, region: claro },
      set('espera', 0),
      set('ronda', CLAROS.indexOf(claro) + 1),
      set('guardia', 0),
      set('levantado', 1, 'add'),
    ],
  })),
  {
    id: 'levanta',
    name: 'RolCa se levanta (aviso)',
    event: { type: 'variable', name: 'levantado', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'levanta' }],
  },
  // Cada tótem llama a su guardia mientras está en pie: si le faltan, bajan acólitos
  // (hasta su número de salida), así que atacar a medias no sirve.
  ...CLAROS.map((claro) => ({
    id: `llama-${claro}`,
    name: `El tótem llama a su guardia (${NAMES[claro].toLowerCase()})`,
    once: false,
    event: at(CALL, true),
    conditions: [
      totemStands(claro),
      { type: 'count', player: 2, kind: null, region: claro, op: '<', value: guardSize(claro) },
    ],
    actions: [
      { type: 'spawn', player: 2, kind: 'acolito-despertado', count: CALLED, region: claro },
      set('llamadas', 1, 'add'),
    ],
  })),
  {
    id: 'llama',
    name: 'El tótem llama a su guardia (aviso)',
    // (Pueden llamar varios a la vez: con `>=`, el aviso sale igual.)
    event: { type: 'variable', name: 'llamadas', op: '>=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'llama' }],
  },
  // Cada claro con tótem manda querberos al campamento.
  ...CLAROS.flatMap((claro) => [
    {
      id: `portaplagas-${claro}`,
      name: `Portaplagas desde ${NAMES[claro].toLowerCase()}`,
      once: false,
      event: at(RAID, true),
      conditions: [totemStands(claro), variable('muy-tarde', '=', 1)],
      actions: [
        { type: 'spawn', player: 2, kind: 'portaplagas', count: 1, region: `sale-${claro}` },
      ],
    },
    {
      id: `blodpum-${claro}`,
      name: `Blodpum desde ${NAMES[claro].toLowerCase()}`,
      once: false,
      event: at(RAID, true),
      conditions: [totemStands(claro), variable('tarde', '=', 1)],
      actions: [{ type: 'spawn', player: 2, kind: 'blodpum', count: 1, region: `sale-${claro}` }],
    },
    {
      id: `querberos-${claro}`,
      name: `Querberos desde ${NAMES[claro].toLowerCase()}`,
      once: false,
      event: at(RAID, true),
      conditions: [totemStands(claro)],
      actions: [
        { type: 'spawn', player: 2, kind: 'acolito-despertado', count: 2, region: `sale-${claro}` },
        { type: 'spawn', player: 2, kind: 'sangriento', count: 1, region: `sale-${claro}` },
        {
          type: 'order',
          player: 2,
          kind: null,
          from: `sale-${claro}`,
          to: 'campamento',
          attack: true,
        },
      ],
    },
  ]),
  say('querberos', RAID + 2),
  {
    id: 'tarde',
    name: 'Blodpums desde ahora',
    event: at(LATE),
    conditions: [
      { type: 'count', player: 2, kind: 'totem-del-culto', region: null, op: '>=', value: 1 },
    ],
    actions: [set('tarde', 1), { type: 'dialog', dialog: 'tarde' }],
  },
  {
    id: 'muy-tarde',
    name: 'Portaplagas desde ahora',
    event: at(LATER),
    conditions: [
      { type: 'count', player: 2, kind: 'totem-del-culto', region: null, op: '>=', value: 1 },
    ],
    actions: [set('muy-tarde', 1), { type: 'dialog', dialog: 'muy-tarde' }],
  },
  // Cada tótem que cae, RolCa se despierta un poco más.
  ...CLAROS.map((claro) => ({
    id: `cae-${claro}`,
    name: `Cae el tótem de ${NAMES[claro].toLowerCase()}`,
    event: at(1, true),
    once: true,
    conditions: [totemStands(claro, '=', 0)],
    actions: [set('rotos', 1, 'add')],
  })),
  {
    id: 'primero',
    name: 'Un tótem menos',
    event: { type: 'variable', name: 'rotos', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'primero' }],
  },
  {
    id: 'segundo',
    name: 'Solo queda uno',
    event: { type: 'variable', name: 'rotos', op: '=', value: 2 },
    actions: [{ type: 'dialog', dialog: 'segundo' }],
  },
  // Al romper los tres: RolCa vuelve en sí y se une a Durotan.
  {
    id: 'giro',
    name: 'RolCa vuelve en sí',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [
      { type: 'changeOwner', player: 2, kind: 'rolca', region: null, to: 1, buildings: false },
      { type: 'cinematic', cinematic: 'giro' },
    ],
  },
];

writeMap(
  'src/data/campaigns/durotan/los-totems-de-rolca.json',
  s.map({
    name: 'Los tótems de RolCa',
    description:
      'Acto 2, misión 10. En lo hondo del bosque del Khan, RolCa, el cocinero de la manada, guarda tres tótems del culto con los ojos rojos. Rómpelos para que vuelva en sí.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 300, madera: 300, oro: 200 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'El culto',
        team: 'rojo',
        race: 'querberos',
        side: 2,
        ai: null,
        age: 'nueva-era',
      },
    ],
    regions,
    objectives,
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: {
      ronda: 2,
      guardia: 0,
      espera: 0,
      levantado: 0,
      rotos: 0,
      tarde: 0,
      'muy-tarde': 0,
      llamadas: 0,
      visto: 0,
    },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
