/**
 * M20 «El observatorio» (acto 2, misión 20): subida a la cima. Los Sevix que
 * escaparon de la colonia se han hecho fuertes en el viejo observatorio, en lo
 * alto del monte del norte del Yacimiento del 4.
 *
 * Uso: node tools/campaign-maps/el-observatorio.ts && npm test
 *
 * Una montaña de 96 x 128 con cinco terrazas, cada una más alta que la anterior y
 * separada de la siguiente por un risco. Solo se sube por una rampa en cada
 * risco, una vez al este y otra al oeste: el camino va en zigzag desde el pie
 * (al sur) hasta la cima (al norte), donde está el observatorio. Gominolo y
 * Trofollo suben con lo que queda de su ejército, sin base; cada dos minutos les
 * llegan por el pie unos pocos refuerzos del campamento de la colonia. En cada
 * terraza hay guardia sevix (jugador 2, sin IA) y, mientras no lleguen a la
 * cuarta, cada cierto tiempo bajan más Sevix desde la cima a por ellos. Cuando
 * los dos hermanos están arriba, junto al observatorio, lo toman (su bandera pasa
 * a ser la azul) y encienden la señal para Durotan. Luego hay que mantener la
 * cima: la señal solo arde mientras hay alguno de los suyos junto al observatorio
 * y ningún Sevix, y cada minuto suben más por la cuarta terraza a apagarla. Se
 * gana cuando ha ardido ocho minutos. Se pierde si cae cualquiera de los dos.
 */
import {
  dialog,
  distanceToPath,
  type Point,
  type Rect,
  seeded,
  Sketch,
  writeMap,
} from './sketch.ts';
import { placer } from './yacimiento-del-4.ts';

const W = 96;
const H = 128;

// Toda la montaña es roca; las terrazas y las rampas se excavan en ella.
const s = new Sketch(W, H, 'r', 20);
const random = seeded(2020);
const { squad } = placer(s);

// --- Las terrazas y sus rampas ----------------------------------------------------------

interface Terrace {
  id: string;
  name: string;
  rect: Rect;
  /** Altura del suelo de la terraza. */
  level: number;
}

/** De abajo arriba: el pie, cuatro terrazas y la cima. */
const TERRACES: readonly Terrace[] = [
  { id: 'pie', name: 'El pie de la montaña', rect: [4, 96, 91, 124], level: 0 },
  { id: 'primera', name: 'La primera terraza', rect: [6, 78, 89, 91], level: 2 },
  { id: 'segunda', name: 'La segunda terraza', rect: [10, 60, 85, 73], level: 3 },
  { id: 'tercera', name: 'La tercera terraza', rect: [14, 42, 81, 55], level: 5 },
  { id: 'cuarta', name: 'La cuarta terraza', rect: [20, 24, 75, 37], level: 6 },
  { id: 'cima', name: 'La cima del observatorio', rect: [30, 4, 65, 19], level: 8 },
];

/** La rampa que sube de cada terraza a la siguiente (cruza su risco), en zigzag. */
const RAMPS: readonly Rect[] = [
  [76, 92, 81, 95], // del pie a la primera, al este
  [14, 74, 19, 77], // de la primera a la segunda, al oeste
  [72, 56, 77, 59], // de la segunda a la tercera, al este
  [22, 38, 27, 41], // de la tercera a la cuarta, al oeste
  [56, 20, 61, 23], // de la cuarta a la cima, al este
];

const centre = ([x0, y0, x1, y1]: Rect): Point => [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2];
const near = ([x, y]: Point, [x0, y0, x1, y1]: Rect, margin: number) =>
  x >= x0 - margin && x <= x1 + margin && y >= y0 - margin && y <= y1 + margin;

/** El observatorio (esquina de arriba a la izquierda, 3 x 3) y la explanada de delante. */
const OBSERVATORY: Point = [46, 7];
const OBS_CENTRE: Point = [OBSERVATORY[0] + 1.5, OBSERVATORY[1] + 1.5];
/** Donde hay que llevar a los dos hermanos: alrededor del observatorio. */
const TOP: Rect = [38, 4, 57, 16];
/** Por donde salen los Sevix que bajan: la boca de la última rampa, arriba. */
const OUTLET: Rect = [54, 12, 64, 19];
/** Por donde suben los Sevix mientras arde la señal: la cuarta terraza, sobre su rampa. */
const CLIMB: Rect = [21, 31, 30, 36];
/** Por donde llegan los refuerzos del campamento: el borde sur del pie. */
const ARRIVAL: Rect = [38, 120, 56, 124];

