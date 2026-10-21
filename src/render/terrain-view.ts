import { Container, Geometry, Mesh, Shader } from 'pixi.js';
import type { MapState } from '../sim/terrain';
import { buildTerrainChunk, CHUNK_SIZE, fogAtCorner, type TerrainLook } from './terrain-geometry';

const VERTEX = /* glsl */ `
in vec2 aPosition;
in vec3 aColor;
out vec3 vColor;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vColor = aColor;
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
  positions: Float32Array;
  base: Float32Array;
  corners: Uint16Array;
  colors: Float32Array;
  geometry: Geometry;
}

/** Terreno con relieve: una malla de color por vértice por cada trozo de 32 x 32 casillas. */
export class TerrainView extends Container {
  private readonly chunks: Chunk[] = [];
  private previous: Uint8Array | null = null;

  constructor(
    private map: MapState,
    private readonly looks: Readonly<Record<string, TerrainLook>>,
  ) {
    super();
    const shader = Shader.from({ gl: { vertex: VERTEX, fragment: FRAGMENT } });
    for (let j0 = 0; j0 < map.height; j0 += CHUNK_SIZE) {
      for (let i0 = 0; i0 < map.width; i0 += CHUNK_SIZE) {
        const data = buildTerrainChunk(map, looks, i0, j0);
        const colors = data.colors.slice();
        const geometry = new Geometry({
          attributes: {
            aPosition: { buffer: data.positions, format: 'float32x2' },
            aColor: { buffer: colors, format: 'float32x3' },
          },
          indexBuffer: data.indices,
        });
        this.chunks.push({
          i0,
          j0,
          positions: data.positions,
          base: data.colors,
          corners: data.corners,
          colors,
          geometry,
        });
        this.addChild(new Mesh({ geometry, shader }));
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
      for (let v = 0; v < chunk.corners.length / 2; v++) {
        const f = fogAtCorner(
          levels,
          width,
          height,
          chunk.corners[v * 2]!,
          chunk.corners[v * 2 + 1]!,
        );
        chunk.colors[v * 3] = chunk.base[v * 3]! * f;
        chunk.colors[v * 3 + 1] = chunk.base[v * 3 + 1]! * f;
        chunk.colors[v * 3 + 2] = chunk.base[v * 3 + 2]! * f;
      }
      chunk.geometry.getAttribute('aColor').buffer.update();
    }
    this.previous = levels.slice();
  }

  /**
   * El mapa ha cambiado (en el editor) entre las casillas (i0, j0) y (i1, j1),
   * ambas incluidas: rehace los trozos que las tocan. Sin niebla.
   */
  update(map: MapState, i0: number, j0: number, i1: number, j1: number): void {
    this.map = map;
    for (const chunk of this.chunks) {
      // Una esquina cambiada toca también a las casillas de al lado.
      if (chunk.i0 > i1 + 1 || chunk.i0 + CHUNK_SIZE < i0 - 1) continue;
      if (chunk.j0 > j1 + 1 || chunk.j0 + CHUNK_SIZE < j0 - 1) continue;
      const data = buildTerrainChunk(map, this.looks, chunk.i0, chunk.j0);
      chunk.positions.set(data.positions);
      chunk.base.set(data.colors);
      chunk.colors.set(data.colors);
      chunk.geometry.getAttribute('aPosition').buffer.update();
      chunk.geometry.getAttribute('aColor').buffer.update();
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
