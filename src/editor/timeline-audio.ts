import {
  CINEMATIC_TRACK_END,
  DUCK_IN,
  DUCK_OUT,
  EXPLOSION_SOUND,
  sortedEvents,
  trackAt,
} from '../game/cinematic';
import { type Cinematic, cinematicLength } from '../sim/cinematics';
import { MAX_MUSIC_FADE } from '../sim/music';
import { type MapCinematicEvent, snapTime } from './cinematic-doc';

/** Los niveles de zoom de la línea de tiempo (píxeles por segundo). */
export const ZOOMS = [12, 24, 48, 96, 192] as const;
/** El de al abrirla. */
export const DEFAULT_ZOOM = 48;
/** Lo más que dura un tramo de volumen (s), como cualquier duración de una cinemática. */
const MAX_RAMP = 60;

/** El nivel de zoom siguiente (1: acercar, -1: alejar); en los extremos se queda. */
export function zoomed(scale: number, direction: 1 | -1): number {
  let k = 0;
  for (let i = 0; i < ZOOMS.length; i++) {
    if (Math.abs(ZOOMS[i]! - scale) < Math.abs(ZOOMS[k]! - scale)) k = i;
  }
  return ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, k + direction))]!;
}

/** Cada cuántos segundos va una marca de la regla para que no se monten los números. */
export function rulerStep(scale: number): number {
  return [1, 2, 5, 10, 30].find((s) => s * scale >= 40) ?? 30;
}

/** Un trozo de la cinemática en que suena una misma pista de música. */
export interface MusicSegment {
  track: string;
  /** Cuándo empieza (s). */
  from: number;
  /** Cuándo la cambia otra o la quita un evento, o acaba la cinemática (s). */
  to: number;
  /** Lo que tarda en irse desde `to` (s). */
  fadeOut: number;
}

/**
 * Los trozos de la cinemática con su música: desde que la pone un evento de
 * pista hasta que otro pone otra o la quita (con el fundido de ese) o hasta
 * que acaba la cinemática (y se va en un segundo, como en la partida).
 */
export function musicSegments(c: Pick<Cinematic, 'events'>): MusicSegment[] {
  const segments: MusicSegment[] = [];
  let current: MusicSegment | null = null;
  for (const e of sortedEvents(c)) {
    if (e.type !== 'track' || (current && e.track === current.track)) continue;
    if (current) {
      current.to = e.at;
      current.fadeOut = e.fade;
    }
    current =
      e.track === null
        ? null
        : { track: e.track, from: e.at, to: Infinity, fadeOut: CINEMATIC_TRACK_END };
    if (current) segments.push(current);
  }
  const end = cinematicLength(c);
  for (const s of segments) {
    if (s.to === Infinity) s.to = Math.max(s.from, end);
  }
  return segments;
}

/**
 * El volumen de la pista de un trozo en `t`: 0 antes de empezar, el de la
 * cinemática mientras dura (con lo que baja con las voces o sin ello) y, al
 * acabar, baja hasta 0 en su fundido.
 */
export function segmentVolume(
  c: Pick<Cinematic, 'events'>,
  segment: MusicSegment,
  t: number,
  voices: boolean,
): number {
  if (t < segment.from) return 0;
  if (t < segment.to) {
    const now = trackAt(c, t);
    if (!now || now.track !== segment.track) return 0;
    return voices ? now.volume : now.level;
  }
  if (segment.fadeOut <= 0 || t >= segment.to + segment.fadeOut) return 0;
  const last = segment.to > segment.from ? segmentVolume(c, segment, segment.to - 1e-6, voices) : 0;
  return last * (1 - (t - segment.to) / segment.fadeOut);
}

/** Un punto de la curva de la música. */
export interface CurvePoint {
  t: number;
  /** El volumen de los tramos (lo que se arrastra). */
  level: number;
  /** Lo que suena de verdad, con lo que baja con las voces. */
  volume: number;
}

/** Lo más que se calcula de la curva entre esquinas (para que no pese en una cinemática larga). */
const MAX_SAMPLES = 2000;

/**
 * La curva de la música para dibujarla: cada `step` segundos (o menos a
 * menudo, si son muchos) y, además, en cada segundo donde cambia algo (para
 * que las esquinas salgan en su sitio).
 */
export function musicCurve(c: Pick<Cinematic, 'events'>, step: number): CurvePoint[] {
  const segments = musicSegments(c);
  if (segments.length === 0) return [];
  const end = Math.max(...segments.map((s) => s.to + s.fadeOut));
  const times = new Set<number>();
  const every = Math.max(0.01, step, end / MAX_SAMPLES);
  for (let t = 0; t < end; t += every) times.add(Math.round(t * 1000) / 1000);
  times.add(end);
  const corner = (t: number) => {
    if (t < 0 || t > end) return;
    times.add(t);
    // Justo antes, para los saltos.
    if (t > 0) times.add(t - 0.001);
  };
  for (const e of c.events) {
    if (e.type === 'track') {
      corner(e.at);
      corner(e.at + e.fade);
    } else if (e.type === 'musicVolume') {
      corner(e.at);
      corner(e.at + e.duration);
    } else if (e.type === 'line') {
      corner(e.at - DUCK_IN);
      corner(e.at);
      corner(e.at + e.duration);
      corner(e.at + e.duration + DUCK_OUT);
    }
  }
  for (const s of segments) {
    corner(s.from);
    corner(s.to);
    corner(s.to + s.fadeOut);
  }
  return [...times]
    .sort((a, b) => a - b)
    .map((t) => {
      let level = 0;
      let volume = 0;
      for (const s of segments) {
        level = Math.max(level, segmentVolume(c, s, t, false));
        volume = Math.max(volume, segmentVolume(c, s, t, true));
      }
      return { t, level, volume };
    });
}