/** Cuántos segundos tiene que arder la señal (sin Sevix junto al observatorio). */
const SIGNAL = 480;
/** Cada cuánto suben Sevix mientras arde. */
const CLIMB_EVERY = 60;
/** Cada cuánto llegan refuerzos del campamento al pie. */
const REINFORCE_EVERY = 120;

// --- Terreno --------------------------------------------------------------------------

for (const { rect } of TERRACES) s.rect(rect, 'a');
for (const ramp of RAMPS) s.rect(ramp, 't');

// Los bordes de cada terraza: ondulados y mordidos por la roca (sin tocar las rampas).
const nearRamp = (x: number, y: number) => RAMPS.some((r) => near([x, y], r, 3));
TERRACES.forEach(({ rect }, k) => {
  const [x0, y0, x1, y1] = rect;
  for (let y = y0; y <= y1; y++) {
    const left = Math.round(1.5 + 1.5 * Math.sin(y * 0.45 + k)) + Math.floor(random() * 2);
    const right = Math.round(1.5 + 1.5 * Math.sin(y * 0.38 + 2 * k + 1)) + Math.floor(random() * 2);
    for (let i = 0; i < left; i++) if (!nearRamp(x0 + i, y)) s.set(x0 + i, y, 'r');
    for (let i = 0; i < right; i++) if (!nearRamp(x1 - i, y)) s.set(x1 - i, y, 'r');
  }
  // Y el pie del risco de arriba, irregular.
  for (let x = x0; x <= x1; x++) {
    const depth = Math.round(0.6 + 0.6 * Math.sin(x * 0.3 + k)) + (random() < 0.3 ? 1 : 0);
    for (let j = 0; j < depth; j++) if (!nearRamp(x, y0 + j)) s.set(x, y0 + j, 'r');
  }
});

// Peñas en las terrazas: [centro x, centro y, radio x, radio y]. El camino pasa
// por en medio de algunas (un paso estrecho) y se puede rodear por arriba o por abajo.
const OUTCROPS: readonly (readonly [number, number, number, number])[] = [
  [30, 108, 5, 3],
  [56, 109, 4, 2],
  [48, 85, 6, 2],
  [34, 81, 3, 2],
  [50, 67, 7, 3],
  [30, 63, 3, 2],
  [44, 49, 6, 3],
  [64, 45, 3, 2],
  [46, 31, 5, 2],
];
for (const [x, y, rx, ry] of OUTCROPS) s.ellipse(x, y, rx, ry, 'r', 'a');

