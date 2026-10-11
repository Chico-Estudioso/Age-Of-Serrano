import type { Rules } from '../sim/rules';
import { nextFloat, seedRng } from '../sim/rng';
import { isPassable, type MapState } from '../sim/terrain';
import type { UnitSpawn } from '../sim/world';

/** Máximo de unidades extra que admite el modo de estrés (`?estres=N`). */
export const MAX_STRESS_UNITS = 1000;

/** Lee `?estres=N` de la URL: número de unidades extra para medir rendimiento. */
export function stressCountFrom(search: string): number {
  const value = Number.parseInt(new URLSearchParams(search).get('estres') ?? '', 10);
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), MAX_STRESS_UNITS) : 0;
}

/**
 * Unidades extra repartidas entre los jugadores en puntos transitables al azar
 * (semilla fija: siempre las mismas posiciones).
 */
export function stressSpawns(
  map: MapState,
  rules: Rules,
  players: readonly number[],
  count: number,
  kind = 'soldado',
): UnitSpawn[] {
  const domain = rules.units[kind]?.domain ?? 'land';
  const rng = seedRng(300);
  const spawns: UnitSpawn[] = [];
  for (let attempts = 0; spawns.length < count && attempts < count * 50; attempts++) {
    const x = nextFloat(rng) * map.width;
    const y = nextFloat(rng) * map.height;
    if (!isPassable(map, rules, domain, x, y)) continue;
    spawns.push({ owner: players[spawns.length % players.length] ?? 1, kind, x, y });
  }
  return spawns;
}
