import { type MapState, tileAt, vertexHeight } from '../sim/terrain';
import { mapToWorld } from './iso';
import type { ScatterRule } from './scatter';

/** Casillas por lado de cada trozo de terreno (una malla por trozo). */
export const CHUNK_SIZE = 32;

/** Cuánto mide un nivel de altura en casillas, para calcular pendientes. */
const LEVEL_IN_TILES = 0.31;
/** Dirección hacia el sol: arriba a la izquierda de la pantalla y por encima. */
const LIGHT = normalize([-0.55, -0.25, 0.8]);
/** Vértices del suelo de cada casilla: cuatro triángulos alrededor de su centro. */
export const GROUND_VERTICES = 12;
/** Casillas que mide de media una mancha de color (hierba más clara o más seca…). */
const PATCH_TILES = 5;
/** Hacia dónde tiran las manchas claras de la tierra firme: un poco más cálidas, más secas. */
const WARM: Rgb = [0.03, 0.015, -0.025];

export type Rgb = readonly [number, number, number];

/** Detalles pequeños que salen en algunas casillas de un terreno. */
export type TerrainDetail =
  'matas' | 'piedras' | 'grietas' | 'olas' | 'brasas' | 'costra' | 'burbujas' | 'tablas';

export interface TerrainLook {
  /** Color base (0-1). */
  color: Rgb;
  /** Un líquido (agua, agua hirviendo, lava): no se sombrea por pendiente. */
  water: boolean;
  /** Cuánto ondula su brillo (1, el agua profunda); sin él, 1 si es agua y 0 si no. */
  shimmer?: number;
  /** Matas, piedras… en algunas casillas; sin él, ninguno. */
  detail?: TerrainDetail;
  /** Matas, flores, matorrales… dibujados, repartidos por sus casillas. */
  scatter?: readonly ScatterRule[];
  /** Agua hirviendo o lava: no saltan peces. */
  hot?: boolean;
  /** Lava: late con fuerza y su orilla no hace espuma. */
  glow?: boolean;
}

/** Lo que ondula el agua somera, que se pisa, frente a la profunda. */
const SHALLOW_SHIMMER = 0.5;
/** Lo que ondula el agua hirviendo: más que la profunda, a borbotones. */
const BOILING_SHIMMER = 1.6;
/** Lo que late la lava: su brillo sube y baja un cuarto. */
const LAVA_PULSE = 2.5;

function shimmerOf(look: TerrainLook): number {
  return look.shimmer ?? (look.water ? 1 : 0);
}

/** Cómo se ve un terreno de los datos (src/data/terrains.json). */
export function terrainLook(terrain: {
  color: string;
  land: boolean;
  water: boolean;
  detail?: TerrainDetail | undefined;
  scatter?: readonly ScatterRule[] | undefined;
  liquid?: 'hirviendo' | 'lava' | undefined;
}): TerrainLook {
  const base = {
    color: hexToRgb(terrain.color),
    ...(terrain.detail ? { detail: terrain.detail } : {}),
    ...(terrain.scatter ? { scatter: terrain.scatter } : {}),
  };
  if (terrain.liquid === 'lava') {
    return { ...base, water: true, shimmer: LAVA_PULSE, hot: true, glow: true };
  }
  if (terrain.liquid === 'hirviendo') {
    return { ...base, water: true, shimmer: BOILING_SHIMMER, hot: true };
  }
  return {
    ...base,
    water: terrain.water && !terrain.land,
    ...(terrain.water && terrain.land ? { shimmer: SHALLOW_SHIMMER } : {}),
  };
}

export interface TerrainGeometryData {
  /** x, y por vértice (píxeles de mundo). */
  positions: Float32Array;
  /** r, g, b por vértice (0-1), sin niebla. */
  colors: Float32Array;
  /**
   * De dónde toma la niebla cada vértice: la esquina (i, j) de la rejilla o, si
   * `tile` lo dice, la casilla (i, j).
   */
  corners: Uint16Array;
  /** 1 si el vértice toma la niebla de su casilla (el centro y los detalles); 0 si de una esquina. */
  tile: Uint8Array;
  /**
   * Cuánto ondula el brillo de cada vértice, de 0 (tierra) a 1 (agua profunda): en
   * una esquina, la media de las casillas que la comparten. Lo usa el shader.
   */
  water: Float32Array;
  /** 1 en las esquinas de la orilla (entre agua y tierra), 0 en el resto: ahí rompe la espuma. */
  shore: Float32Array;
  /**
   * Del suelo, por vértice: dónde está en casillas (x, y) y la luz de su triángulo,
   * para que el shader tome el color de cada píxel de la textura de casillas
   * (`tileAlbedo`). En los detalles, la luz es 0: llevan su color tal cual.
   */
  ground: Float32Array;
  indices: Uint16Array;
}

