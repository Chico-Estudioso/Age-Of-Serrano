import {
  BufferImageSource,
  Container,
  Geometry,
  Mesh,
  Shader,
  type Spritesheet,
  type UniformGroup,
} from 'pixi.js';
import { VIGNETTE_INNER, VIGNETTE_OUTER, WARM } from './light';
import type { MapState } from '../sim/terrain';
import { scatterChunk } from './scatter';
import { ScatterMesh, scatterShader } from './scatter-mesh';
import {
  buildTerrainChunk,
  CHUNK_SIZE,
  FOG_BRIGHTNESS,
  fogAtCorner,
  type TerrainGeometryData,
  type TerrainLook,
  tileAlbedo,
} from './terrain-geometry';

/** Esquinas por lado de un trozo. */
const CORNERS = CHUNK_SIZE + 1;

/** El brillo de lo explorado pero no visible: por debajo, el agua no se mueve. */
const EXPLORED = FOG_BRIGHTNESS[1];
/** Lo blanca que es la espuma de la orilla en su punto más alto. */
const FOAM = 0.22;
/** Cuánto sube y baja el brillo del agua (en fracción de su color). */
const WATER_SHIMMER = 0.1;
/** Texeles por lado de la textura de ruido (se repite). */
const NOISE_SIZE = 64;
/** Cuánto se tuerce, en casillas, el borde entre dos terrenos. */
const EDGE_WARP = 0.55;
/** Cuánto sube y baja el brillo de la tierra firme con su grano (en fracción de su color). */
const GRAIN = 0.11;
/**
 * En estas texturas el alfa es un dato más (el grano de la casilla, otro número al
 * azar), no una transparencia. Por defecto Pixi multiplica el color por el alfa al
 * subirlas, y el agua profunda y la lava, que lo llevan a 0, saldrían negras.
 */
const RAW = 'no-premultiply-alpha';

/**
 * El agua brilla con dos ondas lentas que se cruzan (de varias casillas de largo:
 * los vértices están a media casilla). En lo explorado pero no visible, quieta.
 * La viñeta (`uVignette`, 0 sin ella) oscurece los bordes de la pantalla según la
 * posición del vértice en ella, como `vignetteShade`.
 */
const VERTEX = /* glsl */ `
in vec2 aPosition;
in vec3 aColor;
in float aFog;
in float aWater;
in float aShore;
in vec3 aGround;
out vec3 vBase;
out vec3 vGround;
out vec3 vLight;
out float vFoam;
out float vDim;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform float uTime;
uniform float uVignette;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  vec2 clip = (mvp * vec3(aPosition, 1.0)).xy;
  gl_Position = vec4(clip, 0.0, 1.0);
  float edge = clamp((length(clip) - ${VIGNETTE_INNER.toFixed(3)}) / ${(VIGNETTE_OUTER - VIGNETTE_INNER).toFixed(3)}, 0.0, 1.0);
  float wave = sin(aPosition.x * 0.021 + aPosition.y * 0.012 + uTime * 1.1)
    + sin(aPosition.y * 0.034 - aPosition.x * 0.008 - uTime * 0.7);
  float seen = clamp((aFog - ${EXPLORED.toFixed(3)}) / ${(1 - EXPLORED).toFixed(3)}, 0.0, 1.0);
  float shimmer = 1.0 + aWater * seen * ${WATER_SHIMMER.toFixed(3)} * 0.5 * wave;
  // Espuma en la orilla: un brillo blanco que va y viene.
  float foam = aShore * seen * ${FOAM.toFixed(3)} * (0.55 + 0.45 * sin(uTime * 1.6 + aPosition.x * 0.04 + aPosition.y * 0.07));
  vBase = aColor;
  vGround = aGround;
  vLight = shimmer * vec3(${WARM.map((c) => c.toFixed(3)).join(', ')});
  vFoam = foam;
  vDim = aFog * (1.0 - uVignette * edge);
}
`;