/** El camino de subida, en zigzag de rampa en rampa (cruza las peñas por un paso). */
const PATH: readonly Point[] = [
  [46, 114],
  [66, 104],
  [79, 99],
  centre(RAMPS[0]!),
  [73, 85],
  [23, 85],
  centre(RAMPS[1]!),
  [23, 67],
  [69, 67],
  centre(RAMPS[2]!),
  [69, 49],
  [31, 49],
  centre(RAMPS[3]!),
  [31, 31],
  [53, 31],
  centre(RAMPS[4]!),
  [55, 15],
  [OBS_CENTRE[0], OBS_CENTRE[1] + 3],
];
const onMountain = (x: number, y: number) =>
  [...TERRACES.map((t) => t.rect), ...RAMPS].some(
    ([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1,
  );
s.paint((x, y) => (onMountain(x, y) && distanceToPath(x + 0.5, y + 0.5, PATH) <= 1.5 ? 't' : null));
s.ellipse(OBS_CENTRE[0], OBS_CENTRE[1] + 2, 12, 7, 't', 'a');

// Ceniza con cristales en dos rincones, como en el resto del Yacimiento.
const ASH: readonly (readonly [number, number, number, number])[] = [
  [14, 112, 7, 5],
  [74, 32, 5, 3],
];
for (const [x, y, rx, ry] of ASH) s.ellipse(x, y, rx, ry, 'c', 'a');

// --- El observatorio y los Sevix ----------------------------------------------------

s.building(2, 'observatorio', ...OBSERVATORY);

/** La guardia de cada terraza: [tipo, cuántos, x, y] (la fila sale hacia la derecha). */
const GUARDS: readonly (readonly [string, number, number, number])[] = [
  // Primera terraza: un poco más allá de la primera rampa y a mitad de camino.
  ['sixseven', 3, 68.5, 82.5],
  ['orbital', 2, 68.5, 81.5],
  ['sixseven', 2, 40.5, 82.5],
  ['orbital', 1, 40.5, 81.5],
  // Segunda: pasada la rampa del oeste y junto a la peña del medio.
  ['ocno', 1, 25.5, 64.5],
  ['sixseven', 3, 23.5, 63.5],
  ['orbital', 2, 23.5, 62.5],
  ['sixseven', 2, 58.5, 63.5],
  ['orbital', 1, 58.5, 62.5],
  // Tercera: pasada la rampa del este y entre las dos peñas.
  ['sixseven', 3, 64.5, 47.5],
  ['punta-asteroidal', 1, 65.5, 46.5],
  ['orbital', 2, 64.5, 45.5],
  ['sixseven', 2, 52.5, 44.5],
  ['orbital', 2, 52.5, 43.5],
  // Cuarta: pasada la rampa del oeste.
  ['dron-de-escudo', 1, 34.5, 29.5],
  ['sixseven', 4, 32.5, 28.5],
  ['punta-asteroidal', 1, 33.5, 27.5],
  ['orbital', 2, 32.5, 26.5],
  // La cima: delante del observatorio. Ninguna guardia está encima de su rampa:
  // al subir, hay sitio para formar antes de pelear.
  ['tripode', 1, 52.5, 12.5],
  ['sixseven', 3, 51.5, 13.5],
  ['punta-asteroidal', 1, 45.5, 12.5],
  ['orbital', 2, 45.5, 13.5],
];
for (const [kind, count, x, y] of GUARDS) squad(2, kind, x, y, count);

// --- Gominolo, Trofollo y su ejército, al pie ----------------------------------------

const GOMINOLO: Point = [44.5, 116.5];
const TROFOLLO: Point = [46.5, 117.5];
s.unit(1, 'gominolo', ...GOMINOLO);
s.unit(1, 'trofollo', ...TROFOLLO);
squad(1, 'soldado', 48.5, 113.5, 7);
squad(1, 'escudero', 48.5, 112.5, 3);
squad(1, 'lancero', 48.5, 114.5, 6);
squad(1, 'arquero', 40.5, 119.5, 10);
squad(1, 'jinete', 50.5, 118.5, 4);

// --- Árboles secos y cristales ------------------------------------------------------

s.forest(10, 102, 4, 4, 0.6, { on: 'a', kind: 'arbol-seco' });
s.forest(86, 118, 4, 4, 0.6, { on: 'a', kind: 'arbol-seco' });
s.forest(10, 86, 3, 3, 0.5, { on: 'a', kind: 'arbol-seco' });
s.forest(82, 66, 3, 3, 0.5, { on: 'a', kind: 'arbol-seco' });
s.forest(18, 50, 3, 3, 0.5, { on: 'a', kind: 'arbol-seco' });
s.forest(70, 28, 3, 2, 0.5, { on: 'a', kind: 'arbol-seco' });
s.forest(34, 8, 3, 3, 0.5, { on: 'a', kind: 'arbol-seco' });

for (const [cx, cy, rx, ry] of ASH) {
  for (let k = 0; k < 14; k++) {
    const x = Math.round(cx + (random() - 0.5) * 2 * rx);
    const y = Math.round(cy + (random() - 0.5) * 2 * ry);
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 0.9) continue;
    s.node('cristales', x, y, { strict: false });
  }
}

// --- Alturas: cada terraza más alta que la anterior -------------------------------

const levelAt = (x: number, y: number): number => {
  for (let k = 0; k < RAMPS.length; k++) {
    const [x0, y0, x1, y1] = RAMPS[k]!;
    if (x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1) {
      // La rampa sube de la terraza de abajo (y1) a la de arriba (y0).
      const low = TERRACES[k]!.level;
      const high = TERRACES[k + 1]!.level;
      return low + ((high - low) * (y1 + 1 - y)) / (y1 + 1 - y0);
    }
  }
  for (const { rect, level } of TERRACES) {
    const [x0, y0, x1, y1] = rect;
    if (x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1) {
      const t = s.inside(x, y) ? s.at(x, y) : 'r';
      return t === 'r' ? level + 1 : level;
    }
  }
  // Riscos entre terrazas y laderas: un poco por encima de la terraza de arriba.
  const above = TERRACES.find(({ rect }) => rect[1] <= y + 4 && rect[3] >= y - 4 && y < rect[1]);
  if (above) return above.level + 1;
  const row = TERRACES.find(({ rect }) => y >= rect[1] && y <= rect[3] + 1);
  return (row?.level ?? 0) + 2;
};
const heights = s.heights(levelAt);

// --- Misión ---------------------------------------------------------------------------

const region = (id: string, name: string, [x0, y0, x1, y1]: Rect) => ({
  id,
  name,
  x: x0,
  y: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
});

const regions = [
  ...TERRACES.map(({ id, name, rect }) => region(id, name, rect)),
  region('arriba', 'Junto al observatorio', TOP),
  region('salida', 'La boca de la última rampa', OUTLET),
  region('subida', 'Donde sube la cuarta terraza', CLIMB),
  region('llegada', 'Por donde llegan los refuerzos', ARRIVAL),
];

const objectives = [
  {
    id: 'arriba',
    text: 'Lleva a Gominolo y Trofollo a lo alto, junto al observatorio',
    type: 'variable',
    name: 'arriba',
    op: '>=',
    value: 1,
  },
  {
    id: 'senal',
    text: `Mantén la cima hasta que arda la señal (${SIGNAL / 60} minutos sin Sevix junto al observatorio)`,
    type: 'variable',
    name: 'senal',
    op: '>=',
    value: SIGNAL,
    hidden: true,
  },
];

const SEVIX_TEAM = 'morado';
const characters = [
  { id: 'gominolo', name: 'Gominolo', portrait: { unit: 'gominolo', team: 'azul' } },
  { id: 'trofollo', name: 'Trofollo', portrait: { unit: 'trofollo', team: 'azul' } },
  { id: 'sevix', name: 'Sixseven', portrait: { unit: 'sixseven', team: SEVIX_TEAM } },
  { id: 'durotan', name: 'Durotan', portrait: { unit: 'durotan', team: 'azul' } },
];

const dialogs = [
  dialog(
    'objetivos',
    'La subida',
    [
      'gominolo',
      'Ahí arriba está el observatorio. Los que escaparon de la colonia se han hecho fuertes en la cima.',
    ],
    ['trofollo', 'Solo hay un camino: terraza a terraza, de una rampa a la siguiente.'],
    ['gominolo', 'Y ya nos han visto. Bajarán a por nosotros: que nadie se quede atrás.'],
  ),
  dialog(
    'refuerzos',
    'Refuerzos',
    ['trofollo', 'Mira abajo: llegan más de los nuestros, del campamento de la colonia.'],
    ['gominolo', 'Cada poco mandarán más. Que suban con nosotros, que arriba harán falta.'],
  ),
  dialog(
    'bajan',
    'Bajan a por ellos',
    ['sevix', '¡Los de Gonzard suben! ¡Abajo con ellos!'],
    ['trofollo', '¡Ahí vienen, por el camino! Juntos, y a por el mismo.'],
  ),
  dialog(
    'mitad',
    'A mitad de la subida',
    ['trofollo', 'Ya vamos por la mitad. Desde aquí se ve todo el Yacimiento.'],
    ['gominolo', 'Pues aún queda lo peor. Arriba están todos.'],
  ),
  dialog(
    'cuarta',
    'Casi arriba',
    ['sevix', '¡Ya están aquí! ¡Todos al observatorio!'],
    ['gominolo', 'Ya no bajan: se encierran arriba. ¡La última rampa, deprisa!'],
  ),
  dialog(
    'prende',
    'La señal',
    ['gominolo', '¡El observatorio es nuestro! Trofollo, enciende la señal.'],
    ['trofollo', 'Ya está, pero tarda en prender. Tiene que arder un buen rato para que la vean.'],
    ['gominolo', 'Pues que no se acerque ningún Sevix al observatorio hasta que arda del todo.'],
  ),
  dialog(
    'suben',
    'Suben más',
    ['sevix', '¡Han encendido algo en la cima! ¡Arriba todos, a apagarlo!'],
    ['trofollo', 'Vienen por la cuarta terraza. Que no lleguen al observatorio.'],
  ),
  dialog(
    'media',
    'Ya arde a medias',
    ['trofollo', 'Ya arde a medias. Desde abajo se tiene que ver el humo.'],
    ['gominolo', 'Pues aguantad: aún no es bastante para que la vean en Gonzard.'],
  ),
  dialog('casi', 'Casi', ['gominolo', '¡Un poco más! Ya casi arde del todo.']),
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
const actor = (id: string, kind: string, team: string, [x, y]: Point, fromMap = false) => ({
  id,
  kind,
  team,
  x,
  y,
  ...(fromMap ? { fromMap: true } : {}),
});

/** Los Sevix que quedan, al final: bajan por la otra ladera, hacia el sur. */
const SURVIVORS: readonly (readonly [string, string, Point, Point])[] = [
  ['huye1', 'sixseven', [66, 104], [92, 126]],
  ['huye2', 'orbital', [64, 106], [90, 127]],
  ['huye3', 'ocno', [62, 103], [88, 126]],
  ['huye4', 'sixseven', [68, 107], [94, 127]],
  ['huye5', 'punta-asteroidal', [60, 105], [86, 127]],
];

const cinematics = [
  {
    id: 'montana',
    name: 'La montaña del observatorio',
    actors: [
      actor('gominolo', 'gominolo', 'azul', GOMINOLO, true),
      actor('trofollo', 'trofollo', 'azul', TROFOLLO, true),
    ],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 2, to: 0 },
      camera(0, 0, [GOMINOLO[0] + 1, GOMINOLO[1]], 2),
      { type: 'show', at: 0, actor: 'gominolo' },
      { type: 'show', at: 0, actor: 'trofollo' },
      line(
        0.8,
        5,
        'narrador',
        'Siguiendo a los Sevix que escaparon de la colonia, los hermanos llegan al pie del monte del norte.',
      ),
      camera(6, 9, OBS_CENTRE, 1),
      line(
        6.4,
        5.4,
        'narrador',
        'Arriba, en la cima, el viejo observatorio. Solo se sube terraza a terraza, por una rampa en cada risco.',
      ),
      line(12.2, 3.4, 'trofollo', 'Están todos allí arriba. Y nos esperan.'),
      camera(16, 4, [GOMINOLO[0] + 1, GOMINOLO[1]], 2),
      line(
        16.4,
        4.4,
        'gominolo',
        'Desde esa cima se ve toda la península. Es el sitio para mandarle la señal a padre.',
      ),
      { type: 'fade', at: 21.2, duration: 1.2, to: 1 },
    ],
  },
  {
    id: 'senal',
    name: 'La señal',
    // Los hermanos no son actores: la partida se para al ganar y se ve a los de
    // verdad, junto al observatorio (si no, saldrían dos veces).
    actors: SURVIVORS.map(([id, kind, from]) => actor(id, kind, SEVIX_TEAM, from)),
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1.5, to: 0 },
      camera(0, 0, centre(TOP), 1),
      line(1, 4, 'narrador', 'Por fin, la señal arde en lo alto del viejo observatorio.'),
      line(5.4, 4.2, 'gominolo', 'Mira, Trofollo. Desde aquí se ve toda la península de Gonzard.'),
      camera(9.8, 7, [48, 70], 0.5),
      line(
        10.2,
        6,
        'narrador',
        'Al norte, el Yacimiento del 4. Al sur, más allá de la montaña, la península de Gonzard, donde mandan los Querberos.',
      ),
      ...SURVIVORS.map(([id]) => ({ type: 'show', at: 16.6, actor: id })),
      camera(16.8, 3, [70, 110], 1),
      ...SURVIVORS.map(([id, , , [x, y]], k) => ({
        type: 'move',
        at: 17 + k * 0.3,
        duration: 9,
        actor: id,
        x,
        y,
      })),
      line(
        17.4,
        5,
        'narrador',
        'Abajo, los Sevix que quedan bajan por la otra ladera hacia el sur. Van a unirse a los Querberos.',
      ),
      line(22.8, 4.4, 'trofollo', 'Si se juntan con los Querberos, no habrá quien los pare.'),
      camera(27.4, 3, [OBS_CENTRE[0], OBS_CENTRE[1] + 1], 2),
      line(27.6, 3.6, 'gominolo', 'Por eso tiene que verla padre. ¡Que arda más alto!'),
      { type: 'explosion', at: 31.4, x: OBS_CENTRE[0], y: OBS_CENTRE[1] - 0.5, size: 1 },
      line(
        31.8,
        5,
        'narrador',
        'Desde la cima del observatorio, la señal de los hermanos se ve en toda la península.',
      ),
      { type: 'fade', at: 37, duration: 1.5, to: 1 },
      line(38.8, 4.4, 'narrador', 'Lejos de allí, en su aldea, Durotan ve la señal de sus hijos.'),
      line(43.4, 4, 'durotan', 'Son ellos. Reunid a todos los que puedan llevar un arma.'),
      line(
        47.6,
        4.6,
        'durotan',
        'Los Sevix van a Gonzard, y mis hijos, detrás. Pues nosotros, también.',
      ),
      line(
        52.4,
        5.8,
        'narrador',
        'Los hermanos entrarán por el este, y su padre, por el oeste. Empieza la reconquista de Gonzard.',
      ),
    ],
  },
];

