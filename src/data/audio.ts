import { z } from 'zod';
import rawMusic from './music.json';
import rawSounds from './sounds.json';

const FREQ = z.number().positive().max(20_000);
const SECONDS = z.number().min(0).max(10);

/** Una capa de un sonido: una onda (o ruido) con su envolvente y, si acaso, un filtro. */
export const SoundLayerSchema = z
  .object({
    wave: z.enum(['sine', 'triangle', 'square', 'sawtooth', 'noise']),
    /** Hz; el ruido no la usa. Si hay `freqEnd`, baja o sube hasta ella. */
    freq: FREQ.default(440),
    freqEnd: FREQ.optional(),
    /** Segundos antes de empezar, subiendo, a tope y apagándose. */
    delay: SECONDS.default(0),
    attack: SECONDS.default(0.005),
    hold: SECONDS.default(0),
    release: z.number().min(0.005).max(10).default(0.1),
    gain: z.number().min(0).max(1).default(1),
    filter: z
      .object({
        type: z.enum(['lowpass', 'highpass', 'bandpass']),
        freq: FREQ,
        freqEnd: FREQ.optional(),
        q: z.number().positive().max(100).default(1),
      })
      .strict()
      .optional(),
  })
  .strict();

/** Un efecto de sonido sintetizado (src/data/sounds.json). */
export const SoundSchema = z
  .object({
    id: z.string().min(1),
    volume: z.number().min(0).max(1).default(1),
    /** Cuánto cambia el tono al azar cada vez, en centésimas de semitono (arriba o abajo). */
    vary: z.number().min(0).max(1200).default(0),
    /** Segundos mínimos entre dos veces el mismo sonido (que cien golpes no saturen). */
    cooldown: z.number().min(0).max(60).default(0.05),
    layers: z.array(SoundLayerSchema).min(1).max(8),
  })
  .strict();

const SoundId = z.string().min(1);

/** Qué sonido suena con cada cosa que pasa en la partida. */
export const SoundTriggersSchema = z
  .object({
    button: SoundId,
    select: SoundId,
    order: SoundId,
    attackOrder: SoundId,
    trained: SoundId,
    built: SoundId,
    placed: SoundId,
    researched: SoundId,
    age: SoundId,
    /** Un objetivo de la misión cumplido. */
    objective: SoundId,
    underAttack: SoundId,
    victory: SoundId,
    defeat: SoundId,
    death: SoundId,
    destroyed: SoundId,
    /** Cada golpe: cuerpo a cuerpo, a distancia, contra un edificio y el de algunas unidades. */
    attack: z
      .object({
        melee: SoundId,
        ranged: SoundId,
        building: SoundId,
        kinds: z.record(z.string(), SoundId).default({}),
      })
      .strict(),
    /** Al recoger una unidad de cada recurso (por id de recurso). */
    gather: z.record(z.string(), SoundId).default({}),
  })
  .strict();

/** Un instrumento de la música: como un sonido, afinado en La 440. */
export const InstrumentSchema = z
  .object({
    id: z.string().min(1),
    /** Si se mantiene mientras dura la nota (flauta, bordón) o se apaga solo (laúd). */
    sustain: z.boolean().default(false),
    /** Sin afinación (percusión): suena igual sea cual sea la nota. */
    pitched: z.boolean().default(true),
    layers: z.array(SoundLayerSchema).min(1).max(8),
  })
  .strict();

/**
 * Frase de una pista: un paso por palabra. Un número es el grado de la escala
 * (0 la tónica; negativos o mayores que la escala cambian de octava), `x` es la
 * tónica (para la percusión), `-` alarga la nota anterior y `.` es silencio.
 */
const PhraseSchema = z
  .string()
  .regex(/^\s*(-?\d+|x|-|\.)(\s+(-?\d+|x|-|\.))*\s*$/, 'frase con pasos que no se entienden');