/**
 * El suelo toma el color de cada píxel de la textura de casillas, no de los
 * vértices: el punto se tuerce con ruido antes de buscar su casilla, así que el
 * borde entre dos terrenos (la hierba y un camino) sale irregular, como pintado, y
 * no en rombos. Encima, un grano fino en la tierra firme. Los detalles (matas,
 * piedras…) llevan su color tal cual.
 */
const FRAGMENT = /* glsl */ `
in vec3 vBase;
in vec3 vGround;
in vec3 vLight;
in float vFoam;
in float vDim;
uniform sampler2D uTiles;
uniform sampler2D uNoise;
uniform vec2 uMapSize;
vec4 tileAt(vec2 c) {
  return texture(uTiles, (clamp(c, vec2(0.0), uMapSize - 1.0) + 0.5) / uMapSize);
}
vec3 albedo(vec2 p) {
  vec4 n1 = texture(uNoise, p / ${NOISE_SIZE.toFixed(1)});
  vec4 n2 = texture(uNoise, p * 2.7 / ${NOISE_SIZE.toFixed(1)} + 0.31);
  vec4 n3 = texture(uNoise, p * 0.41 / ${NOISE_SIZE.toFixed(1)} + 0.71);
  vec2 warp = (n1.rg - 0.5) * 1.2 + (n2.ba - 0.5) * 0.6 + (n3.gr - 0.5) * 0.9;
  vec2 q = p + warp * ${EDGE_WARP.toFixed(3)} - 0.5;
  vec2 i0 = floor(q);
  vec2 f = smoothstep(0.22, 0.78, q - i0);
  vec4 c = mix(
    mix(tileAt(i0), tileAt(i0 + vec2(1.0, 0.0)), f.x),
    mix(tileAt(i0 + vec2(0.0, 1.0)), tileAt(i0 + vec2(1.0, 1.0)), f.x),
    f.y);
  float fine = texture(uNoise, p * 7.0 / ${NOISE_SIZE.toFixed(1)} + 0.17).g
    + 0.6 * texture(uNoise, p * 17.0 / ${NOISE_SIZE.toFixed(1)} + 0.53).b - 0.8;
  return c.rgb * (1.0 + fine * c.a * ${GRAIN.toFixed(3)});
}
void main() {
  vec3 base = vGround.z > 0.0 ? albedo(vGround.xy) * vGround.z : vBase;
  gl_FragColor = vec4(min(base * vLight + vec3(vFoam), vec3(1.0)) * vDim, 1.0);
}
`;

interface Chunk {
  i0: number;
  j0: number;
  data: TerrainGeometryData;
  /** Brillo de la niebla de cada vértice (1 sin niebla); lo multiplica el shader. */
  fog: Float32Array;
  mesh: Mesh<Geometry, Shader>;
  /** Matas, flores, piedras…; null si no hay hoja con que dibujarlas. */
  scatter: ScatterMesh | null;
}

/**
 * Terreno con relieve: una malla de color por vértice por cada trozo de 32 x 32
 * casillas. La niebla va aparte, un brillo por vértice: cambiarla solo sube eso.
 * Encima del suelo de todos los trozos, los detalles dibujados (`scatter`), por
 * debajo de unidades y edificios: nunca tapan a nadie.
 */
export class TerrainView extends Container {
  private readonly chunks: Chunk[] = [];
  /** El color de cada casilla (`tileAlbedo`), que el shader lee píxel a píxel. */
  private readonly albedo: Uint8Array<ArrayBuffer>;
  private readonly tiles: BufferImageSource;
  private readonly shader: Shader;
  private readonly details = new Container();
  private readonly detailShader: Shader | null;
  /** La niebla en cada esquina del trozo que se está poniendo al día. */
  private readonly cornerFog = new Float32Array(CORNERS * CORNERS);
  private previous: Uint8Array | null = null;