/**
 * Construye los triángulos de un trozo de terreno. Cada casilla son cuatro
 * triángulos alrededor de su centro, con un tono plano cada uno según su
 * pendiente. El centro lleva el color de la casilla y cada esquina la mezcla de
 * las casillas que la comparten: entre dos terrenos el paso es suave, pero un
 * camino de una casilla sigue viéndose. Encima, sus detalles (matas, piedras…).
 */
export function buildTerrainChunk(
  map: MapState,
  looks: Readonly<Record<string, TerrainLook>>,
  i0: number,
  j0: number,
  size = CHUNK_SIZE,
): TerrainGeometryData {
  const i1 = Math.min(i0 + size, map.width);
  const j1 = Math.min(j0 + size, map.height);
  const tiles = Math.max(0, i1 - i0) * Math.max(0, j1 - j0);
  const ground = new MeshBuilder(tiles * GROUND_VERTICES);
  const details = new MeshBuilder(tiles * 4);
  const palette = new TileColors(map, looks, i0 - 1, j0 - 1, i1, j1);

  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const look = lookAt(map, looks, i, j);
      const own = palette.at(i, j);
      // Esquinas: arriba (i, j), derecha (i+1, j), abajo (i+1, j+1), izquierda (i, j+1).
      const corners: Corner[] = [
        [i, j, vertexHeight(map, i, j)],
        [i + 1, j, vertexHeight(map, i + 1, j)],
        [i + 1, j + 1, vertexHeight(map, i + 1, j + 1)],
        [i, j + 1, vertexHeight(map, i, j + 1)],
      ];
      const mixed = corners.map(([ci, cj]) => palette.corner(ci, cj));
      const wet = corners.map(([ci, cj]) => palette.wetCorner(ci, cj));
      const shore = corners.map(([ci, cj]) => (palette.shoreCorner(ci, cj) ? 1 : 0));
      const ownWet = shimmerOf(look);
      const middle: Corner = [i + 0.5, j + 0.5, corners.reduce((sum, c) => sum + c[2], 0) / 4];
      let shadeSum = 0;
      for (let k = 0; k < 4; k++) {
        const a = corners[k]!;
        const b = corners[(k + 1) % 4]!;
        const shade = look.water ? 1 : shadeOf([middle, a, b]);
        shadeSum += shade;
        ground.vertex(middle, own, shade, i, j, true, ownWet, 0);
        ground.vertex(a, mixed[k]!, shade, a[0], a[1], false, wet[k]!, shore[k]!);
        ground.vertex(
          b,
          mixed[(k + 1) % 4]!,
          shade,
          b[0],
          b[1],
          false,
          wet[(k + 1) % 4]!,
          shore[(k + 1) % 4]!,
        );
      }
      if (look.detail === 'tablas') {
        addDeck(details, map, own, shadeSum / 4, i, j, corners);
      } else if (look.detail) {
        addDetails(details, look.detail, own, shadeSum / 4, i, j, corners, ownWet);
      }
    }
  }

  // Los detalles, después de todo el suelo del trozo: que ninguna casilla los tape.
  return ground.concat(details);
}

/** Brillo según la visibilidad: oculto, explorado, visible. */
export const FOG_BRIGHTNESS = [0, 0.42, 1] as const;

/**
 * Brillo de la niebla en la esquina (ci, cj): media de las cuatro casillas que la
 * comparten, para que el borde de la niebla sea un degradado suave.
 * `levels` tiene la visibilidad (0, 1 o 2) de cada casilla, fila a fila.
 */
