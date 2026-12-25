/**
 * Un lienzo para dibujar los borradores de los mapas de la campaña
 * (docs/MAPAS.md): terreno, alturas, edificios, recursos y unidades, sin pisar
 * nada. Cada mapa es un script en esta carpeta que escribe su JSON en
 * `src/data/campaigns/<campaña>/`; `npm test` lo valida como el juego. El
 * borrador es determinista (el azar sale de una semilla). Si después se cambia
 * el mapa en el editor, manda el JSON: el script ya no se vuelve a pasar.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { carryNames, freeName } from '../../src/editor/voice-names.ts';

export const ROOT = join(import.meta.dirname, '../..');

/** Casillas que ocupa cada edificio y cada nodo, de los datos del juego. */
export function gameSizes(): Record<string, readonly [number, number]> {
  const sizes: Record<string, readonly [number, number]> = {};
  for (const file of ['buildings.json', 'nodes.json']) {
    const list = JSON.parse(readFileSync(join(ROOT, 'src/data', file), 'utf8')) as {
      id: string;
      size: [number, number];
    }[];
    for (const item of list) sizes[item.id] = item.size;
  }
  return sizes;
}

/** Un punto del mapa (en casillas). */
export type Point = readonly [number, number];
/** Un rectángulo de casillas, con sus bordes: x0, y0, x1, y1. */
export type Rect = readonly [number, number, number, number];

/** Terrenos en los que se construye y por los que se anda (docs/MAP_FORMAT.md). */
export const BUILDABLE = 'htac';
export const WALKABLE = 'htasc';

/** Azar con semilla (mulberry32): el mismo borrador cada vez. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distancia de un punto a una línea quebrada. */
export function distanceToPath(x: number, y: number, points: readonly Point[]): number {
  let best = Infinity;
  for (let k = 0; k + 1 < points.length; k++) {
    const [x0, y0] = points[k]!;
    const [x1, y1] = points[k + 1]!;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = dx * dx + dy * dy;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len));
    best = Math.min(best, Math.hypot(x - (x0 + t * dx), y - (y0 + t * dy)));
  }
  return best;
}

export interface Placed {
  owner?: number;
  kind: string;
  x: number;
  y: number;
  amount?: number;
  race?: string;
  look?: string;
}

export class Sketch {
  readonly width: number;
  readonly height: number;
  readonly terrain: string[][];
  private readonly occupied: (string | null)[][];
  readonly units: Placed[] = [];
  readonly buildings: Placed[] = [];
  readonly nodes: Placed[] = [];
  readonly random: () => number;
  private readonly sizes = gameSizes();

