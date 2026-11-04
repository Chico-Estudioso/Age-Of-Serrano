import { Container, Geometry, Mesh, Shader } from 'pixi.js';
import { VIGNETTE_INNER, VIGNETTE_OUTER, WARM } from './light';
import type { MapState } from '../sim/terrain';
import {
  buildTerrainChunk,
  CHUNK_SIZE,
  FOG_BRIGHTNESS,
  fogAtCorner,
  type TerrainGeometryData,
  type TerrainLook,
} from './terrain-geometry';

/** Esquinas por lado de un trozo. */
const CORNERS = CHUNK_SIZE + 1;

/** El brillo de lo explorado pero no visible: por debajo, el agua no se mueve. */
const EXPLORED = FOG_BRIGHTNESS[1];
/** Lo blanca que es la espuma de la orilla en su punto más alto. */
const FOAM = 0.22;
/** Cuánto sube y baja el brillo del agua (en fracción de su color). */
const WATER_SHIMMER = 0.1;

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
out vec3 vColor;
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
  vColor = min(aColor * shimmer * vec3(${WARM.map((c) => c.toFixed(3)).join(', ')}) + vec3(foam), vec3(1.0)) * aFog
    * (1.0 - uVignette * edge);
}
`;

const FRAGMENT = /* glsl */ `
in vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor, 1.0);
}
`;

interface Chunk {
  i0: number;
  j0: number;
  data: TerrainGeometryData;
  /** Brillo de la niebla de cada vértice (1 sin niebla); lo multiplica el shader. */
  fog: Float32Array;
  mesh: Mesh<Geometry, Shader>;
}

/**
 * Terreno con relieve: una malla de color por vértice por cada trozo de 32 x 32
 * casillas. La niebla va aparte, un brillo por vértice: cambiarla solo sube eso.
 */
export class TerrainView extends Container {
  private readonly chunks: Chunk[] = [];
  private readonly shader = Shader.from({
    gl: { vertex: VERTEX, fragment: FRAGMENT },
    resources: {
      frame: { uTime: { value: 0, type: 'f32' }, uVignette: { value: 0, type: 'f32' } },
    },
  });
  /** La niebla en cada esquina del trozo que se está poniendo al día. */
  private readonly cornerFog = new Float32Array(CORNERS * CORNERS);
  private previous: Uint8Array | null = null;

  constructor(
    private map: MapState,
    private readonly looks: Readonly<Record<string, TerrainLook>>,
  ) {
    super();
    for (let j0 = 0; j0 < map.height; j0 += CHUNK_SIZE) {
      for (let i0 = 0; i0 < map.width; i0 += CHUNK_SIZE) {
        const data = buildTerrainChunk(map, looks, i0, j0);
        const fog = new Float32Array(data.tile.length).fill(1);
        const mesh = new Mesh({ geometry: geometryOf(data, fog), shader: this.shader });
        this.chunks.push({ i0, j0, data, fog, mesh });
        this.addChild(mesh);
      }
    }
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
    }
    this.previous = null;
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
    },
    indexBuffer: data.indices,
  });
}
