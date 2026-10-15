import type { Rules } from './rules';
import type { Player, World } from './world';

/** Cantidad de un recurso que tiene el jugador (0 si nunca lo ha tenido). */
export function stock(player: Player, resource: string): number {
  return player.resources[resource] ?? 0;
}

/** ¿Tiene el jugador al menos `cost` de cada recurso? */
export function canAfford(player: Player, cost: Readonly<Record<string, number>>): boolean {
  return Object.entries(cost).every(([resource, amount]) => stock(player, resource) >= amount);
}

/** Cobra `cost` si puede pagarlo; devuelve si lo ha cobrado. */
export function spend(player: Player, cost: Readonly<Record<string, number>>): boolean {
  if (!canAfford(player, cost)) return false;
  for (const [resource, amount] of Object.entries(cost)) {
    player.resources[resource] = stock(player, resource) - amount;
  }
  return true;
}

/** Suma `amount` de un recurso al jugador. */
export function earn(player: Player, resource: string, amount: number): void {
  player.resources[resource] = stock(player, resource) + amount;
}

/** Plazas de población que ocupan las unidades del jugador. */
export function populationUsed(world: World, rules: Rules, player: number): number {
  let used = 0;
  for (const unit of world.units) {
    if (unit.owner === player) used += rules.units[unit.kind]?.population ?? 1;
  }
  return used;
}

/** Población máxima (sin edificios todavía: la base de las reglas, igual para todos). */
export function populationCap(rules: Rules): number {
  const economy = rules.economy;
  if (!economy) return Infinity;
  return Math.min(economy.basePopulationCap, economy.maxPopulation);
}
