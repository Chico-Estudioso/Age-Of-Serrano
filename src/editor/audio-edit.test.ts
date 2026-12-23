import { describe, expect, it } from 'vitest';
import { cleanNoise } from './audio-clean';
import {
  afterCut,
  applyEdit,
  CEILING,
  cutOut,
  dbText,
  dbToGain,
  findSilences,
  findSpeech,
  findVoice,
  gainToDb,
  lengthOf,
  levelingDb,
  loudness,
  MAX_GAIN_DB,
  meterFill,
  muteOut,
  peakOf,
  suggestedEdit,
  takeTime,
  TARGET_LOUDNESS,
  tooLoud,
  waveform,
} from './audio-edit';

const RATE = 22_050;

/** Un número al azar entre -1 y 1, siempre los mismos. */
function randomizer(): () => number {
  let seed = 7;
  return () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return (seed / 2_147_483_647) * 2 - 1;
  };
}

const rms = (s: Float32Array, start = 0, end = s.length / RATE) => {
  const part = s.slice(Math.round(start * RATE), Math.round(end * RATE));
  return gainToDb(Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length));
};

interface Options {
  /** Volumen de la voz y del ruido de fondo (dB). */
  voice?: number;
  noise?: number;
  /** Clics del ratón al empezar y al parar. */
  clicks?: boolean;
}

/**
 * Una grabación como las de verdad: frases (algo parecido a una voz: un tono con
 * sus armónicos que sube y baja con cada sílaba) entre silencios con ruido.
 */
function recording(
  phrases: readonly [start: number, end: number][],
  length: number,
  { voice = -24, noise = -50, clicks = true }: Options = {},
): Float32Array {
  const random = randomizer();
  const out = new Float32Array(Math.round(length * RATE));
  for (let k = 0; k < out.length; k++) {
    const t = k / RATE;
    const hum = 0.5 * Math.sin(2 * Math.PI * 50 * t);
    out[k] = (random() * 1.6 + hum) * dbToGain(noise);
    for (const [start, end] of phrases) {
      if (t < start || t > end) continue;
      const syllable = 0.25 + Math.abs(Math.sin((Math.PI * (t - start)) / 0.22));
      let tone = 0;
      for (let h = 1; h <= 12; h++) tone += Math.sin(2 * Math.PI * 140 * h * t) / h;
      out[k]! += tone * syllable * 0.9 * dbToGain(voice);
    }
  }
  if (clicks) {
    for (const at of [0.1, length - 0.1]) {
      for (let k = 0; k < 200; k++) {
        out[Math.round(at * RATE) + k]! += 0.7 * Math.exp(-k / 40) * random();
      }
    }
  }
  return out;
}

const PHRASES: [number, number][] = [
  [1.2, 2.6],
  [4.4, 5.6],
];

describe('dónde se habla', () => {
  it.each([
    ['en silencio', { noise: -80 }],
    ['con el ruido de una habitación', { noise: -52 }],
    ['con un ventilador al lado', { noise: -42 }],
    ['hablando muy bajo', { voice: -42, noise: -62 }],
  ])('encuentra las frases %s, sin contar los clics del ratón', (_, options) => {
    const samples = recording(PHRASES, 7, options);
    const speech = findSpeech(samples, RATE);
    expect(speech).toHaveLength(2);
    speech.forEach((s, k) => {
      expect(Math.abs(s.from / RATE - PHRASES[k]![0])).toBeLessThan(0.05);
      expect(Math.abs(s.to / RATE - PHRASES[k]![1])).toBeLessThan(0.05);
    });
    // Con un poco de aire a cada lado.
    const { start, end } = findVoice(samples, RATE);
    expect(start).toBeGreaterThan(1);
    expect(start).toBeLessThan(1.2);
    expect(end).toBeGreaterThan(5.6);
    expect(end).toBeLessThan(5.85);
  });

  it('si solo hay ruido o silencio, la toma se queda entera', () => {
    const noise = recording([], 2, { clicks: false });
    expect(findSpeech(noise, RATE)).toEqual([]);
    expect(findVoice(noise, RATE)).toEqual({ start: 0, end: 2 });
    expect(findVoice(new Float32Array(RATE), RATE)).toEqual({ start: 0, end: 1 });
    expect(findSpeech(new Float32Array(10), RATE)).toEqual([]);
  });

  it('una voz sin silencio alrededor se queda como está', () => {
    const voice = recording([[0, 2]], 2, { clicks: false });
    expect(findVoice(voice, RATE)).toEqual({ start: 0, end: 2 });
  });
});

