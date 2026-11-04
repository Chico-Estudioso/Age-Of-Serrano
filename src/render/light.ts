import { Sprite, Texture } from 'pixi.js';

/**
 * Luz de la tarde: un poco más de rojo y menos azul. El terreno lo multiplica en
 * su shader y los dibujos (unidades, edificios, recursos) lo llevan de tinte.
 */
export const WARM: readonly [number, number, number] = [1.04, 1, 0.92];
/** El mismo tono como tinte de un sprite (no puede pasar de 255: el rojo se queda). */
export const WARM_TINT = 0xfff6eb;
/** Lo oscuras que quedan las esquinas de la pantalla con la viñeta. */
export const VIGNETTE_ALPHA = 0.32;

let vignette: Texture | null = null;

/** Un degradado redondo: transparente en el centro y negro en los bordes. */
function vignetteTexture(): Texture {
  if (vignette) return vignette;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, half * 0.55, half, half, half * 1.42);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  vignette = Texture.from(canvas);
  return vignette;
}

/**
 * Viñeta suave en los bordes de la pantalla: un solo sprite estirado encima del
 * mapa (no una capa de la página encima del lienzo). Se ajusta con `fitVignette`.
 */
export function makeVignette(width: number, height: number, texture?: Texture): Sprite {
  const sprite = new Sprite(texture ?? vignetteTexture());
  sprite.alpha = VIGNETTE_ALPHA;
  sprite.eventMode = 'none';
  fitVignette(sprite, width, height);
  return sprite;
}

export function fitVignette(sprite: Sprite, width: number, height: number): void {
  sprite.position.set(0, 0);
  sprite.width = width;
  sprite.height = height;
}

/** Brillo del rombo o el anillo de lo elegido: sube y baja despacio entre 0,7 y 1. */
export function selectionPulse(ms: number): number {
  return 0.85 + 0.15 * Math.sin((ms / 1000) * Math.PI * 1.2);
}
