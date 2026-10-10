/**
 * Reloj de paso fijo: convierte el tiempo real entre fotogramas en ticks de
 * simulación y devuelve cuánto interpolar el dibujo entre el tick anterior y el actual.
 */
export interface ClockResult {
  /** Ticks de simulación que hay que ejecutar ahora. */
  steps: number;
  /** Tiempo sobrante que pasa al siguiente fotograma (ms). */
  accumulator: number;
  /** Fracción [0, 1) entre el tick anterior y el actual, para interpolar el dibujo. */
  alpha: number;
}

export function advanceClock(
  accumulator: number,
  elapsedMs: number,
  stepMs: number,
  maxSteps = 5,
): ClockResult {
  let acc = accumulator + Math.max(0, elapsedMs);
  let steps = Math.floor(acc / stepMs);
  acc -= steps * stepMs;
  if (steps > maxSteps) {
    // Tras una pausa larga (pestaña en segundo plano) no se intenta recuperar todo.
    steps = maxSteps;
    acc = 0;
  }
  return { steps, accumulator: acc, alpha: acc / stepMs };
}
