/**
 * M15, misión 13 «El río de Ledal» (acto 2, contrarreloj). Elma, ya libre, lleva
 * a Durotan hasta el río: los Querberos se llevan a Ledal, su gemela, hacia las
 * Fauces, atada a un tótem en un carro.
 *
 * Uso: node tools/campaign-maps/el-rio-de-ledal.ts && npm test
 *
 * - Un río cruza el bosque de oeste a este y solo se pasa por tres vados. Por
 *   la orilla norte va el camino del convoy, del oeste a las Fauces (al este).
 *   Durotan llega por el sur, sin base: con RolCa, Elma y una tropa pequeña.
 * - El convoy (el carro del tótem y su escolta) para en tres campamentos del
 *   camino, cada uno con su guardia, y sale de cada uno a su hora; al empezar ya
 *   está en el primero. La escolta pelea con lo que se encuentre por el camino y
 *   el carro sigue rodando. Si llegas a la primera o a la segunda parada con el
 *   carro allí, el carro huye a la siguiente y la escolta se queda a pelear; en
 *   la última lo defienden a muerte.
 * - Cada vado sale al camino un poco antes de una parada (al oeste), así que el
 *   carro, al huir, se aleja de ti y no pasa por delante de tu tropa.
 * - Se gana rompiendo el carro del tótem; se pierde si cae Durotan o al llegar
 *   el minuto 12 (el convoy entra en las Fauces). Ledal va atada en el carro: al
 *   romperlo sale, libre, donde estaba.
 * - Final: los gemelos se juntan y prometen acudir cuando se les llame (con el
 *   guiño de que son familia de Durotan).
 */
import { dialog, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 128;
const H = 64;
const s = new Sketch(W, H, 'h', 15);

// --- Terreno --------------------------------------------------------------

/** El río, de oeste a este, haciendo curvas. */
const RIVER: Point[] = [
  [0, 37],
  [18, 35],
  [34, 39],
  [50, 34],
  [66, 37],
  [82, 33],
  [98, 36],
  [112, 33],
  [127, 35],
];
s.band(RIVER, [
  [1.6, 'p'],
  [2.8, 's'],
]);
/** Los tres vados: donde el río se pasa andando. */
const FORDS = ['vado-oeste', 'vado-centro', 'vado-este'] as const;
type Ford = (typeof FORDS)[number];
const FORD: Record<Ford, Point> = {
  'vado-oeste': [24, 36],
  'vado-centro': [56, 35],
  'vado-este': [88, 34],
};
for (const ford of FORDS) {
  const [x, y] = FORD[ford];
  s.rect([x - 2, y - 5, x + 2, y + 5], 's', 'p');
}

/** El camino del convoy, por la orilla norte. */
const ROAD: Point[] = [
  [0, 20],
  [16, 22],
  [36, 24],
  [52, 21],
  [66, 21],
  [82, 24],
  [98, 21],
  [112, 20],
  [127, 18],
];
s.band(ROAD, [[1.3, 't']]);

const STOPS = ['parada-1', 'parada-2', 'parada-3'] as const;
type Stop = (typeof STOPS)[number];
const STOP: Record<Stop, Point> = {
  'parada-1': [36, 23],
  'parada-2': [66, 21],
  'parada-3': [98, 21],
};
const STOP_NAMES: Record<Stop, string> = {
  'parada-1': 'La primera parada del convoy',
  'parada-2': 'La segunda parada del convoy',
  'parada-3': 'La última parada del convoy',
};
const FAUCES: Point = [121, 19];
// Los campamentos: un claro de tierra a cada lado del camino.
for (const stop of STOPS) {
  const [x, y] = STOP[stop];
  s.ellipse(x, y - 1, 6, 4, 't');
}

// Las Fauces: al este, el camino entra entre dos paredes de roca.
s.paint((x, y) => {
  if (x < 114) return null;
  const d = Math.abs(y - (20 - (x - 114) * 0.15));
  return d > 3 + (x - 114) * 0.1 && y < 30 ? 'r' : null;
});
s.ellipse(FAUCES[0] + 2, FAUCES[1], 5, 3, 't');

// Del sur, donde llega Durotan, salen sendas hasta cada vado.
const DUROTAN: Point = [14, 55];
s.ellipse(DUROTAN[0], DUROTAN[1], 7, 5, 't');
for (const ford of FORDS) {
  const [x, y] = FORD[ford];
  s.band(
    [
      [DUROTAN[0] + 5, DUROTAN[1] - 2],
      [(DUROTAN[0] + x) / 2, 50],
      [x, y + 5],
    ],
    [[0.9, 't', 'h']],
  );
  // Y del vado al camino.
  s.band(
    [
      [x, y - 5],
      [x, y - 9],
    ],
    [[0.9, 't', 'h']],
  );
}

// El bosque: espeso al norte del camino y al sur del río; claro entre los dos.
const clearOf = (x: number, y: number) => s.at(x, y) !== 'h';
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (s.at(x, y) !== 'h') continue;
    // A menos de 2 casillas de algo que no es hierba (camino, agua, claro), sin árbol.
    let near = false;
    for (let j = -2; j <= 2 && !near; j++)
      for (let i = -2; i <= 2 && !near; i++)
        if (s.inside(x + i, y + j) && clearOf(x + i, y + j)) near = true;
    if (near) continue;
    const north = y < 18;
    const south = y > 40;
    const density = north ? 0.55 : south ? 0.45 : 0.12;
    if (s.random() < density) s.node('arbol', x, y, { strict: false });
  }
}

