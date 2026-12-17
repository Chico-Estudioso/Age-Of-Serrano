import {
  type Cinematic,
  type CinematicEvent,
  type CinematicImageEffect,
  cinematicLength,
} from '../sim/cinematics';

/** Un actor en un instante de la cinemática. */
export interface ActorFrame {
  id: string;
  kind: string;
  team: string;
  /** Dónde está (coordenadas de mapa). */
  x: number;
  y: number;
  visible: boolean;
  /** Animación: `reposo`, `andar` o la que pida un evento. */
  anim: string;
  /** Hacia dónde mira (vector en coordenadas de mapa). */
  dx: number;
  dy: number;
}

export type LineEvent = Extract<CinematicEvent, { type: 'line' }>;

/** Lo que se ve y se oye en un instante de la cinemática. */
export interface CinematicFrame {
  /** Dónde mira la cámara (punto del mapa) y con qué zoom; null si aún no la ha movido ninguna. */
  camera: { x: number; y: number; zoom: number } | null;
  /** Negro por encima de todo: 0 nada, 1 negro del todo. */
  fade: number;
  actors: ActorFrame[];
  /** La línea de diálogo que está sonando, o null. */
  line: LineEvent | null;
  /** Si la música de la misión tiene que sonar (null: como estaba). */
  music: boolean | null;
  /** La música propia de la cinemática (null: aún no ha puesto ninguna). */
  track: TrackFrame | null;
  /** Las ilustraciones que se ven, de la de abajo a la de arriba. */
  images: ImageFrame[];
  /** Ya ha acabado. */
  done: boolean;
}

/** La música propia de la cinemática en un instante. */
export interface TrackFrame {
  /** La pista que suena (null: ninguna). */
  track: string | null;
  /** Su volumen ahora (0 a 1), con el fundido de entrada, los tramos y lo que baja con las voces. */
  volume: number;
  /** Lo que tarda en pasar de la de antes a esta (s). */
  fade: number;
}

/** Una ilustración en un instante de la cinemática. */
export interface ImageFrame {
  /** El evento (su número en la cinemática): la misma ilustración de un instante al siguiente. */
  key: number;
  image: string;
  effect: CinematicImageEffect;
  /** Cuánto lleva de su movimiento: 0 al entrar, 1 al irse. */
  progress: number;
  /** 0 no se ve, 1 se ve entera. */
  opacity: number;
}

type ImageEvent = Extract<CinematicEvent, { type: 'image' }>;

/**
 * Las ilustraciones que se ven en `t`. Cada una entra en su fundido; si otra
 * empieza antes de que acabe (o justo al acabar), se queda entera debajo hasta
 * que la otra ha entrado del todo, y así se funden; si no, se va en su
 * fundido al acabar.
 */
export function imagesAt(c: Pick<Cinematic, 'events'>, t: number): ImageFrame[] {
  const images = c.events
    .map((e, key) => ({ e, key }))
    .filter((x): x is { e: ImageEvent; key: number } => x.e.type === 'image')
    .sort((a, b) => a.e.at - b.e.at || a.key - b.key);
  const frames: ImageFrame[] = [];
  images.forEach(({ e, key }, k) => {
    if (t < e.at) return;
    const next = images[k + 1]?.e;
    const handoff = next !== undefined && next.at <= e.at + e.duration;
    let opacity: number;
    let span: number;
    if (handoff) {
      // Entera hasta que la siguiente ha entrado.
      span = next.at + Math.min(next.fade, next.duration) - e.at;
      if (t >= e.at + span) return;
      const fadeIn = Math.min(e.fade, e.duration);
      opacity = fadeIn > 0 ? Math.min(1, (t - e.at) / fadeIn) : 1;
    } else {
      span = e.duration;
      if (t >= e.at + span) return;
      const fade = Math.min(e.fade, e.duration / 2);
      const fadeIn = fade > 0 ? Math.min(1, (t - e.at) / fade) : 1;
      const fadeOut = fade > 0 ? Math.min(1, (e.at + e.duration - t) / fade) : 1;
      opacity = Math.min(fadeIn, fadeOut);
    }
    frames.push({
      key,
      image: e.image,
      effect: e.effect,
      progress: span > 0 ? Math.min(1, (t - e.at) / span) : 1,
      opacity,
    });
  });
  // Las que tapa del todo una que ya ha entrado no hace falta dibujarlas.
  const covering = frames.findLastIndex((f) => f.opacity >= 1);
  return covering > 0 ? frames.slice(covering) : frames;
}

