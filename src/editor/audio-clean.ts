import { findSpeech } from './audio-edit.ts';

/**
 * Quitar el ruido de fondo de una toma (docs/EDITOR.md, «Grabar las voces»): se
 * mira cómo suena donde no se habla y se baja eso mismo en toda la toma,
 * frecuencia a frecuencia. Se hace aquí y no con lo que trae cada navegador
 * porque así va igual en todos, se puede deshacer y sirve también para una voz
 * que ya estaba grabada.
 */

/** Cuánto ruido se quita: nada, lo normal o más (se nota algo más en la voz). */
export type CleanLevel = 0 | 1 | 2;

/** Cuánto se resta (por encima de lo medido) y hasta dónde se baja lo que es solo ruido. */
const STRENGTH = {
  1: { over: 3, floor: 0.16 },
  2: { over: 6, floor: 0.05 },
} as const;

/** Muestras de cada trozo (unos 46 ms) y lo que se avanza. */
const SIZE = 1024;
const HOP = SIZE / 4;
const BINS = SIZE / 2 + 1;
/** Trozos sin voz que hacen falta para fiarse de cómo suena el ruido. */
const MIN_NOISE_FRAMES = 6;

/** La toma sin el ruido de fondo; dura lo mismo. */
export function cleanNoise(samples: Float32Array, rate: number, level: CleanLevel): Float32Array {
  if (level === 0 || samples.length < SIZE) return samples;
  const { over, floor } = STRENGTH[level];
  const window = new Float64Array(SIZE);
  for (let k = 0; k < SIZE; k++) window[k] = Math.sin((Math.PI * k) / SIZE);
  // Con medio trozo de más a cada lado, los extremos también se cubren enteros.
  const frames = Math.ceil((samples.length + SIZE) / HOP);
  const re = new Float64Array(SIZE);
  const im = new Float64Array(SIZE);
  const load = (f: number) => {
    const from = f * HOP - SIZE / 2;
    for (let k = 0; k < SIZE; k++) {
      re[k] = (samples[from + k] ?? 0) * window[k]!;
      im[k] = 0;
    }
    fft(re, im, false);
  };

  const powers: Float64Array[] = [];
  for (let f = 0; f < frames; f++) {
    load(f);
    const power = new Float64Array(BINS);
    for (let b = 0; b < BINS; b++) power[b] = re[b]! ** 2 + im[b]! ** 2;
    powers.push(power);
  }
  const noise = noiseProfile(samples, rate, powers);
  if (!noise) return samples;

  const out = new Float32Array(samples.length);
  let before = new Float64Array(BINS).fill(floor);
  for (let f = 0; f < frames; f++) {
    const power = powers[f]!;
    const wanted = new Float64Array(BINS);
    for (let b = 0; b < BINS; b++) {
      // Con las vecinas, para que no queden pitidos sueltos del ruido.
      let sum = 0;
      let n = 0;
      for (let k = Math.max(0, b - 2); k <= Math.min(BINS - 1, b + 2); k++, n++) sum += power[k]!;
      const ratio = sum / n / (noise[b]! || 1e-20);
      wanted[b] = Math.max(floor, Math.sqrt(Math.max(0, 1 - over / ratio)));
    }
    const gain = new Float64Array(BINS);
    for (let b = 0; b < BINS; b++) {
      // Se abre enseguida (no se come el principio de las palabras) y se cierra poco a poco.
      const old = before[b]!;
      const next = wanted[b]!;
      gain[b] = next > old ? old * 0.2 + next * 0.8 : old * 0.75 + next * 0.25;
    }
    before = gain;
    load(f);
    for (let b = 0; b < BINS; b++) {
      re[b]! *= gain[b]!;
      im[b]! *= gain[b]!;
      if (b > 0 && b < SIZE / 2) {
        re[SIZE - b] = re[b]!;
        im[SIZE - b] = -im[b]!;
      }
    }
    fft(re, im, true);
    const from = f * HOP - SIZE / 2;
    for (let k = 0; k < SIZE; k++) {
      // Cuatro trozos encima unos de otros: su ventana al cuadrado suma 2.
      if (from + k >= 0 && from + k < out.length) out[from + k]! += (re[k]! * window[k]!) / 2;
    }
  }
  return out;
}

/**
 * Cómo suena el ruido: la media de los trozos en los que no se habla. Null si no
 * hay bastantes (una voz recortada al ras) o son silencio digital: sin saber cómo
 * suena, se quitaría voz.
 */
function noiseProfile(
  samples: Float32Array,
  rate: number,
  powers: readonly Float64Array[],
): Float64Array | null {
  const speech = findSpeech(samples, rate);
  if (speech.length === 0) return null;
  const quiet: { power: Float64Array; sum: number }[] = [];
  powers.forEach((power, f) => {
    const from = f * HOP - SIZE / 2;
    const to = from + SIZE;
    if (from < 0 || to > samples.length) return;
    if (speech.some((s) => to > s.from && from < s.to)) return;
    const sum = power.reduce((a, b) => a + b, 0);
    if (sum > 1e-6) quiet.push({ power, sum });
  });
  if (quiet.length < MIN_NOISE_FRAMES) return null;
  // Sin los más fuertes: un clic del ratón o un golpe no son el ruido de fondo.
  const calm = quiet.sort((x, y) => x.sum - y.sum).slice(0, Math.ceil(quiet.length * 0.75));
  const noise = new Float64Array(BINS);
  for (const { power } of calm) {
    for (let b = 0; b < BINS; b++) noise[b]! += power[b]! / calm.length;
  }
  return noise;
}

/** Transformada de Fourier en el sitio (el tamaño, potencia de dos). */
function fft(re: Float64Array, im: Float64Array, inverse: boolean): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / size;
    const half = size / 2;
    const stepRe = Math.cos(angle);
    const stepIm = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let wr = 1;
      let wi = 0;
      for (let k = start; k < start + half; k++) {
        const tr = re[k + half]! * wr - im[k + half]! * wi;
        const ti = re[k + half]! * wi + im[k + half]! * wr;
        re[k + half] = re[k]! - tr;
        im[k + half] = im[k]! - ti;
        re[k]! += tr;
        im[k]! += ti;
        const next = wr * stepRe - wi * stepIm;
        wi = wr * stepIm + wi * stepRe;
        wr = next;
      }
    }
  }
  if (!inverse) return;
  for (let k = 0; k < n; k++) {
    re[k]! /= n;
    im[k]! /= n;
  }
}
