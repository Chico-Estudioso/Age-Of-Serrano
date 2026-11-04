import type { Rules } from './rules';
import type { Unit } from './world';

/**
 * Rango de veteranía de una unidad: cuántos de los umbrales de bajas de
 * `rules.veterancy` ha pasado (0 si ninguno o si no hay veteranía).
 */
export function veteranRank(rules: Rules, unit: Pick<Unit, 'kills'>): number {
  const kills = rules.veterancy?.kills ?? [];
  let rank = 0;
  while (rank < kills.length && unit.kills >= kills[rank]!) rank++;
  return rank;
}

/** Lo que se multiplica la vida de una unidad por su veteranía (1 sin rango). */
export function veteranHpFactor(rules: Rules, unit: Pick<Unit, 'kills'>): number {
  return 1 + (rules.veterancy?.hp ?? 0) * veteranRank(rules, unit);
}

/** Lo que se multiplica el ataque de una unidad por su veteranía (1 sin rango). */
export function veteranAttackFactor(rules: Rules, unit: Pick<Unit, 'kills'>): number {
  return 1 + (rules.veterancy?.attack ?? 0) * veteranRank(rules, unit);
}
