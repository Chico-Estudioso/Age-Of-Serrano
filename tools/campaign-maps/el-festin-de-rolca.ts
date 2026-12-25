/**
 * Misión 14 «El festín de RolCa» (acto 2, en el mapa del M12). A RolCa le ruge
 * la tripa: hay que llevarlo a sus cinco despensas, escondidas por el bosque del
 * Khan (el terreno, en bosque-del-khan.ts), antes de que lo encuentre la gran
 * manada.
 *
 * Uso: node tools/campaign-maps/el-festin-de-rolca.ts && npm test
 *
 * - Durotan acampa en el claro grande del sur, con RolCa y una tropa pequeña.
 * - Cada despensa está al final de una vereda y cuenta cuando llega RolCa (no
 *   vale otro): da recursos y trae algo. A tres llega una manada por el olor;
 *   dos son trampas (una de lobos y otra del culto) y tienen menos.
 * - La gran manada baja por el cruce cada minuto y medio, cada vez más grande,
 *   y sigue el rastro de RolCa: va a la última despensa que ha vaciado (o al
 *   campamento). En los claros del norte están sus guaridas.
 * - Se gana con las cinco despensas (cinemática «El festín»); se pierde si cae
 *   RolCa o Durotan, o al llegar el minuto 10.
 */
import { CLEARINGS, H, PANTRIES, paintForest, W } from './bosque-del-khan.ts';
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';

const s = new Sketch(W, H, 'h', 12);
paintForest(s, seeded(1212));

// --- Las guaridas del norte ------------------------------------------------

const den = (claro: 'claro-1' | 'claro-2' | 'claro-3', troops: [string, number][]) => {
  const [x, y] = CLEARINGS[claro].at;
  let k = 0;
  for (const [kind, count] of troops) {
    for (let n = 0; n < count; n++, k++) {
      s.unit(2, kind, x - 2.5 + (k % 4) * 1.5, y - 1.5 + Math.floor(k / 4) * 1.5);
    }
  }
};
den('claro-1', [
  ['can', 3],
  ['colmillar', 1],
]);
den('claro-2', [
  ['can', 3],
  ['aullador', 1],
  ['colmillo-alto', 2],
  ['colmillar', 2],
]);
den('claro-3', [
  ['can', 3],
  ['colmillar', 1],
]);

// --- El campamento de Durotan -------------------------------------------------

const [CX, CY] = CLEARINGS.campamento.at;
s.building(1, 'centro-urbano', CX - 2, CY - 2);
s.building(1, 'casa', CX - 8, CY - 5);
s.building(1, 'casa', CX + 6, CY - 5);
s.building(1, 'cuartel', CX + 5, CY + 1);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro, junto al cuartel.
s.buildingNear(1, 'establo', CX + 5, CY + 1);
s.buildingNear(1, 'campo-de-tiro', CX + 5, CY + 1);
s.buildingNear(1, 'herreria', CX + 5, CY + 1);
s.building(1, 'almacen', CX - 5, CY + 7);
s.building(1, 'granja', CX - 1, CY + 6);

