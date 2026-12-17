import type { MapFile } from '../data/map-format';

/**
 * Juntar dos versiones de un mapa (la tuya y otra: la del juego al ponerlo al
 * día, o la que manda un colaborador) parte por parte, como un conflicto en
 * una pull request: lo que solo cambió uno se junta solo y, donde cambiasteis
 * los dos, eliges con cuál te quedas.
 *
 * Las partes son el terreno, las tropas, los edificios, los recursos, los
 * jugadores, la música, los datos del mapa, las variables, cuándo se pierde y,
 * una a una (por su id), cada región, objetivo, trigger, personaje, diálogo y
 * cinemática.
 */

/** Con qué versión de una parte te quedas: la tuya o la otra. */
export type Side = 'mine' | 'theirs';

/** Las huellas de las partes de un mapa (`pieceHashes`), por la clave de cada parte. */
export type PieceHashes = Record<string, string>;

/** Una parte que cambiasteis los dos (o que no se sabe quién): hay que elegir. */
export interface MergeConflict {
  key: string;
  /** "Trigger «Oleada 3»", "Terreno y alturas"… */
  label: string;
  /** Lo que es en cada versión (`undefined`: en esa no está). */
  mine: unknown;
  theirs: unknown;
}

export interface MergePlan {
  conflicts: MergeConflict[];
  /** Partes que se juntan solas: cambiadas solo en la tuya o solo en la otra. */
  auto: Record<string, Side>;
  /** Cuántas de ellas son cambios tuyos que se quedan. */
  mineKept: number;
  /** Cuántas son cambios de la otra que entran. */
  theirsTaken: number;
}

interface Piece {
  label: string;
  value: unknown;
}

type ListField = 'regions' | 'objectives' | 'triggers' | 'characters' | 'dialogs' | 'cinematics';

/** Las listas que se juntan elemento a elemento, por su id. */
const LISTS: { field: ListField; prefix: string; label: (item: Item) => string }[] = [
  { field: 'regions', prefix: 'region', label: (r) => `Región «${r.name || r.id}»` },
  { field: 'objectives', prefix: 'objetivo', label: (o) => `Objetivo «${o.text || o.id}»` },
  { field: 'triggers', prefix: 'trigger', label: (t) => `Trigger «${t.name || t.id}»` },
  { field: 'characters', prefix: 'personaje', label: (c) => `Personaje «${c.name || c.id}»` },
  { field: 'dialogs', prefix: 'dialogo', label: (d) => `Diálogo «${d.name || d.id}»` },
  { field: 'cinematics', prefix: 'cinematica', label: (c) => `Cinemática «${c.name || c.id}»` },
];

interface Item {
  id: string;
  name?: string;
  text?: string;
}

/** Las partes que van enteras: qué campos del mapa lleva cada una. */
const WHOLE: { key: string; label: string; fields: (keyof MapFile)[] }[] = [
  {
    key: 'datos',
    label: 'Nombre, descripción, autor y niebla',
    fields: ['name', 'description', 'author', 'fog'],
  },
  { key: 'musica', label: 'Música al empezar', fields: ['music'] },
  { key: 'terreno', label: 'Terreno y alturas', fields: ['width', 'height', 'terrain', 'heights'] },
  { key: 'jugadores', label: 'Jugadores', fields: ['players'] },
  { key: 'tropas', label: 'Tropas y animales', fields: ['units'] },
  { key: 'edificios', label: 'Edificios', fields: ['buildings'] },
  { key: 'recursos', label: 'Recursos', fields: ['nodes'] },
  { key: 'variables', label: 'Variables de los triggers', fields: ['variables'] },
  { key: 'derrota', label: 'Cuándo se pierde', fields: ['defeat'] },
];

function pick(map: MapFile, fields: readonly (keyof MapFile)[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f, map[f]]));
}

/** Las partes de un mapa, por su clave (`terreno`, `trigger:oleada-3`…). */
export function mapPieces(map: MapFile): Map<string, Piece> {
  const pieces = new Map<string, Piece>();
  for (const w of WHOLE) pieces.set(w.key, { label: w.label, value: pick(map, w.fields) });
  for (const list of LISTS) {
    for (const item of map[list.field] as Item[]) {
      pieces.set(`${list.prefix}:${item.id}`, { label: list.label(item), value: item });
    }
  }
  return pieces;
}

