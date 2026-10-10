import type { Rules } from '../sim/rules';
import { nextFloat, nextInt, type RngState, seedRng } from '../sim/rng';
import { isPassable } from '../sim/terrain';
import type { Command, World } from '../sim/world';

/**
 * Órdenes de demostración mientras no hay controles (llegan con la capa de
 * entrada): cada cierto tiempo manda una unidad al azar a un punto cercano.
 * Usa su propio RNG para no tocar el de la simulación.
 */
export class DemoOrders {
  private readonly rng: RngState;
  private elapsed = 0;

  constructor(
    seed: number,
    private readonly everyMs = 1500,
  ) {
    this.rng = seedRng(seed);
  }

  update(elapsedMs: number, world: World, rules: Rules): Command | null {
    this.elapsed += elapsedMs;
    if (this.elapsed < this.everyMs || world.units.length === 0) return null;
    this.elapsed = 0;
    const unit = world.units[nextInt(this.rng, world.units.length)]!;
    const type = rules.units[unit.kind];
    if (!type) return null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const x = unit.x + (nextFloat(this.rng) - 0.5) * 12;
      const y = unit.y + (nextFloat(this.rng) - 0.5) * 12;
      if (isPassable(world.map, rules, type.domain, x, y)) {
        return { type: 'move', player: unit.owner, units: [unit.id], x, y };
      }
    }
    return null;
  }
}
