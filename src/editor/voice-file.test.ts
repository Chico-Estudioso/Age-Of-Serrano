import { describe, expect, it } from 'vitest';
import { isWav } from '../game/media-paths';
import { loudness, TARGET_LOUDNESS } from './audio-edit';
import { encodeWav, isGameWav, prepareVoice, VOICE_RATE } from './voice-file';

describe('voces subidas en cualquier formato', () => {
  it('escribe un WAV mono de 16 bits que se lee igual', () => {
    const wav = encodeWav(new Float32Array([0, 0.5, -1, 1.5]), VOICE_RATE);
    expect(isWav(wav)).toBe(true);
    const view = new DataView(wav.buffer);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(VOICE_RATE);
    expect(view.getUint32(40, true)).toBe(8);
    expect(wav.length).toBe(44 + 8);
    // Lo que se pasa de 1 se queda en 1.
    expect([0, 1, 2, 3].map((k) => view.getInt16(44 + k * 2, true))).toEqual([
      0, 16384, -32767, 32767,
    ]);
  });

  it('quita el silencio de los extremos (dejando un poco) e iguala el volumen', () => {
    const samples = new Float32Array(VOICE_RATE * 3);
    for (let k = VOICE_RATE; k < VOICE_RATE * 2; k++) {
      samples[k] = 0.05 * Math.sin((2 * Math.PI * 440 * k) / VOICE_RATE);
    }
    const voice = prepareVoice(samples, VOICE_RATE);
    // Un segundo de voz y un cuarto de segundo de aire, repartido.
    expect(voice.length / VOICE_RATE).toBeCloseTo(1.25, 1);
    expect(loudness(voice, VOICE_RATE)).toBeCloseTo(TARGET_LOUDNESS, 0);
    expect(voice[0]).toBe(0);
  });

  it('el silencio entero se queda igual', () => {
    const silence = new Float32Array(10);
    expect(prepareVoice(silence, VOICE_RATE)).toBe(silence);
  });
});

describe('voces del estudio de grabación', () => {
  it('reconoce un WAV que ya es como los del juego (mono, 22 050 Hz, 16 bits)', () => {
    const wav = encodeWav(new Float32Array([0, 0.5, -0.5]), VOICE_RATE);
    expect(isGameWav(wav)).toBe(true);
    expect(isGameWav(encodeWav(new Float32Array(3), 44_100))).toBe(false);
    const stereo = wav.slice();
    new DataView(stereo.buffer).setUint16(22, 2, true);
    expect(isGameWav(stereo)).toBe(false);
    expect(isGameWav(new Uint8Array(10))).toBe(false);
  });
});