describe('quitar silencios', () => {
  const samples = recording(PHRASES, 7);

  it('recorta los extremos y acorta las pausas largas', () => {
    const { start, end, cuts } = findSilences(samples, RATE, { start: 0, end: 7 });
    expect(cuts).toHaveLength(1);
    // La pausa de 1,8 s se queda en un tercio de segundo.
    const pause = 4.4 - 2.6 - (cuts[0]!.end - cuts[0]!.start);
    expect(pause).toBeGreaterThan(0.3);
    expect(pause).toBeLessThan(0.45);
    const left = cutOut(samples, RATE, cuts[0]!.start, cuts[0]!.end);
    expect(end - start - (samples.length - left.length) / RATE).toBeLessThan(3.4);
    // Las dos frases siguen enteras.
    const speech = findSpeech(left, RATE);
    expect(speech).toHaveLength(2);
    expect((speech[0]!.to - speech[0]!.from) / RATE).toBeCloseTo(1.4, 1);
    expect((speech[1]!.to - speech[1]!.from) / RATE).toBeCloseTo(1.2, 1);
  });

  it('no toca lo que se ha recortado a mano ni las pausas normales', () => {
    const second = findSilences(samples, RATE, { start: 3, end: 7 });
    expect(second.cuts).toEqual([]);
    expect(second.start).toBeGreaterThan(4.2);
    const close = recording(
      [
        [0.5, 1.5],
        [2, 3],
      ],
      3.5,
    );
    expect(findSilences(close, RATE, { start: 0, end: 3.5 }).cuts).toEqual([]);
  });

  it('sin voz, no quita nada', () => {
    expect(findSilences(new Float32Array(RATE), RATE, { start: 0.2, end: 0.9 })).toEqual({
      start: 0.2,
      end: 0.9,
      cuts: [],
    });
  });
});

describe('cortar y silenciar un trozo', () => {
  const ramp = Float32Array.from({ length: 1000 }, (_, k) => (k < 500 ? 0.5 : -0.5));

  it('quita el trozo y junta los lados sin salto', () => {
    const out = cutOut(ramp, 1000, 0.3, 0.7);
    expect(out).toHaveLength(600);
    expect(out[280]).toBe(0.5);
    expect(out[320]).toBe(-0.5);
    // El paso de un lado al otro es poco a poco.
    for (let k = 1; k < out.length; k++) {
      expect(Math.abs(out[k]! - out[k - 1]!)).toBeLessThan(0.11);
    }
    // La toma de antes no cambia.
    expect(ramp).toHaveLength(1000);
    expect(ramp[299]).toBe(0.5);
    // Al principio o al final también.
    expect(cutOut(ramp, 1000, 0, 0.4)).toEqual(ramp.slice(400));
    expect(cutOut(ramp, 1000, 0.6, 5)).toEqual(ramp.slice(0, 600));
  });

  it('lo que iba después de un corte se adelanta', () => {
    expect(afterCut(1, 2, 3)).toBe(1);
    expect(afterCut(2.5, 2, 3)).toBe(2);
    expect(afterCut(5, 2, 3)).toBe(4);
  });

  it('deja el trozo en silencio sin cambiar lo que dura', () => {
    const out = muteOut(ramp, 1000, 0.3, 0.7);
    expect(out).toHaveLength(1000);
    expect(peakOf(out, 312, 688)).toBe(0);
    expect(out[299]).toBe(0.5);
    expect(out[700]).toBe(-0.5);
    expect(ramp[500]).toBe(-0.5);
  });
});

