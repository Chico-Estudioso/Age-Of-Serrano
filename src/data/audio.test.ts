import { describe, expect, it } from 'vitest';
import rawMusic from './music.json';
import rawSounds from './sounds.json';
import { AUDIO, buildAudio } from './audio';
import { CATALOG } from './catalog';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('sonidos y música por datos', () => {
  it('los del juego son válidos', () => {
    expect(Object.keys(AUDIO.sounds).length).toBeGreaterThan(10);
    expect(AUDIO.music.tracks.length).toBeGreaterThan(0);
  });

  it('nombran unidades y recursos que existen', () => {
    for (const kind of Object.keys(AUDIO.triggers.attack.kinds)) {
      expect(CATALOG.units[kind], kind).toBeDefined();
    }
    for (const resource of Object.keys(AUDIO.triggers.gather)) {
      expect(CATALOG.resources.map((r) => r.id)).toContain(resource);
    }
  });

  it('un sonido que no existe, repetido o con capas raras no se carga', () => {
    const missing = clone(rawSounds);
    missing.triggers.select = 'no-existe';
    expect(() => buildAudio(missing, rawMusic)).toThrow('Sonido que no existe: no-existe');

    const repeated = clone(rawSounds);
    repeated.sounds.push(clone(repeated.sounds[0]!));
    expect(() => buildAudio(repeated, rawMusic)).toThrow('Sonido repetido');

    const odd = clone(rawSounds) as { sounds: { layers: { wave: string }[] }[] };
    odd.sounds[0]!.layers[0]!.wave = 'violin';
    expect(() => buildAudio(odd, rawMusic)).toThrow();
  });

  it('las frases de una pista son igual de largas, no empiezan alargando y se entienden', () => {
    const uneven = clone(rawMusic);
    uneven.tracks[0]!.phrases = ['0 . 2 .', '0 .'];
    expect(() => buildAudio(rawSounds, uneven)).toThrow('no son igual de largas');

    const hold = clone(rawMusic);
    hold.tracks[0]!.phrases = ['- 0 . .'];
    expect(() => buildAudio(rawSounds, hold)).toThrow('empieza alargando');

    const nonsense = clone(rawMusic);
    nonsense.tracks[0]!.phrases = ['0 do re'];
    expect(() => buildAudio(rawSounds, nonsense)).toThrow();

    const unknown = clone(rawMusic);
    unknown.tracks[0]!.instrument = 'gaita';
    expect(() => buildAudio(rawSounds, unknown)).toThrow('Instrumento que no existe: gaita');
  });
});