  constructor(
    private map: MapState,
    private readonly looks: Readonly<Record<string, TerrainLook>>,
    /** La hoja `detalles-suelo`; sin ella, el suelo sale sin matas ni piedras dibujadas. */
    private readonly detailSheet: Spritesheet | null = null,
  ) {
    super();
    this.albedo = tileAlbedo(map, looks);
    this.tiles = new BufferImageSource({
      resource: this.albedo,
      width: map.width,
      height: map.height,
      format: 'rgba8unorm',
      scaleMode: 'nearest',
      addressMode: 'clamp-to-edge',
      autoGenerateMipmaps: false,
      alphaMode: RAW,
    });
    this.shader = Shader.from({
      gl: { vertex: VERTEX, fragment: FRAGMENT, preferredFragmentPrecision: 'highp' },
      resources: {
        frame: {
          uTime: { value: 0, type: 'f32' },
          uVignette: { value: 0, type: 'f32' },
          uMapSize: { value: new Float32Array([map.width, map.height]), type: 'vec2<f32>' },
        },
        uTiles: this.tiles,
        uNoise: noiseSource(),
      },
    });
    this.detailShader = detailSheet
      ? scatterShader(detailSheet, this.shader.resources.frame as UniformGroup)
      : null;
    for (let j0 = 0; j0 < map.height; j0 += CHUNK_SIZE) {
      for (let i0 = 0; i0 < map.width; i0 += CHUNK_SIZE) {
        const data = buildTerrainChunk(map, looks, i0, j0);
        const fog = new Float32Array(data.tile.length).fill(1);
        const mesh = new Mesh({ geometry: geometryOf(data, fog), shader: this.shader });
        this.chunks.push({ i0, j0, data, fog, mesh, scatter: this.scatterOf(i0, j0) });
        this.addChild(mesh);
      }
    }
    this.addChild(this.details);
  }

  /**
   * Oscurece el terreno según la visibilidad (0 oculto, 1 explorado, 2 visible) de
   * cada casilla. Solo vuelve a subir a la GPU los trozos en los que algo ha cambiado.
   */
  applyFog(levels: Uint8Array): void {
    const { width, height } = this.map;
    for (const chunk of this.chunks) {
      if (this.previous && !this.changedAround(chunk, levels, this.previous)) continue;
      // Una vez por esquina; el centro de una casilla es la media de sus cuatro (fogAtTile).
      const grid = this.cornerFog;
      for (let cj = 0; cj < CORNERS; cj++) {
        for (let ci = 0; ci < CORNERS; ci++) {
          grid[cj * CORNERS + ci] = fogAtCorner(
            levels,
            width,
            height,
            chunk.i0 + ci,
            chunk.j0 + cj,
          );
        }
      }
      const { corners, tile } = chunk.data;
      for (let v = 0; v < tile.length; v++) {
        const k = (corners[v * 2 + 1]! - chunk.j0) * CORNERS + (corners[v * 2]! - chunk.i0);
        chunk.fog[v] = tile[v]
          ? (grid[k]! + grid[k + 1]! + grid[k + CORNERS]! + grid[k + CORNERS + 1]!) / 4
          : grid[k]!;
      }
      chunk.mesh.geometry.getAttribute('aFog').buffer.update();
      chunk.scatter?.applyFog((i, j) => {
        const k = (j - chunk.j0) * CORNERS + (i - chunk.i0);
        return (grid[k]! + grid[k + 1]! + grid[k + CORNERS]! + grid[k + CORNERS + 1]!) / 4;
      });
    }
    this.previous = levels.slice();
  }

  /** Mueve las ondas del agua: `seconds` es el tiempo que lleva en pantalla. */
  animate(seconds: number): void {
    // Vuelta cada hora larga: que el seno no pierda precisión en partidas eternas.
    this.uniforms.uTime = seconds % 3600;
  }

  /** Viñeta en los bordes de la pantalla: cuánto oscurece en las esquinas (0, nada). */
  setVignette(alpha: number): void {
    this.uniforms.uVignette = alpha;
  }