describe('volumen', () => {
  it('mide lo fuerte que se oye en LUFS: un tono de 1 kHz a -20 dB da -23', () => {
    const tone = Float32Array.from(
      { length: RATE * 2 },
      (_, k) => 0.1 * Math.sin((2 * Math.PI * 1000 * k) / RATE),
    );
    expect(loudness(tone, RATE)).toBeCloseTo(-23, 0);
    expect(loudness(new Float32Array(RATE), RATE)).toBe(-Infinity);
    expect(loudness(new Float32Array(0), RATE)).toBe(-Infinity);
  });

  it('iguala voces grabadas a volúmenes distintos, aunque tengan un golpe', () => {
    const heard = [-34, -24, -15].map((voice) => {
      const samples = recording([[0.5, 2.5]], 3, { voice, noise: -70 });
      // Un golpe fuerte en medio: con el pico, la voz se quedaba baja.
      for (let k = 0; k < 100; k++) samples[RATE + k] = 0.95;
      const out = applyEdit(samples, RATE, suggestedEdit(samples, RATE));
      expect(peakOf(out)).toBeLessThanOrEqual(CEILING + 1e-6);
      return loudness(out, RATE);
    });
    for (const level of heard) expect(Math.abs(level - TARGET_LOUDNESS)).toBeLessThan(1.5);
  });

  it('no pasa de ±24 dB y el silencio no se sube', () => {
    expect(
      levelingDb(recording([[0, 1]], 1, { voice: -60, noise: -90, clicks: false }), RATE, 0, 1),
    ).toBe(MAX_GAIN_DB);
    expect(levelingDb(new Float32Array(RATE), RATE, 0, 1)).toBe(0);
  });

  it('recorta, sube el volumen sin romper los picos y avisa si es demasiado', () => {
    const samples = recording([[0, 2]], 2, { voice: -12, clicks: false });
    const loud = { start: 0.5, end: 1.5, gainDb: 20 };
    const out = applyEdit(samples, RATE, loud);
    expect(lengthOf(out, RATE)).toBe(1);
    expect(peakOf(out)).toBeLessThanOrEqual(CEILING + 1e-6);
    expect(tooLoud(samples, RATE, loud)).toBe(true);
    expect(tooLoud(samples, RATE, suggestedEdit(samples, RATE))).toBe(false);
    // Sin pasarse, es la misma onda con más volumen.
    const soft = applyEdit(samples, RATE, { start: 0, end: 2, gainDb: gainToDb(0.5) });
    expect(soft[RATE]).toBeCloseTo(samples[RATE]! * 0.5);
    // Al recortar, entra desde el silencio: no chasquea.
    expect(Math.abs(out[0]!)).toBeLessThan(0.01);
    expect(Math.abs(out[out.length - 1]!)).toBeLessThan(0.01);
    // Un trozo fuera de la toma se queda dentro.
    expect(applyEdit(samples, RATE, { start: 1.5, end: 9, gainDb: 0 })).toHaveLength(RATE / 2);
  });
});

describe('quitar el ruido de fondo', () => {
  const noisy = recording(PHRASES, 7, { noise: -44 });

  it('baja el ruido donde no se habla y deja la voz', () => {
    const [normal, more] = [cleanNoise(noisy, RATE, 1), cleanNoise(noisy, RATE, 2)];
    expect(normal).toHaveLength(noisy.length);
    const quiet = [3, 4] as const;
    expect(rms(normal, ...quiet)).toBeLessThan(rms(noisy, ...quiet) - 10);
    expect(rms(more, ...quiet)).toBeLessThan(rms(normal, ...quiet) - 5);
    for (const clean of [normal, more]) {
      for (const [start, end] of PHRASES) {
        expect(Math.abs(rms(clean, start, end) - rms(noisy, start, end))).toBeLessThan(1);
      }
    }
  });

  it('también en una voz ya recortada, con el poco aire que se le deja', () => {
    const { end } = findVoice(noisy, RATE);
    const voice = noisy.slice(Math.round((end - 1.4) * RATE), Math.round(end * RATE));
    const clean = cleanNoise(voice, RATE, 1);
    expect(rms(clean, 1.3, 1.39)).toBeLessThan(rms(voice, 1.3, 1.39) - 8);
    expect(Math.abs(rms(clean, 0.1, 1.2) - rms(voice, 0.1, 1.2))).toBeLessThan(1);
    // Recortada al ras no se sabe cómo suena el ruido: no se toca.
    const tight = noisy.slice(Math.round(1.25 * RATE), Math.round(2.55 * RATE));
    expect(cleanNoise(tight, RATE, 1)).toBe(tight);
  });

  it('sin ruido, o sin pedirlo, la deja igual', () => {
    expect(cleanNoise(noisy, RATE, 0)).toBe(noisy);
    const silence = new Float32Array(RATE);
    expect(cleanNoise(silence, RATE, 1)).toBe(silence);
    const short = new Float32Array(100);
    expect(cleanNoise(short, RATE, 2)).toBe(short);
  });
});

describe('la forma de onda, el medidor y los textos', () => {
  it('dibuja la forma de onda con el mínimo y el máximo de cada columna', () => {
    const samples = new Float32Array(2500);
    for (let k = 1000; k < 1500; k++) samples[k] = k % 2 === 0 ? 0.5 : -0.5;
    const { min, max } = waveform(samples, 5);
    expect([...max]).toEqual([0, 0, 0.5, 0, 0]);
    expect([...min]).toEqual([0, 0, -0.5, 0, 0]);
  });

  it('el medidor del micrófono va de -60 dB (vacío) a 0 dB (lleno)', () => {
    expect(meterFill(0)).toBe(0);
    expect(meterFill(dbToGain(-60))).toBeCloseTo(0);
    expect(meterFill(dbToGain(-30))).toBeCloseTo(0.5);
    expect(meterFill(1)).toBe(1);
  });

  it('escribe dB y tiempos', () => {
    expect(dbText(0)).toBe('0 dB');
    expect(dbText(3.5)).toBe('+3,5 dB');
    expect(dbText(-6)).toBe('−6 dB');
    expect(takeTime(3.27)).toBe('0:03,2');
    expect(takeTime(75)).toBe('1:15,0');
  });
});
