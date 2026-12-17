import { SIM_TICKS_PER_SECOND } from './constants';
import { canAfford, earn, spend } from './economy';
import type { MarketRules, Rules } from './rules';
import type { Building, World } from './world';

/**
 * El mercado: se compra y se vende un lote de cada vez, pagando y cobrando en la
 * moneda (el oro). Los precios son los mismos para todos los jugadores: cada
 * compra sube el de lo comprado y cada venta baja el de lo vendido, y con el
 * tiempo vuelven poco a poco al de partida.
 */

/** Lo que vale ahora un lote de ese recurso, sin la comisión (0 si el mercado no lo tiene). */
export function marketPrice(world: World, rules: Rules, good: string): number {
  const market = rules.economy?.market;
  if (!market?.goods.includes(good)) return 0;
  return world.market[good] ?? market.basePrice;
}

/** Lo que cuesta comprar un lote: el precio más la comisión. */
export function buyPrice(world: World, rules: Rules, good: string): number {
  const commission = rules.economy?.market?.commission ?? 0;
  return Math.round(marketPrice(world, rules, good) * (1 + commission));
}

/** Lo que da vender un lote: el precio menos la comisión. */
export function sellPrice(world: World, rules: Rules, good: string): number {
  const commission = rules.economy?.market?.commission ?? 0;
  return Math.round(marketPrice(world, rules, good) * (1 - commission));
}

/** Lo que paga el jugador al comprar (`sell` false) o al vender un lote. */
export function tradeCost(
  world: World,
  market: MarketRules,
  rules: Rules,
  good: string,
  sell: boolean,
): Record<string, number> {
  return sell ? { [good]: market.lot } : { [market.currency]: buyPrice(world, rules, good) };
}

/** Por qué no se puede comprar (o vender) ese recurso en ese edificio, o null si se puede. */
export function tradeProblem(
  world: World,
  rules: Rules,
  player: number,
  building: Building,
  good: string,
  sell: boolean,
): string | null {
  if (building.owner !== player) return 'el edificio no es tuyo';
  if (!building.built) return 'aún está en construcción';
  const market = rules.economy?.market;
  if (!market || !rules.buildings?.[building.kind]?.market) return 'aquí no se comercia';
  if (!market.goods.includes(good)) return 'eso no se compra ni se vende';
  const owner = world.players.find((p) => p.id === player);
  if (!owner || !canAfford(owner, tradeCost(world, market, rules, good, sell))) {
    return 'faltan recursos';
  }
  return null;
}

/** Compra (o vende) un lote, si se puede, y mueve el precio. */
export function trade(
  world: World,
  rules: Rules,
  player: number,
  buildingId: number,
  good: string,
  sell: boolean,
): void {
  const building = world.buildings.find((b) => b.id === buildingId);
  const market = rules.economy?.market;
  const owner = world.players.find((p) => p.id === player);
  if (!building || !market || !owner) return;
  if (tradeProblem(world, rules, player, building, good, sell)) return;
  const price = marketPrice(world, rules, good);
  spend(owner, tradeCost(world, market, rules, good, sell));
  if (sell) {
    earn(owner, market.currency, sellPrice(world, rules, good));
    world.market[good] = Math.max(market.minPrice, price - market.step);
  } else {
    earn(owner, good, market.lot);
    world.market[good] = Math.min(market.maxPrice, price + market.step);
  }
}

/** Cada `recoverSeconds`, cada precio que se ha movido vuelve un punto hacia el de partida. */
export function updateMarket(world: World, rules: Rules): void {
  const market = rules.economy?.market;
  if (!market) return;
  const every = Math.max(1, Math.round(market.recoverSeconds * SIM_TICKS_PER_SECOND));
  // Al acabar cada periodo (no en el primer tick, que es cuando se ha podido comprar).
  if ((world.tick + 1) % every !== 0) return;
  for (const [good, price] of Object.entries(world.market)) {
    if (price === market.basePrice) continue;
    world.market[good] = price + (price < market.basePrice ? 1 : -1);
  }
}
