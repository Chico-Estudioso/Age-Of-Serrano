import { AlphaFilter, Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { LayeredSprite } from './layered-sprite';

/**
 * Lo opaca que es cada sombra dentro de su capa. Lo oscuras que se ven lo pone la
 * capa entera (`LAYER_ALPHA`): dos sombras que se pisan no se oscurecen el doble.
 */
export const SHADOW_ALPHA = 1;
/** Lo oscura que es la capa de las sombras sobre el suelo. */
export const LAYER_ALPHA = 0.34;
/**
 * Hacia dónde cae la sombra de contacto (la mancha a los pies), en fracción de su
 * radio: el sol está arriba a la izquierda (como en el sombreado del terreno),
 * así que cae abajo a la derecha.
 */
const OFFSET = { x: 0.14, y: 0.08 };
/** Lo opaca que es la mancha de contacto bajo una unidad (encima va su silueta). */
const CONTACT = 0.75;
/** Lo larga que es la silueta en el suelo respecto a lo alta que es (de pie, 1). */
const SQUASH = 0.42;
/** Cuánto se inclina la silueta hacia la derecha (radianes): el sol, arriba a la izquierda. */
const LEAN = 0.95;
/** Lo que se ve de alto de un edificio que echa sombra (de lo alto de su dibujo). */
const WALL = 0.55;

/**
 * La capa de las sombras: cada sombra se dibuja opaca y la capa entera se pone
 * medio transparente. Va debajo de las unidades. Sin desenfoque: costaba la mitad
 * de los fotogramas, y con el pixel art una sombra nítida queda bien.
 */
export function makeShadowLayer(): Container {
  const layer = new Container();
  layer.filters = [new AlphaFilter({ alpha: LAYER_ALPHA })];
  return layer;
}

let texture: Texture | null = null;

/** Una elipse difuminada, del negro al transparente: se hace una vez y la comparten todas. */
function shadowTexture(): Texture {
  if (texture) return texture;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
  gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.8)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture = Texture.from(canvas);
  return texture;
}

/**
 * Mancha de sombra en el suelo de algo de `rx` píxeles de mundo de radio (de alto,
 * la mitad: el suelo es isométrico 2:1), un poco hacia donde no da el sol.
 * `reach` alarga ese desplazamiento.
 */
export function makeShadow(rx: number, reach = 1): Sprite {
  const shadow = new Sprite(shadowTexture());
  shadow.anchor.set(0.5);
  shadow.width = rx * 2;
  shadow.height = rx;
  shadow.position.set(Math.round(rx * OFFSET.x * reach), Math.round(rx * OFFSET.y * reach));
  return shadow;
}

/**
 * La silueta de un dibujo tumbada en el suelo, hacia abajo a la derecha: la
 * sombra que echa con el sol arriba a la izquierda. Copia sus capas (la base y
 * la del equipo, que no se pisan) en negro.
 */
export class CastShadow extends Container {
  private readonly layers = [new Sprite(), new Sprite()];

  constructor() {
    super();
    for (const layer of this.layers) {
      layer.tint = 0x000000;
      this.addChild(layer);
    }
    this.skew.x = LEAN;
  }

  /** Toma el fotograma que enseña ahora `from` (y si va reflejado). */
  copy(from: LayeredSprite): void {
    const textures = from.silhouette();
    this.layers.forEach((layer, k) => {
      const frame = textures[k];
      if (!frame || layer.texture === frame) return;
      layer.texture = frame;
      layer.anchor.copyFrom(frame.defaultAnchor ?? { x: 0, y: 0 });
    });
    this.scale.set(from.scale.x, -Math.abs(from.scale.y) * SQUASH);
  }
}

/**
 * La sombra de una unidad, puesta a sus pies: una mancha de contacto y su silueta
 * tumbada (`follow` la pone al día con su fotograma).
 */
export class UnitShadow extends Container {
  private readonly cast = new CastShadow();

  constructor(rx: number) {
    super();
    const contact = makeShadow(rx);
    contact.alpha = CONTACT;
    this.addChild(contact, this.cast);
  }

  follow(from: LayeredSprite): void {
    this.cast.copy(from);
  }
}

/**
 * La sombra de un edificio de `w` x `h` casillas cuyo dibujo sube `top` px por
 * encima de su centro: su planta en el suelo, alargada hacia abajo a la derecha
 * según lo alto que es. Con el origen en el centro de la planta.
 */
export function makeBuildingShadow(
  corners: readonly { x: number; y: number }[],
  top: number,
): Graphics {
  const length = Math.max(0, top) * WALL * SQUASH;
  const dx = Math.sin(LEAN) * length;
  const dy = Math.cos(LEAN) * length;
  const hull = convexHull([...corners, ...corners.map((p) => ({ x: p.x + dx, y: p.y + dy }))]);
  return new Graphics().poly(hull.flatMap((p) => [p.x, p.y])).fill({ color: 0x000000 });
}

/** Envolvente convexa de unos puntos (cadena monótona), en orden. */
export function convexHull(
  points: readonly { x: number; y: number }[],
): { x: number; y: number }[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  const cross = (
    o: { x: number; y: number },
    a: { x: number; y: number },
    b: { x: number; y: number },
  ) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: { x: number; y: number }[]) => {
    const out: { x: number; y: number }[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2]!, out[out.length - 1]!, p) <= 0)
        out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/**
 * Los tipos que no echan sombra: los edificios que se pisan (la granja) y los
 * recursos que se pisan o están bajo el agua (la carne, los peces).
 */
export function flatKinds(
  buildings: readonly { id: string; blocking?: boolean | undefined }[],
  nodes: readonly { id: string; blocking?: boolean | undefined; water?: boolean | undefined }[],
): Set<string> {
  return new Set([
    ...buildings.filter((b) => b.blocking === false).map((b) => b.id),
    ...nodes.filter((n) => n.blocking === false || n.water === true).map((n) => n.id),
  ]);
}