  constructor(width: number, height: number, base: string, seed: number) {
    this.width = width;
    this.height = height;
    this.terrain = Array.from({ length: height }, () => Array<string>(width).fill(base));
    this.occupied = Array.from({ length: height }, () => Array<string | null>(width).fill(null));
    this.random = seeded(seed);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  at(x: number, y: number): string {
    return this.terrain[y]?.[x] ?? '';
  }

  /** Pinta una casilla (si está dentro y, con `over`, solo encima de esos terrenos). */
  set(x: number, y: number, char: string, over?: string): void {
    if (!this.inside(x, y) || this.occupied[y]![x] !== null) return;
    if (over !== undefined && !over.includes(this.at(x, y))) return;
    this.terrain[y]![x] = char;
  }

  /** Pinta cada casilla con lo que diga `pick` (null: la deja). */
  paint(pick: (x: number, y: number, now: string) => string | null): void {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const char = pick(x, y, this.at(x, y));
        if (char !== null) this.set(x, y, char);
      }
    }
  }

  rect([x0, y0, x1, y1]: Rect, char: string, over?: string): void {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, char, over);
  }

  /** Una elipse rellena (centro y radios en casillas). */
  ellipse(cx: number, cy: number, rx: number, ry: number, char: string, over?: string): void {
    this.paint((x, y, now) =>
      ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 &&
      (over === undefined || over.includes(now))
        ? char
        : null,
    );
  }

  /**
   * Una franja a lo largo de una línea quebrada: un río (agua profunda en el
   * centro y somera en las orillas) o un camino (un solo terreno). Cada capa es
   * [ancho desde el centro, terreno, sobre qué terrenos]; de dentro afuera.
   */
  band(points: readonly Point[], layers: readonly [number, string, string?][]): void {
    this.paint((x, y, now) => {
      const d = distanceToPath(x + 0.5, y + 0.5, points);
      for (const [width, char, over] of layers) {
        if (d <= width) return over === undefined || over.includes(now) ? char : null;
      }
      return null;
    });
  }

  /** ¿Están libres esas casillas y son de esos terrenos? */
  free(x: number, y: number, w: number, h: number, kinds: string): boolean {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (!this.inside(i, j) || this.occupied[j]![i] !== null || !kinds.includes(this.at(i, j)))
          return false;
      }
    }
    return true;
  }

  private size(kind: string): readonly [number, number] {
    const size = this.sizes[kind];
    if (!size) throw new Error(`No existe "${kind}"`);
    return size;
  }

  private take(x: number, y: number, w: number, h: number, kind: string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.occupied[j]![i] = kind;
  }

  /**
   * Un edificio; si no cabe, para con un error (el borrador está mal). Con `race`,
   * entrena lo de esa raza y no lo de la de su dueño.
   */
  building(owner: number, kind: string, x: number, y: number, race?: string): void {
    const [w, h] = this.size(kind);
    if (!this.free(x, y, w, h, BUILDABLE)) throw new Error(`No cabe ${kind} en ${x},${y}`);
    this.take(x, y, w, h, kind);
    this.buildings.push({ owner, kind, x, y, ...(race ? { race } : {}) });
  }

  /**
   * Un edificio en el sitio libre más cercano a (x, y), con una casilla por la que
   * se anda alrededor y sin unidades debajo: busca en anillos cada vez más anchos.
   * Para añadir edificios a una base (el establo junto al cuartel) sin buscar el sitio a mano.
   */
  buildingNear(owner: number, kind: string, x: number, y: number, range = 10): Point {
    const [w, h] = this.size(kind);
    const covers = (i: number, j: number) =>
      this.units.some((u) => u.x >= i - 1 && u.x < i + w + 1 && u.y >= j - 1 && u.y < j + h + 1);
    for (let r = 0; r <= range; r++) {
      for (let j = y - r; j <= y + r; j++) {
        for (let i = x - r; i <= x + r; i++) {
          if (Math.max(Math.abs(i - x), Math.abs(j - y)) !== r) continue;
          if (!this.free(i, j, w, h, BUILDABLE)) continue;
          if (!this.free(i - 1, j - 1, w + 2, h + 2, WALKABLE) || covers(i, j)) continue;
          this.building(owner, kind, i, j);
          return [i, j];
        }
      }
    }
    throw new Error(`No cabe ${kind} cerca de ${x},${y}`);
  }

  /**
   * Quién levantó los edificios que cumplan `which`, si no fue su dueño: se ven del
   * estilo de esa raza (las casas de Gonzard en manos de los Sevix).
   */
  builtBy(race: string, which: (building: Placed) => boolean): void {
    for (const b of this.buildings) if (which(b)) b.look = race;
  }

  /** Un muelle: en el agua y pegado a la orilla (como en el juego). */
  dock(owner: number, x: number, y: number): void {
    const [w, h] = this.size('muelle');
    if (!this.free(x, y, w, h, 'sp')) throw new Error(`No cabe el muelle en ${x},${y}`);
    const land = (i: number, j: number) => this.inside(i, j) && WALKABLE.includes(this.at(i, j));
    let shore = false;
    for (let i = x; i < x + w; i++) shore ||= land(i, y - 1) || land(i, y + h);
    for (let j = y; j < y + h; j++) shore ||= land(x - 1, j) || land(x + w, j);
    if (!shore) throw new Error(`El muelle de ${x},${y} no está junto a la orilla`);
    this.take(x, y, w, h, 'muelle');
    this.buildings.push({ owner, kind: 'muelle', x, y });
  }

  /** Un recurso, sin tropa debajo; con `strict: false`, si no cabe se deja (para los bosques). */
  node(kind: string, x: number, y: number, options: { amount?: number; strict?: boolean } = {}) {
    const [w, h] = this.size(kind);
    const on = kind === 'pez' ? 'sp' : WALKABLE;
    const under = this.units.some((u) => u.x >= x && u.x < x + w && u.y >= y && u.y < y + h);
    if (under || !this.free(x, y, w, h, on)) {
      if (options.strict === false) return false;
      throw new Error(`No cabe ${kind} en ${x},${y}`);
    }
    this.take(x, y, w, h, kind);
    this.nodes.push({ kind, x, y, ...(options.amount ? { amount: options.amount } : {}) });
    return true;
  }

  /** Una unidad, en una casilla libre por la que se anda. */
  unit(owner: number, kind: string, x: number, y: number): void {
    const i = Math.floor(x);
    const j = Math.floor(y);
    if (!this.inside(i, j) || this.occupied[j]![i] !== null || !WALKABLE.includes(this.at(i, j)))
      throw new Error(`No cabe la unidad ${kind} en ${x},${y}`);
    this.units.push({ owner, kind, x, y });
  }

  /** Un barco, en una casilla libre de agua. */
  ship(owner: number, kind: string, x: number, y: number): void {
    const i = Math.floor(x);
    const j = Math.floor(y);
    if (!this.free(i, j, 1, 1, 'sp')) throw new Error(`No cabe el barco ${kind} en ${x},${y}`);
    this.units.push({ owner, kind, x, y });
  }

  /** Varias unidades iguales en fila, empezando en (x, y), de `step` en `step`. */
  row(owner: number, kind: string, x: number, y: number, n: number, step: Point = [1, 0]): void {
    for (let k = 0; k < n; k++) this.unit(owner, kind, x + k * step[0], y + k * step[1]);
  }

  /** Un bosque: árboles al azar dentro de una elipse, más espesos en el centro. */
  forest(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    density: number,
    options: { keep?: readonly Rect[]; on?: string; kind?: string } = {},
  ): void {
    const on = options.on ?? 'h';
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (!this.inside(x, y) || !on.includes(this.at(x, y))) continue;
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d > 1) continue;
        if (options.keep?.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1))
          continue;
        if (this.random() < density * (1.15 - d * 0.5)) {
          this.node(options.kind ?? 'arbol', x, y, { strict: false });
        }
      }
    }
  }

  /** Un cercado de muralla (el borde del rectángulo) con puertas en esas casillas. */
  wall(owner: number, [x0, y0, x1, y1]: Rect, gates: readonly Point[]): void {
    const gate = (x: number, y: number) => gates.some(([gx, gy]) => gx === x && gy === y);
    for (let x = x0; x <= x1; x++) {
      for (const y of [y0, y1]) this.building(owner, gate(x, y) ? 'puerta' : 'muralla', x, y);
    }
    for (let y = y0 + 1; y < y1; y++) {
      for (const x of [x0, x1]) this.building(owner, gate(x, y) ? 'puerta' : 'muralla', x, y);
    }
  }

  /**
   * Las alturas de las esquinas ((ancho + 1) x (alto + 1)) con lo que diga
   * `level`; las esquinas que tocan agua o puente bajan a 0. Comprueba que entre
   * esquinas vecinas no se sube más de un nivel (como pide el juego).
   */
  heights(level: (x: number, y: number) => number): string[] {
    // El agua y el puente (que va a su altura).
    const water = (x: number, y: number) => 'spvb'.includes(this.at(x, y));
    const rows: number[][] = [];
    for (let y = 0; y <= this.height; y++) {
      const row: number[] = [];
      for (let x = 0; x <= this.width; x++) {
        const wet = [
          [x - 1, y - 1],
          [x, y - 1],
          [x - 1, y],
          [x, y],
        ].some(([i, j]) => this.inside(i!, j!) && water(i!, j!));
        row.push(wet ? 0 : Math.max(0, Math.min(9, Math.round(level(x, y)))));
      }
      rows.push(row);
    }
    // Suaviza: ninguna esquina más de un nivel por encima de una vecina.
    for (let pass = 0; pass < 10; pass++) {
      for (let y = 0; y <= this.height; y++) {
        for (let x = 0; x <= this.width; x++) {
          const near = [rows[y - 1]?.[x], rows[y + 1]?.[x], rows[y]?.[x - 1], rows[y]?.[x + 1]];
          const low = Math.min(...near.filter((v): v is number => v !== undefined));
          if (rows[y]![x]! > low + 1) rows[y]![x] = low + 1;
        }
      }
    }
    return rows.map((row) => row.join(''));
  }

  /** El mapa en su formato (lo que no es terreno ni piezas lo pone quien llama). */
  map(meta: Record<string, unknown> & { heights: string[] }): Record<string, unknown> {
    const { heights, ...rest } = meta;
    return {
      format: 'age-of-serrano/mapa',
      version: 9,
      name: rest.name,
      description: rest.description ?? '',
      author: rest.author ?? 'Age of Serrano',
      width: this.width,
      height: this.height,
      terrain: this.terrain.map((row) => row.join('')),
      heights,
      fog: rest.fog ?? true,
      players: rest.players,
      units: this.units,
      buildings: this.buildings,
      nodes: this.nodes,
      regions: rest.regions ?? [],
      objectives: rest.objectives ?? [],
      defeat: rest.defeat ?? [],
      variables: rest.variables ?? {},
      triggers: rest.triggers ?? [],
      characters: rest.characters ?? [],
      dialogs: rest.dialogs ?? [],
      cinematics: rest.cinematics ?? [],
      ...(rest.music ? { music: rest.music } : {}),
    };
  }
}

