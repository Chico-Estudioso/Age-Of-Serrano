/**
 * M13, misión 11 «Los claros de la manada» (acto 2, control de zonas). Con RolCa
 * ya de su lado, Durotan sigue a las manadas del culto por los bosques del Khan:
 * cazan en tres claros grandes, y quien las manda no se deja ver.
 *
 * Uso: node tools/campaign-maps/los-claros-de-la-manada.ts && npm test
 *
 * - Durotan acampa en el sur. Los tres claros (oeste, norte y este) están a una
 *   distancia parecida del campamento, cada uno con su manada, y detrás de cada
 *   uno, en el borde del mapa, una guarida de donde salen más lobos.
 * - La gran manada (jugador 2, Lohloboh sin IA) está en la Etapa Serrana: sus
 *   lobos se curan solos si no les pegan en 5 segundos (la regeneración de la
 *   raza). Hay que acabar con ellos, no dejarlos a medias.
 * - Se gana teniendo dos de los tres claros a la vez durante 7 minutos: el
 *   tiempo corre mientras haya tropas de Durotan en dos claros sin ningún lobo;
 *   se para mientras se lucha en ellos, y si os echan de uno vuelve al último
 *   minuto entero que llevabais.
 * - Mientras tengas tropas en un claro, cada WAVE segundos sale una manada de su
 *   guarida a por él, más grande cuanto más llevas aguantado (de 4 lobos a 9,
 *   que ya no crecen: los últimos minutos son largos, pero no imposibles). Se
 *   pierde si cae Durotan.
 * - Dura unos 20–30 minutos (se ajustó con un bot en los tres órdenes de claros).
 * - Final: las manadas huyen al norte y el rastro lleva a la guarida de Elma.
 */
import { paintWoods, type Woods } from './forest.ts';
import { dialog, type Point, seeded, Sketch, writeMap } from './sketch.ts';

const W = 96;
const H = 96;

const CLAROS = ['claro-1', 'claro-2', 'claro-3'] as const;
type Claro = (typeof CLAROS)[number];

const CAMP: Point = [48, 78];
const CLEARING: Record<Claro, Point> = {
  'claro-1': [16, 44],
  'claro-2': [48, 30],
  'claro-3': [80, 44],
};
/** Las guaridas, en el borde del mapa detrás de cada claro: de ahí salen las manadas. */
const DEN: Record<Claro, Point> = {
  'claro-1': [5, 22],
  'claro-2': [48, 5],
  'claro-3': [91, 22],
};
const NAMES: Record<Claro, string> = {
  'claro-1': 'El claro del oeste',
  'claro-2': 'El claro del norte',
  'claro-3': 'El claro del este',
};
const DEN_NAMES: Record<Claro, string> = {
  'claro-1': 'La guarida del oeste',
  'claro-2': 'La guarida del norte',
  'claro-3': 'La guarida del este',
};

const WOODS: Woods = {
  width: W,
  height: H,
  clearings: [{ at: CAMP, r: 12 }, ...CLAROS.map((claro) => ({ at: CLEARING[claro], r: 10 }))],
  paths: [
    // Del campamento a cada claro.
    [
      [48, 66],
      [45, 52],
      [50, 40],
      [48, 30],
    ],
    [
      [38, 70],
      [28, 62],
      [20, 54],
      [16, 44],
    ],
    [
      [58, 70],
      [68, 62],
      [76, 54],
      [80, 44],
    ],
    // De claro en claro.
    [
      [16, 44],
      [22, 32],
      [34, 26],
      [48, 30],
    ],
    [
      [48, 30],
      [62, 26],
      [74, 32],
      [80, 44],
    ],
  ],
  // De cada claro, una vereda hasta su guarida.
  trails: [
    [CLEARING['claro-1'], [9, 33], DEN['claro-1']],
    [CLEARING['claro-2'], [46, 16], DEN['claro-2']],
    [CLEARING['claro-3'], [87, 33], DEN['claro-3']],
  ],
  pockets: CLAROS.map((claro) => ({ at: DEN[claro], r: 3.2 })),
};

const s = new Sketch(W, H, 'h', 13);
paintWoods(s, seeded(1313), WOODS);

// --- Las manadas de los claros ---------------------------------------------

/** En corro alrededor del centro de un claro. */
const ring = (claro: Claro, troops: readonly (readonly [string, number])[], radius = 3) => {
  const [x, y] = CLEARING[claro];
  const total = troops.reduce((n, [, c]) => n + c, 0);
  let k = 0;
  for (const [kind, count] of troops) {
    for (let n = 0; n < count; n++) {
      const angle = (2 * Math.PI * k++) / total;
      s.unit(
        2,
        kind,
        Math.round((x + radius * Math.cos(angle)) * 2) / 2,
        Math.round((y + radius * Math.sin(angle)) * 2) / 2,
      );
    }
  }
};
ring('claro-1', [
  ['can', 4],
  ['colmillar', 2],
]);
ring('claro-2', [
  ['can', 4],
  ['colmillo-alto', 2],
  ['colmillar', 2],
  ['jinete-de-caos', 1],
]);
ring('claro-3', [
  ['can', 4],
  ['colmillar', 2],
]);

