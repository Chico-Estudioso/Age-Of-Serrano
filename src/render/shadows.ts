import { Sprite, Texture } from 'pixi.js';

/** Lo oscura que es una sombra en su centro. */
export const SHADOW_ALPHA = 0.32;
/**
 * Hacia dónde cae la sombra, en fracción de su radio: el sol está arriba a la
 * izquierda (como en el sombreado del terreno), así que cae abajo a la derecha.
 */
const OFFSET = { x: 0.14, y: 0.08 };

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
 * Sombra en el suelo de algo de `rx` píxeles de mundo de radio (de alto, la mitad:
 * el suelo es isométrico 2:1). Se coloca con `placeShadow`.
 */
export function makeShadow(rx: number): Sprite {
  const shadow = new Sprite(shadowTexture());
  shadow.anchor.set(0.5);
  shadow.width = rx * 2;
  shadow.height = rx;
  shadow.alpha = SHADOW_ALPHA;
  return shadow;
}

/**
 * Pone la sombra bajo los pies de algo que está en (x, y), un poco hacia donde no
 * da el sol; `reach` alarga ese desplazamiento (lo alto echa la sombra más lejos).
 */
export function placeShadow(shadow: Sprite, x: number, y: number, reach = 1): void {
  const rx = shadow.width / 2;
  shadow.position.set(Math.round(x + rx * OFFSET.x * reach), Math.round(y + rx * OFFSET.y * reach));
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
