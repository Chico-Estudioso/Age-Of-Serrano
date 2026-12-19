/**
 * Escena «Los hijos de Durotan» (acto 2, entre la misión 15 y la 16): el salto
 * de años. No se juega: se ve su cinemática en un mapa pequeño decorado, la
 * aldea de Durotan, en un claro de los bosques del Khan, en paz.
 *
 * Uso: node tools/campaign-maps/los-hijos-de-durotan.ts && npm test
 *
 * Los bosques del Khan ya son libres, pero Gonzard no: sigue en manos de los
 * Querberos hasta el último acto. Pasan los años, Durotan tiene dos hijos,
 * Gominolo y Trofollo, y el Carterista aparece por primera vez en mucho tiempo:
 * los Querberos siguen en el Yacimiento del 4 y los ayuda una raza desconocida,
 * los Sevix. Los hijos encabezan la avanzadilla (hacia la misión 16).
 */
import { type Point, seeded, Sketch, writeMap } from './sketch.ts';

const W = 48;
const H = 36;
const s = new Sketch(W, H, 'h', 17);
const random = seeded(1717);

// El camino que entra por el sur y la plaza de la aldea.
s.band(
  [
    [24, 35],
    [24, 24],
    [22, 18],
  ],
  [[1.3, 't', 'h']],
);
s.ellipse(22.5, 17.5, 6, 4, 't', 'h');

// La aldea de Durotan.
s.building(1, 'centro-urbano', 21, 11);
s.building(1, 'casa', 14, 10);
s.building(1, 'casa', 28, 10);
s.building(1, 'casa', 13, 16);
s.building(1, 'granero', 30, 16);
s.building(1, 'cuartel', 32, 22);
// Los jinetes y la tropa a distancia, en su establo y su campo de tiro, junto al cuartel.
s.buildingNear(1, 'establo', 32, 22);
s.buildingNear(1, 'campo-de-tiro', 32, 22);
s.buildingNear(1, 'herreria', 32, 22);
s.building(1, 'granja', 10, 22);
s.building(1, 'granja', 13, 22);
s.building(1, 'granja', 10, 25);
s.building(1, 'granja', 13, 25);
s.row(1, 'aldeano', 11.5, 21.5, 2);
s.unit(1, 'aldeano', 14.5, 24.5);
s.unit(1, 'aldeano', 29.5, 13.5);

// Bosque alrededor, que deja libre el camino y la aldea.
const open = (x: number, y: number) =>
  Math.hypot((x - 23) / 15, (y - 18) / 12) < 1 || (Math.abs(x - 24) < 4 && y > 20);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (open(x, y)) continue;
    if (random() < 0.55) s.node('arbol', x, y, { strict: false });
  }
}
for (const [x, y] of [
  [34, 12],
  [35, 13],
  [36, 12],
] as const) {
  s.node('arbusto-bayas', x, y);
}

const heights = s.heights((_x, y) => (y < 6 ? 1 : 0));

// --- La escena ----------------------------------------------------------------

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

/** Donde entrenan los hijos, en la plaza. */
const YARD: Point = [24, 19];
const [YX, YY] = YARD;

