/**
 * Lo que hace el estudio de grabación con una toma (docs/PANEL_ADMIN.md, fase
 * 2): dónde empieza y acaba la voz, cuánto subirla o bajarla, si satura, su
 * forma de onda y el nivel del micrófono. Todo con muestras mono en [-1, 1].
 */

/** Por debajo de esto (unos -40 dB) es silencio. */
export const SILENCE = 0.01;
/** Lo que se deja antes y después de la voz al quitar silencios, en segundos. */
export const MARGIN = 0.1;
/** El pico que deja "Igualar volumen" (-1 dB). */
export const TARGET_PEAK = 0.89;
/** Hasta dónde se puede subir o bajar el volumen, en dB. */
export const MAX_GAIN_DB = 24;

/** Un trozo de la toma (en segundos) y cuánto se sube o se baja (en dB). */
export interface VoiceEdit {
  start: number;
  end: number;
  gainDb: number;
}

export function dbToGain(db: number): number {
  return 10 ** (db / 20);
}

export function gainToDb(gain: number): number {
  return gain > 0 ? 20 * Math.log10(gain) : -Infinity;
}

/** El pico (el valor absoluto más alto) entre dos muestras. */
export function peakOf(samples: Float32Array, from = 0, to = samples.length): number {
  let peak = 0;
  for (let k = Math.max(0, from); k < Math.min(samples.length, to); k++) {
    const v = Math.abs(samples[k]!);
    if (v > peak) peak = v;
  }
  return peak;
}

/** Segundos que dura una toma. */
export function lengthOf(samples: Float32Array, rate: number): number {
  return samples.length / rate;
}

/**
 * Dónde está la voz: desde el primer sonido hasta el último, con un poco de
 * margen. Si todo es silencio, la toma entera.
 */
export function findVoice(samples: Float32Array, rate: number): { start: number; end: number } {
  let first = 0;
  while (first < samples.length && Math.abs(samples[first]!) < SILENCE) first++;
  if (first === samples.length) return { start: 0, end: lengthOf(samples, rate) };
  let last = samples.length - 1;
  while (last > first && Math.abs(samples[last]!) < SILENCE) last--;
  const margin = Math.round(MARGIN * rate);
  return {
    start: Math.max(0, first - margin) / rate,
    end: Math.min(samples.length, last + margin + 1) / rate,
  };
}

/** Las muestras de un trozo (en segundos), sin salirse de la toma. */
function range(samples: Float32Array, rate: number, start: number, end: number): [number, number] {
  const from = Math.max(0, Math.min(samples.length, Math.round(start * rate)));
  const to = Math.max(from, Math.min(samples.length, Math.round(end * rate)));
  return [from, to];
}

/**
 * Los dB que dejan el pico del trozo en TARGET_PEAK ("Igualar volumen"),
 * dentro de ±MAX_GAIN_DB y redondeados a medio dB. Si es silencio, 0.
 */
export function levelingDb(
  samples: Float32Array,
  rate: number,
  start: number,
  end: number,
): number {
  const [from, to] = range(samples, rate, start, end);
  const peak = peakOf(samples, from, to);
  if (peak < SILENCE) return 0;
  const db = gainToDb(TARGET_PEAK / peak);
  return Math.max(-MAX_GAIN_DB, Math.min(MAX_GAIN_DB, Math.round(db * 2) / 2));
}

/** Lo que propone el estudio al acabar de grabar: sin silencios y con el volumen igualado. */
export function suggestedEdit(samples: Float32Array, rate: number): VoiceEdit {
  const { start, end } = findVoice(samples, rate);
  return { start, end, gainDb: levelingDb(samples, rate, start, end) };
}

/** La toma recortada y con su volumen (lo que se guarda y lo que se escucha). */
export function applyEdit(samples: Float32Array, rate: number, edit: VoiceEdit): Float32Array {
  const [from, to] = range(samples, rate, edit.start, edit.end);
  const gain = dbToGain(edit.gainDb);
  const out = samples.slice(from, to);
  for (let k = 0; k < out.length; k++) out[k]! *= gain;
  return out;
}

/** ¿Satura con ese volumen? (algún pico del trozo pasa de 1) */
export function clips(samples: Float32Array, rate: number, edit: VoiceEdit): boolean {
  const [from, to] = range(samples, rate, edit.start, edit.end);
  return peakOf(samples, from, to) * dbToGain(edit.gainDb) > 1;
}

/**
 * La forma de onda para dibujarla: el mínimo y el máximo de cada uno de
 * `columns` trozos iguales.
 */
export function waveform(
  samples: Float32Array,
  columns: number,
): { min: Float32Array; max: Float32Array } {
  const n = Math.max(1, Math.floor(columns));
  const min = new Float32Array(n);
  const max = new Float32Array(n);
  for (let c = 0; c < n; c++) {
    const from = Math.floor((c * samples.length) / n);
    const to = Math.max(from + 1, Math.floor(((c + 1) * samples.length) / n));
    let lo = 0;
    let hi = 0;
    for (let k = from; k < Math.min(to, samples.length); k++) {
      const v = samples[k]!;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    min[c] = lo;
    max[c] = hi;
  }
  return { min, max };
}

/** Lo bajo que enseña el medidor del micrófono, en dB. */
export const METER_FLOOR_DB = -60;

/** Cuánto se llena el medidor (de 0 a 1) con el pico de un trozo de lo que oye el micrófono. */
export function meterFill(peak: number): number {
  if (peak <= 0) return 0;
  const db = gainToDb(peak);
  return Math.max(0, Math.min(1, (db - METER_FLOOR_DB) / -METER_FLOOR_DB));
}

/** "+3,5 dB", "0 dB", "−6 dB". */
export function dbText(db: number): string {
  if (db === 0) return '0 dB';
  const text = Math.abs(db)
    .toFixed(Number.isInteger(db) ? 0 : 1)
    .replace('.', ',');
  return `${db > 0 ? '+' : '−'}${text} dB`;
}

/** "0:03,2": minutos, segundos y décimas. */
export function takeTime(seconds: number): string {
  const tenths = Math.max(0, Math.floor(seconds * 10));
  const minutes = Math.floor(tenths / 600);
  const rest = tenths - minutes * 600;
  return `${minutes}:${String(Math.floor(rest / 10)).padStart(2, '0')},${rest % 10}`;
}