const heights = s.heights((x, y) => {
  if (s.at(Math.min(x, W - 1), Math.min(y, H - 1)) === 'r') return 3;
  return 1;
});

// --- Unidades -------------------------------------------------------------

s.unit(1, 'durotan', DUROTAN[0] - 0.5, DUROTAN[1] - 0.5);
s.unit(1, 'rolca', DUROTAN[0] + 1.5, DUROTAN[1] - 0.5);
s.unit(1, 'elma', DUROTAN[0] + 3.5, DUROTAN[1] - 0.5);
s.row(1, 'soldado', DUROTAN[0] - 2.5, DUROTAN[1] + 1.5, 5);
s.row(1, 'arquero', DUROTAN[0] - 2.5, DUROTAN[1] + 2.5, 3);
s.row(1, 'jinete', DUROTAN[0] + 0.5, DUROTAN[1] + 2.5, 4);

// El convoy, descansando en la primera parada: el carro y su escolta.
const [SX, SY] = STOP['parada-1'];
s.unit(2, 'carro-del-totem', SX + 0.5, SY + 0.5);
s.row(2, 'acolito-despertado', SX - 3.5, SY - 1.5, 5);
s.row(2, 'sangriento', SX - 2.5, SY + 2.5, 4);
s.row(2, 'blodpum', SX - 2.5, SY + 0.5, 2);
s.unit(2, 'portaplagas', SX + 2.5, SY - 0.5);
s.unit(2, 'portaplagas', SX + 2.5, SY + 1.5);

// La guardia de cada campamento, al lado del camino (no se va con el convoy).
const camp = (stop: Stop, troops: readonly (readonly [string, number])[]) => {
  const [x, y] = STOP[stop];
  let k = 0;
  for (const [kind, count] of troops) {
    for (let n = 0; n < count; n++, k++) s.unit(2, kind, x - 3.5 + k, y - 4.5);
  }
};
camp('parada-1', [['acolito-despertado', 3]]);
camp('parada-2', [
  ['acolito-despertado', 2],
  ['sangriento', 1],
  ['blodpum', 1],
]);
camp('parada-3', [
  ['sangriento', 3],
  ['acolito-despertado', 3],
  ['blodpum', 1],
]);
// Los vados del centro y del este, vigilados en la orilla norte (el del oeste,
// por detrás del convoy, no).
{
  const [x, y] = FORD['vado-centro'];
  s.row(2, 'acolito-despertado', x - 1.5, y - 6.5, 2);
  s.unit(2, 'blodpum', x - 0.5, y - 7.5);
}
{
  const [x, y] = FORD['vado-este'];
  s.row(2, 'sangriento', x - 1.5, y - 6.5, 2);
  s.unit(2, 'blodpum', x - 0.5, y - 7.5);
}
// La puerta de las Fauces.
const [FX, FY] = FAUCES;
s.row(2, 'sangriento', FX - 1.5, FY - 2.5, 3);
s.row(2, 'blodpum', FX - 1.5, FY + 2.5, 3);