/**
 * El nombre de la voz de una línea, como lo sugiere el editor
 * (src/editor/dialog-doc.ts, `suggestedAudio`): `<mapa>-<diálogo>-<número>`.
 */
export function voiceName(mapName: string, id: string, k: number): string {
  const map =
    mapName
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'mapa';
  return `${map}-${id}-${String(k + 1).padStart(2, '0')}`;
}

interface Line {
  type?: string;
  text: string;
  audio?: string | null;
}

interface Spoken {
  dialogs?: { id: string; lines: Line[] }[];
  cinematics?: { id: string; events: Line[] }[];
}

const spoken = (c: { events: Line[] } | undefined) =>
  (c?.events ?? []).filter((e) => e.type === 'line');

/**
 * Pone su nombre de voz fijo a cada línea (de diálogo y de cinemática) que no
 * lo tenga; si el archivo aún no está, la línea sale con su subtítulo. `before`:
 * el mapa como estaba. Lo que se grabó con él sigue enganchado aunque se metan
 * líneas en medio: cada frase conserva su nombre, y una frase nueva nunca lleva
 * el de otra, ni el de una que ya no está.
 */
export function withVoices(
  map: Record<string, unknown>,
  before: Record<string, unknown> = {},
): Record<string, unknown> {
  const name = String(map.name);
  const { dialogs = [], cinematics = [] } = map as Spoken;
  const old = before as Spoken;
  const taken = new Set<string>();
  for (const { dialogs = [], cinematics = [] } of [old, map as Spoken]) {
    for (const line of [...dialogs.flatMap((d) => d.lines), ...cinematics.flatMap(spoken)]) {
      if (line.audio) taken.add(line.audio);
    }
  }
  const named = (id: string, lines: Line[], was: Line[]) =>
    carryNames(lines, was).map((audio, k) => {
      const own = audio ?? freeName(voiceName(name, id, k), taken);
      taken.add(own);
      return own;
    });
  return {
    ...map,
    dialogs: dialogs.map((d) => {
      const names = named(d.id, d.lines, old.dialogs?.find((x) => x.id === d.id)?.lines ?? []);
      return { ...d, lines: d.lines.map((line, k) => ({ ...line, audio: names[k] })) };
    }),
    cinematics: cinematics.map((c) => {
      const names = named(c.id, spoken(c), spoken(old.cinematics?.find((x) => x.id === c.id)));
      let n = 0;
      return {
        ...c,
        events: c.events.map((e) => (e.type === 'line' ? { ...e, audio: names[n++] } : e)),
      };
    }),
  };
}

