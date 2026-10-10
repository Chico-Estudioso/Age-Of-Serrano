/** Las 8 direcciones de pantalla, en sentido horario desde el este (y crece hacia abajo). */
export const DIRECTIONS = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** Dirección de pantalla más cercana a un vector (dx, dy) en píxeles de pantalla. */
export function directionFromVector(dx: number, dy: number): Direction {
  const index = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return DIRECTIONS[((index % 8) + 8) % 8] as Direction;
}

/**
 * El atlas solo guarda algunas direcciones; el resto se dibujan reflejando otra.
 * Devuelve la dirección a usar del atlas y si hay que reflejarla en horizontal.
 */
export function resolveDirection(
  direction: Direction,
  available: readonly string[],
  mirrored: Readonly<Record<string, string>>,
): { direction: string; flip: boolean } {
  if (available.includes(direction)) return { direction, flip: false };
  const source = mirrored[direction];
  if (source && available.includes(source)) return { direction: source, flip: true };
  return { direction: available[0] ?? direction, flip: false };
}