// --- Misión ---------------------------------------------------------------

const around = (id: string, name: string, [x, y]: Point, r: number) => ({
  id,
  name,
  x: Math.round(x - r),
  y: Math.round(y - r),
  width: Math.round(2 * r),
  height: Math.round(2 * r),
});
const band = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});

const regions = [
  around('inicio', 'Donde llega Durotan', DUROTAN, 6),
  ...STOPS.map((stop) => around(stop, STOP_NAMES[stop], STOP[stop], 4)),
  // Si llegas por detrás (por el oeste) a la primera o la segunda parada con el
  // carro allí, el carro huye a la siguiente; por delante, se queda y lo defienden.
  ...(['parada-1', 'parada-2'] as const).map((stop) => {
    const [x, y] = STOP[stop];
    return band(`alerta-${stop}`, `Detrás de ${STOP_NAMES[stop].toLowerCase()}`, [
      x - 12,
      y - 8,
      x - 5,
      y + 6,
    ]);
  }),
  // Al llegar cerca de una parada con el carro, la escolta y la guardia la defienden juntas.
  ...STOPS.map((stop) =>
    around(`cerca-${stop}`, `Cerca de ${STOP_NAMES[stop].toLowerCase()}`, STOP[stop], 9),
  ),
  around('fauces', 'La entrada de las Fauces', FAUCES, 4),
  ...FORDS.map((ford) =>
    around(
      ford,
      {
        'vado-oeste': 'El vado del oeste',
        'vado-centro': 'El vado del centro',
        'vado-este': 'El vado del este',
      }[ford],
      FORD[ford],
      3,
    ),
  ),
  // Los tramos del camino: dónde va el carro (para soltar a Ledal donde caiga).
  band('tramo-1', 'El camino, hasta la primera parada', [0, 10, 51, 31]),
  band('tramo-2', 'El camino, hasta la segunda parada', [52, 10, 81, 31]),
  band('tramo-3', 'El camino, hasta la última parada', [82, 10, 109, 31]),
  band('tramo-4', 'El camino, hasta las Fauces', [110, 6, 127, 31]),
];

/** Cuándo sale el convoy de cada sitio (s) y adónde va. */
const LEGS: readonly { at: number; from: string; to: string; name: string }[] = [
  { at: 150, from: 'parada-1', to: 'parada-2', name: 'la segunda parada' },
  { at: 330, from: 'parada-2', to: 'parada-3', name: 'la última parada' },
  { at: 690, from: 'parada-3', to: 'fauces', name: 'las Fauces' },
];
const LIMIT = 12;