export function fogAtCorner(
  levels: Uint8Array,
  width: number,
  height: number,
  ci: number,
  cj: number,
): number {
  let sum = 0;
  let count = 0;
  for (let j = cj - 1; j <= cj; j++) {
    for (let i = ci - 1; i <= ci; i++) {
      if (i < 0 || j < 0 || i >= width || j >= height) continue;
      sum += FOG_BRIGHTNESS[levels[j * width + i] as 0 | 1 | 2] ?? 0;
      count++;
    }
  }
  return count === 0 ? 0 : sum / count;
}

/**
 * Brillo de la niebla en el centro de la casilla (i, j) (y en sus detalles): la
 * media de sus cuatro esquinas, el mismo degradado suave que entre ellas.
 */
export function fogAtTile(
  levels: Uint8Array,
  width: number,
  height: number,
  i: number,
  j: number,
): number {
  return (
    (fogAtCorner(levels, width, height, i, j) +
      fogAtCorner(levels, width, height, i + 1, j) +
      fogAtCorner(levels, width, height, i, j + 1) +
      fogAtCorner(levels, width, height, i + 1, j + 1)) /
    4
  );
}

type Corner = readonly [number, number, number];

/** Luz de un triángulo: 1 en llano, más claro de cara al sol, más oscuro de espaldas. */
export function shadeOf([p0, p1, p2]: readonly [Corner, Corner, Corner]): number {
  const u = [p1[0] - p0[0], p1[1] - p0[1], (p1[2] - p0[2]) * LEVEL_IN_TILES];
  const w = [p2[0] - p0[0], p2[1] - p0[1], (p2[2] - p0[2]) * LEVEL_IN_TILES];
  let n = [
    u[1]! * w[2]! - u[2]! * w[1]!,
    u[2]! * w[0]! - u[0]! * w[2]!,
    u[0]! * w[1]! - u[1]! * w[0]!,
  ];
  if (n[2]! < 0) n = n.map((c) => -c);
  const [nx, ny, nz] = normalize(n as [number, number, number]);
  const lit = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LIGHT[2];
  // Tonos en escalones, como en el arte de las unidades.
  return Math.round(Math.min(1.3, Math.max(0.55, lit)) * 10) / 10;
}

export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Color de la casilla (i, j): el de su terreno con una mancha que abarca varias
 * casillas (más clara y algo más seca, o más oscura) y un poco de grano propio.
 * Siempre el mismo para la misma casilla.
 */
export function tileColor(look: TerrainLook, i: number, j: number): Rgb {
  const patch = smoothNoise(i / PATCH_TILES, j / PATCH_TILES) * 2 - 1;
  const grain = (((hash(i, j, 1) >>> 8) & 255) / 255) * 2 - 1;
  const bright = 1 + patch * (look.water ? 0.04 : 0.08) + grain * 0.03;
  const warm = look.water ? 0 : patch;
  return [
    clamp(look.color[0] * bright + WARM[0] * warm),
    clamp(look.color[1] * bright + WARM[1] * warm),
    clamp(look.color[2] * bright + WARM[2] * warm),
  ];
}

const MISSING: TerrainLook = { color: [1, 0, 1], water: false };

/**
 * La textura de casillas que lee el shader del terreno: por casilla (fila a fila),
 * su color (`tileColor`, 0-255) y, en el alfa, cuánto grano lleva (255 en tierra
 * firme, 0 en los líquidos, que ya ondulan). Solo el rectángulo (i0, j0)-(i1, j1),
 * ambas incluidas, si se da `into` (al editar el mapa).
 */
export function tileAlbedo(
  map: MapState,
  looks: Readonly<Record<string, TerrainLook>>,
  into: Uint8Array<ArrayBuffer> = new Uint8Array(map.width * map.height * 4),
  [i0, j0, i1, j1] = [0, 0, map.width - 1, map.height - 1],
): Uint8Array<ArrayBuffer> {
  for (let j = Math.max(0, j0); j <= Math.min(j1, map.height - 1); j++) {
    for (let i = Math.max(0, i0); i <= Math.min(i1, map.width - 1); i++) {
      const look = lookAt(map, looks, i, j);
      const [r, g, b] = tileColor(look, i, j);
      const k = (j * map.width + i) * 4;
      into[k] = Math.round(r * 255);
      into[k + 1] = Math.round(g * 255);
      into[k + 2] = Math.round(b * 255);
      into[k + 3] = look.water ? 0 : 255;
    }
  }
  return into;
}

