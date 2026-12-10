import { describe, expect, it } from 'vitest';
import {
  applyEdit,
  clips,
  dbText,
  dbToGain,
  findVoice,
  gainToDb,
  levelingDb,
  MAX_GAIN_DB,
  meterFill,
  suggestedEdit,
  takeTime,
  waveform,
} from './audio-edit';

const RATE = 1000;

/** Un segundo de silencio, medio de voz (a `level`) y otro segundo de silencio. */
function take(level = 0.25): Float32Array {
  const samples = new Float32Array(2500);
  for (let k = 1000; k < 1500; k++) samples[k] = k % 2 === 0 ? level : -level;
  return samples;
}

describe('editar una toma en el estudio de grabación', () => {
  it('encuentra la voz entre los silencios, con un poco de margen', () => {
    expect(findVoice(take(), RATE)).toEqual({ start: 0.9, end: 1.6 });
    // Todo silencio: la toma entera.
    expect(findVoice(new Float32Array(500), RATE)).toEqual({ start: 0, end: 0.5 });
  });

  it('iguala el volumen para que el pico quede a -1 dB, sin pasarse', () => {
    expect(levelingDb(take(0.25), RATE, 0, 2.5)).toBe(11);
    expect(levelingDb(take(1), RATE, 0, 2.5)).toBe(-1);
    expect(levelingDb(take(0.0001), RATE, 0, 2.5)).toBe(0);
    expect(levelingDb(take(0.012), RATE, 0, 2.5)).toBe(MAX_GAIN_DB);
    expect(suggestedEdit(take(0.25), RATE)).toEqual({ start: 0.9, end: 1.6, gainDb: 11 });
  });

  it('recorta y sube o baja el volumen, y dice si satura', () => {
    const samples = take(0.5);
    const out = applyEdit(samples, RATE, { start: 1, end: 1.5, gainDb: gainToDb(1.5) });
    expect(out).toHaveLength(500);
    expect(out[0]).toBeCloseTo(0.75);
    // La toma de antes no cambia.
    expect(samples[1000]).toBe(0.5);
    expect(clips(samples, RATE, { start: 0, end: 2.5, gainDb: 6 })).toBe(false);
    expect(clips(samples, RATE, { start: 0, end: 2.5, gainDb: 7 })).toBe(true);
    // Un trozo fuera de la toma se queda dentro.
    expect(applyEdit(samples, RATE, { start: 2, end: 9, gainDb: 0 })).toHaveLength(500);
  });

  it('dibuja la forma de onda con el mínimo y el máximo de cada columna', () => {
    const { min, max } = waveform(take(0.5), 5);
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
