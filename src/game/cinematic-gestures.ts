import type { Cinematic, CinematicEvent } from '../sim/cinematics';
import type { ActorFrame, CinematicFrame, LineEvent } from './cinematic';

/** A qué unidad se parece quien habla (la de su retrato), para saber qué actor es. */
export type SpeakerLook = (character: string) => { unit: string; team: string } | null;

/** La animación de quien habla. */
export const TALK_ANIM = 'hablar';
/** Hasta dónde se atiende a quien habla (casillas). */
export const HEARING_RADIUS = 8;
/** Lo que tarda en volverse quien escucha (s): el primero, y lo que añade cada uno de los demás. */
const TURN_DELAY = 0.2;
const TURN_STAGGER = 0.12;

/** Dirección en casillas, como `dx` y `dy` de un actor. */
interface Facing {
  dx: number;
  dy: number;
}

type Move = Extract<CinematicEvent, { type: 'move' }>;

/**
 * El actor que dice una línea, entre los que se ven: el que se llama como el
 * personaje o, si no, uno como su retrato (mejor si es de su color). Null si no
 * está en escena (el narrador, alguien que llama de lejos…).
 */
export function speakerActor(
  actors: readonly ActorFrame[],
  character: string,
  look: SpeakerLook,
): ActorFrame | null {
  const seen = actors.filter((a) => a.visible);
  const named = seen.find((a) => a.id === character);
  if (named) return named;
  const who = look(character);
  if (!who) return null;
  const alike = seen.filter((a) => a.kind === who.unit);
  return alike.find((a) => a.team === who.team) ?? alike[0] ?? null;
}

/**
 * Los actores de un instante, conversando: quien habla gesticula y mira a con
 * quien habla, y los de alrededor se vuelven hacia él. Quien anda o hace algo que
 * pide la cinemática sigue con lo suyo. Es, como `cinematicFrame`, una función
 * pura del tiempo. Con `silent`, su voz ya ha acabado: deja de gesticular.
 */
export function withGestures(
  c: Pick<Cinematic, 'events'>,
  frame: Pick<CinematicFrame, 'actors' | 'line'>,
  t: number,
  look: SpeakerLook,
  silent = false,
): ActorFrame[] {
  const { actors } = frame;
  const lines = c.events
    .filter((e): e is LineEvent => e.type === 'line' && e.at <= t)
    .sort((a, b) => a.at - b.at);
  const said = lines.flatMap((line) => {
    const speaker = speakerActor(actors, line.character, look);
    return speaker ? [{ line, speaker }] : [];
  });
  const now = frame.line ? speakerActor(actors, frame.line.character, look) : null;
  return actors.map((actor, k) => {
    if (!actor.visible || actor.anim === 'andar') return actor;
    const anim = actor === now && !silent && actor.anim === 'reposo' ? TALK_ANIM : actor.anim;
    const facing = lookingAt(c, actor, k, said, actors, t);
    if (!facing) return anim === actor.anim ? actor : { ...actor, anim };
    return { ...actor, anim, ...facing };
  });
}

/** Hacia dónde mira un actor parado, o null si mira hacia donde anduvo. */
function lookingAt(
  c: Pick<Cinematic, 'events'>,
  actor: ActorFrame,
  index: number,
  said: readonly { line: LineEvent; speaker: ActorFrame }[],
  actors: readonly ActorFrame[],
  t: number,
): Facing | null {
  const moved = c.events
    .filter((e): e is Move => e.type === 'move' && e.actor === actor.id && e.at <= t)
    .reduce((last, e) => Math.max(last, e.at + e.duration), -1);
  // Lo que hace ahora porque lo pide la cinemática: lo que oiga mientras no le distrae.
  const busy = c.events
    .filter(
      (e) => e.type === 'animate' && e.actor === actor.id && e.at <= t && t < e.at + e.duration,
    )
    .reduce((since, e) => Math.min(since, e.at), Infinity);
  for (let i = said.length - 1; i >= 0; i--) {
    const { line, speaker } = said[i]!;
    // Anduvo después de esa línea: mira hacia donde iba.
    if (line.at + line.duration <= moved) return null;
    if (speaker === actor) {
      const partner = partnerOf(actor, said.slice(0, i), actors);
      if (partner) return towardsCamera(towards(actor, partner));
      continue;
    }
    if (line.at >= busy || t < line.at + TURN_DELAY + TURN_STAGGER * index) continue;
    const d = distance(speaker, actor);
    if (d > 0 && d <= HEARING_RADIUS) return towards(actor, speaker);
  }
  return null;
}

function towards(from: ActorFrame, to: ActorFrame): Facing {
  return { dx: to.x - from.x, dy: to.y - from.y };
}

/**
 * Quien habla nunca da la espalda a la cámara, como en el teatro: si con quien
 * habla está detrás (más arriba en la pantalla), se queda de lado.
 */
function towardsCamera({ dx, dy }: Facing): Facing {
  if (dx + dy >= 0) return { dx, dy };
  return dx - dy >= 0 ? { dx: 1, dy: -1 } : { dx: -1, dy: 1 };
}

/** Con quién habla: el último que ha hablado antes que él o, si no, el que tiene más cerca. */
function partnerOf(
  speaker: ActorFrame,
  before: readonly { speaker: ActorFrame }[],
  actors: readonly ActorFrame[],
): ActorFrame | null {
  const near = (a: ActorFrame): boolean => {
    const d = distance(a, speaker);
    return a !== speaker && a.visible && d > 0 && d <= HEARING_RADIUS;
  };
  const last = before.findLast((b) => near(b.speaker))?.speaker;
  if (last) return last;
  return actors
    .filter(near)
    .reduce<ActorFrame | null>(
      (best, a) => (!best || distance(a, speaker) < distance(best, speaker) ? a : best),
      null,
    );
}

function distance(a: ActorFrame, b: ActorFrame): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
