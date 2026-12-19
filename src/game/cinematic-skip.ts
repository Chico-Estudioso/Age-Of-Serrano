import type { Cinematic } from '../sim/cinematics';
import { type LineEvent, sortedEvents } from './cinematic';

/** Lo que hay que mantener pulsado para saltar la cinemática entera (ms). */
export const HOLD_TO_SKIP_MS = 1000;

/** Lo que sigue a la vista la leyenda desde que se suelta (ms). */
export const SKIP_LEGEND_MS = 5000;

/** La leyenda: qué hace un toque y qué hace mantener pulsado. */
export const SKIP_LEGEND = 'Toca para pasar el texto · Mantén pulsado para saltar la cinemática';

/**
 * Adónde lleva un toque que pasa el texto en el instante `t`: al final de la
 * línea que se lee (la misma que enseña `cinematicFrame`) o, si no se lee
 * ninguna, al principio de la siguiente. Null si ya no queda ninguna: entonces
 * el toque no hace nada (la cinemática sigue a su paso hasta el final).
 */
export function lineSkipTarget(c: Pick<Cinematic, 'events'>, t: number): number | null {
  let reading: LineEvent | null = null;
  for (const e of sortedEvents(c)) {
    if (e.type !== 'line') continue;
    if (e.at > t) return reading ? reading.at + reading.duration : e.at;
    if (t < e.at + e.duration) reading = e;
  }
  return reading ? reading.at + reading.duration : null;
}

/**
 * El dedo, el ratón o una tecla durante una cinemática, para que un toque sin
 * querer no se la salte entera: el primer toque solo enseña la leyenda; con la
 * leyenda a la vista, cada toque pasa el texto; y mantener pulsado
 * `HOLD_TO_SKIP_MS` la salta entera (se ve cómo se llena la barra).
 */
export class SkipControl {
  /** Lo que lleva pulsado (ms), o null si no lo está. */
  private held: number | null = null;
  /** Al pulsar ya se veía la leyenda: al soltar, pasa el texto. */
  private armed = false;
  /** Lo que le queda a la vista a la leyenda (ms). */
  private legendLeft = 0;

  /** Se ve la leyenda (mientras está pulsado y un rato después de soltar). */
  get legend(): boolean {
    return this.held !== null || this.legendLeft > 0;
  }

  /** Lo que lleva pulsado para saltarla entera, de 0 a 1. */
  get progress(): number {
    return this.held === null ? 0 : Math.min(1, this.held / HOLD_TO_SKIP_MS);
  }

  /** Se pulsa (si ya lo estaba, no cambia nada). */
  press(): void {
    if (this.held !== null) return;
    this.armed = this.legendLeft > 0;
    this.held = 0;
  }

  /** Se suelta: `'line'` si fue un toque con la leyenda ya a la vista (pasa el texto). */
  release(): 'line' | null {
    if (this.held === null) return null;
    this.held = null;
    this.legendLeft = SKIP_LEGEND_MS;
    return this.armed ? 'line' : null;
  }

  /** Se suelta sin que cuente (el navegador cancela el toque). */
  cancel(): void {
    if (this.held === null) return;
    this.held = null;
    this.legendLeft = SKIP_LEGEND_MS;
  }

  /** Pasan `ms`: `'skip'` en cuanto lleva pulsado lo justo para saltarla entera. */
  tick(ms: number): 'skip' | null {
    if (this.held === null) {
      this.legendLeft = Math.max(0, this.legendLeft - ms);
      return null;
    }
    this.held += ms;
    if (this.held < HOLD_TO_SKIP_MS) return null;
    // Saltada: para la siguiente (si hay otra en la cola) hay que volver a pulsar.
    this.held = null;
    this.legendLeft = 0;
    return 'skip';
  }

  /** Como al principio (cuando ya no queda ninguna cinemática). */
  reset(): void {
    this.held = null;
    this.armed = false;
    this.legendLeft = 0;
  }
}