/** El JSON de un valor con las claves ordenadas: el mismo valor da siempre el mismo texto. */
function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** FNV-1a de 32 bits en hexadecimal (8 caracteres). */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let k = 0; k < text.length; k++) {
    h ^= text.charCodeAt(k);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Las huellas de cada parte del mapa: se apuntan al copiarlo o ponerlo al día,
 * y la vez siguiente dicen qué ha cambiado cada uno desde entonces.
 */
export function pieceHashes(map: MapFile): PieceHashes {
  const hashes: PieceHashes = {};
  for (const [key, piece] of mapPieces(map)) hashes[key] = hash(stableJson(piece.value));
  return hashes;
}

/**
 * Qué partes se juntan solas y cuáles hay que elegir. Con `base` (las huellas
 * de la última vez que estuvieron iguales), lo que solo cambió uno se junta
 * solo; sin ella no se sabe quién cambió qué, y toda parte distinta se elige.
 */
export function planMerge(mine: MapFile, theirs: MapFile, base?: Readonly<PieceHashes>): MergePlan {
  const a = mapPieces(mine);
  const b = mapPieces(theirs);
  const plan: MergePlan = { conflicts: [], auto: {}, mineKept: 0, theirsTaken: 0 };
  const keys = [...b.keys(), ...[...a.keys()].filter((k) => !b.has(k))];
  for (const key of keys) {
    const m = a.get(key);
    const t = b.get(key);
    const hm = m ? hash(stableJson(m.value)) : null;
    const ht = t ? hash(stableJson(t.value)) : null;
    if (hm === ht) continue;
    if (base) {
      const hb = base[key] ?? null;
      if (hm === hb) {
        plan.auto[key] = 'theirs';
        plan.theirsTaken++;
        continue;
      }
      if (ht === hb) {
        plan.auto[key] = 'mine';
        plan.mineKept++;
        continue;
      }
    }
    plan.conflicts.push({
      key,
      label: (t ?? m)!.label,
      mine: m?.value,
      theirs: t?.value,
    });
  }
  return plan;
}

/**
 * El mapa juntado: cada parte de la versión elegida (`choices`, y si no, la de
 * `plan.auto`; si no está en ninguna, las dos son iguales y va la otra). Las
 * listas siguen el orden de la otra versión; lo que solo está en la tuya va
 * detrás de lo que tenía delante en la tuya.
 */
export function mergeMaps(
  mine: MapFile,
  theirs: MapFile,
  choices: Readonly<Record<string, Side>>,
): MapFile {
  const side = (key: string): Side => choices[key] ?? 'theirs';
  const merged: MapFile = { ...theirs };
  const target = merged as unknown as Record<string, unknown>;
  for (const w of WHOLE) {
    const from = side(w.key) === 'mine' ? mine : theirs;
    for (const f of w.fields) target[f] = from[f];
  }
  for (const list of LISTS) {
    const ours = mine[list.field] as Item[];
    const other = theirs[list.field] as Item[];
    const key = (item: Item) => `${list.prefix}:${item.id}`;
    const result: Item[] = [];
    for (const item of other) {
      if (side(key(item)) === 'theirs') result.push(item);
      else {
        const kept = ours.find((x) => x.id === item.id);
        if (kept) result.push(kept);
      }
    }
    ours.forEach((item, k) => {
      if (other.some((x) => x.id === item.id) || side(key(item)) !== 'mine') return;
      // Detrás del que tenía delante en la tuya (si sigue), o al principio.
      let at = 0;
      for (let j = k - 1; j >= 0; j--) {
        const before = result.findIndex((x) => x.id === ours[j]!.id);
        if (before >= 0) {
          at = before + 1;
          break;
        }
      }
      result.splice(at, 0, item);
    });
    target[list.field] = result;
  }
  return merged;
}

/** Junta las elecciones de las partes que se juntan solas con las que has elegido. */
export function resolvedChoices(
  plan: MergePlan,
  chosen: Readonly<Record<string, Side>>,
): Record<string, Side> {
  return { ...plan.auto, ...chosen };
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Qué es una parte, en pocas palabras, para elegir entre las dos versiones:
 * "41 tropas", "3 condiciones y 5 acciones", "64 × 64"… `undefined`: no está.
 */
export function pieceSummary(key: string, value: unknown): string {
  if (value === undefined) return 'No está';
  const v = value as Record<string, unknown>;
  const kind = key.split(':')[0];
  const list = (field: string) => (Array.isArray(v[field]) ? (v[field] as unknown[]) : []);
  switch (kind) {
    case 'datos':
      return `«${String(v.name)}»${v.description ? `: ${String(v.description).slice(0, 80)}` : ''}${v.fog === false ? ' (sin niebla)' : ''}`;
    case 'musica': {
      const music = v.music as { kind: string; track?: string };
      if (music.kind === 'track') return `La pista «${music.track}»`;
      return music.kind === 'silence' ? 'Sin música' : 'La del juego';
    }
    case 'terreno':
      return `${String(v.width)} × ${String(v.height)} casillas`;
    case 'jugadores':
      return (list('players') as { name: string }[]).map((p) => p.name).join(', ');
    case 'tropas':
      return count(list('units').length, 'tropa o animal', 'tropas y animales');
    case 'edificios':
      return count(list('buildings').length, 'edificio', 'edificios');
    case 'recursos':
      return count(list('nodes').length, 'recurso', 'recursos');
    case 'variables': {
      const vars = Object.entries((v.variables as Record<string, number>) ?? {});
      return vars.length > 0 ? vars.map(([k, n]) => `${k} = ${n}`).join(', ') : 'Ninguna';
    }
    case 'derrota':
      return count(list('defeat').length, 'condición', 'condiciones');
    case 'region':
      return `«${String(v.name)}», en ${String(v.x)}, ${String(v.y)} (${String(v.width)} × ${String(v.height)})`;
    case 'objetivo':
      return `«${String(v.text)}»${v.optional ? ' (secundario)' : ''}`;
    case 'trigger':
      return `${named(v)}${v.enabled === false ? 'apagado; ' : ''}${count(list('conditions').length, 'condición', 'condiciones')} y ${count(list('actions').length, 'acción', 'acciones')}`;
    case 'personaje':
      return `«${String(v.name)}»`;
    case 'dialogo': {
      const lines = list('lines') as { text: string }[];
      return `${named(v)}${count(lines.length, 'línea', 'líneas')}, la primera «${lines[0]?.text.slice(0, 60) ?? ''}»`;
    }
    case 'cinematica': {
      const events = list('events') as { at?: number; duration?: number }[];
      const end = Math.max(0, ...events.map((e) => (e.at ?? 0) + (e.duration ?? 0)));
      return `${named(v)}${count(events.length, 'bloque', 'bloques')}, ${Math.round(end)} s`;
    }
    default:
      return '';
  }
}

/** "«Nombre»: " si lo tiene. */
function named(v: Record<string, unknown>): string {
  return typeof v.name === 'string' && v.name ? `«${v.name}»: ` : '';
}

/** Cómo se llama cada campo de una parte, para decir qué cambia. */
const FIELD_NAMES: Record<string, string> = {
  name: 'nombre',
  description: 'descripción',
  author: 'autor',
  fog: 'niebla',
  music: 'música',
  width: 'tamaño',
  height: 'tamaño',
  terrain: 'casillas',
  heights: 'alturas',
  players: 'jugadores',
  units: 'tropas',
  buildings: 'edificios',
  nodes: 'recursos',
  variables: 'variables',
  defeat: 'condiciones',
  x: 'sitio',
  y: 'sitio',
  text: 'texto',
  optional: 'si es secundario',
  hidden: 'si está escondido',
  type: 'tipo',
  enabled: 'si está encendido',
  once: 'si salta una vez',
  event: 'cuándo salta',
  conditions: 'condiciones',
  actions: 'acciones',
  portrait: 'retrato',
  lines: 'líneas',
  actors: 'actores',
  events: 'bloques',
};

/**
 * Qué cambia entre las dos versiones de una parte, en palabras: "nombre,
 * acciones". Si solo está en una, null.
 */
export function changedFields(mine: unknown, theirs: unknown): string | null {
  if (mine === undefined || theirs === undefined) return null;
  const a = mine as Record<string, unknown>;
  const b = theirs as Record<string, unknown>;
  const names = new Set<string>();
  for (const field of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (stableJson(a[field]) !== stableJson(b[field])) names.add(FIELD_NAMES[field] ?? field);
  }
  return [...names].join(', ');
}

/**
 * Lo que tiene de distinto una parte, para verlo antes de elegir: el JSON de
 * cada versión (el terreno, por las casillas y alturas que cambian, que es
 * demasiado largo para leerlo). Recortado a `max` caracteres.
 */
export function pieceDetail(key: string, value: unknown, other: unknown, max = 1500): string {
  if (value === undefined) return 'No está en esta versión.';
  if (key === 'terreno' && other !== undefined) {
    const a = value as { width: number; height: number; terrain: string[]; heights: string[] };
    const b = other as typeof a;
    if (a.width !== b.width || a.height !== b.height) return `${a.width} × ${a.height} casillas`;
    const differ = (x: string[], y: string[]) =>
      x.reduce((n, row, j) => n + [...row].filter((c, i) => c !== y[j]?.[i]).length, 0);
    return `${count(differ(a.terrain, b.terrain), 'casilla distinta', 'casillas distintas')} y ${count(differ(a.heights, b.heights), 'altura distinta', 'alturas distintas')}`;
  }
  const text = JSON.stringify(value, null, 1);
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