const DUROTAN: Point = [CX + 0.5, CY - 4.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.unit(1, 'rolca', DUROTAN[0] + 1.5, DUROTAN[1]);
s.row(1, 'aldeano', CX - 3.5, CY + 2.5, 6);
s.row(1, 'soldado', CX - 3.5, CY - 7.5, 4);
s.row(1, 'lancero', CX + 0.5, CY - 7.5, 2);
s.row(1, 'arquero', CX - 2.5, CY - 6.5, 3);

// Lo justo para el campamento: una mina, bayas y caza.
s.node('mina-oro', CX - 10, CY - 1, { amount: 1500 });
for (const [x, y] of [
  [CX + 6, CY - 9],
  [CX + 7, CY - 8],
  [CX + 5, CY - 8],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.node('carne', CX - 9, CY + 7);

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

/** Lo que hay en cada despensa: qué da y qué trae al llegar RolCa. */
interface Pantry {
  name: string;
  gives: Partial<Record<'comida' | 'madera' | 'oro', number>>;
  brings: [string, number][];
}
const PANTRY: Pantry[] = [
  {
    name: 'La despensa del roble',
    gives: { comida: 400 },
    brings: [['can', 4]],
  },
  {
    name: 'La despensa de las piedras',
    gives: { comida: 150 },
    brings: [
      ['can', 3],
      ['colmillar', 1],
    ],
  },
  {
    name: 'La despensa del tronco hueco',
    gives: { madera: 300, oro: 150 },
    brings: [
      ['can', 4],
      ['colmillar', 1],
    ],
  },
  {
    name: 'La despensa de la cueva',
    gives: { oro: 200 },
    brings: [
      ['acolito-despertado', 3],
      ['sangriento', 1],
      ['blodpum', 1],
    ],
  },
  {
    name: 'La gran despensa',
    gives: { comida: 500, oro: 300 },
    brings: [
      ['can', 4],
      ['aullador', 1],
      ['colmillo-alto', 1],
      ['colmillar', 2],
    ],
  },
];

const regions = [
  around('campamento', 'El campamento de Durotan', CLEARINGS.campamento.at, 13),
  around('cruce', 'El cruce', CLEARINGS.cruce.at, 6),
  ...PANTRIES.map((p, k) => around(`despensa-${k + 1}`, `Despensa ${k + 1}`, p.at, 3)),
  // Donde la vereda de cada despensa sale del camino: por ahí llega lo que trae.
  ...PANTRIES.map((p, k) =>
    around(`vereda-${k + 1}`, `La vereda de la despensa ${k + 1}`, p.trail[0]!, 2),
  ),
];

const objectives = [
  {
    id: 'despensas',
    text: 'Lleva a RolCa a sus cinco despensas escondidas',
    type: 'variable',
    name: 'despensas',
    op: '>=',
    value: 5,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'rolca', name: 'RolCa', portrait: { unit: 'rolca', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'La tripa de RolCa',
    ['rolca', 'Grrrrooooaaarrr…'],
    ['durotan', '¿Eso ha sido un lobo?'],
    [
      'rolca',
      'Mi tripa. Desde que el culto me pilló no he comido nada decente, y con hambre no hay pizza para nadie.',
    ],
    [
      'rolca',
      'Tengo cinco despensas escondidas por el bosque: tres al sur, cerca de aquí, una al este y otra al oeste, al final de los caminos largos.',
    ],
    ['durotan', 'Pues vamos de una en una. Rápido: la gran manada te anda buscando.'],
    ['rolca', 'Y llévame a mí: si no me ven llegar, no se abren.'],
  ),
  dialog(
    'despensa-1',
    'La despensa del roble',
    ['rolca', '¡Mi despensa del roble! Jamón, queso… todo en su sitio.'],
    ['durotan', 'Algo más lo ha olido. ¡Lobos por la vereda!'],
  ),
  dialog(
    'despensa-2',
    'Una trampa',
    ['rolca', '¿Esto es todo? Se lo han comido casi entero… y alguien me esperaba.'],
    ['durotan', '¡Es una trampa! Nos cierran la vereda.'],
  ),
  dialog('despensa-3', 'El tronco hueco', [
    'rolca',
    'Leña seca y unas monedas que guardaba para especias. ¡Y lobos detrás del olor!',
  ]),
  dialog(
    'despensa-4',
    'La cueva',
    ['rolca', 'Esto huele a culto. Alguien les ha dicho dónde la tenía.'],
    ['durotan', 'Acólitos por la vereda. ¡Juntos, que no se lleven a RolCa!'],
  ),
  dialog(
    'despensa-5',
    'La gran despensa',
    ['rolca', '¡La gran despensa! Aquí guardaba lo mejor.'],
    ['durotan', 'Y aquí viene media manada a quitártelo.'],
  ),
  dialog(
    'caza',
    'La gran manada',
    ['rolca', 'Aúllan en el cruce. La gran manada me está buscando: irá a donde huela mi rastro.'],
    ['durotan', 'Que se quede alguien en el campamento. Cada vez vendrán más.'],
  ),
  dialog('cuatro', 'Solo una más', [
    'rolca',
    'Solo me queda una. Ya noto que vuelven las fuerzas… y el hambre.',
  ]),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const [FX, FY] = [CX + 0.5, CY - 5];
const cinematics = [
  {
    id: 'festin',
    name: 'El festín',
    actors: [
      { id: 'rolca', kind: 'rolca', team: 'azul', x: FX + 1.5, y: FY - 1 },
      { id: 'durotan', kind: 'durotan', team: 'azul', x: FX - 1.5, y: FY + 0.5 },
      { id: 'soldado', kind: 'soldado', team: 'azul', x: FX - 0.5, y: FY + 2.5 },
      { id: 'arquero', kind: 'arquero', team: 'azul', x: FX + 1, y: FY + 2.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: FX, y: FY + 0.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'rolca' },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'soldado' },
      { type: 'show', at: 0, actor: 'arquero' },
      line(
        0.8,
        4.2,
        'narrador',
        'Esa noche, en el campamento, RolCa cocinó con todo lo que había en sus cinco despensas.',
      ),
      { type: 'animate', at: 5.2, duration: 1.6, actor: 'rolca', anim: 'atacar' },
      line(5.2, 3.4, 'rolca', 'Pizza de jamón, pizza de queso… y pizza de pizza.'),
      line(8.8, 2.4, 'durotan', '¿Pizza de pizza?'),
      line(11.4, 2.4, 'rolca', 'No preguntes. Come.'),
      line(
        14,
        4.4,
        'rolca',
        'Ahora sí tengo fuerzas. El culto tiene a Titoh en las Fauces del Lobo: vamos a por él.',
      ),
      line(18.6, 3.4, 'durotan', 'Y llamaremos a los gemelos. ¿Cómo era? ¿Auuuh?'),
      { type: 'animate', at: 22.2, duration: 1.6, actor: 'rolca', anim: 'atacar' },
      line(22.2, 3, 'rolca', 'Casi. Mañana practicamos.'),
      { type: 'fade', at: 25.6, duration: 1.5, to: 1 },
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const set = (name: string, value: number, op = 'set') => ({
  type: 'setVariable',
  name,
  op,
  value,
});
const spawn = (troops: [string, number][], from: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player: 2, kind, count, region: from }));
const charge = (from: string, to: string) => ({
  type: 'order',
  player: 2,
  kind: null,
  from,
  to,
  attack: true,
});

/** Las cacerías de la gran manada: cuándo bajan por el cruce (cada minuto y medio) y cuántos. */
const HUNTS: { at: number; troops: [string, number][] }[] = [
  { at: 150, troops: [['can', 3]] },
  {
    at: 240,
    troops: [
      ['can', 3],
      ['colmillar', 1],
    ],
  },
  {
    at: 330,
    troops: [
      ['can', 4],
      ['colmillar', 2],
    ],
  },
  {
    at: 420,
    troops: [
      ['can', 4],
      ['colmillo-alto', 2],
      ['colmillar', 1],
    ],
  },
  {
    at: 510,
    troops: [
      ['can', 4],
      ['aullador', 1],
      ['colmillo-alto', 2],
      ['colmillar', 2],
      ['jinete-de-caos', 1],
    ],
  },
];

const triggers = [
  {
    id: 'objetivos',
    name: 'La tripa de RolCa',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  // Cada despensa cuenta cuando llega RolCa: da lo suyo y trae lo suyo por la vereda.
  ...PANTRY.map((p, k) => ({
    id: `despensa-${k + 1}`,
    name: p.name,
    event: { type: 'enterRegion', region: `despensa-${k + 1}`, player: 1, kind: 'rolca' },
    actions: [
      { type: 'dialog', dialog: `despensa-${k + 1}` },
      ...Object.entries(p.gives).map(([resource, amount]) => ({
        type: 'resources',
        player: 1,
        resource,
        amount,
      })),
      ...spawn(p.brings, `vereda-${k + 1}`),
      charge(`vereda-${k + 1}`, `despensa-${k + 1}`),
      set('despensas', 1, 'add'),
      set('rastro', k + 1),
    ],
  })),
  // La cuenta, en un aviso.
  ...[1, 2, 3, 4].map((n) => ({
    id: `cuenta-${n}`,
    name: `${n} de 5 despensas`,
    event: { type: 'variable', name: 'despensas', op: '=', value: n },
    actions: [
      {
        type: 'message',
        text: `RolCa ha vaciado ${n === 1 ? 'una' : n} de sus 5 despensas.`,
      },
    ],
  })),
  {
    id: 'cuatro',
    name: 'Solo una más',
    event: { type: 'variable', name: 'despensas', op: '=', value: 4 },
    actions: [{ type: 'dialog', dialog: 'cuatro' }],
  },
  // Las cacerías de la gran manada, cada vez más grandes.
  ...HUNTS.map((h, k) => ({
    id: `caza-${k + 1}`,
    name: `La gran manada baja por el cruce (${k + 1})`,
    event: at(h.at),
    actions: [
      ...spawn(h.troops, 'cruce'),
      ...(h.troops.some(([kind]) => kind === 'aullador')
        ? [
            {
              type: 'message',
              text: 'Con la manada baja un Aullador: los lobos que tiene cerca pegan más y corren más.',
            },
          ]
        : []),
    ],
  })),
  // La cacería sigue el rastro de RolCa: va a la última despensa que ha vaciado (o al
  // campamento, si aún no ha vaciado ninguna).
  ...[0, 1, 2, 3, 4, 5].map((k) => ({
    id: `rastro-${k}`,
    name: k === 0 ? 'La cacería va al campamento' : `La cacería sigue el rastro (despensa ${k})`,
    once: false,
    event: at(2, true),
    conditions: [
      { type: 'variable', name: 'rastro', op: '=', value: k },
      { type: 'count', player: 2, kind: null, region: 'cruce', op: '>=', value: 1 },
    ],
    actions: [charge('cruce', k === 0 ? 'campamento' : `despensa-${k}`)],
  })),
  {
    id: 'caza',
    name: 'La gran manada (aviso)',
    event: at(HUNTS[0]!.at + 1),
    actions: [{ type: 'dialog', dialog: 'caza' }],
  },
  {
    id: 'quedan-5',
    name: 'Quedan 5 minutos',
    event: at(5 * 60),
    actions: [
      { type: 'message', text: 'Quedan 5 minutos antes de que la gran manada dé con RolCa.' },
    ],
  },
  {
    id: 'queda-1',
    name: 'Queda un minuto',
    event: at(9 * 60),
    actions: [
      { type: 'message', text: '¡Queda un minuto! La gran manada está a punto de dar con RolCa.' },
    ],
  },
  {
    id: 'festin',
    name: 'El festín',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'festin' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/el-festin-de-rolca.json',
  s.map({
    name: 'El festín de RolCa',
    description:
      'Acto 2, misión 14. A RolCa le ruge la tripa: llévalo a sus cinco despensas, escondidas por el bosque del Khan, antes de que lo encuentre la gran manada.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        resources: { comida: 200, madera: 300, oro: 100 },
        ai: null,
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'La gran manada',
        team: 'rojo',
        race: 'lohloboh',
        side: 2,
        ai: null,
        age: 'etapa-serrana',
      },
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'rolca' },
      { type: 'lose', kind: 'durotan' },
      { type: 'timeLimit', minutes: 10 },
    ],
    variables: { despensas: 0, rastro: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