export const MusicTrackSchema = z
  .object({
    instrument: z.string().min(1),
    /** Octavas por encima (o por debajo) de la tónica. */
    octave: z.number().int().min(-3).max(4).default(0),
    volume: z.number().min(0).max(1).default(1),
    /** Probabilidad de que la pista calle una vuelta entera, para que no suene siempre igual. */
    rest: z.number().min(0).max(1).default(0),
    /** Frases entre las que elige al azar en cada vuelta; todas igual de largas. */
    phrases: z.array(PhraseSchema).min(1),
  })
  .strict();

/** Música de la partida (src/data/music.json): pistas que se combinan sin fin. */
export const MusicSchema = z
  .object({
    bpm: z.number().min(30).max(240),
    /** Pasos por pulso (2: cada paso es una corchea). */
    stepsPerBeat: z.number().int().min(1).max(8),
    /** Nota MIDI de la tónica (50 es Re 3). */
    root: z.number().int().min(24).max(96),
    /** Semitonos de cada grado de la escala desde la tónica. */
    scale: z.array(z.number().int().min(0).max(11)).min(1).max(12),
    instruments: z.array(InstrumentSchema).min(1),
    tracks: z.array(MusicTrackSchema).min(1),
  })
  .strict();

export type SoundLayer = z.infer<typeof SoundLayerSchema>;
export type Sound = z.infer<typeof SoundSchema>;
export type SoundTriggers = z.infer<typeof SoundTriggersSchema>;
export type Instrument = z.infer<typeof InstrumentSchema>;
export type MusicTrack = z.infer<typeof MusicTrackSchema>;
export type Music = z.infer<typeof MusicSchema>;

export interface AudioData {
  sounds: Readonly<Record<string, Sound>>;
  triggers: SoundTriggers;
  music: Music;
}

/** Pasos de una frase (sin espacios de más). */
export function phraseSteps(phrase: string): string[] {
  return phrase.trim().split(/\s+/);
}

/** Valida los sonidos y la música y comprueba que todo lo que nombran existe. */
export function buildAudio(sounds: unknown = rawSounds, music: unknown = rawMusic): AudioData {
  const data = z
    .object({ sounds: z.array(SoundSchema).min(1), triggers: SoundTriggersSchema })
    .strict()
    .parse(sounds);
  const byId: Record<string, Sound> = {};
  for (const sound of data.sounds) {
    if (byId[sound.id]) throw new Error(`Sonido repetido: ${sound.id}`);
    byId[sound.id] = sound;
  }
  const t = data.triggers;
  const named = [
    t.button,
    t.select,
    t.order,
    t.attackOrder,
    t.trained,
    t.built,
    t.placed,
    t.researched,
    t.age,
    t.objective,
    t.underAttack,
    t.victory,
    t.defeat,
    t.death,
    t.destroyed,
    t.attack.melee,
    t.attack.ranged,
    t.attack.building,
    ...Object.values(t.attack.kinds),
    ...Object.values(t.gather),
  ];
  for (const id of named) if (!byId[id]) throw new Error(`Sonido que no existe: ${id}`);

  const song = MusicSchema.parse(music);
  const instruments = new Set<string>();
  for (const instrument of song.instruments) {
    if (instruments.has(instrument.id)) throw new Error(`Instrumento repetido: ${instrument.id}`);
    instruments.add(instrument.id);
  }
  for (const track of song.tracks) {
    if (!instruments.has(track.instrument)) {
      throw new Error(`Instrumento que no existe: ${track.instrument}`);
    }
    const lengths = new Set(track.phrases.map((p) => phraseSteps(p).length));
    if (lengths.size > 1)
      throw new Error(`Las frases de ${track.instrument} no son igual de largas`);
    for (const phrase of track.phrases) {
      if (phraseSteps(phrase)[0] === '-') {
        throw new Error(`Una frase de ${track.instrument} empieza alargando una nota`);
      }
    }
  }
  return { sounds: byId, triggers: t, music: song };
}

export const AUDIO: AudioData = buildAudio();