function lookAt(
  map: MapState,
  looks: Readonly<Record<string, TerrainLook>>,
  i: number,
  j: number,
): TerrainLook {
  return looks[tileAt(map, i, j)] ?? MISSING;
}

/** Los colores de las casillas de un trozo y de su borde, calculados una vez. */
class TileColors {
  private readonly colors: Float32Array;
  /** Lo que ondula cada casilla (1 en el agua profunda). */
  private readonly water: Float32Array;
  /** De cada casilla: 0 en seco, 1 si hace espuma en la orilla (el agua), 2 si no (la lava). */
  private readonly foam: Uint8Array;
  private readonly width: number;

  constructor(
    private readonly map: MapState,
    looks: Readonly<Record<string, TerrainLook>>,
    private readonly i0: number,
    private readonly j0: number,
    i1: number,
    j1: number,
  ) {
    this.width = i1 - i0 + 1;
    this.colors = new Float32Array(this.width * (j1 - j0 + 1) * 3);
    this.water = new Float32Array(this.width * (j1 - j0 + 1));
    this.foam = new Uint8Array(this.width * (j1 - j0 + 1));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (!this.inside(i, j)) continue;
        const look = lookAt(map, looks, i, j);
        const k = this.index(i, j);
        this.colors.set(tileColor(look, i, j), k);
        this.water[k / 3] = shimmerOf(look);
        this.foam[k / 3] = look.glow ? 2 : shimmerOf(look) > 0 ? 1 : 0;
      }
    }
  }

  at(i: number, j: number): Rgb {
    const k = this.index(i, j);
    return [this.colors[k]!, this.colors[k + 1]!, this.colors[k + 2]!];
  }

  /** Mezcla de las casillas (de una a cuatro) que comparten la esquina (ci, cj). */
  corner(ci: number, cj: number): Rgb {
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let j = cj - 1; j <= cj; j++) {
      for (let i = ci - 1; i <= ci; i++) {
        if (!this.inside(i, j)) continue;
        const k = this.index(i, j);
        r += this.colors[k]!;
        g += this.colors[k + 1]!;
        b += this.colors[k + 2]!;
        count++;
      }
    }
    return [r / count, g / count, b / count];
  }

  /**
   * ¿Comparten la esquina (ci, cj) casillas de agua y de tierra? Es la orilla. La
   * lava no cuenta: ni hace espuma ni la deja.
   */
  shoreCorner(ci: number, cj: number): boolean {
    let wet = false;
    let dry = false;
    for (let j = cj - 1; j <= cj; j++) {
      for (let i = ci - 1; i <= ci; i++) {
        if (!this.inside(i, j)) continue;
        const foam = this.foam[this.index(i, j) / 3];
        if (foam === 1) wet = true;
        else if (foam === 0) dry = true;
      }
    }
    return wet && dry;
  }

  /** Lo que ondulan de media las casillas (de una a cuatro) que comparten la esquina (ci, cj). */
  wetCorner(ci: number, cj: number): number {
    let wet = 0;
    let count = 0;
    for (let j = cj - 1; j <= cj; j++) {
      for (let i = ci - 1; i <= ci; i++) {
        if (!this.inside(i, j)) continue;
        wet += this.water[this.index(i, j) / 3]!;
        count++;
      }
    }
    return wet / count;
  }

  private inside(i: number, j: number): boolean {
    return i >= 0 && j >= 0 && i < this.map.width && j < this.map.height;
  }

  private index(i: number, j: number): number {
    return ((j - this.j0) * this.width + (i - this.i0)) * 3;
  }
}

/**
 * Va juntando vértices (sin índices compartidos: cada triángulo, su tono plano) en
 * arrays tipados que crecen al doble si hace falta.
 */
class MeshBuilder {
  private positions: Float32Array;
  private colors: Float32Array;
  private corners: Uint16Array;
  private tile: Uint8Array;
  private water: Float32Array;
  private shore: Float32Array;
  private ground: Float32Array;
  private count = 0;

  constructor(capacity: number) {
    const size = Math.max(16, capacity);
    this.positions = new Float32Array(size * 2);
    this.colors = new Float32Array(size * 3);
    this.corners = new Uint16Array(size * 2);
    this.tile = new Uint8Array(size);
    this.water = new Float32Array(size);
    this.shore = new Float32Array(size);
    this.ground = new Float32Array(size * 3);
  }

