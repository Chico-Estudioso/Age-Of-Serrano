/**
 * Generador pseudoaleatorio determinista (sfc32) con estado serializable.
 * Misma semilla, misma secuencia, en cualquier navegador.
 */
export type RngState = [number, number, number, number];

/** Expande una semilla de 32 bits en un estado inicial con splitmix32. */
export function seedRng(seed: number): RngState {
  let s = seed >>> 0;
  const next = (): number => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
  const state: RngState = [next(), next(), next(), next()];
  // Calentamiento recomendado para sfc32.
  for (let i = 0; i < 12; i++) nextU32(state);
  return state;
}

/** Siguiente entero sin signo de 32 bits. Avanza el estado. */
export function nextU32(state: RngState): number {
  let [a, b, c, d] = state;
  const t = (((a + b) | 0) + d) | 0;
  d = (d + 1) | 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) | 0;
  c = (c << 21) | (c >>> 11);
  c = (c + t) | 0;
  state[0] = a;
  state[1] = b;
  state[2] = c;
  state[3] = d;
  return t >>> 0;
}

/** Número en [0, 1). */
export function nextFloat(state: RngState): number {
  return nextU32(state) / 4294967296;
}

/** Entero en [0, n). */
export function nextInt(state: RngState, n: number): number {
  return Math.floor(nextFloat(state) * n);
}