/** Cuánto se agranda una ilustración que se mueve (para que no se vean sus bordes al desplazarse). */
const IMAGE_ZOOM = 0.12;

/**
 * Cómo se ve una ilustración con su efecto en ese punto de su movimiento: su
 * escala y cuánto se desplaza de lado (en fracción de su ancho).
 */
export function imageTransform(
  effect: CinematicImageEffect,
  progress: number,
): { scale: number; x: number } {
  const p = Math.min(1, Math.max(0, progress));
  switch (effect) {
    case 'quieta':
      return { scale: 1, x: 0 };
    case 'acercar':
      return { scale: 1 + IMAGE_ZOOM * p, x: 0 };
    case 'alejar':
      return { scale: 1 + IMAGE_ZOOM * (1 - p), x: 0 };
    case 'izquierda':
      return { scale: 1 + IMAGE_ZOOM, x: (IMAGE_ZOOM / 2) * (1 - 2 * p) };
    case 'derecha':
      return { scale: 1 + IMAGE_ZOOM, x: (IMAGE_ZOOM / 2) * (2 * p - 1) };
  }
}

/** Lo que tarda en irse la música de una cinemática al acabar (s). */
export const CINEMATIC_TRACK_END = 1;

/** Lo que tarda en bajar la música antes de una línea y en volver después (s). */
export const DUCK_IN = 0.4;
export const DUCK_OUT = 0.8;

/** Cómo va la voz de la línea que suena: lo que lleva y lo que dura (null si aún no se sabe), en segundos. */
export interface VoiceProgress {
  elapsed: number;
  duration: number | null;
}

/** Lo que se queda antes del final de una línea mientras su voz sigue sonando (s). */
export const LINE_HOLD = 0.001;

/**
 * El instante de la cinemática `dt` segundos (de verdad) después de `t`, con
 * la voz de `line` sonando. Si la voz dura más de lo que le queda a la línea,
 * todo va más despacio a la vez (la cámara, los actores, la música), lo justo
 * para que la línea acabe con la voz; si aún no se sabe cuánto dura, va a su
 * paso. En los dos casos, no pasa del final de la línea hasta que la voz acaba:
 * una voz grabada nunca se corta. Sin voz (o ya acabada), avanza `dt`.
 */
export function advanceWithVoice(
  t: number,
  dt: number,
  line: LineEvent | null,
  voice: VoiceProgress | null,
): number {
  if (!line || !voice) return t + dt;
  const end = line.at + line.duration;
  if (t >= end) return t + dt;
  let rate = 1;
  if (voice.duration !== null) {
    const voiceLeft = voice.duration - voice.elapsed;
    const lineLeft = end - t;
    if (voiceLeft > lineLeft) rate = lineLeft / voiceLeft;
  }
  return Math.min(t + dt * rate, end - LINE_HOLD);
}

/** Cuánto se está hablando en `t`: 1 durante una línea, y sube y baja antes y después. */
export function voiceWeight(lines: readonly LineEvent[], t: number): number {
  let w = 0;
  for (const l of lines) {
    const end = l.at + l.duration;
    let x = 0;
    if (t >= l.at && t <= end) x = 1;
    else if (t < l.at && t > l.at - DUCK_IN) x = (t - (l.at - DUCK_IN)) / DUCK_IN;
    else if (t > end && t < end + DUCK_OUT) x = 1 - (t - end) / DUCK_OUT;
    w = Math.max(w, x);
  }
  return w;
}