  private get uniforms(): { uTime: number; uVignette: number } {
    return (this.shader.resources.frame as { uniforms: { uTime: number; uVignette: number } })
      .uniforms;
  }

  /**
   * El mapa ha cambiado (en el editor) entre las casillas (i0, j0) y (i1, j1),
   * ambas incluidas: rehace los trozos que las tocan. Sin niebla.
   */
  update(map: MapState, i0: number, j0: number, i1: number, j1: number): void {
    this.map = map;
    tileAlbedo(map, this.looks, this.albedo, [i0, j0, i1, j1]);
    this.tiles.update();
    for (const chunk of this.chunks) {
      // Una esquina cambiada toca también a las casillas de al lado (y su color, a sus esquinas).
      if (chunk.i0 > i1 + 2 || chunk.i0 + CHUNK_SIZE < i0 - 2) continue;
      if (chunk.j0 > j1 + 2 || chunk.j0 + CHUNK_SIZE < j0 - 2) continue;
      const data = buildTerrainChunk(map, this.looks, chunk.i0, chunk.j0);
      const old = chunk.mesh.geometry;
      chunk.data = data;
      chunk.fog = new Float32Array(data.tile.length).fill(1);
      // Los detalles cambian con el terreno: el número de vértices también.
      chunk.mesh.geometry = geometryOf(data, chunk.fog);
      old.destroy();
      chunk.scatter?.destroy();
      chunk.scatter = this.scatterOf(chunk.i0, chunk.j0);
    }
    this.previous = null;
  }

  /** Los detalles dibujados del trozo que empieza en (i0, j0). */
  private scatterOf(i0: number, j0: number): ScatterMesh | null {
    if (!this.detailSheet || !this.detailShader) return null;
    const items = scatterChunk(this.map, this.looks, i0, j0);
    return new ScatterMesh(this.detailSheet, this.detailShader, items, this.details);
  }

  /** ¿Ha cambiado alguna casilla del trozo o de su borde (las esquinas mezclan vecinas)? */
  private changedAround(chunk: Chunk, now: Uint8Array, before: Uint8Array): boolean {
    const { width, height } = this.map;
    const j1 = Math.min(chunk.j0 + CHUNK_SIZE + 1, height);
    const i1 = Math.min(chunk.i0 + CHUNK_SIZE + 1, width);
    for (let j = Math.max(0, chunk.j0 - 1); j < j1; j++) {
      for (let i = Math.max(0, chunk.i0 - 1); i < i1; i++) {
        if (now[j * width + i] !== before[j * width + i]) return true;
      }
    }
    return false;
  }
}

function geometryOf(data: TerrainGeometryData, fog: Float32Array): Geometry {
  return new Geometry({
    attributes: {
      aPosition: { buffer: data.positions, format: 'float32x2' },
      aColor: { buffer: data.colors, format: 'float32x3' },
      aFog: { buffer: fog, format: 'float32' },
      aWater: { buffer: data.water, format: 'float32' },
      aShore: { buffer: data.shore, format: 'float32' },
      aGround: { buffer: data.ground, format: 'float32x3' },
    },
    indexBuffer: data.indices,
  });
}

let noise: BufferImageSource | null = null;

/**
 * Ruido de valor que se repite: cada texel, cuatro números al azar (siempre los
 * mismos), y el filtro lineal los suaviza entre texeles. Una para todos los mapas.
 */
function noiseSource(): BufferImageSource {
  if (noise) return noise;
  const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  let seed = 0x9e3779b9;
  for (let k = 0; k < data.length; k++) {
    // xorshift32: el mismo ruido en cada partida y en cada navegador.
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    data[k] = (seed >>> 24) & 255;
  }
  noise = new BufferImageSource({
    resource: data,
    width: NOISE_SIZE,
    height: NOISE_SIZE,
    format: 'rgba8unorm',
    scaleMode: 'linear',
    addressMode: 'repeat',
    autoGenerateMipmaps: false,
    alphaMode: RAW,
  });
  return noise;
}
