import { SIM_TICK_MS } from '../sim/constants';
import type { Rules } from '../sim/rules';
import { type Command, step, type World } from '../sim/world';
import { advanceClock } from './fixed-step';

/**
 * Una partida en curso: el mundo, sus reglas y las órdenes pendientes.
 * Convierte el tiempo real en ticks fijos y aplica las órdenes en el siguiente tick.
 */
export class GameSession {
  private pending: Command[] = [];
  private accumulator = 0;
  /** Media móvil del coste de un tick de simulación (ms), para el panel de depuración. */
  tickMs = 0;
  /** En pausa (con el menú abierto) el tiempo de la partida no corre. */
  paused = false;

  constructor(
    readonly world: World,
    readonly rules: Rules,
    private readonly now: () => number = () => performance.now(),
  ) {}

  queue(command: Command): void {
    this.pending.push(command);
  }

  /** Avanza `elapsedMs` de tiempo real. Devuelve cuánto interpolar el dibujo (0-1). */
  advance(elapsedMs: number): number {
    if (this.paused) return this.accumulator / SIM_TICK_MS;
    const clock = advanceClock(this.accumulator, elapsedMs, SIM_TICK_MS);
    this.accumulator = clock.accumulator;
    for (let k = 0; k < clock.steps; k++) {
      const commands = this.pending;
      this.pending = [];
      const start = this.now();
      step(this.world, this.rules, commands);
      this.tickMs += (this.now() - start - this.tickMs) * 0.1;
    }
    return clock.alpha;
  }
}