const at = (seconds: number, repeat = false) => ({ type: 'time', seconds, repeat });
const spawn = (player: number, troops: readonly (readonly [string, number])[], where: string) =>
  troops.map(([kind, count]) => ({ type: 'spawn', player, kind, count, region: where }));
const heroIn = (kind: string, where: string) => ({
  type: 'count',
  player: 1,
  kind,
  region: where,
  op: '>=',
  value: 1,
});

/** Los que bajan de la cima, cada minuto y medio, y los que se suman cada tres. */
const WAVE = [
  ['sixseven', 2],
  ['punta-asteroidal', 1],
  ['orbital', 1],
] as const;
const BIG_WAVE = [
  ['ocno', 1],
  ['sixseven', 1],
] as const;
/** Los que suben a apagar la señal, cada minuto, y los que se suman cada dos. */
const CLIMB_WAVE = [
  ['sixseven', 3],
  ['orbital', 1],
] as const;
const CLIMB_BIG = [
  ['ocno', 1],
  ['punta-asteroidal', 1],
] as const;
/** Los refuerzos que llegan del campamento de la colonia, cada dos minutos. */
const REINFORCEMENTS = [
  ['soldado', 2],
  ['arquero', 2],
] as const;

const lit = { type: 'variable', name: 'arriba', op: '>=', value: 1 };
const burning = { type: 'variable', name: 'senal', op: '<', value: SIGNAL };
const climb = {
  type: 'order',
  player: 2,
  kind: null,
  from: 'subida',
  to: 'arriba',
  attack: true,
};