/**
 * Escribe el mapa con una línea por unidad, edificio y nodo (se lee y se compara
 * mejor). Si el autor lo ha cambiado desde el panel, no: su JSON es ya el
 * original y se retoca a mano (docs/PUBLICAR.md).
 */
export function writeMap(file: string, raw: Record<string, unknown>): void {
  const published = JSON.parse(
    readFileSync(join(ROOT, 'src/data/campaigns/published.json'), 'utf8'),
  ) as { maps: string[] };
  const id = file.replace(/^src\/data\/campaigns\//, '').replace(/\.json$/, '');
  if (published.maps.includes(id)) {
    throw new Error(`${id} está cambiado desde el panel: este script borraría esos cambios`);
  }
  const path = join(ROOT, file);
  const before = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const map = withVoices(raw, before as Record<string, unknown>);
  const text = JSON.stringify(map, null, 2)
    .replace(
      /\{\s+("(?:owner|kind)"[^{}]*?)\s+\}/g,
      (_, body: string) => `{ ${body.replace(/\s*\n\s*/g, ' ')} }`,
    )
    .replace(
      /("bans": )\[\s+([^\]]*?)\s+\]/g,
      (_, key: string, body: string) => `${key}[${body.replace(/\s*\n\s*/g, ' ')}]`,
    );
  writeFileSync(path, `${text}\n`);
  const count = (key: string) => (map[key] as unknown[]).length;
  console.log(
    `${file}: ${String(map.width)} x ${String(map.height)}, ${count('units')} unidades, ${count('buildings')} edificios, ${count('nodes')} recursos`,
  );
}

/** Un diálogo: id, nombre y líneas [quién, qué dice]. */
export function dialog(
  id: string,
  name: string,
  ...lines: readonly (readonly [string, string])[]
): Record<string, unknown> {
  return { id, name, lines: lines.map(([character, text]) => ({ character, text })) };
}
