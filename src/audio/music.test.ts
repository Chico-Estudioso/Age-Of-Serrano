import { describe, expect, it } from 'vitest';
import { MusicSchema } from '../data/audio';
import { degreeSemitones, midiHz, MusicPlayer, phraseNotes, type ScheduledNote } from './music';

const MUSIC = MusicSchema.parse({
  bpm: 120,
  stepsPerBeat: 2,
  root: 57,
  scale: [0, 2, 4, 5, 7, 9, 11],
  instruments: [
    { id: 'tono', layers: [{ wave: 'sine' }] },
    { id: 'tambor', pitched: false, layers: [{ wave: 'noise' }] },
  ],
  tracks: [
    { instrument: 'tono', octave: 1, volume: 0.5, phrases: ['0 - 2 .'] },
    { instrument: 'tambor', rest: 0.5, phrases: ['x . x .'] },
  ],
});

describe('música', () => {
  it('lee las frases: números, x, notas alargadas y silencios', () => {
    expect(phraseNotes('0 - - 2 . x -1')).toEqual({
      length: 7,
      notes: [
        { step: 0, degree: 0, steps: 3 },
        { step: 3, degree: 2, steps: 1 },
        { step: 5, degree: 0, steps: 1 },
        { step: 6, degree: -1, steps: 1 },
      ],
    });
    // Un "-" tras un silencio no alarga nada.
    expect(phraseNotes('0 . -').notes).toEqual([{ step: 0, degree: 0, steps: 1 }]);
  });

  it('los grados fuera de la escala cambian de octava', () => {
    const dorian = [0, 2, 3, 5, 7, 9, 10];
    expect(degreeSemitones(dorian, 0)).toBe(0);
    expect(degreeSemitones(dorian, 4)).toBe(7);
    expect(degreeSemitones(dorian, 7)).toBe(12);
    expect(degreeSemitones(dorian, 9)).toBe(15);
    expect(degreeSemitones(dorian, -1)).toBe(-2);
  });

  it('la nota MIDI 69 es La 440, y una octava dobla la frecuencia', () => {
    expect(midiHz(69)).toBe(440);
    expect(midiHz(81)).toBeCloseTo(880);
  });

  it('programa las notas a tiempo, con su altura, su volumen y su duración', () => {
    const notes: ScheduledNote[] = [];
    // El azar alterna: el tambor toca una vuelta sí y otra no.
    const draws = [0.9, 0, 0.9, 0, 0.9, 0, 0.1];
    let k = 0;
    const player = new MusicPlayer(
      MUSIC,
      (n) => notes.push(n),
      () => draws[k++ % draws.length]!,
    );
    player.start(10);
    player.update(10, 1); // 120 bpm en corcheas: 0,25 s por paso; un segundo son 4 pasos.

    const tone = notes.filter((n) => n.instrument.id === 'tono');
    expect(tone.map((n) => n.when)).toEqual([10, 10.5]);
    // La 3 (57) una octava arriba es La 4: justo el La 440 del instrumento.
    expect(tone[0]?.pitch).toBeCloseTo(1);
    expect(tone[0]?.length).toBeCloseTo(0.5);
    expect(tone[0]?.gain).toBe(0.5);
    expect(tone[1]?.pitch).toBeCloseTo(2 ** (4 / 12));
    const drum = notes.filter((n) => n.instrument.id === 'tambor');
    expect(drum.map((n) => n.when)).toEqual([10, 10.5]);
    // La percusión no se afina.
    expect(drum[0]?.pitch).toBe(1);

    // La segunda vuelta: el tambor calla (0,1 < 0,5 de silencio).
    notes.length = 0;
    player.update(11, 0.9);
    expect(notes.filter((n) => n.instrument.id === 'tambor')).toHaveLength(0);
    expect(notes.filter((n) => n.instrument.id === 'tono')).toHaveLength(2);
  });

  it('si se queda atrás, sigue desde ahora sin amontonar notas; parada, no programa nada', () => {
    const notes: ScheduledNote[] = [];
    const player = new MusicPlayer(
      MUSIC,
      (n) => notes.push(n),
      () => 0.9,
    );
    player.start(0);
    player.update(0, 0.1);
    notes.length = 0;
    player.update(60, 0.1);
    expect(notes.every((n) => n.when >= 59.5)).toBe(true);
    player.stop();
    notes.length = 0;
    player.update(61, 1);
    expect(notes).toHaveLength(0);
    expect(player.playing).toBe(false);
  });
});