// --- El campamento de Durotan -------------------------------------------------

const [CX, CY] = CAMP;
s.building(1, 'centro-urbano', CX - 2, CY - 2);
s.building(1, 'casa', CX - 8, CY - 5);
s.building(1, 'casa', CX - 8, CY + 2);
s.building(1, 'casa', CX + 6, CY - 5);
s.building(1, 'cuartel', CX + 5, CY + 1);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro, junto al cuartel.
s.buildingNear(1, 'establo', CX + 5, CY + 1);
s.buildingNear(1, 'campo-de-tiro', CX + 5, CY + 1);
s.building(1, 'almacen', CX - 5, CY + 6);
s.building(1, 'granja', CX - 1, CY + 6);
s.building(1, 'granja', CX + 2, CY + 6);

const DUROTAN: Point = [CX - 0.5, CY - 4.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.unit(1, 'rolca', DUROTAN[0] + 1.5, DUROTAN[1]);
s.row(1, 'aldeano', CX - 3.5, CY + 2.5, 5);
s.row(1, 'aldeano', CX - 3.5, CY + 3.5, 5);
s.row(1, 'soldado', CX - 4.5, CY - 7.5, 10);
s.row(1, 'lancero', CX - 4.5, CY - 6.5, 4);
s.row(1, 'arquero', CX - 0.5, CY - 6.5, 6);

// --- Recursos -------------------------------------------------------------

s.node('mina-oro', CX - 10, CY - 1, { amount: 2500 });
s.node('mina-oro', CX + 8, CY + 5, { amount: 2000 });
for (const [x, y] of [
  [CX + 6, CY - 9],
  [CX + 7, CY - 8],
  [CX + 5, CY - 8],
  [CX + 6, CY - 7],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.node('carne', CX - 9, CY + 6);
s.node('carne', CX + 4, CY + 9);
// Algo de oro en cada claro, para quien lo tenga.
for (const claro of CLAROS) {
  const [x, y] = CLEARING[claro];
  s.node('mina-oro', x + 5, y + 4, { amount: 1500 });
}

// La herrería, junto al cuartel, después de todo lo que va en sitio fijo.
s.buildingNear(1, 'herreria', CX + 5, CY + 1, 14);

const heights = s.heights(() => 0);

// --- Misión ---------------------------------------------------------------

const around = (id: string, name: string, [x, y]: Point, r: number) => ({
  id,
  name,
  x: x - r,
  y: y - r,
  width: 2 * r,
  height: 2 * r,
});

const regions = [
  around('campamento', 'El campamento de Durotan', CAMP, 12),
  ...CLAROS.map((claro) => around(claro, NAMES[claro], CLEARING[claro], 9)),
  ...CLAROS.map((claro) => around(`guarida-${claro}`, DEN_NAMES[claro], DEN[claro], 2)),
];

/** Lo que hay que aguantar con dos claros (s). */
const HOLD_MIN = 7;
const HOLD = HOLD_MIN * 60;
/** Cada cuánto sale una manada de la guarida de cada claro donde haya tropas tuyas (s). */
const WAVE = 60;

const objectives = [
  {
    id: 'claros',
    text: `Ten dos de los tres claros a la vez durante ${HOLD_MIN} minutos (el tiempo solo corre si no queda ningún lobo en ellos)`,
    type: 'variable',
    name: 'aguante',
    op: '>=',
    value: HOLD,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'rolca', name: 'RolCa', portrait: { unit: 'rolca', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Los claros',
    [
      'rolca',
      'Las manadas del culto cazan en tres claros grandes. Quien las manda se esconde detrás de ellas.',
    ],
    ['durotan', '¿Y cómo la hacemos salir?'],
    [
      'rolca',
      'Quitándoles dos claros a la vez y aguantando en ellos. Sin donde cazar, tendrán que volver a su guarida.',
    ],
    ['rolca', 'Y no los dejéis a medias: un lobo al que no pegas se cura enseguida.'],
  ),
  dialog('dentro', 'Dentro de un claro', [
    'durotan',
    'Que se quede gente en el claro. Mientras estemos aquí, vendrán a por nosotros.',
  ]),
  dialog(
    'manada',
    'Sale una manada',
    ['rolca', '¡Aúllan en la guarida! Viene una manada a por el claro.'],
    ['durotan', 'Que vengan. Aquí los esperamos.'],
  ),
  dialog('dos', 'Dos claros', [
    'rolca',
    '¡Ya son dos! Ahora a aguantar: siete minutos sin que quede un lobo en ellos.',
  ]),
  dialog('echados', 'Fuera de un claro', [
    'rolca',
    '¡Nos han echado de un claro! Lo que llevábamos del último minuto no cuenta: hay que recuperarlo.',
  ]),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const [MX, MY] = CLEARING['claro-2'];
const cinematics = [
  {
    id: 'rastro',
    name: 'El rastro',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: MX - 1, y: MY + 2 },
      { id: 'rolca', kind: 'rolca', team: 'azul', x: MX + 1, y: MY + 2 },
      { id: 'soldado', kind: 'soldado', team: 'azul', x: MX, y: MY + 3.5 },
      { id: 'lobo-1', kind: 'can', team: 'rojo', x: MX + 2, y: MY - 3 },
      { id: 'lobo-2', kind: 'can', team: 'rojo', x: MX - 2, y: MY - 4 },
      { id: 'elma', kind: 'elma', team: 'rojo', x: MX - 1, y: MY - 10 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: MX, y: MY + 0.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'rolca' },
      { type: 'show', at: 0, actor: 'soldado' },
      { type: 'show', at: 0, actor: 'lobo-1' },
      { type: 'show', at: 0, actor: 'lobo-2' },
      line(
        0.8,
        4.6,
        'narrador',
        'Sin claros donde cazar, las manadas dieron media vuelta y se metieron en el bosque, hacia el norte.',
      ),
      { type: 'move', at: 1, duration: 3.6, actor: 'lobo-1', x: MX + 1, y: MY - 12 },
      { type: 'move', at: 1.4, duration: 3.6, actor: 'lobo-2', x: MX - 2, y: MY - 13 },
      { type: 'hide', at: 5, actor: 'lobo-1' },
      { type: 'hide', at: 5.2, actor: 'lobo-2' },
      { type: 'move', at: 5.4, duration: 1.6, actor: 'rolca', x: MX + 0.5, y: MY - 1 },
      line(5.6, 3.8, 'rolca', 'Mirad estas huellas. Son el doble de grandes que las de un lobo.'),
      line(9.6, 2.4, 'durotan', '¿De quién son?'),
      // Entre los árboles del norte asoma Elma, con los ojos rojos.
      { type: 'camera', at: 11.4, duration: 2, x: MX, y: MY - 4, zoom: 2 },
      { type: 'show', at: 12, actor: 'elma' },
      { type: 'animate', at: 12.6, duration: 1.6, actor: 'elma', anim: 'atacar' },
      line(12.2, 4.2, 'rolca', 'De Elma. Las manadas no huían: volvían con él.'),
      { type: 'move', at: 15, duration: 2.6, actor: 'elma', x: MX - 1, y: MY - 20 },
      { type: 'hide', at: 17.6, actor: 'elma' },
      { type: 'camera', at: 16.6, duration: 2, x: MX, y: MY + 0.5, zoom: 2 },
      line(
        16.8,
        4.6,
        'rolca',
        'Su guarida está entre las rocas, al norte. Con un ejército detrás, nos olería a una legua.',
      ),
      line(21.6, 3.4, 'durotan', 'Entonces iremos tú y yo solos.'),
      { type: 'fade', at: 25.4, duration: 1.5, to: 1 },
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
const count = (
  player: number,
  region: string,
  op: string,
  value: number,
  kind: string | null = null,
) => ({
  type: 'count',
  player,
  kind,
  region,
  op,
  value,
});
const message = (text: string) => ({ type: 'message', text });
/** El número de cada claro (1 a 3), para sus variables. */
const n = (claro: Claro) => CLAROS.indexOf(claro) + 1;

/**
 * Una manada que sale de la guarida de un claro: lo que se le suma según lo que
 * llevas aguantado (`aguante`, en segundos). Si te echan, vuelven a ser pequeñas.
 */
const PACK: readonly { from: number; kind: string; count: number }[] = [
  { from: 0, kind: 'can', count: 3 },
  { from: 0, kind: 'colmillar', count: 1 },
  { from: 90, kind: 'colmillo-alto', count: 1 },
  { from: 150, kind: 'colmillo-alto', count: 1 },
  { from: 210, kind: 'jinete-de-caos', count: 1 },
  { from: 270, kind: 'can', count: 2 },
];

const triggers = [
  {
    id: 'objetivos',
    name: 'Los claros',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  // Cada segundo se cuenta qué claros tienes: `en1` a `en3` (hay tropas tuyas),
  // `presentes` (en cuántos) y `dominados` (en cuántos sin ningún lobo).
  {
    id: 'cuenta',
    name: 'Se cuentan los claros',
    once: false,
    event: at(1, true),
    actions: [
      set('presentes', 0),
      set('dominados', 0),
      ...CLAROS.map((claro) => set(`en${n(claro)}`, 0)),
    ],
  },
  ...CLAROS.flatMap((claro) => [
    {
      id: `presente-${claro}`,
      name: `Tropas en ${NAMES[claro].toLowerCase()}`,
      once: false,
      event: at(1, true),
      conditions: [count(1, claro, '>=', 1)],
      actions: [set(`en${n(claro)}`, 1), set('presentes', 1, 'add')],
    },
    {
      id: `domina-${claro}`,
      name: `${NAMES[claro]}, sin lobos`,
      once: false,
      event: at(1, true),
      conditions: [count(1, claro, '>=', 1), count(2, claro, '=', 0)],
      actions: [set('dominados', 1, 'add')],
    },
  ]),
  // El tiempo corre con dos claros sin lobos.
  {
    id: 'aguanta',
    name: 'Corre el tiempo',
    once: false,
    event: at(1, true),
    conditions: [variable('dominados', '>=', 2)],
    actions: [set('aguante', 1, 'add')],
  },
  // Si os echan de un claro, el tiempo vuelve al último minuto entero aguantado
  // (`marca`), no a cero.
  ...Array.from({ length: HOLD_MIN }, (_, mark) => mark).map((mark) => ({
    id: mark === 0 ? 'echados' : `echados-${mark}`,
    name: mark === 0 ? 'Os echan de un claro' : `Os echan de un claro (tras ${mark} min)`,
    once: false,
    event: at(1, true),
    conditions: [
      variable('presentes', '<', 2),
      variable('marca', '=', mark),
      variable('aguante', '>=', mark * 60 + 10),
    ],
    actions: [set('aguante', mark * 60), { type: 'dialog', dialog: 'echados' }],
  })),
  {
    id: 'dos',
    name: 'Dos claros',
    event: { type: 'variable', name: 'aguante', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'dos' }],
  },
  ...Array.from({ length: HOLD_MIN - 1 }, (_, k) => k + 1).map((minutes) => ({
    id: `minuto-${minutes}`,
    name: `${minutes} ${minutes === 1 ? 'minuto' : 'minutos'} con dos claros`,
    once: false,
    event: { type: 'variable', name: 'aguante', op: '=', value: minutes * 60 },
    conditions: [variable('marca', '<', minutes)],
    actions: [
      set('marca', minutes),
      message(
        `${minutes} de ${HOLD_MIN} minutos con dos claros. ${minutes === HOLD_MIN - 1 ? '¡Solo queda uno!' : '¡Aguantad!'}`,
      ),
    ],
  })),
  {
    id: 'dentro',
    name: 'Dentro de un claro',
    event: { type: 'variable', name: 'presentes', op: '>=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'dentro' }],
  },
  // Las manadas: cada WAVE segundos, una por cada claro donde tengas tropas,
  // más grandes cuanto más llevas aguantado.
  ...CLAROS.flatMap((claro) => [
    ...PACK.map((p, k) => ({
      id: `manada-${claro}-${k}`,
      name: `Manada de ${DEN_NAMES[claro].toLowerCase()} (${p.kind})`,
      once: false,
      event: at(WAVE, true),
      conditions: [variable(`en${n(claro)}`, '=', 1), variable('aguante', '>=', p.from)],
      actions: [
        { type: 'spawn', player: 2, kind: p.kind, count: p.count, region: `guarida-${claro}` },
      ],
    })),
    {
      id: `ataca-${claro}`,
      name: `La manada va a ${NAMES[claro].toLowerCase()}`,
      once: false,
      event: at(WAVE, true),
      conditions: [variable(`en${n(claro)}`, '=', 1)],
      actions: [
        set('aullido', 1),
        {
          type: 'order',
          player: 2,
          kind: null,
          from: `guarida-${claro}`,
          to: claro,
          attack: true,
        },
      ],
    },
  ]),
  {
    id: 'manada',
    name: 'Sale una manada',
    event: { type: 'variable', name: 'aullido', op: '=', value: 1 },
    actions: [{ type: 'dialog', dialog: 'manada' }],
  },
  // Al ganar: las manadas huyen y el rastro lleva a la guarida de Elma.
  {
    id: 'rastro',
    name: 'El rastro',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'rastro' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/los-claros-de-la-manada.json',
  s.map({
    name: 'Los claros de la manada',
    description:
      'Acto 2, misión 11. Las manadas del culto cazan en tres claros del bosque del Khan. Quítales dos a la vez y aguanta en ellos para que te lleven hasta quien las manda.',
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
    defeat: [{ type: 'lose', kind: 'durotan' }],
    variables: {
      aguante: 0,
      presentes: 0,
      dominados: 0,
      en1: 0,
      en2: 0,
      en3: 0,
      aullido: 0,
      marca: 0,
    },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
