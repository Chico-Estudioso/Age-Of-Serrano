/**
 * Lo que hace el estudio de grabación con una toma (docs/EDITOR.md, «Grabar las
 * voces»): dónde se habla, quitar silencios, cortar trozos, igualar el volumen,
 * su forma de onda y el nivel del micrófono. Todo con muestras mono en [-1, 1], y
 * sin tocar la toma de entrada.
 */

/** Lo que se deja antes y después de la voz al quitar silencios, en segundos. */
const BEFORE = 0.1;
const AFTER = 0.15;
/** Una pausa más larga que esto se acorta, y lo que queda de ella (s). */
export const LONG_PAUSE = 0.6;
export const SHORT_PAUSE = 0.35;
/** A lo que se igualan las voces (LUFS), como `tools/voices/compress.ts`. */
export const TARGET_LOUDNESS = -16;
/** El pico más alto que se deja (-1 dB): lo que se pasa se aprieta, no se rompe. */
export const CEILING = 0.89;
/** Hasta dónde se puede subir o bajar el volumen, en dB. */
export const MAX_GAIN_DB = 24;
/** Al cortar, los dos lados se funden (s): sin esto se oye un chasquido. */
const JOIN = 0.01;

/** Un trozo de la toma (en segundos) y cuánto se sube o se baja (en dB). */
export interface VoiceEdit {
  start: number;
  end: number;
  gainDb: number;
}

/** Un trozo de la toma, en muestras: `to` ya no entra. */
export interface Span {
  from: number;
  to: number;
}

export function dbToGain(db: number): number {
  return 10 ** (db / 20);
}

export function gainToDb(gain: number): number {
  return gain > 0 ? 20 * Math.log10(gain) : -Infinity;
}

const powerToDb = (power: number): number => 10 * Math.log10(Math.max(power, 1e-9));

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

/** Un filtro de segundo orden: b0, b1, b2, a1 y a2. */
type Filter = readonly [number, number, number, number, number];

function filtered(samples: Float32Array, [b0, b1, b2, a1, a2]: Filter): Float32Array {
  const out = new Float32Array(samples.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let k = 0; k < samples.length; k++) {
    const x = samples[k]!;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[k] = y;
  }
  return out;
}

/** Quita lo más grave: el zumbido de la corriente y los golpes en la mesa no son voz. */
function highPass(rate: number, frequency: number): Filter {
  const w = (2 * Math.PI * frequency) / rate;
  const alpha = Math.sin(w) / Math.SQRT2;
  const a0 = 1 + alpha;
  const b = (1 + Math.cos(w)) / 2 / a0;
  return [b, -2 * b, b, (-2 * Math.cos(w)) / a0, (1 - alpha) / a0];
}

/** Cada cuánto se mira si se habla (s); cada mirada coge el doble. */
const STEP = 0.01;

/**
 * Los trozos en los que se habla, en muestras. El nivel del silencio sale de la
 * propia toma (su rato más tranquilo), así que vale igual con un micrófono que
 * con mucho ruido de fondo. Los huecos entre sílabas no cuentan, y un clic suelto
 * (el del ratón al parar) no es voz. Si no se distingue la voz, ninguno.
 */
export function findSpeech(samples: Float32Array, rate: number): Span[] {
  const step = Math.max(1, Math.round(STEP * rate));
  const count = Math.floor(samples.length / step) - 1;
  if (count < 3) return [];
  const pass = highPass(rate, 110);
  const clear = filtered(filtered(samples, pass), pass);
  const powers = new Float64Array(count);
  for (let f = 0; f < count; f++) {
    let sum = 0;
    for (let k = f * step; k < (f + 2) * step; k++) sum += clear[k]! ** 2;
    powers[f] = sum / (2 * step);
  }
  // El ruido: el momento más tranquilo (el silencio digital no dice nada de él).
  const wide = Math.min(15, count);
  let floor = Infinity;
  for (let from = 0; from + wide <= count; from += 3) {
    let sum = 0;
    let digital = false;
    for (let f = from; f < from + wide; f++) {
      sum += powers[f]!;
      digital ||= powers[f]! < 1e-9;
    }
    if (!digital) floor = Math.min(floor, sum / wide);
  }
  let quiet = floor === Infinity ? -90 : powerToDb(floor);
  // La voz: lo más alto, sin contar un par de golpes.
  const loud = powerToDb([...powers].sort((a, b) => b - a)[Math.min(15, count >> 1)]!);
  // Todo lo que suena es voz, y alrededor hay silencio digital (de otro programa).
  if (loud - quiet < 10 && powers.some((p) => p < 1e-9)) quiet = -90;
  if (loud - quiet < 10) return [];
  const limit = Math.min(Math.max(quiet + 8, loud - 36), loud - 12);

  const spans: (Span & { active: number })[] = [];
  for (let f = 0; f < count; f++) {
    if (powerToDb(powers[f]!) < limit) continue;
    const from = f * step;
    const to = (f + 2) * step;
    const last = spans[spans.length - 1];
    if (last && from - last.to < 0.2 * rate) {
      last.to = to;
      last.active++;
    } else {
      spans.push({ from, to, active: 1 });
    }
  }
  return spans.filter((s) => s.active * STEP >= 0.1).map(({ from, to }) => ({ from, to }));
}

