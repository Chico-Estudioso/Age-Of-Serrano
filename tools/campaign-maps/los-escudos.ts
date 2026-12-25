/**
 * M17 «Los escudos» (acto 2, misión 17): defensa en el Yacimiento del 4, la noche
 * después de «Tierra extraña». Gominolo y Trofollo ya tienen su campamento en el
 * asentamiento, y los Sevix han montado una avanzada en el cráter.
 *
 * Uso: node tools/campaign-maps/los-escudos.ts && npm test
 *
 * Cada 95 segundos sale una oleada sevix del cráter hacia el campamento, cada vez
 * más grande, mientras quede en pie uno de sus dos cuarteles. Sus escudos (el rasgo
 * de la raza) se recargan si se les deja de pegar: hay que ir todos a por el mismo.
 * Con la sexta, hacia el minuto 9 y medio, el giro: aparecen sus héroes, Yeti y
 * Perla. Hay que aguantar 18 minutos, cuando llegan los refuerzos de Gonzard, y
 * destruir los cuarteles de la avanzada, con dos torres en el borde del cráter y
 * una guardia que se repone cada minuto (y, llegados los refuerzos, un contraataque
 * cada dos minutos) mientras le quede un cuartel. Se pierde si cae Gominolo o
 * Trofollo. Al ganar, los héroes sevix se van y anuncian su flota (hacia el M18).
 */
import { dialog, type Point, type Rect, seeded, Sketch, writeMap } from './sketch.ts';
import {
  H,
  PLACES,
  paintYacimiento,
  placeCrystals,
  placer,
  SETTLEMENT,
  W,
  yacimientoHeights,
} from './yacimiento-del-4.ts';

/** Los minutos que hay que aguantar, hasta los refuerzos (fase 13: la misión dura 20–30). */
const SURVIVE = 18;
/** Cada cuánto sale una oleada mientras se aguanta (s): las once caben en los 18 minutos. */
const WAVE_EVERY = 95;
/** La guardia que repone la avanzada cada minuto mientras le quede un cuartel. */
const GUARD = 10;
/** Llegados los refuerzos, cada cuánto contraatacan mientras les quede un cuartel (s). */
const LATE_EVERY = 120;
const s = new Sketch(W, H, 'a', 17);
const random = seeded(1717);
paintYacimiento(s);
const { squad } = placer(s);

// --- El campamento, en el asentamiento ----------------------------------------

const [SX, SY] = SETTLEMENT;
s.building(1, 'centro-urbano', SX, SY);
s.building(1, 'casa', 16, 99);
s.building(1, 'casa', 16, 102);
s.building(1, 'casa', 25, 96);
s.building(1, 'casa', 19, 96);
s.building(1, 'cuartel', 25, 107);
s.building(1, 'almacen', 33, 96);
s.building(1, 'granero', 18, 106);
s.building(1, 'granja', 13, 103);
s.building(1, 'granja', 21, 107);
s.node('mina-oro', 30, 93, { amount: 2500 });
s.node('mina-oro', 11, 97, { amount: 2000 });
for (const [x, y] of [
  [29, 104],
  [30, 105],
  [31, 104],
  [30, 103],
  [32, 105],
] as const) {
  s.node('arbusto-bayas', x, y);
}
s.forest(8, 112, 6, 5, 0.4, { on: 'h' });
s.forest(34, 114, 4, 3, 0.7, { on: 'a', kind: 'arbol-seco' });
s.forest(5, 91, 3, 4, 0.7, { on: 'a', kind: 'arbol-seco' });
s.forest(40, 104, 3, 3, 0.6, { on: 'a', kind: 'arbol-seco' });

// --- La avanzada sevix, en el cráter --------------------------------------------

const [CX, CY] = PLACES.crater.at;
const BARRACKS: readonly Point[] = [
  [CX - 4, CY - 4],
  [CX + 2, CY + 1],
];
for (const [x, y] of BARRACKS) s.building(2, 'cuartel', x, y);
s.building(2, 'casa', CX + 2, CY - 4);
s.building(2, 'casa', CX - 4, CY + 2);
s.building(2, 'casa', CX - 1, CY - 1);
// Dos torres en el borde del cráter, del lado del campamento.
s.building(2, 'torre', CX - 10, CY + 1);
s.building(2, 'torre', CX - 3, CY + 7);

// Los cristales, lejos del campamento (antes que las unidades).
placeCrystals(s, random, [[8, 86, 42, 127]]);