const objectives = [
  {
    id: 'carro',
    text: 'Alcanza el convoy y rompe el carro del tótem antes del minuto 12, cuando entra en las Fauces',
    type: 'destroy',
    player: 2,
    kind: 'carro-del-totem',
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'rolca', name: 'RolCa', portrait: { unit: 'rolca', team: 'azul' } },
  { id: 'elma', name: 'Elma', portrait: { unit: 'elma', team: 'azul' } },
  { id: 'ledal', name: 'Ledal', portrait: { unit: 'ledal', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'El convoy',
    ['elma', '¡Allí, en el camino de la otra orilla! Ese carro lleva a Ledal atada a un tótem.'],
    ['durotan', 'Y el río en medio. ¿Por dónde se cruza?'],
    [
      'rolca',
      'Por los vados: hay tres. Paran a descansar en el camino, pero si nos ven llegar, el carro sale corriendo.',
    ],
    ['elma', 'Antes del mediodía estarán en las Fauces. Si entra ahí, no la volvemos a ver.'],
  ),
  dialog('huye', 'El carro huye', [
    'elma',
    '¡Nos han visto! El carro se va y la escolta se queda a cortarnos el paso. ¡Que no se escape!',
  ]),
  dialog('ultima', 'La última parada', [
    'rolca',
    'Esta es la última parada antes de las Fauces. Aquí no huyen: lo defienden todos.',
  ]),
  dialog('prisa', 'Queda poco', [
    'elma',
    '¡El carro ya va hacia las Fauces! Si cruza la puerta, se acabó.',
  ]),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const [MX, MY] = STOP['parada-2'];
const cinematics = [
  {
    id: 'gemelos',
    name: 'Los gemelos',
    actors: [
      { id: 'ledal', kind: 'ledal', team: 'azul', x: MX + 2, y: MY - 1 },
      { id: 'elma', kind: 'elma', team: 'azul', x: MX - 4, y: MY + 1 },
      { id: 'durotan', kind: 'durotan', team: 'azul', x: MX - 2, y: MY + 3 },
      { id: 'rolca', kind: 'rolca', team: 'azul', x: MX, y: MY + 3.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: MX - 1, y: MY + 1, zoom: 2 },
      { type: 'show', at: 0, actor: 'ledal' },
      { type: 'show', at: 0, actor: 'elma' },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'rolca' },
      line(
        0.8,
        4.2,
        'narrador',
        'Con el tótem hecho astillas, Ledal se soltó las cadenas de un tirón y saltó del carro.',
      ),
      { type: 'move', at: 2, duration: 2, actor: 'elma', x: MX - 1, y: MY },
      { type: 'move', at: 2, duration: 2, actor: 'ledal', x: MX, y: MY },
      line(5.2, 2.8, 'ledal', '¡Elma! Sabía que vendrías.'),
      line(8.2, 3.2, 'elma', 'No vine solo. Este es Durotan; él nos ha sacado a los dos.'),
      // El guiño: son familia de Durotan, pero él no lo sabe.
      line(11.6, 3.6, 'ledal', '¿Durotan? Qué calva tan… familiar. Juraría que la he visto antes.'),
      line(15.4, 2.6, 'elma', 'Calla, Ledal. No es momento.'),
      line(
        18.2,
        3.8,
        'ledal',
        'Te debemos una, Durotan. Cuando nos necesites, aúlla y vendremos los dos.',
      ),
      line(22.2, 2.6, 'durotan', '¿Aullar? Yo no sé aullar.'),
      { type: 'animate', at: 25, duration: 1.6, actor: 'rolca', anim: 'atacar' },
      line(25, 3, 'rolca', 'Ya aprenderás. Yo te enseño.'),
      { type: 'fade', at: 28.5, duration: 1.5, to: 1 },
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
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
const message = (text: string) => ({ type: 'message', text });
const say = (id: string) => ({ type: 'dialog', dialog: id });
const cartIn = (region: string, op = '>=', value = 1) => ({
  type: 'count',
  player: 2,
  kind: 'carro-del-totem',
  region,
  op,
  value,
});
const move = (from: string, to: string, kind: string | null, attack: boolean) => ({
  type: 'order',
  player: 2,
  kind,
  from,
  to,
  attack,
});
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const triggers = [
  {
    id: 'objetivos',
    name: 'Objetivos',
    event: at(2),
    actions: [say('objetivos')],
  },
  // El convoy sale de cada sitio a su hora (si el carro sigue allí): la escolta
  // pelea con lo que encuentre por el camino y el carro sigue sin pararse.
  ...LEGS.map((leg, k) => ({
    id: `sale-${k + 1}`,
    name: `El convoy sale hacia ${leg.name} (${clock(leg.at)})`,
    event: at(leg.at),
    conditions: [cartIn(leg.from)],
    actions: [move(leg.from, leg.to, null, true), message(`El convoy sale hacia ${leg.name}.`)],
  })),
  // Si llegas cerca de una parada con el carro allí, la escolta y la guardia
  // salen juntas a defenderla (si el carro no ha huido ya de ella). Van antes que
  // la huida: si las dos saltan a la vez, al carro le queda la orden de huir.
  ...STOPS.map((stop, k) => ({
    id: `defiende-${k + 1}`,
    name: `Defienden ${STOP_NAMES[stop].toLowerCase()}`,
    event: at(1, true),
    conditions: [
      { type: 'count', player: 1, kind: null, region: `cerca-${stop}`, op: '>=', value: 1 },
      cartIn(stop),
      ...(k < 2 ? [variable(`huido-${k + 1}`, '=', 0)] : []),
    ],
    actions: [move(`cerca-${stop}`, stop, null, true)],
  })),
  // Si llegas por detrás a la primera o la segunda parada con el carro allí, huye
  // a la siguiente y la escolta se queda.
  ...(['parada-1', 'parada-2'] as const).map((stop, k) => ({
    id: `huye-${k + 1}`,
    name: `El carro huye de ${STOP_NAMES[stop].toLowerCase()}`,
    event: at(1, true),
    conditions: [
      { type: 'count', player: 1, kind: null, region: `alerta-${stop}`, op: '>=', value: 1 },
      cartIn(stop),
    ],
    actions: [
      move(stop, STOPS[k + 1]!, 'carro-del-totem', false),
      set('huidas', 1, 'add'),
      set(`huido-${k + 1}`, 1),
    ],
  })),
  {
    id: 'huye',
    name: 'El carro huye (aviso)',
    event: { type: 'variable', name: 'huidas', op: '=', value: 1 },
    actions: [say('huye')],
  },
  {
    id: 'ultima',
    name: 'La última parada',
    event: { type: 'enterRegion', region: 'cerca-parada-3', player: 1, kind: null },
    conditions: [cartIn('parada-3')],
    actions: [say('ultima')],
  },
  {
    id: 'prisa',
    name: 'El carro va a las Fauces',
    event: at(LEGS[2]!.at + 1),
    conditions: [cartIn('fauces', '=', 0)],
    actions: [say('prisa')],
  },
  ...[3, 1].map((left) => ({
    id: `quedan-${left}`,
    name: `Quedan ${left} minutos`,
    event: at((LIMIT - left) * 60),
    actions: [
      message(
        left === 1
          ? '¡Queda un minuto para que el convoy entre en las Fauces!'
          : `Quedan ${left} minutos para que el convoy entre en las Fauces.`,
      ),
    ],
  })),
  // Por dónde va el carro: ahí sale Ledal al romperlo.
  ...[1, 2, 3, 4].map((k) => ({
    id: `tramo-${k}`,
    name: `El carro, en el tramo ${k}`,
    once: false,
    event: at(1, true),
    conditions: [cartIn(`tramo-${k}`)],
    actions: [set('tramo', k)],
  })),
  ...[1, 2, 3, 4].map((k) => ({
    id: `libre-${k}`,
    name: `Ledal, libre (tramo ${k})`,
    event: { type: 'missionEnd', result: 'victoria' },
    conditions: [variable('tramo', '=', k)],
    actions: [
      {
        type: 'spawn',
        player: 1,
        kind: 'ledal',
        count: 1,
        region: k === 4 ? 'fauces' : `parada-${k}`,
      },
    ],
  })),
  {
    id: 'gemelos',
    name: 'Los gemelos',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'gemelos' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/el-rio-de-ledal.json',
  s.map({
    name: 'El río de Ledal',
    description:
      'Acto 2, misión 13. Los Querberos se llevan a Ledal, la gemela de Elma, hacia las Fauces. Cruza el río y alcanza el convoy antes del minuto 12.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 0, madera: 0, oro: 0 },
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
    defeat: [
      { type: 'lose', kind: 'durotan' },
      { type: 'timeLimit', minutes: LIMIT },
    ],
    variables: { huidas: 0, 'huido-1': 0, 'huido-2': 0, tramo: 1 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