const descend = {
  type: 'order',
  player: 2,
  kind: null,
  from: 'salida',
  to: 'pie',
  attack: true,
};

const triggers = [
  {
    id: 'entrada',
    name: 'Entrada',
    event: { type: 'start' },
    actions: [{ type: 'cinematic', cinematic: 'montana' }],
  },
  {
    id: 'objetivos',
    name: 'La subida',
    event: at(2),
    actions: [{ type: 'dialog', dialog: 'objetivos' }],
  },
  {
    id: 'oleada',
    name: 'Bajan de la cima',
    once: false,
    event: at(90, true),
    actions: [...spawn(2, WAVE, 'salida'), descend],
  },
  {
    id: 'oleada-grande',
    name: 'Bajan más',
    once: false,
    event: at(180, true),
    actions: [...spawn(2, BIG_WAVE, 'salida'), descend],
  },
  {
    id: 'bajan',
    name: 'La primera bajada',
    event: at(91),
    actions: [{ type: 'dialog', dialog: 'bajan' }],
  },
  {
    id: 'mitad',
    name: 'A mitad de la subida',
    event: { type: 'enterRegion', region: 'tercera', player: 1, kind: null },
    actions: [{ type: 'dialog', dialog: 'mitad' }],
  },
  {
    id: 'cuarta',
    name: 'Casi arriba',
    event: { type: 'enterRegion', region: 'cuarta', player: 1, kind: null },
    actions: [
      { type: 'enableTrigger', trigger: 'oleada', enabled: false },
      { type: 'enableTrigger', trigger: 'oleada-grande', enabled: false },
      { type: 'dialog', dialog: 'cuarta' },
    ],
  },
  {
    id: 'llegan',
    name: 'Los dos, arriba',
    once: true,
    event: at(1, true),
    conditions: [heroIn('gominolo', 'arriba'), heroIn('trofollo', 'arriba')],
    actions: [
      {
        type: 'changeOwner',
        player: 2,
        kind: 'observatorio',
        region: 'arriba',
        to: 1,
        buildings: true,
      },
      { type: 'showObjective', objective: 'senal' },
      { type: 'setVariable', name: 'arriba', op: 'set', value: 1 },
      { type: 'dialog', dialog: 'prende' },
    ],
  },
  {
    id: 'arde',
    name: 'La señal arde',
    once: false,
    event: at(1, true),
    conditions: [
      lit,
      burning,
      { type: 'count', player: 1, kind: null, region: 'arriba', op: '>=', value: 1 },
      { type: 'count', player: 2, kind: null, region: 'arriba', op: '=', value: 0 },
    ],
    actions: [{ type: 'setVariable', name: 'senal', op: 'add', value: 1 }],
  },
  {
    id: 'sube',
    name: 'Suben a apagarla',
    once: false,
    event: at(CLIMB_EVERY, true),
    conditions: [lit, burning],
    actions: [...spawn(2, CLIMB_WAVE, 'subida'), climb],
  },
  {
    id: 'sube-mas',
    name: 'Suben más',
    once: false,
    event: at(2 * CLIMB_EVERY, true),
    conditions: [lit, burning],
    actions: [...spawn(2, CLIMB_BIG, 'subida'), climb],
  },
  {
    id: 'suben',
    name: 'La primera subida',
    event: at(CLIMB_EVERY, true),
    conditions: [lit],
    actions: [{ type: 'dialog', dialog: 'suben' }],
  },
  // Un aviso por minuto de señal (el panel de objetivos no enseña cuánto lleva).
  ...Array.from({ length: SIGNAL / 60 - 1 }, (_, k) => ({
    id: `arde-${k + 1}`,
    name: `La señal, ${k + 1} de ${SIGNAL / 60} minutos`,
    event: { type: 'variable', name: 'senal', op: '>=', value: 60 * (k + 1) },
    actions: [
      {
        type: 'message',
        text: `La señal ya lleva ${k + 1} de ${SIGNAL / 60} minutos ardiendo.`,
      },
    ],
  })),
  {
    id: 'media',
    name: 'Ya arde a medias',
    event: { type: 'variable', name: 'senal', op: '>=', value: SIGNAL / 2 },
    actions: [{ type: 'dialog', dialog: 'media' }],
  },
  {
    id: 'casi',
    name: 'Casi',
    event: { type: 'variable', name: 'senal', op: '>=', value: SIGNAL - 60 },
    actions: [{ type: 'dialog', dialog: 'casi' }],
  },
  {
    id: 'refuerzos',
    name: 'Refuerzos del campamento',
    once: false,
    event: at(REINFORCE_EVERY, true),
    conditions: [burning],
    actions: spawn(1, REINFORCEMENTS, 'llegada'),
  },
  {
    id: 'primeros-refuerzos',
    name: 'Los primeros refuerzos',
    event: at(REINFORCE_EVERY),
    actions: [{ type: 'dialog', dialog: 'refuerzos' }],
  },
  {
    id: 'senal',
    name: 'La señal',
    event: { type: 'missionEnd', result: 'victoria' },
    actions: [{ type: 'cinematic', cinematic: 'senal' }],
  },
];

writeMap(
  'src/data/campaigns/durotan/el-observatorio.json',
  s.map({
    name: 'El observatorio',
    description:
      'Acto 2, misión 20. El monte del norte del Yacimiento del 4: cinco terrazas y una rampa en cada risco hasta el viejo observatorio de la cima. Gominolo y Trofollo tienen que llegar arriba mientras los Sevix bajan a por ellos, y mantener la cima hasta que arda la señal.',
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
        age: 'etapa-serrana',
      },
      {
        id: 2,
        name: 'Los Sevix del observatorio',
        team: SEVIX_TEAM,
        race: 'sevix',
        side: 2,
        resources: { comida: 0, madera: 0, oro: 0 },
        ai: null,
        age: 'etapa-serrana',
      },
    ],
    regions,
    objectives,
    defeat: [
      { type: 'lose', kind: 'gominolo' },
      { type: 'lose', kind: 'trofollo' },
    ],
    variables: { arriba: 0, senal: 0 },
    triggers,
    characters,
    dialogs,
    cinematics,
  }),
);