/** Un volumen que va de `from` a `to` entre `at` y `at + duration`. */
interface Ramp {
  from: number;
  to: number;
  at: number;
  duration: number;
}

function rampAt(r: Ramp, t: number): number {
  if (r.duration <= 0 || t >= r.at + r.duration) return r.to;
  return lerp(r.from, r.to, Math.max(0, (t - r.at) / r.duration));
}

/** Entra y sale despacio (para la cámara). */
function ease(f: number): number {
  return f * f * (3 - 2 * f);
}

/** Cuánto lleva hecho un evento con duración en `t`: 0 sin empezar, 1 acabado. */
function progress(e: { at: number; duration: number }, t: number): number {
  if (t >= e.at + e.duration) return 1;
  return Math.max(0, (t - e.at) / e.duration);
}

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

/** Los eventos por orden de tiempo (a igual tiempo, como van en la lista). */
export function sortedEvents(c: Pick<Cinematic, 'events'>): CinematicEvent[] {
  return c.events
    .map((e, k) => ({ e, k }))
    .sort((a, b) => a.e.at - b.e.at || a.k - b.k)
    .map(({ e }) => e);
}

/** La música propia de la cinemática en un instante, con su volumen sin contar las voces. */
export interface TrackLevel extends TrackFrame {
  /** El volumen de los tramos y del fundido de entrada, sin lo que baja con las voces. */
  level: number;
}

/**
 * La música propia de la cinemática en el segundo `t` (null si aún no ha
 * puesto ninguna). La usan la partida y la curva de la línea de tiempo.
 */
export function trackAt(c: Pick<Cinematic, 'events'>, t: number): TrackLevel | null {
  // El evento de la pista que suena, su volumen (los tramos) y su entrada.
  let track: Extract<CinematicEvent, { type: 'track' }> | null = null;
  let level: Ramp = { from: 0, to: 0, at: 0, duration: 0 };
  let entry = { at: 0, fade: 0 };
  for (const e of sortedEvents(c)) {
    if (e.at > t) break;
    if (e.type === 'track') {
      if (track && track.track !== null && track.track === e.track) {
        // La misma pista: sigue sonando y va a su nuevo volumen en `fade`.
        level = { from: rampAt(level, e.at), to: e.volume, at: e.at, duration: e.fade };
      } else {
        level = { from: e.volume, to: e.volume, at: e.at, duration: 0 };
        entry = { at: e.at, fade: e.fade };
      }
      track = e;
    } else if (e.type === 'musicVolume') {
      level = { from: rampAt(level, e.at), to: e.to, at: e.at, duration: e.duration };
    }
  }
  if (!track) return null;
  // Todas las líneas, también las que aún no han empezado (la música baja antes).
  const lines = c.events.filter((e): e is LineEvent => e.type === 'line');
  const entering = entry.fade > 0 ? Math.min(1, (t - entry.at) / entry.fade) : 1;
  const value = track.track === null ? 0 : rampAt(level, t) * entering;
  return {
    track: track.track,
    level: value,
    volume: value * lerp(1, track.duck, voiceWeight(lines, t)),
    fade: track.fade,
  };
}

/**
 * Lo que se ve en el segundo `t` de la cinemática. Es una función pura del
 * tiempo: la misma cinemática en el mismo instante da siempre lo mismo, se
 * llegue saltando o paso a paso.
 */
