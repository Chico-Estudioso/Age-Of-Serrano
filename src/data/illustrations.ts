/**
 * Las ilustraciones de las cinemáticas: imágenes pintadas a pantalla completa
 * (`public/ilustraciones/<nombre>.jpg`, o subidas al navegador con esa ruta).
 */

/** Lo más grande que se guarda una (px): la pantalla del iPad y la de un portátil caben. */
export const ILLUSTRATION_SIZE = { width: 1920, height: 1080 } as const;

/** Dirección de una ilustración. */
export function illustrationUrl(image: string): string {
  return `ilustraciones/${image}.jpg`;
}
