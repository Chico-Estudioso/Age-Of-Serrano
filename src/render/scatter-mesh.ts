import {
  type Container,
  Geometry,
  Mesh,
  Shader,
  type Spritesheet,
  type Texture,
  type UniformGroup,
} from 'pixi.js';
import { VIGNETTE_INNER, VIGNETTE_OUTER, WARM } from './light';
import type { ScatterItem } from './scatter';

/** La hoja con los detalles del suelo (art/detalles-suelo). */
export const SCATTER_SPRITE = 'detalles-suelo';

/** La misma luz, niebla y viñeta que el terreno que tienen debajo. */
const VERTEX = /* glsl */ `
in vec2 aPosition;
in vec2 aUV;
in float aFog;
out vec2 vUV;
out float vDim;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform float uVignette;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  vec2 clip = (mvp * vec3(aPosition, 1.0)).xy;
  gl_Position = vec4(clip, 0.0, 1.0);
  float edge = clamp((length(clip) - ${VIGNETTE_INNER.toFixed(3)}) / ${(VIGNETTE_OUTER - VIGNETTE_INNER).toFixed(3)}, 0.0, 1.0);
  vUV = aUV;
  vDim = aFog * (1.0 - uVignette * edge);
}
`;

const FRAGMENT = /* glsl */ `
in vec2 vUV;
in float vDim;
uniform sampler2D uTexture;
void main() {
  vec4 c = texture(uTexture, vUV);
  gl_FragColor = vec4(min(c.rgb * vec3(${WARM.map((c) => c.toFixed(3)).join(', ')}), vec3(1.0)) * vDim, c.a);
}
`;

/** El dibujo de una variante de un detalle; null si la hoja no lo tiene. */
function textureOf(sheet: Spritesheet, item: ScatterItem): Texture | null {
  const frames = sheet.animations[`${SCATTER_SPRITE}/${item.sprite}/S`];
  return frames?.[item.roll % frames.length] ?? null;
}

/** Los detalles de un trozo del mapa, en una sola malla: se dibujan de una vez. */
export class ScatterMesh {
  private readonly fog: Float32Array;
  private readonly items: readonly ScatterItem[];
  private readonly mesh: Mesh<Geometry, Shader>;

  constructor(sheet: Spritesheet, shader: Shader, items: readonly ScatterItem[], layer: Container) {
    const drawn = items.flatMap((item) => {
      const texture = textureOf(sheet, item);
      return texture ? [{ item, texture }] : [];
    });
    this.items = drawn.map((d) => d.item);
    const positions = new Float32Array(drawn.length * 8);
    const uvs = new Float32Array(drawn.length * 8);
    const indices = new Uint16Array(drawn.length * 6);
    this.fog = new Float32Array(drawn.length * 4).fill(1);
    for (const [n, { item, texture }] of drawn.entries()) {
      const { frame, orig, trim, source } = texture;
      const anchor = texture.defaultAnchor ?? { x: 0.5, y: 0.5 };
      // Al píxel, como el resto del arte.
      const x = Math.round(item.x - anchor.x * orig.width) + (trim?.x ?? 0);
      const y = Math.round(item.y - anchor.y * orig.height) + (trim?.y ?? 0);
      const [w, h] = [frame.width, frame.height];
      positions.set([x, y, x + w, y, x + w, y + h, x, y + h], n * 8);
      const [left, v0] = [frame.x / source.width, frame.y / source.height];
      const [right, v1] = [(frame.x + w) / source.width, (frame.y + h) / source.height];
      const [u0, u1] = item.flip ? [right, left] : [left, right];
      uvs.set([u0, v0, u1, v0, u1, v1, u0, v1], n * 8);
      indices.set(
        [0, 1, 2, 0, 2, 3].map((k) => n * 4 + k),
        n * 6,
      );
    }
    const geometry = new Geometry({
      attributes: {
        aPosition: { buffer: positions, format: 'float32x2' },
        aUV: { buffer: uvs, format: 'float32x2' },
        aFog: { buffer: this.fog, format: 'float32' },
      },
      indexBuffer: indices,
    });
    this.mesh = new Mesh({ geometry, shader });
    this.mesh.visible = drawn.length > 0;
    layer.addChild(this.mesh);
  }

  /** Oscurece cada detalle como su casilla. */
  applyFog(fogAt: (i: number, j: number) => number): void {
    if (this.items.length === 0) return;
    for (const [n, item] of this.items.entries()) {
      this.fog.fill(fogAt(item.i, item.j), n * 4, n * 4 + 4);
    }
    this.mesh.geometry.getAttribute('aFog').buffer.update();
  }

  destroy(): void {
    const { geometry } = this.mesh;
    this.mesh.destroy();
    geometry.destroy();
  }
}

/** El shader de los detalles; `frame` son los uniformes del terreno, que comparten la viñeta. */
export function scatterShader(sheet: Spritesheet, frame: UniformGroup): Shader {
  return Shader.from({
    gl: { vertex: VERTEX, fragment: FRAGMENT },
    resources: { frame, uTexture: sheet.textureSource },
  });
}
