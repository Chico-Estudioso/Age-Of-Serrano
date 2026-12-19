/**
 * M06 «El gran lanzallamas» (acto 1, misión 4): economía bajo presión. Un
 * bosque seco muy espeso cruza Surtur de lado a lado; tu base está delante (al
 * sur) y el puesto querbero, detrás (al norte).
 *
 * Uso: node tools/campaign-maps/el-gran-lanzallamas.ts && npm test
 *
 * Hay que tener a la vez 800 de oro y 500 de madera para montar el gran
 * lanzallamas, mientras los Querberos asaltan por los dos flancos cada 3
 * minutos (con blodpums desde las 9:00 y más fuertes desde las 15:00). Al
 * tenerlos, el lanzallamas sale en el claro de delante del bosque (cinemática),
 * el bosque arde entero (otra cinemática, el giro) y queda ceniza; entonces sale
 * el objetivo de destruir los cuarteles del puesto. El puesto contraataca contra
 * la base, repone a sus defensores (dos acólitos por minuto mientras tenga menos
 * de seis) y cada 3 minutos manda una partida contra la base, mientras le quede
 * un cuartel. Detrás de la base hay dos arboledas que no arden: después del fuego
 * son la única madera.
 *
 * Duración (bot de prueba, que juega peor que una persona: macro lenta y ataques
 * a goteo): el lanzallamas hacia las 14:00 y la victoria hacia las 42:00. Una
 * persona debería tardar unos 25 minutos (10–12 la economía y otros tantos el
 * puesto). Las tres partes van en fila con la
 * variable `fase`: cada trigger salta en el tick siguiente a la cinemática del
 * anterior, porque está antes en la lista.
 */
import { dialog, type Point, type Rect, Sketch, writeMap } from './sketch.ts';

const W = 96;
/** Lo que cuesta el gran lanzallamas: hay que tenerlo a la vez. */
const GOLD = 800;
const WOOD = 500;
/** Defensores que el puesto repone mientras le quede un cuartel. */
const GARRISON = 6;
const H = 96;
const s = new Sketch(W, H, 'c', 6);

// --- Terreno --------------------------------------------------------------

// El bosque: de lado a lado, sobre tierra (al quemarse queda ceniza).
const FOREST: Rect = [0, 41, W - 1, 52];
s.rect(FOREST, 't');
// Lo de dentro no tiene huecos (no se cruza); los bordes, cada vez más claros.
const CORE = [44, 49] as const;
const fringe = (y: number) => {
  const d = y < CORE[0] ? CORE[0] - y : Math.max(0, y - CORE[1]);
  return [1, 0.7, 0.5, 0.35][d] ?? 0;
};

// Lava: dos lagos al norte, junto al puesto, y una franja por el borde sur.
s.ellipse(10, 9, 8, 6, 'l');
s.ellipse(86, 11, 8, 6, 'l');
s.ellipse(22, 34, 4, 2.5, 'l');
s.ellipse(74, 33, 4, 2.5, 'l');
s.paint((x, y) => (y >= 92 + Math.round(Math.abs(Math.sin(x * 0.7)) * 1.6) ? 'l' : null));
// Roca negra suelta.
for (const [x, y, rx, ry] of [
  [14, 86, 4, 2.5],
  [82, 86, 4, 2.5],
  [8, 58, 3, 2],
  [88, 58, 3, 2],
  [28, 36, 3, 1.6],
  [68, 37, 3, 1.6],
] as const) {
  s.ellipse(x, y, rx, ry, 'r');
}

// --- El puesto querbero (jugador 2), detrás del bosque -----------------------

const POST: Rect = [36, 10, 60, 30];
s.rect([POST[0] + 1, POST[1] + 1, POST[2] - 1, POST[3] - 1], 't');
s.rect([46, 31, 50, 40], 't'); // el camino que sale de la puerta
s.wall(2, POST, [
  [47, 30],
  [48, 30],
  [49, 30],
]);
s.building(2, 'cuartel', 39, 13);
s.building(2, 'cuartel', 55, 13);
s.building(2, 'casa', 39, 25);
s.building(2, 'casa', 56, 25);
s.building(2, 'casa', 47, 12);
s.building(2, 'almacen', 47, 18);
s.row(2, 'acolito-despertado', 44.5, 23.5, 4);
s.unit(2, 'sangriento', 50.5, 23.5);
s.unit(2, 'sangriento', 51.5, 23.5);
s.unit(2, 'blodpum', 47.5, 26.5);
s.unit(2, 'blodpum', 49.5, 26.5);