/**
 * Dónde está la voz: desde que se empieza a hablar hasta que se acaba, con un
 * poco de margen. Si no se distingue, la toma entera.
 */
export function findVoice(samples: Float32Array, rate: number): { start: number; end: number } {
  const speech = findSpeech(samples, rate);
  if (speech.length === 0) return { start: 0, end: lengthOf(samples, rate) };
  return {
    start: Math.max(0, speech[0]!.from / rate - BEFORE),
    end: Math.min(lengthOf(samples, rate), speech[speech.length - 1]!.to / rate + AFTER),
  };
}

/** La toma sin ese trozo (en segundos), con los dos lados fundidos. */
export function cutOut(
  samples: Float32Array,
  rate: number,
  start: number,
  end: number,
): Float32Array {
  const [from, to] = range(samples, rate, start, end);
  const out = new Float32Array(samples.length - (to - from));
  out.set(samples.subarray(0, from));
  out.set(samples.subarray(to), from);
  const join = Math.min(Math.round(JOIN * rate), from, to);
  if (to === samples.length) return out;
  for (let k = 0; k < join; k++) {
    const t = (k + 1) / (join + 1);
    out[from - join + k] = samples[from - join + k]! * (1 - t) + samples[to - join + k]! * t;
  }
  return out;
}

/** La toma con ese trozo (en segundos) en silencio: dura lo mismo. */
export function muteOut(
  samples: Float32Array,
  rate: number,
  start: number,
  end: number,
): Float32Array {
  const [from, to] = range(samples, rate, start, end);
  const out = samples.slice();
  const fade = Math.min(Math.round(JOIN * rate), (to - from) >> 1);
  for (let k = from; k < to; k++) {
    const edge = Math.min(k - from, to - 1 - k);
    out[k]! *= edge < fade ? 1 - (edge + 1) / fade : 0;
  }
  return out;
}

/** Dónde queda un instante de la toma al quitarle ese trozo. */
export function afterCut(time: number, start: number, end: number): number {
  if (time <= start) return time;
  return time >= end ? time - (end - start) : start;
}

/**
 * «Quitar silencios»: dónde empieza y acaba la voz entre `start` y `end` (lo que
 * se ha recortado a mano se queda fuera), y qué quitar para que las pausas de más
 * de LONG_PAUSE se queden en SHORT_PAUSE. Los cortes van del último al primero:
 * así, al quitar uno (`cutOut`), los tiempos de los que faltan no cambian.
 */
export function findSilences(
  samples: Float32Array,
  rate: number,
  { start, end }: { start: number; end: number },
): { start: number; end: number; cuts: { start: number; end: number }[] } {
  const speech = findSpeech(samples, rate)
    .map((s) => ({ start: Math.max(start, s.from / rate), end: Math.min(end, s.to / rate) }))
    .filter((s) => s.end > s.start);
  if (speech.length === 0) return { start, end, cuts: [] };
  const cuts: { start: number; end: number }[] = [];
  for (let k = speech.length - 1; k > 0; k--) {
    const from = speech[k - 1]!.end;
    const to = speech[k]!.start;
    // Se quita de en medio: queda aire después de una frase y antes de la siguiente.
    if (to - from > LONG_PAUSE) {
      cuts.push({ start: from + SHORT_PAUSE * 0.6, end: to - SHORT_PAUSE * 0.4 });
    }
  }
  return {
    start: Math.max(start, speech[0]!.start - BEFORE),
    end: Math.min(end, speech[speech.length - 1]!.end + AFTER),
    cuts,
  };
}

/** Los dos filtros con los que se mide el volumen como lo oímos (ITU-R BS.1770). */
function hearing(rate: number): readonly Filter[] {
  const shelf = Math.tan((Math.PI * 1681.9744509555319) / rate);
  const high = 10 ** (3.99984385397 / 20);
  const band = high ** 0.499666774155;
  const q = 0.7071752369554193;
  const a = 1 + shelf / q + shelf * shelf;
  const low = Math.tan((Math.PI * 38.13547087613982) / rate);
  const p = 0.5003270373253953;
  const c = 1 + low / p + low * low;
  return [
    [
      (high + (band * shelf) / q + shelf * shelf) / a,
      (2 * (shelf * shelf - high)) / a,
      (high - (band * shelf) / q + shelf * shelf) / a,
      (2 * (shelf * shelf - 1)) / a,
      (1 - shelf / q + shelf * shelf) / a,
    ],
    [1, -2, 1, (2 * (low * low - 1)) / c, (1 - low / p + low * low) / c],
  ];
}

/**
 * Lo fuerte que se oye un trozo, en LUFS (ITU-R BS.1770): las pausas no cuentan,
 * y de un golpe suelto cuenta como mucho lo que la voz. -Infinity si es silencio.
 */