const cinematics = [
  {
    id: 'los-hijos-de-durotan',
    name: 'Los hijos de Durotan',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: YX - 3, y: YY - 1.5 },
      { id: 'milo', kind: 'milo', team: 'azul', x: YX - 4, y: YY - 0.5 },
      { id: 'gominolo', kind: 'gominolo', team: 'azul', x: YX - 0.8, y: YY + 0.5 },
      { id: 'trofollo', kind: 'trofollo', team: 'azul', x: YX + 0.8, y: YY + 0.5 },
      { id: 'carterista', kind: 'carterista', team: 'azul', x: 24, y: 34.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 23, y: 15, zoom: 1 },
      line(
        0.6,
        4.8,
        'narrador',
        'Con los lobos de Titoh, Durotan liberó los bosques del Khan de LaYahYah y los Querberos.',
      ),
      line(
        5.6,
        4.6,
        'narrador',
        'LaYahYah desapareció y en el bosque hubo paz. Pero Gonzard seguía siendo de los Querberos.',
      ),
      { type: 'camera', at: 9.6, duration: 3, x: YX, y: YY, zoom: 2 },
      { type: 'show', at: 10.2, actor: 'durotan' },
      { type: 'show', at: 10.2, actor: 'milo' },
      { type: 'show', at: 10.2, actor: 'gominolo' },
      { type: 'show', at: 10.2, actor: 'trofollo' },
      line(
        10.4,
        4.4,
        'narrador',
        'Pasaron los años, y Durotan tuvo dos hijos: Gominolo y Trofollo.',
      ),
      { type: 'animate', at: 13, duration: 1.6, actor: 'gominolo', anim: 'atacar' },
      { type: 'animate', at: 13.8, duration: 1.6, actor: 'trofollo', anim: 'atacar' },
      line(15, 2.4, 'gominolo', '¡Te he dado!'),
      line(17.6, 2.8, 'trofollo', 'En el escudo. Eso no cuenta.'),
      line(20.6, 3.2, 'durotan', 'Cuenta para los dos. Otra vez, y con los pies quietos.'),
      { type: 'animate', at: 21.6, duration: 1.6, actor: 'gominolo', anim: 'atacar' },
      { type: 'animate', at: 22.2, duration: 1.6, actor: 'trofollo', anim: 'atacar' },
      { type: 'show', at: 23.6, actor: 'carterista' },
      { type: 'move', at: 23.6, duration: 4.4, actor: 'carterista', x: YX + 2.5, y: YY + 3 },
      { type: 'animate', at: 23.6, duration: 4.4, actor: 'carterista', anim: 'andar' },
      line(25, 2.8, 'durotan', '¿Carterista? ¡Cuánto tiempo, primo!'),
      line(
        28.2,
        3.8,
        'carterista',
        'Demasiado. Vengo del Yacimiento del 4, y no traigo buenas noticias.',
      ),
      line(32.2, 3.6, 'carterista', 'Los Querberos no se han ido. Están allí, y no están solos.'),
      line(
        36,
        5,
        'carterista',
        'Los ayuda una raza que no había visto nunca: los Sevix. Con escudos que brillan y máquinas que aparecen de la nada.',
      ),
      line(41.4, 3.4, 'durotan', 'Si llegan aquí con eso, no habrá murallas que aguanten.'),
      line(45, 3, 'gominolo', 'Pues que no lleguen. Padre, déjanos ir.'),
      line(
        48.2,
        4,
        'trofollo',
        'Con una avanzadilla. Llegamos al Yacimiento antes que ellos y vemos qué traman.',
      ),
      line(52.6, 3, 'durotan', '… Id. Y volved los dos.'),
      { type: 'camera', at: 55.4, duration: 4, x: 24, y: 26, zoom: 1 },
      line(55.8, 4, 'narrador', 'Así empezó la aventura de los hijos de Durotan.'),
      { type: 'fade', at: 60, duration: 2, to: 1 },
    ],
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'carterista', name: 'El Carterista', portrait: { unit: 'carterista', team: 'azul' } },
];

writeMap(
  'src/data/campaigns/durotan/los-hijos-de-durotan.json',
  s.map({
    name: 'Los hijos de Durotan',
    description:
      'Acto 2, entre la misión 15 y la 16. Pasan los años en la aldea de Durotan, hasta que vuelve el Carterista con noticias del Yacimiento.',
    heights,
    players: [
      {
        id: 1,
        name: 'Gonzard',
        team: 'azul',
        race: 'sergones',
        side: 1,
        ai: null,
        age: 'etapa-serrana',
      },
    ],
    regions: [],
    objectives: [],
    defeat: [],
    variables: {},
    triggers: [],
    characters,
    dialogs: [],
    cinematics,
  }),
);