  /** Vértice en el punto del mapa (x, y) a altura h, con su color ya sombreado. */
  vertex(
    [x, y, h]: Corner,
    color: Rgb,
    shade: number,
    fi: number,
    fj: number,
    tile: boolean,
    wet: number,
    shore = 0,
  ): void {
    const p = mapToWorld(x, y, h);
    this.point(p.x, p.y, color, shade, fi, fj, tile, wet, shore);
    const v = this.count - 1;
    this.ground[v * 3] = x;
    this.ground[v * 3 + 1] = y;
    this.ground[v * 3 + 2] = shade;
  }

  /** Vértice en un punto de mundo ya calculado (para los detalles). */
  point(
    wx: number,
    wy: number,
    color: Rgb,
    shade: number,
    fi: number,
    fj: number,
    tile: boolean,
    wet: number,
    shore = 0,
  ): void {
    if (this.count === this.tile.length) this.grow();
    const v = this.count++;
    this.positions[v * 2] = wx;
    this.positions[v * 2 + 1] = wy;
    this.colors[v * 3] = Math.min(1, color[0] * shade);
    this.colors[v * 3 + 1] = Math.min(1, color[1] * shade);
    this.colors[v * 3 + 2] = Math.min(1, color[2] * shade);
    this.corners[v * 2] = fi;
    this.corners[v * 2 + 1] = fj;
    this.tile[v] = tile ? 1 : 0;
    this.water[v] = wet;
    this.shore[v] = shore;
    this.ground[v * 3] = 0;
    this.ground[v * 3 + 1] = 0;
    this.ground[v * 3 + 2] = 0;
  }

  /** Estos vértices y, detrás, los de `other`, ya listos para la malla. */
  concat(other: MeshBuilder): TerrainGeometryData {
    const n = this.count;
    const count = n + other.count;
    const join = <T extends Float32Array | Uint16Array | Uint8Array>(
      make: (length: number) => T,
      a: T,
      b: T,
      per: number,
    ): T => {
      const out = make(count * per);
      out.set(a.subarray(0, n * per));
      out.set(b.subarray(0, other.count * per), n * per);
      return out;
    };
    const indices = new Uint16Array(count);
    for (let k = 0; k < count; k++) indices[k] = k;
    return {
      positions: join((l) => new Float32Array(l), this.positions, other.positions, 2),
      colors: join((l) => new Float32Array(l), this.colors, other.colors, 3),
      corners: join((l) => new Uint16Array(l), this.corners, other.corners, 2),
      tile: join((l) => new Uint8Array(l), this.tile, other.tile, 1),
      water: join((l) => new Float32Array(l), this.water, other.water, 1),
      shore: join((l) => new Float32Array(l), this.shore, other.shore, 1),
      ground: join((l) => new Float32Array(l), this.ground, other.ground, 3),
      indices,
    };
  }

  private grow(): void {
    const size = this.tile.length * 2;
    const bigger = <T extends Float32Array | Uint16Array | Uint8Array>(
      old: T,
      make: (l: number) => T,
      per: number,
    ): T => {
      const out = make(size * per);
      out.set(old);
      return out;
    };
    this.positions = bigger(this.positions, (l) => new Float32Array(l), 2);
    this.colors = bigger(this.colors, (l) => new Float32Array(l), 3);
    this.corners = bigger(this.corners, (l) => new Uint16Array(l), 2);
    this.tile = bigger(this.tile, (l) => new Uint8Array(l), 1);
    this.water = bigger(this.water, (l) => new Float32Array(l), 1);
    this.shore = bigger(this.shore, (l) => new Float32Array(l), 1);
    this.ground = bigger(this.ground, (l) => new Float32Array(l), 3);
  }
}

/** Forma de un detalle: triángulos en píxeles de mundo alrededor de su punto. */
type Shape = readonly (readonly [number, number])[];

