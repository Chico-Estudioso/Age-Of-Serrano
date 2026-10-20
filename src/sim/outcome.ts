import type { Rules } from './rules';
import type { World } from './world';

/** Cómo va la partida para un jugador. */
export type Outcome = 'victoria' | 'derrota';

/**
 * ¿Ha perdido el jugador? Cuando no le queda ningún edificio ni ninguna unidad
 * que se pueda atacar (el ganado no cuenta), como la conquista de Age of Empires.
 */
export function isDefeated(world: World, rules: Rules, player: number): boolean {
  if (world.buildings.some((b) => b.owner === player)) return false;
  return !world.units.some((u) => u.owner === player && rules.units[u.kind]?.hp);
}

/**
 * Victoria si han perdido todos los demás jugadores; derrota si ha perdido él;
 * null mientras se sigue jugando.
 */
export function outcomeFor(world: World, rules: Rules, player: number): Outcome | null {
  if (isDefeated(world, rules, player)) return 'derrota';
  const others = world.players.filter((p) => p.id !== player);
  if (others.length > 0 && others.every((p) => isDefeated(world, rules, p.id))) return 'victoria';
  return null;
}
