import { DIFFICULTIES, type Difficulty } from '../sim/ai';
import type { PlayerSetup } from '../sim/world';

/**
 * Dificultad de la IA que pide la dirección (`?ia=facil|normal|dificil`), o null
 * con `?ia=no` (todos son personas). Sin `?ia=`, normal.
 */
export function aiDifficultyFrom(search: string): Difficulty | null {
  const value = new URLSearchParams(search).get('ia');
  if (value === 'no') return null;
  return DIFFICULTIES.find((d) => d === value) ?? 'normal';
}

/** Los jugadores de la partida: el que mira es una persona; los demás, la IA. */
export function withAi(
  players: readonly PlayerSetup[],
  viewer: number,
  difficulty: Difficulty | null,
): PlayerSetup[] {
  return players.map((p) => ({ ...p, ai: p.id === viewer ? null : difficulty }));
}