const BLADE_LEFT: Shape = [
  [-4.5, 0],
  [-1.5, 0],
  [-5, -6],
];
const BLADE_MIDDLE: Shape = [
  [-1.5, 0],
  [1.5, 0],
  [0.5, -8],
];
const BLADE_RIGHT: Shape = [
  [1.5, 0],
  [4.5, 0],
  [5, -6],
];
const DIAMOND = (rx: number, ry: number, dx = 0, dy = 0): Shape => [
  [dx - rx, dy],
  [dx, dy - ry],
  [dx + rx, dy],
  [dx + rx, dy],
  [dx, dy + ry],
  [dx - rx, dy],
];
const CRACK: Shape = [
  [-6, -1],
  [0, 1],
  [-6, 0],
  [0, 1],
  [5, -2],
  [0, 2],
];
const RIPPLE: Shape = [
  [-5, 0],
  [0, -1.2],
  [0, 0],
  [0, -1.2],
  [5, 0],
  [0, 0],
];
const PETAL_COLORS: readonly Rgb[] = [
  [0.95, 0.84, 0.35],
  [0.93, 0.91, 0.86],
];
/** Una brasa entre la ceniza. */
const EMBER: Rgb = [0.98, 0.5, 0.16];

/**
 * Los detalles de la casilla (i, j), siempre los mismos: matas de hierba (y alguna
 * flor), piedrecitas, grietas en la roca, ondas en el agua, escoria y alguna brasa
 * en la ceniza, costra en la lava o burbujas en el agua hirviendo. Solo en algunas
 * casillas.
 */
function addDetails(
  out: MeshBuilder,
  detail: TerrainDetail,
  own: Rgb,
  shade: number,
  i: number,
  j: number,
  corners: readonly Corner[],
  wet: number,
): void {
  const roll = hash(i, j, 2);
  const chance = roll & 255;
  const put = (salt: number, shape: Shape, color: Rgb) => {
    const spot = hash(i, j, salt);
    const u = 0.25 + ((spot & 255) / 255) * 0.5;
    const v = 0.25 + (((spot >>> 8) & 255) / 255) * 0.5;
    const p = mapToWorld(i + u, j + v, heightIn(corners, u, v));
    for (const [dx, dy] of shape) out.point(p.x + dx, p.y + dy, color, shade, i, j, true, wet);
  };
  const darker = (k: number): Rgb => [own[0] * k, own[1] * k, own[2] * k];

  if (detail === 'matas') {
    const tuft = (salt: number) => {
      put(salt, BLADE_LEFT, darker(0.68));
      put(salt, BLADE_RIGHT, darker(0.68));
      put(salt, BLADE_MIDDLE, darker(0.82));
    };
    if (chance < 90) tuft(3);
    if (chance < 25) tuft(4);
    if (((roll >>> 8) & 255) < 18) {
      put(5, DIAMOND(1.6, 1.2), PETAL_COLORS[(roll >>> 16) & 1]!);
    }
  } else if (detail === 'piedras') {
    const pebble = (salt: number) => {
      put(salt, DIAMOND(2.6, 1.6), darker(0.72));
      put(salt, DIAMOND(1.1, 0.7, -0.7, -0.6), darker(1.12));
    };
    if (chance < 70) pebble(3);
    if (chance < 20) pebble(4);
  } else if (detail === 'grietas') {
    if (chance < 100) put(3, CRACK, darker(0.62));
  } else if (detail === 'olas') {
    if (chance < 45) put(3, RIPPLE, darker(1.3));
  } else if (detail === 'brasas') {
    // Escoria más oscura que la ceniza y, de vez en cuando, una brasa.
    if (chance < 60) put(3, DIAMOND(2.4, 1.5), darker(0.62));
    if (chance < 15) put(4, DIAMOND(1.8, 1.1), darker(0.7));
    if (((roll >>> 8) & 255) < 14) put(5, DIAMOND(1.3, 0.8), EMBER);
  } else if (detail === 'costra') {
    // Placas de lava que se enfría: oscuras, laten con la lava.
    if (chance < 110) put(3, DIAMOND(4.5, 2.4), darker(0.42));
    if (chance < 40) put(4, DIAMOND(2.8, 1.5), darker(0.5));
  } else if (chance < 90) {
    // Burbujas: puntos claros, a veces dos.
    put(3, DIAMOND(1.6, 1), darker(1.35));
    if (chance < 35) put(4, DIAMOND(1.1, 0.7), darker(1.45));
  }
}

/** Tablas del puente: cuántas hay a lo largo de cada casilla. */
const DECK_BOARDS = 3;
/** Alto de la barandilla del puente, en píxeles de mundo. */
const RAIL_HEIGHT = 7;