// --- Tu base (jugador 1), delante del bosque ---------------------------------

// El claro donde se monta el lanzallamas: sin árboles ni edificios.
const CLEARING: Rect = [41, 53, 54, 60];
s.rect(CLEARING, 't');
s.rect([44, 61, 52, 82], 't'); // el camino de la base al claro
s.building(1, 'centro-urbano', 47, 70);
s.building(1, 'casa', 41, 67);
s.building(1, 'casa', 54, 67);
s.building(1, 'casa', 41, 75);
s.building(1, 'cuartel', 54, 74);
s.building(1, 'almacen', 34, 58);
s.building(1, 'almacen', 61, 58);

const DUROTAN: Point = [48.5, 65.5];
s.unit(1, 'durotan', DUROTAN[0], DUROTAN[1]);
s.row(1, 'soldado', 45.5, 63.5, 6);
s.unit(1, 'arquero', 46.5, 66.5);
s.unit(1, 'arquero', 50.5, 66.5);
// Los mineros de la aldea de ceniza, que se unieron a Durotan.
s.row(1, 'aldeano', 44.5, 79.5, 4);
s.row(1, 'aldeano', 51.5, 79.5, 3);

// El oro abunda: tres minas cerca. La comida, justa: bayas detrás de la base.
s.node('mina-oro', 30, 68);
s.node('mina-oro', 64, 68);
s.node('mina-oro', 47, 86);
for (const [x, y] of [
  [36, 82],
  [37, 83],
  [38, 82],
  [58, 82],
  [59, 83],
  [60, 82],
] as Point[]) {
  s.node('arbusto-bayas', x, y);
}

// Arboledas detrás de la base, lejos del bosque: no arden, y después del fuego
// son la única madera que queda.
s.forest(13, 81, 8, 5, 0.7, { on: 'c', kind: 'arbol-seco' });
s.forest(83, 81, 8, 5, 0.7, { on: 'c', kind: 'arbol-seco' });

// --- El bosque --------------------------------------------------------------

for (let y = FOREST[1]; y <= FOREST[3]; y++) {
  const density = fringe(y);
  for (let x = 0; x < W; x++) {
    if (density >= 1 || s.random() < density) s.node('arbol-seco', x, y, { strict: false });
  }
}

// --- Relieve: llano, con los lagos de lava hundidos -------------------------

