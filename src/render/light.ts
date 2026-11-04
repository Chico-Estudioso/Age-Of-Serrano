/**
 * Luz de la tarde: un poco más de rojo y menos azul. El terreno lo multiplica en
 * su shader y los dibujos (unidades, edificios, recursos) lo llevan de tinte.
 */
export const WARM: readonly [number, number, number] = [1.04, 1, 0.92];
/** El mismo tono como tinte de un sprite (no puede pasar de 255: el rojo se queda). */
export const WARM_TINT = 0xfff6eb;
/** Lo oscuras que quedan las esquinas de la pantalla con la viñeta. */
export const VIGNETTE_ALPHA = 0.32;
/**
 * Dónde empieza y dónde acaba de oscurecer, en distancia al centro de la pantalla
 * (1 es el borde de en medio de cada lado; las esquinas están a 1,41).
 */
export const VIGNETTE_INNER = 0.55;
export const VIGNETTE_OUTER = 1.42;

/**
 * Viñeta suave en los bordes: lo que queda de luz en un punto de la pantalla, en
 * coordenadas de -1 a 1 desde el centro. La hace el shader del terreno con la misma
 * cuenta, por vértice: un sprite encima de todo costaba una pasada más por fotograma.
 */
export function vignetteShade(x: number, y: number, alpha = VIGNETTE_ALPHA): number {
  const r = Math.hypot(x, y);
  const edge = Math.min(1, Math.max(0, (r - VIGNETTE_INNER) / (VIGNETTE_OUTER - VIGNETTE_INNER)));
  return 1 - alpha * edge;
}

/** Brillo del rombo o el anillo de lo elegido: sube y baja despacio entre 0,7 y 1. */
export function selectionPulse(ms: number): number {
  return 0.85 + 0.15 * Math.sin((ms / 1000) * Math.PI * 1.2);
}