// --- Los de Gominolo y Trofollo -----------------------------------------------

const GOMINOLO: Point = [27.5, 101.5];
const TROFOLLO: Point = [28.5, 100.5];
s.unit(1, 'gominolo', GOMINOLO[0], GOMINOLO[1]);
s.unit(1, 'trofollo', TROFOLLO[0], TROFOLLO[1]);
squad(1, 'aldeano', 28.5, 95.5, 4);
squad(1, 'aldeano', 13.5, 95.5, 3);
squad(1, 'aldeano', 27.5, 106.5, 3, [0, 1]);
squad(1, 'aldeano', 31.5, 112.5, 2);
squad(1, 'soldado', 30.5, 99.5, 6);
squad(1, 'lancero', 30.5, 100.5, 4);
squad(1, 'arquero', 30.5, 101.5, 6);
squad(1, 'jinete', 25.5, 104.5, 3);

// --- La guardia de la avanzada --------------------------------------------------

squad(2, 'sixseven', CX - 2.5, CY + 4.5, 4);
squad(2, 'punta-asteroidal', CX + 0.5, CY - 5.5, 2);
squad(2, 'orbital', CX + 5.5, CY - 1.5, 2, [0, 2]);

const heights = yacimientoHeights(s);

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
  region('campamento', 'El campamento', [8, 90, 36, 116]),
  region('avanzada', 'La avanzada sevix', [CX - 7, CY - 6, CX + 7, CY + 6]),
  // De dónde salen las oleadas: al pie del cráter, del lado del campamento.
  region('salida', 'Al pie del cráter', [CX - 12, CY + 4, CX - 8, CY + 9]),
  // Por donde llegan los refuerzos de Gonzard.
  region('llegada', 'El camino del sur', [14, 118, 24, 126]),
];

const objectives = [
  {
    id: 'aguantar',
    text: `Aguanta ${SURVIVE} minutos, hasta que lleguen los refuerzos de Gonzard`,
    type: 'survive',
    minutes: SURVIVE,
  },
  {
    id: 'avanzada',
    text: 'Destruye los dos cuarteles de la avanzada sevix, en el cráter',
    type: 'destroy',
    player: 2,
    kind: 'cuartel',
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'sargento', name: 'Sargento', portrait: { unit: 'soldado', team: 'azul' } },
  { id: 'yeti', name: 'Yeti', portrait: { unit: 'yeti', team: SEVIX_TEAM } },
  { id: 'perla', name: 'Perla', portrait: { unit: 'perla', team: SEVIX_TEAM } },
];