const heights = s.heights((x, y) => {
  const lake = (cx: number, cy: number, r: number) => Math.hypot(x - cx, y - cy) < r;
  return lake(10, 9, 7) || lake(86, 11, 7) || y > 92 ? 0 : 1;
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

const regions = [
  region('bosque', 'El bosque', FOREST),
  region('lanzallamas', 'El claro del lanzallamas', CLEARING),
  region('base', 'Tu base', [36, 62, 62, 84]),
  region('flanco-oeste', 'Flanco oeste', [0, 64, 3, 74]),
  region('flanco-este', 'Flanco este', [92, 64, 95, 74]),
  region('puesto', 'El puesto querbero', [POST[0] + 1, POST[1] + 1, POST[2] - 1, POST[3] - 1]),
  region('salida', 'La puerta del puesto', [45, 31, 51, 35]),
  region('patio', 'El patio del puesto', [42, 15, 54, 22]),
];

const objectives = [
  {
    id: 'lanzallamas',
    text: `Ten a la vez ${GOLD} de oro y ${WOOD} de madera para montar el gran lanzallamas`,
    type: 'build',
    kind: 'gran-lanzallamas',
    count: 1,
  },
  {
    id: 'puesto',
    text: 'Destruye los cuarteles del puesto querbero',
    type: 'destroy',
    player: 2,
    kind: 'cuartel',
    hidden: true,
  },
];

const characters = [
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
  { id: 'minero', name: 'Minero', portrait: { unit: 'aldeano', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'El gran lanzallamas',
    ['durotan', 'Ochocientos de oro y quinientos de madera. Y hay que tenerlos a la vez.'],
    ['minero', 'Oro hay de sobra en las minas. La madera, cortadla del borde del bosque.'],
    ['minero', 'El carro se monta en el claro de delante del bosque: no construyáis nada ahí.'],
    ['durotan', 'Y que haya soldados en los flancos: los Querberos no nos van a dejar trabajar.'],
  ),
  dialog('asalto', 'Por los flancos', [
    'durotan',
    '¡Vienen por los dos lados! Cada pocos minutos tendremos visita.',
  ]),
  dialog(
    'blodpums',
    'Blodpums',
    ['durotan', '¡Ahora traen blodpums! Escupen desde lejos.'],
    ['durotan', 'Que los soldados vayan a por ellos y los arqueros se queden detrás.'],
  ),
  dialog('fuertes', 'Más fuertes', [
    'minero',
    '¡Señor, cada vez vienen más! Hay que darse prisa con el lanzallamas.',
  ]),
  dialog(
    'puesto',
    'Al puesto',
    ['durotan', '¡Ahora, al puesto, antes de que se rehagan!'],
    ['minero', 'Mientras les quede un cuartel, seguirán saliendo por la puerta.'],
  ),
];

const line = (at: number, duration: number, character: string, text: string) => ({
  type: 'line',
  at,
  duration,
  character,
  text,
});

const cinematics = [
  {
    id: 'entrada',
    name: 'El bosque que cierra el paso',
    actors: [
      {
        id: 'durotan',
        kind: 'durotan',
        team: 'azul',
        x: DUROTAN[0],
        y: DUROTAN[1],
        fromMap: true,
      },
      { id: 'minero', kind: 'aldeano', team: 'azul', x: 46.5, y: 63.5 },
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 48, y: 47, zoom: 1 },
      line(
        1,
        5,
        'narrador',
        'Los mineros de la aldea de ceniza lo dijeron: un bosque seco cierra el paso a las minas.',
      ),
      { type: 'camera', at: 5.5, duration: 5, x: 48, y: 20, zoom: 1 },
      line(6.4, 4.6, 'narrador', 'Y detrás del bosque, un puesto querbero guarda el camino.'),
      { type: 'camera', at: 11.4, duration: 3, x: DUROTAN[0], y: DUROTAN[1], zoom: 2 },
      { type: 'show', at: 11.6, actor: 'durotan' },
      { type: 'show', at: 11.6, actor: 'minero' },
      line(
        14.6,
        4,
        'minero',
        'Con hachas no lo cruzamos ni en un año. Pero tenemos los planos del gran lanzallamas.',
      ),
      line(18.8, 2.8, 'durotan', '¿Y qué hace falta para montarlo?'),
      line(
        21.8,
        4,
        'minero',
        'Oro, ochocientos. Y madera, quinientos: para el carro y para el fuego.',
      ),
      line(26, 3.4, 'durotan', 'Pues a trabajar. Y que arda.'),
      { type: 'fade', at: 29.6, duration: 1, to: 1 },
      { type: 'fade', at: 30.6, duration: 1, to: 0 },
    ],
  },
  {
    id: 'montaje',
    name: 'El gran lanzallamas',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 45.5, y: 61.5 },
      { id: 'minero', kind: 'aldeano', team: 'azul', x: 50.5, y: 61.5 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 1.5, x: 48, y: 57, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'minero' },
      line(1, 3.6, 'minero', '¡Ya está! ¡El gran lanzallamas, montado y con el depósito lleno!'),
      line(4.8, 3, 'durotan', 'Apuntad al bosque.'),
      { type: 'move', at: 5, duration: 2, actor: 'minero', x: 48.5, y: 59.5 },
      line(8, 2, 'durotan', '¡Fuego!'),
      { type: 'hide', at: 10, actor: 'minero' },
      { type: 'hide', at: 10, actor: 'durotan' },
    ],
  },
  {
    id: 'arde',
    name: 'El bosque arde',
    actors: [],
    events: [
      // Al empezar ya arde todo: la cámara va del claro al puesto por encima del fuego.
      { type: 'camera', at: 0, duration: 0, x: 48, y: 53, zoom: 1 },
      { type: 'camera', at: 0.2, duration: 6, x: 48, y: 42, zoom: 1 },
      line(
        0.6,
        5.6,
        'narrador',
        'El gran lanzallamas escupió fuego, y el bosque seco ardió como paja.',
      ),
      { type: 'sound', at: 3, sound: 'derrumbe' },
      { type: 'camera', at: 6.6, duration: 4, x: 48, y: 22, zoom: 1 },
      line(
        6.8,
        4.6,
        'narrador',
        'Donde había árboles solo quedó ceniza. Y al otro lado, el puesto querbero, al descubierto.',
      ),
      { type: 'camera', at: 11.8, duration: 2.5, x: 48, y: 58, zoom: 1 },
    ],
  },
  {
    id: 'final',
    name: 'El camino de las minas',
    actors: [
      { id: 'durotan', kind: 'durotan', team: 'azul', x: 47.5, y: 33.5 },
      { id: 'minero', kind: 'aldeano', team: 'azul', x: 49.5, y: 33.5 },
    ],
    events: [
      { type: 'camera', at: 0, duration: 0, x: 48, y: 30, zoom: 2 },
      { type: 'show', at: 0, actor: 'durotan' },
      { type: 'show', at: 0, actor: 'minero' },
      line(0.6, 3.6, 'durotan', 'El puesto ha caído. El camino de las minas está abierto.'),
      line(
        4.4,
        4.6,
        'minero',
        'Las minas están en lo alto del volcán. Desde sus miradores se ven las tres.',
      ),
      line(9.2, 3.4, 'durotan', 'Pues al volcán. Quiero verlas antes de atacar.'),
      { type: 'camera', at: 9.2, duration: 4, x: 48, y: 8, zoom: 1 },
      { type: 'fade', at: 13, duration: 1.5, to: 1 },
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
const phase = (value: number) => ({ type: 'variable', name: 'fase', op: '=', value });
const setPhase = (value: number) => ({ type: 'setVariable', name: 'fase', op: 'set', value });
const enable = (trigger: string, enabled: boolean) => ({ type: 'enableTrigger', trigger, enabled });
/** Un asalto por los dos flancos: lo mismo por cada lado. */
const assault = (units: readonly [string, number][]) => [
  ...units.flatMap(([kind, n]) => [spawn(kind, n, 'flanco-oeste'), spawn(kind, n, 'flanco-este')]),
  attack('flanco-oeste', 'base'),
  attack('flanco-este', 'base'),
];
const WAVES = ['asalto', 'endurecer', 'asalto-duro', 'fortalecer', 'asalto-fuerte'];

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
  // Cada 3 minutos, por los dos flancos.
  {
    id: 'asalto',
    name: 'Asalto por los flancos',
    once: false,
    event: at(180, true),
    actions: assault([
      ['acolito-despertado', 2],
      ['sangriento', 1],
    ]),
  },
  {
    id: 'primer-asalto',
    name: 'Avisa del primer asalto',
    event: at(181),
    conditions: [phase(0)],
    actions: [{ type: 'dialog', dialog: 'asalto' }],
  },
  {
    id: 'endurecer',
    name: 'Desde las 9:00, con blodpums',
    event: at(500),
    actions: [enable('asalto-duro', true)],
  },
  {
    id: 'asalto-duro',
    name: 'Blodpums en el asalto',
    enabled: false,
    once: false,
    event: at(180, true),
    actions: assault([['blodpum', 1]]),
  },
  {
    id: 'aviso-blodpums',
    name: 'Avisa de los blodpums',
    event: at(541),
    conditions: [phase(0)],
    actions: [{ type: 'dialog', dialog: 'blodpums' }],
  },
  {
    id: 'fortalecer',
    name: 'Desde las 15:00, más fuertes',
    event: at(860),
    actions: [enable('asalto-fuerte', true)],
  },
  {
    id: 'asalto-fuerte',
    name: 'Asalto más fuerte',
    enabled: false,
    once: false,
    event: at(180, true),
    actions: [
      ...assault([
        ['acolito-despertado', 1],
        ['sangriento', 1],
      ]),
      spawn('portaplagas', 1, 'flanco-oeste'),
    ],
  },
  {
    id: 'aviso-fuertes',
    name: 'Avisa de que vienen más',
    event: at(901),
    conditions: [phase(0)],
    actions: [{ type: 'dialog', dialog: 'fuertes' }],
  },
  // Fase 2 (tras la cinemática del fuego): al puesto, que contraataca.
  {
    id: 'al-puesto',
    name: 'Al puesto',
    event: phase(2),
    actions: [
      { type: 'dialog', dialog: 'puesto' },
      spawn('acolito-despertado', 3, 'salida'),
      spawn('sangriento', 1, 'salida'),
      attack('salida', 'base'),
      enable('refuerzos-puesto', true),
      enable('incursion', true),
    ],
  },
  // Fase 1 (tras la cinemática del montaje): el bosque arde y queda ceniza.
  {
    id: 'arde',
    name: 'El bosque arde',
    event: phase(1),
    actions: [
      { type: 'burn', region: 'bosque' },
      { type: 'terrain', region: 'bosque', terrain: 'c', from: 't' },
      setPhase(2),
      { type: 'cinematic', cinematic: 'arde' },
    ],
  },
  // En cuanto se tienen a la vez el oro y la madera: se gastan y sale el lanzallamas.
  {
    id: 'montar',
    name: 'Se monta el gran lanzallamas',
    event: at(1, true),
    conditions: [
      phase(0),
      { type: 'resource', player: 1, resource: 'oro', op: '>=', value: GOLD },
      { type: 'resource', player: 1, resource: 'madera', op: '>=', value: WOOD },
    ],
    actions: [
      { type: 'resources', player: 1, resource: 'oro', amount: -GOLD },
      { type: 'resources', player: 1, resource: 'madera', amount: -WOOD },
      { type: 'building', player: 1, kind: 'gran-lanzallamas', region: 'lanzallamas' },
      ...WAVES.map((id) => enable(id, false)),
      { type: 'showObjective', objective: 'puesto' },
      setPhase(1),
      { type: 'cinematic', cinematic: 'montaje' },
    ],
  },
  // Mientras le quede un cuartel, el puesto repone a sus defensores: dos acólitos
  // cada minuto mientras tenga menos de GARRISON dentro...
  {
    id: 'refuerzos-puesto',
    name: 'El puesto se rehace',
    enabled: false,
    once: false,
    event: at(60, true),
    conditions: [
      { type: 'count', player: 2, kind: 'cuartel', region: null, op: '>=', value: 1 },
      { type: 'count', player: 2, kind: null, region: 'puesto', op: '<', value: GARRISON },
    ],
    actions: [spawn('acolito-despertado', 2, 'patio')],
  },
  // ...y cada 3 minutos sale una partida contra la base.
  {
    id: 'incursion',
    name: 'Salen a por la base',
    enabled: false,
    once: false,
    event: at(180, true),
    conditions: [{ type: 'count', player: 2, kind: 'cuartel', region: null, op: '>=', value: 1 }],
    actions: [
      spawn('acolito-despertado', 2, 'salida'),
      spawn('sangriento', 1, 'salida'),
      attack('salida', 'base'),
    ],
  },
  {
    id: 'final',
    name: 'Final',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'final' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/el-gran-lanzallamas.json',
  s.map({
    name: 'El gran lanzallamas',
    description:
      'Acto 1, misión 4. Un bosque seco cierra el paso a las minas de Surtur, y detrás hay un puesto querbero. Durotan tiene que reunir oro y madera para el gran lanzallamas mientras los Querberos asaltan por los flancos.',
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
        resources: { comida: 200, madera: 100, oro: 50 },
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
    variables: { fase: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