/**
 * El tablero de una casilla de puente, encima de su suelo: un fondo oscuro, tres
 * tablas atravesadas (a lo ancho del puente, que va hacia donde hay más casillas
 * de puente seguidas) y, en los lados sin puente al lado, la barandilla con su poste.
 */
function addDeck(
  out: MeshBuilder,
  map: MapState,
  own: Rgb,
  shade: number,
  i: number,
  j: number,
  corners: readonly Corner[],
): void {
  const char = tileAt(map, i, j);
  const same = (a: number, b: number) =>
    a >= 0 && b >= 0 && a < map.width && b < map.height && tileAt(map, a, b) === char;
  const run = (di: number, dj: number) => {
    let n = 0;
    while (n < 8 && same(i + di * (n + 1), j + dj * (n + 1))) n++;
    return n;
  };
  const alongI = run(1, 0) + run(-1, 0) >= run(0, 1) + run(0, -1);
  // (a lo largo, a lo ancho) del puente → punto del mundo.
  const at = (along: number, across: number) => {
    const [u, v] = alongI ? [along, across] : [across, along];
    return mapToWorld(i + u, j + v, heightIn(corners, u, v));
  };
  const put = (x: number, y: number, color: Rgb) => out.point(x, y, color, shade, i, j, true, 0);
  const quad = (a0: number, a1: number, c0: number, c1: number, color: Rgb, lift = 0) => {
    const p = [at(a0, c0), at(a1, c0), at(a1, c1), at(a0, c1)];
    for (const k of [0, 1, 2, 2, 3, 0]) put(p[k]!.x, p[k]!.y - lift, color);
  };
  const tone = (k: number): Rgb => [own[0] * k, own[1] * k, own[2] * k];

  quad(0, 1, 0, 1, tone(0.5));
  for (let k = 0; k < DECK_BOARDS; k++) {
    const grain = 0.92 + ((hash(i, j, 10 + k) & 255) / 255) * 0.22;
    quad(k / DECK_BOARDS + 0.03, (k + 1) / DECK_BOARDS - 0.03, 0.03, 0.97, tone(grain));
  }
  for (const side of [0, 1]) {
    const [ni, nj] = alongI ? [i, j + (side ? 1 : -1)] : [i + (side ? 1 : -1), j];
    if (same(ni, nj)) continue;
    const edge = side ? 0.94 : 0.06;
    // La viga de arriba y un poste en medio, en madera oscura.
    const a = at(0, edge);
    const b = at(1, edge);
    const top = RAIL_HEIGHT;
    for (const [x, y] of [
      [a.x, a.y - top],
      [b.x, b.y - top],
      [b.x, b.y - top + 2],
      [b.x, b.y - top + 2],
      [a.x, a.y - top + 2],
      [a.x, a.y - top],
    ] as const) {
      put(x, y, tone(0.42));
    }
    const m = at(0.5, edge);
    for (const [x, y] of [
      [m.x - 1.2, m.y],
      [m.x + 1.2, m.y],
      [m.x + 1.2, m.y - top],
      [m.x + 1.2, m.y - top],
      [m.x - 1.2, m.y - top],
      [m.x - 1.2, m.y],
    ] as const) {
      put(x, y, tone(0.36));
    }
  }
}

/** Altura dentro de la casilla en (u, v), de 0 a 1 desde su esquina de arriba. */
function heightIn(corners: readonly Corner[], u: number, v: number): number {
  const [a, b, c, d] = corners.map((corner) => corner[2]) as [number, number, number, number];
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * u * v + d * (1 - u) * v;
}

function normalize([x, y, z]: [number, number, number]): [number, number, number] {
  const len = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / len, y / len, z / len];
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Ruido suave entre 0 y 1 (de valor, interpolado): manchas que abarcan varias casillas. */
export function smoothNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const sx = smooth(x - xi);
  const sy = smooth(y - yi);
  const at = (i: number, j: number) => (hash(i, j, 0) & 1023) / 1023;
  const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
  const bottom = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
  return top + (bottom - top) * sy;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Ruido estable por casilla (y por uso, con `salt`) para que el suelo no sea liso. */
export function hash(i: number, j: number, salt: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