const dialogs = [
  dialog(
    'objetivos',
    'Los escudos',
    ['gominolo', 'Vienen del cráter: ahí han montado su avanzada, con dos cuarteles.'],
    [
      'trofollo',
      'Esta mañana le di a uno y no le hice nada: le brilla algo alrededor y se lo traga todo.',
    ],
    [
      'gominolo',
      'Es un escudo, y si dejas de pegarle, le vuelve. Todos a por el mismo, y sin darle respiro.',
    ],
    [
      'trofollo',
      'Padre manda refuerzos por el camino del sur. Aguantamos hasta que lleguen, y luego, al cráter.',
    ],
    [
      'gominolo',
      'Tienen dos torres en el borde, y mientras les quede un cuartel traerán más de los suyos.',
    ],
  ),
  dialog(
    'refuerzos',
    'Los refuerzos',
    ['sargento', '¡Refuerzos de Gonzard! Nos manda Durotan: ¿dónde hacemos falta?'],
    ['gominolo', 'En el cráter. Vamos a quitarles la avanzada.'],
    ['trofollo', 'Y rápido: mientras les quede un cuartel, seguirán bajando.'],
  ),
  dialog('avanzada', 'Cae la avanzada', [
    'trofollo',
    '¡Sus cuarteles han caído! Ya no sale nadie del cráter.',
  ]),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const [OX, OY] = [CX - 10, CY + 6.5];
const cinematics = [
  {
    id: 'llegan',
    name: 'Luces en el cráter',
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
      { type: 'camera', at: 0, duration: 0, x: CX, y: CY, zoom: 1 },
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      line(
        0.8,
        4.4,
        'narrador',
        'Esa noche, en el cráter, se encienden luces que no son de fuego.',
      ),
      { type: 'camera', at: 5.2, duration: 3, x: TROFOLLO[0], y: TROFOLLO[1], zoom: 2 },
      line(5.6, 3.8, 'trofollo', 'Gominolo, son ellos. Y no es uno: son muchos.'),
      line(9.6, 3.6, 'gominolo', 'Y vienen hacia aquí. ¡Todos a sus puestos!'),
      { type: 'fade', at: 13.6, duration: 1.2, to: 1 },
    ],
  },
  {
    id: 'heroes',
    name: 'Los héroes sevix',
    actors: [
      { id: 'yeti', kind: 'yeti', team: SEVIX_TEAM, x: OX + 1, y: OY },
      { id: 'perla', kind: 'perla', team: SEVIX_TEAM, x: OX + 3, y: OY },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: OX + 2, y: OY, zoom: 2 },
      { type: 'sound', at: 0.6, sound: 'edad' },
      { type: 'show', at: 0.8, actor: 'yeti' },
      { type: 'show', at: 0.8, actor: 'perla' },
      line(1.4, 4, 'perla', 'Gonzard. Esta tierra era nuestra antes que de vuestros abuelos.'),
      { type: 'animate', at: 5.6, duration: 1.6, actor: 'yeti', anim: 'atacar' },
      line(5.6, 2, 'yeti', '¡Grraaah!'),
      line(7.8, 3, 'trofollo', '¡Esos dos no son como los demás!'),
      line(
        11,
        4,
        'gominolo',
        'Todos al mismo, y sin parar: si les dais respiro, el escudo les vuelve.',
      ),
      { type: 'fade', at: 15.2, duration: 1, to: 1 },
    ],
  },
  {
    id: 'retirada',
    name: 'La flota',
    actors: [
      { id: 'yeti', kind: 'yeti', team: SEVIX_TEAM, x: CX - 1, y: CY },
      { id: 'perla', kind: 'perla', team: SEVIX_TEAM, x: CX + 1, y: CY },
      { id: 'gominolo', kind: 'gominolo', team: 'azul', x: CX - 2, y: CY + 5 },
      { id: 'trofollo', kind: 'trofollo', team: 'azul', x: CX + 1, y: CY + 5.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: CX, y: CY + 2.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      { type: 'sound', at: 0.8, sound: 'edad' },
      { type: 'show', at: 1, actor: 'yeti' },
      { type: 'show', at: 1, actor: 'perla' },
      line(1.4, 3.4, 'perla', 'Habéis roto la avanzada. No importa.'),
      line(5, 2.6, 'yeti', '¡Flota! ¡La flota viene!'),
      line(
        7.8,
        4.6,
        'perla',
        'Tres puertas, y en quince minutos estará aquí. Entonces, ni escudos ni nada: fuera.',
      ),
      { type: 'sound', at: 12.6, sound: 'edad' },
      { type: 'hide', at: 12.8, actor: 'yeti' },
      { type: 'hide', at: 12.8, actor: 'perla' },
      line(13.2, 3, 'gominolo', '¿Tres puertas? ¿Qué flota?'),
      line(16.4, 4, 'trofollo', 'La que sea, que no llegue. Mañana buscamos esas puertas.'),
      { type: 'fade', at: 20.6, duration: 1.5, to: 1 },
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
const standing = {
  type: 'count',
  player: 2,
  kind: 'cuartel',
  region: 'avanzada',
  op: '>=',
  value: 1,
};

/** Las oleadas, una cada 95 s hasta pasado el minuto 17 (mientras quede un cuartel en el cráter). */
const WAVES: readonly (readonly (readonly [string, number])[])[] = [
  [['sixseven', 3]],
  [
    ['sixseven', 3],
    ['orbital', 1],
  ],
  [
    ['sixseven', 3],
    ['punta-asteroidal', 2],
    ['orbital', 1],
  ],
  [
    ['sixseven', 4],
    ['orbital', 2],
  ],
  [
    ['sixseven', 3],
    ['punta-asteroidal', 2],
    ['orbital', 2],
  ],
  // El giro: con la del minuto 6 llegan Yeti y Perla.
  [
    ['yeti', 1],
    ['perla', 1],
    ['sixseven', 4],
    ['orbital', 2],
  ],
  [
    ['sixseven', 4],
    ['punta-asteroidal', 2],
    ['orbital', 2],
  ],
  [
    ['ocno', 2],
    ['sixseven', 4],
    ['orbital', 2],
  ],
  [
    ['ocno', 1],
    ['dron-de-escudo', 1],
    ['sixseven', 4],
    ['punta-asteroidal', 2],
    ['orbital', 2],
  ],
  [
    ['ocno', 2],
    ['dron-de-escudo', 1],
    ['sixseven', 5],
    ['orbital', 3],
  ],
  [
    ['ocno', 2],
    ['dron-de-escudo', 1],
    ['sixseven', 5],
    ['punta-asteroidal', 2],
    ['orbital', 3],
  ],
];
/** Llegados los refuerzos, el contraataque que sale cada dos minutos mientras quede un cuartel. */
const LATE_WAVE: readonly (readonly [string, number])[] = [
  ['ocno', 1],
  ['sixseven', 3],
  ['orbital', 1],
];
const HEROES_WAVE = 6;
/** La primera oleada que trae un Dron de escudo. */
const FIRST_DRONE = WAVES.findIndex((w) => w.some(([kind]) => kind === 'dron-de-escudo'));

const REINFORCEMENTS = [
  ['soldado', 3],
  ['escudero', 3],
  ['arquero', 4],
  ['jinete', 2],
] as const;

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'llegan' }],
  },
  {
    id: 'objetivos',
    name: 'Los escudos',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  ...WAVES.map((troops, k) => ({
    id: `oleada-${k + 1}`,
    name: `Oleada ${k + 1}`,
    event: at(WAVE_EVERY * (k + 1)),
    conditions: [standing],
    actions: [
      ...(k + 1 === HEROES_WAVE ? [{ type: 'cinematic', cinematic: 'heroes' }] : []),
      ...spawn(2, troops, 'salida'),
      charge(2, 'salida', 'campamento'),
      ...(k === FIRST_DRONE
        ? [
            {
              type: 'message',
              text: 'Viene un Dron de escudo: no ataca, pero recarga los escudos de los suyos. A por él primero.',
            },
          ]
        : []),
    ],
  })),
  // Llegados los refuerzos, contraatacan cada dos minutos mientras les quede un cuartel
  // (va antes que los refuerzos: el primero sale a los dos minutos de llegar).
  {
    id: 'contraataque',
    name: 'Contraataque',
    once: false,
    event: at(LATE_EVERY, true),
    conditions: [standing, { type: 'variable', name: 'tarde', op: '>=', value: 1 }],
    actions: [...spawn(2, LATE_WAVE, 'salida'), charge(2, 'salida', 'campamento')],
  },
  {
    id: 'refuerzos',
    name: 'Llegan los refuerzos',
    event: at(SURVIVE * 60),
    actions: [
      ...spawn(1, REINFORCEMENTS, 'llegada'),
      { type: 'setVariable', name: 'tarde', op: 'set', value: 1 },
      { type: 'dialog', dialog: 'refuerzos' },
    ],
  },
  // Y cada minuto, mientras les quede un cuartel, la avanzada repone su guardia.
  {
    id: 'repone',
    name: 'La avanzada repone su guardia',
    once: false,
    event: at(60, true),
    conditions: [
      standing,
      { type: 'count', player: 2, kind: null, region: 'avanzada', op: '<', value: GUARD },
    ],
    actions: [...spawn(2, [['sixseven', 2]], 'avanzada')],
  },
  {
    id: 'avanzada',
    name: 'Cae la avanzada',
    event: at(1, true),
    conditions: [{ ...standing, op: '=', value: 0 }],
    actions: [{ type: 'dialog', dialog: 'avanzada' }],
  },
  {
    id: 'retirada',
    name: 'La flota',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'retirada' }],
  },
];

// Los jinetes y la tropa a distancia, en su establo y su campo de tiro junto al cuartel.
// Al final, cuando ya está todo colocado, para que no choquen con nada.
s.buildingNear(1, 'establo', 25, 107);
s.buildingNear(1, 'campo-de-tiro', 25, 107);
s.buildingNear(1, 'herreria', 25, 107);

writeMap(
  'src/data/campaigns/durotan/los-escudos.json',
  s.map({
    name: 'Los escudos',
    description:
      'Acto 2, misión 17. La noche después de llegar al Yacimiento, los Sevix atacan el campamento de Gominolo y Trofollo desde su avanzada en el cráter.',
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
        age: 'nueva-era',
      },
      {
        id: 2,
        name: 'La avanzada sevix',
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
    variables: { tarde: 0 },
    defeat: [
      { type: 'lose', kind: 'gominolo' },
      { type: 'lose', kind: 'trofollo' },
    ],
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
