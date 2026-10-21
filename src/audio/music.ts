import { type Instrument, type Music, phraseSteps } from '../data/audio';

/** Una nota de una frase: en qué paso empieza, qué grado y cuántos pasos dura. */
export interface PhraseNote {
  step: number;
  degree: number;
  steps: number;
}

/** Una nota lista para sonar. */
export interface ScheduledNote {
  instrument: Instrument;
  /** Reloj del contexto de audio (s). */
  when: number;
  /** Multiplica las frecuencias del instrumento (afinado en La 440). */
  pitch: number;
  gain: number;
  /** Segundos que dura. */
  length: number;
}

/** Las notas de una frase (`0 . 2 - 4`) y cuántos pasos tiene. */
export function phraseNotes(phrase: string): { length: number; notes: PhraseNote[] } {
  const steps = phraseSteps(phrase);
  const notes: PhraseNote[] = [];
  steps.forEach((token, step) => {
    if (token === '-') {
      const previous = notes[notes.length - 1];
      if (previous && previous.step + previous.steps === step) previous.steps++;
    } else if (token !== '.') {
      notes.push({ step, degree: token === 'x' ? 0 : Number(token), steps: 1 });
    }
  });
  return { length: steps.length, notes };
}

/** Semitonos desde la tónica de un grado de la escala (los de fuera cambian de octava). */
export function degreeSemitones(scale: readonly number[], degree: number): number {
  const n = scale.length;
  const octave = Math.floor(degree / n);
  return octave * 12 + (scale[degree - octave * n] ?? 0);
}

/** Frecuencia de una nota MIDI (69 es La 440). */
export function midiHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Segundos que dura un paso. */
export function stepSeconds(music: Music): number {
  return 60 / (music.bpm * music.stepsPerBeat);
}

interface TrackState {
  phrases: { length: number; notes: PhraseNote[] }[];
  instrument: Instrument;
  /** Frase de esta vuelta, o null si la pista calla. */
  current: { length: number; notes: PhraseNote[] } | null;
  /** Paso en el que empezó esta vuelta. */
  start: number;
}

/**
 * Música sin fin: cada pista elige al azar una de sus frases (o callar) en cada
 * vuelta, y las notas se programan un poco antes de que toquen, en el reloj del
 * audio, para que no dependan de los fotogramas.
 */
export class MusicPlayer {
  private readonly tracks: TrackState[];
  private readonly step: number;
  private startTime = 0;
  private nextStep = 0;
  private on = false;

  constructor(
    private readonly music: Music,
    private readonly play: (note: ScheduledNote) => void,
    private readonly random: () => number = Math.random,
  ) {
    const instruments = new Map(music.instruments.map((i) => [i.id, i]));
    this.step = stepSeconds(music);
    this.tracks = music.tracks.map((track) => ({
      phrases: track.phrases.map(phraseNotes),
      instrument: instruments.get(track.instrument)!,
      current: null,
      start: Number.NEGATIVE_INFINITY,
    }));
  }

  get playing(): boolean {
    return this.on;
  }

  /** Empieza desde el principio en `when` (reloj del audio). */
  start(when: number): void {
    this.on = true;
    this.startTime = when;
    this.nextStep = 0;
    for (const track of this.tracks) track.start = Number.NEGATIVE_INFINITY;
  }

  /** Deja de programar notas (las ya programadas acaban de sonar). */
  stop(): void {
    this.on = false;
  }

  /** Programa las notas que tocan antes de `now + ahead`. */
  update(now: number, ahead = 0.4): void {
    if (!this.on) return;
    // Si se ha quedado atrás (pestaña dormida, un tirón), sigue desde ahora sin amontonar notas.
    const behind = Math.floor((now - this.startTime) / this.step);
    if (behind > this.nextStep + 1) this.nextStep = behind;
    while (this.startTime + this.nextStep * this.step < now + ahead) {
      this.playStep(this.nextStep);
      this.nextStep++;
    }
  }

  private playStep(step: number): void {
    const when = this.startTime + step * this.step;
    this.music.tracks.forEach((track, k) => {
      const state = this.tracks[k]!;
      const length = state.phrases[0]?.length ?? 1;
      if (step - state.start >= length) {
        state.start = step;
        const rests = this.random() < track.rest;
        state.current = rests
          ? null
          : (state.phrases[Math.floor(this.random() * state.phrases.length)] ?? null);
      }
      const at = step - state.start;
      for (const note of state.current?.notes ?? []) {
        if (note.step !== at) continue;
        const midi =
          this.music.root + track.octave * 12 + degreeSemitones(this.music.scale, note.degree);
        this.play({
          instrument: state.instrument,
          when,
          pitch: state.instrument.pitched ? midiHz(midi) / 440 : 1,
          gain: track.volume,
          length: note.steps * this.step,
        });
      }
    });
  }
}
