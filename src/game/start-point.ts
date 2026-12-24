/** Una tropa propia tan cerca (casillas) y la pantalla ya enseña algo al empezar. */
const IN_SIGHT = 12;

/**
 * A dónde mira la cámara al empezar: al centro de la tropa de quien juega. Si está
 * repartida por varios sitios y en el centro no hay nadie (todo negro, sin explorar),
 * a la primera del mapa. Null si no tiene tropa.
 */
export function startPoint(
  units: readonly { owner: number; x: number; y: number }[],
  player: number,
): { x: number; y: number } | null {
  const mine = units.filter((u) => u.owner === player);
  const first = mine[0];
  if (!first) return null;
  const x = mine.reduce((sum, u) => sum + u.x, 0) / mine.length;
  const y = mine.reduce((sum, u) => sum + u.y, 0) / mine.length;
  const seen = mine.some((u) => Math.hypot(u.x - x, u.y - y) <= IN_SIGHT);
  return seen ? { x, y } : { x: first.x, y: first.y };
}
