import { nextFloat, seedRng } from '../sim/rng';
import type { UnitSpawn } from '../sim/world';

/** Máximo de unidades extra que admite el modo de estrés (`?estres=N`). */
export const MAX_STRESS_UNITS = 1000;

/** Lee `?estres=N` de la URL: número de unidades extra para medir rendimiento. */
export function stressCountFrom(search: string): number {
  const value = Number.parseInt(new URLSearchParams(search).get('estres') ?? '', 10);
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), MAX_STRESS_UNITS) : 0;
}

/**
 * Unidades extra repartidas entre los jugadores en puntos libres al azar de un
 * mapa de `width` x `height` (semilla fija: siempre las mismas posiciones).
 */
export function stressSpawns(
  width: number,
  height: number,
  free: (x: number, y: number) => boolean,
  players: readonly number[],
  count: number,
  kind = 'soldado',
): UnitSpawn[] {
  const rng = seedRng(300);
  const spawns: UnitSpawn[] = [];
  for (let attempts = 0; spawns.length < count && attempts < count * 50; attempts++) {
    const x = nextFloat(rng) * width;
    const y = nextFloat(rng) * height;
    if (!free(x, y)) continue;
    spawns.push({ owner: players[spawns.length % players.length] ?? 1, kind, x, y });
  }
  return spawns;
}