/** Un punto de la curva que se arrastra: el final de un tramo o de la entrada de una pista. */
export interface CurveHandle {
  /** El evento (su número en la cinemática). */
  k: number;
  t: number;
  volume: number;
}

/**
 * Los puntos que se arrastran: dónde llega cada «Volumen de la música» y
 * dónde acaba de entrar cada «Pista de música».
 */
export function curveHandles(c: { events: readonly MapCinematicEvent[] }): CurveHandle[] {
  return c.events.flatMap((e, k): CurveHandle[] => {
    if (e.type === 'track' && e.track !== null) return [{ k, t: e.at + e.fade, volume: e.volume }];
    if (e.type === 'musicVolume') return [{ k, t: e.at + e.duration, volume: e.to }];
    return [];
  });
}

/** Un volumen de 0 a 1, de 5 % en 5 %. */
function snapVolume(v: number): number {
  return Math.round(Math.min(1, Math.max(0, v)) * 20) / 20;
}

const tenths = (s: number) => Math.round(s * 10) / 10;

/**
 * El evento con su punto llevado a (`t`, `volume`): de lado cambia lo que
 * dura el tramo (o el fundido de entrada) y de arriba abajo, su volumen.
 */
export function dragHandle(e: MapCinematicEvent, t: number, volume: number): MapCinematicEvent {
  const length = tenths(t - e.at);
  if (e.type === 'track') {
    return {
      ...e,
      fade: Math.min(MAX_MUSIC_FADE, Math.max(0, length)),
      volume: snapVolume(volume),
    };
  }
  if (e.type === 'musicVolume') {
    return { ...e, duration: Math.min(MAX_RAMP, Math.max(0, length)), to: snapVolume(volume) };
  }
  return e;
}

/**
 * Un punto nuevo en la curva (doble clic): un tramo que llega a ese volumen en
 * `t` desde un segundo antes (o desde el principio, si no hay tanto).
 */
export function volumePoint(t: number, volume: number): MapCinematicEvent {
  const end = snapTime(t);
  const duration = Math.min(1, end);
  return { type: 'musicVolume', at: tenths(end - duration), duration, to: snapVolume(volume) };
}

/** Lo que tiene que durar una línea para que su voz no se corte (de décima en décima, hacia arriba). */
export function lengthForVoice(seconds: number): number {
  return Math.min(MAX_RAMP, Math.ceil(seconds * 10 - 1e-6) / 10);
}

/** Si la voz dura más que la línea (en la partida, la cinemática la espera; en la línea de tiempo se oye cortada). */
export function voiceIsCut(lineDuration: number, seconds: number): boolean {
  return seconds > lineDuration + 0.05;
}

/** Una voz que hay que oír al reproducir desde un segundo. */
export interface VoiceCue {
  /** El nombre del audio de la línea. */
  audio: string;
  /** Cuándo empieza, contando desde que se pulsa (s). */
  when: number;
  /** Desde qué segundo del audio (si se empieza a mitad de la línea). */
  offset: number;
  /** Cuándo se corta, contando desde que se pulsa: al acabar la línea (la línea de tiempo no se estira, como la partida). */
  until: number;
}

/** Las voces que se oyen al reproducir desde `from`. */
export function voiceCues(c: Pick<Cinematic, 'events'>, from: number): VoiceCue[] {
  return sortedEvents(c).flatMap((e): VoiceCue[] =>
    e.type === 'line' && e.audio !== null && e.at + e.duration > from
      ? [
          {
            audio: e.audio,
            when: Math.max(0, e.at - from),
            offset: Math.max(0, from - e.at),
            until: e.at + e.duration - from,
          },
        ]
      : [],
  );
}

/**
 * Los efectos de sonido que se oyen al reproducir desde `from` (y cuándo, desde
 * que se pulsa), con el estruendo de las explosiones.
 */
export function soundCues(
  c: Pick<Cinematic, 'events'>,
  from: number,
): { sound: string; when: number }[] {
  return sortedEvents(c).flatMap((e) => {
    if (e.at < from) return [];
    if (e.type === 'sound') return [{ sound: e.sound, when: e.at - from }];
    if (e.type === 'explosion') return [{ sound: EXPLOSION_SOUND, when: e.at - from }];
    return [];
  });
}

/** El volumen de una pista al reproducir desde `from`: cuándo empieza y sus valores cada `step`. */
export interface GainCurve {
  track: string;
  /** Cuándo empieza a sonar, desde que se pulsa (s). */
  when: number;
  /** Por qué segundo de la pista va al empezar a sonar (antes de dar la vuelta). */
  position: number;
  /** Lo que suena (s). */
  duration: number;
  values: Float32Array;
}

/** Las pistas que se oyen al reproducir desde `from`, con su volumen (con las voces) cada `step`. */
export function gainCurves(c: Pick<Cinematic, 'events'>, from: number, step = 0.02): GainCurve[] {
  return musicSegments(c).flatMap((s): GainCurve[] => {
    const start = Math.max(from, s.from);
    const end = s.to + s.fadeOut;
    if (end - start < step) return [];
    const n = Math.max(2, Math.ceil((end - start) / step) + 1);
    const values = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      values[i] = segmentVolume(c, s, start + ((end - start) * i) / (n - 1), true);
    }
    return [
      {
        track: s.track,
        when: start - from,
        position: start - s.from,
        duration: end - start,
        values,
      },
    ];
  });
}
