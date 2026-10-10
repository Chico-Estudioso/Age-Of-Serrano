import { Container, Geometry, Mesh, Shader } from 'pixi.js';
import type { MapState } from '../sim/terrain';
import { buildTerrainChunk, CHUNK_SIZE, type TerrainLook } from './terrain-geometry';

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

/** Terreno con relieve: una malla de color por vértice por cada trozo de 32 x 32 casillas. */
export class TerrainView extends Container {
  constructor(map: MapState, looks: Readonly<Record<string, TerrainLook>>) {
    super();
    const shader = Shader.from({ gl: { vertex: VERTEX, fragment: FRAGMENT } });
    for (let j0 = 0; j0 < map.height; j0 += CHUNK_SIZE) {
      for (let i0 = 0; i0 < map.width; i0 += CHUNK_SIZE) {
        const data = buildTerrainChunk(map, looks, i0, j0);
        const geometry = new Geometry({
          attributes: {
            aPosition: { buffer: data.positions, format: 'float32x2' },
            aColor: { buffer: data.colors, format: 'float32x3' },
          },
          indexBuffer: data.indices,
        });
        this.addChild(new Mesh({ geometry, shader }));
      }
    }
  }
}