export function loudness(samples: Float32Array, rate: number): number {
  let heard = samples;
  for (const filter of hearing(rate)) heard = filtered(heard, filter);
  const step = Math.max(1, Math.round(STEP * rate));
  const steps: number[] = [];
  for (let from = 0; from + step <= heard.length; from += step) {
    let sum = 0;
    for (let k = from; k < from + step; k++) sum += heard[k]! ** 2;
    steps.push(sum / step);
  }
  if (steps.length === 0) return -Infinity;
  const mean = (list: readonly number[]) => list.reduce((sum, p) => sum + p, 0) / list.length;
  // Lo que se pasa mucho de lo fuerte de la voz es un golpe en la mesa o un «pop».
  const top = [...steps].sort((a, b) => a - b)[Math.floor(steps.length * 0.95)]! * 2;
  const tame = steps.map((p) => Math.min(p, top || p));
  const block = Math.min(tame.length, Math.round(0.4 / STEP));
  const powers: number[] = [];
  for (let from = 0; from + block <= tame.length; from += Math.max(1, block >> 2)) {
    powers.push(mean(tame.slice(from, from + block)));
  }
  const level = (power: number) => -0.691 + 10 * Math.log10(power);
  const above = (limit: number) => powers.filter((p) => level(p) > limit);
  const loud = above(-70);
  if (loud.length === 0) return -Infinity;
  return level(mean(above(Math.max(-70, level(mean(loud)) - 10))));
}

/** Las muestras de un trozo (en segundos), sin salirse de la toma. */
function range(samples: Float32Array, rate: number, start: number, end: number): [number, number] {
  const from = Math.max(0, Math.min(samples.length, Math.round(start * rate)));
  const to = Math.max(from, Math.min(samples.length, Math.round(end * rate)));
  return [from, to];
}

/**
 * Los dB que dejan el trozo tan fuerte como las demás voces («Igualar volumen»),
 * dentro de ±MAX_GAIN_DB y redondeados a medio dB. Si es silencio, 0.
 */
export function levelingDb(
  samples: Float32Array,
  rate: number,
  start: number,
  end: number,
): number {
  const [from, to] = range(samples, rate, start, end);
  const now = loudness(samples.subarray(from, to), rate);
  if (now === -Infinity) return 0;
  const db = Math.round((TARGET_LOUDNESS - now) * 2) / 2;
  return Math.max(-MAX_GAIN_DB, Math.min(MAX_GAIN_DB, db));
}

/** Lo que propone el estudio al acabar de grabar: sin silencio en los extremos y con el volumen igualado. */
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
  const soft = softPeaks(out, rate);
  // Donde se ha recortado, entra y sale con un fundido mínimo: que no chasquee.
  const fade = Math.min(Math.round(JOIN * rate), soft.length >> 1);
  for (let k = 0; k < fade; k++) {
    if (from > 0) soft[k]! *= (k + 1) / fade;
    if (to < samples.length) soft[soft.length - 1 - k]! *= (k + 1) / fade;
  }
  return soft;
}

/** Baja solo los picos que pasan de CEILING, poco a poco antes y después, para que no se rompa. */
function softPeaks(samples: Float32Array, rate: number): Float32Array {
  if (peakOf(samples) <= CEILING) return samples;
  const near = Math.max(1, Math.round(0.01 * rate));
  const n = samples.length;
  // En cada muestra, lo que pide el pico más alto de alrededor.
  const hold = new Float64Array(n + 2 * near);
  const queue: number[] = [];
  let head = 0;
  const need = (k: number) => {
    const v = Math.abs(samples[k] ?? 0);
    return v > CEILING ? CEILING / v : 1;
  };
  for (let k = 0; k < hold.length; k++) {
    // `hold[k]` es el de la muestra k - near: mira desde k - 2·near hasta k.
    const value = need(k);
    while (queue.length > head && need(queue[queue.length - 1]!) >= value) queue.pop();
    queue.push(k);
    if (queue[head]! < k - 2 * near) head++;
    hold[k] = need(queue[head]!);
  }
  // Y la media de alrededor: sigue sin pasarse, y sin saltos.
  const out = new Float32Array(n);
  let sum = 0;
  const wide = 2 * near + 1;
  for (let k = -near; k < n + near; k++) {
    sum += hold[k + near] ?? 1;
    if (k - wide >= -near) sum -= hold[k - wide + near]!;
    const at = k - near;
    if (at >= 0 && at < n) out[at] = samples[at]! * (sum / Math.min(wide, k + near + 1));
  }
  return out;
}

/** Lo que puede pasarse un pico de CEILING (dB) sin que se note que se ha apretado. */
export const SQUASHED_DB = 3;

/** ¿Demasiado alto? Los picos se aprietan solos, pero si son muchos la voz se oye aplastada. */
export function tooLoud(samples: Float32Array, rate: number, edit: VoiceEdit): boolean {
  const [from, to] = range(samples, rate, edit.start, edit.end);
  const limit = (CEILING * dbToGain(SQUASHED_DB)) / dbToGain(edit.gainDb);
  let over = 0;
  for (let k = from; k < to; k++) if (Math.abs(samples[k]!) > limit) over++;
  return over > (to - from) * 0.01;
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