export function cinematicFrame(c: Cinematic, t: number): CinematicFrame {
  let camera: CinematicFrame['camera'] = null;
  let fade = 0;
  let line: LineEvent | null = null;
  let music: boolean | null = null;
  const actors = new Map<string, ActorFrame>(
    c.actors.map((a) => [
      a.id,
      { ...a, visible: false, anim: 'reposo', dx: 1, dy: 1 } satisfies ActorFrame,
    ]),
  );
  for (const e of sortedEvents(c)) {
    if (e.at > t) break;
    switch (e.type) {
      case 'camera': {
        // La primera vez salta; después va desde donde estaba.
        const from: { x: number; y: number } = camera ?? e;
        const f: number = camera ? ease(progress(e, t)) : 1;
        camera = { x: lerp(from.x, e.x, f), y: lerp(from.y, e.y, f), zoom: e.zoom };
        break;
      }
      case 'fade':
        fade = lerp(fade, e.to, progress(e, t));
        break;
      case 'show':
      case 'hide': {
        const actor = actors.get(e.actor);
        if (actor) actor.visible = e.type === 'show';
        break;
      }
      case 'move': {
        const actor = actors.get(e.actor);
        if (!actor) break;
        const f = progress(e, t);
        if (e.x !== actor.x || e.y !== actor.y) {
          actor.dx = e.x - actor.x;
          actor.dy = e.y - actor.y;
        }
        actor.x = lerp(actor.x, e.x, f);
        actor.y = lerp(actor.y, e.y, f);
        actor.anim = f < 1 ? 'andar' : 'reposo';
        break;
      }
      case 'animate': {
        const actor = actors.get(e.actor);
        if (actor) actor.anim = t < e.at + e.duration ? e.anim : 'reposo';
        break;
      }
      case 'line':
        if (t < e.at + e.duration) line = e;
        break;
      case 'music':
        music = e.play;
        break;
      case 'track':
      case 'musicVolume':
      case 'sound':
      case 'explosion':
      case 'image':
        break;
    }
  }
  const track = trackAt(c, t);
  return {
    camera,
    fade,
    actors: [...actors.values()],
    line,
    music,
    track: track && { track: track.track, volume: track.volume, fade: track.fade },
    images: imagesAt(c, t),
    done: t >= cinematicLength(c),
  };
}

/** Lo lejos que puede estar la tropa de un actor `fromMap` de donde empieza (casillas). */
export const STAND_IN_RADIUS = 1;

/**
 * Las unidades de la partida que hacen los actores `fromMap` de la cinemática:
 * para cada uno, la de su tipo más cerca de donde empieza (a una casilla o
 * menos), cada una para un solo actor. Las que salen aquí no se dibujan
 * mientras dura. Un actor sin unidad (se ha ido de allí o ha muerto) sale igual.
 */
export function standIns(
  c: Pick<Cinematic, 'actors'>,
  units: readonly { id: number; kind: string; x: number; y: number }[],
): Map<string, number> {
  const taken = new Map<string, number>();
  const used = new Set<number>();
  for (const actor of c.actors) {
    if (!actor.fromMap) continue;
    let best: number | null = null;
    let bestDistance = STAND_IN_RADIUS * STAND_IN_RADIUS;
    for (const u of units) {
      if (u.kind !== actor.kind || used.has(u.id)) continue;
      const d = (u.x - actor.x) ** 2 + (u.y - actor.y) ** 2;
      if (d <= bestDistance) {
        best = u.id;
        bestDistance = d;
      }
    }
    if (best !== null) {
      taken.set(actor.id, best);
      used.add(best);
    }
  }
  return taken;
}

/** El sonido de las explosiones de las cinemáticas (src/data/sounds.json). */
export const EXPLOSION_SOUND = 'explosion';

/** Lo que pasa de golpe en un instante: un sonido, una línea (su voz) o una explosión. */
export type CinematicCue = Extract<CinematicEvent, { type: 'sound' | 'line' | 'explosion' }>;

/**
 * Lo que empieza entre `from` (sin contarlo) y `to`: los efectos de sonido, las
 * líneas (para que suene su voz) y las explosiones. Desde el principio, `from` es -1.
 */
export function cinematicCues(
  c: Pick<Cinematic, 'events'>,
  from: number,
  to: number,
): CinematicCue[] {
  return sortedEvents(c).filter(
    (e): e is CinematicCue =>
      (e.type === 'sound' || e.type === 'line' || e.type === 'explosion') &&
      e.at > from &&
      e.at <= to,
  );
}
