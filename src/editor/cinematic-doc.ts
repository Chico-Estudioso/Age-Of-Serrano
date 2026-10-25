import { AUDIO } from '../data/audio';
import { CHARACTERS } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { MAX_CINEMATIC_SECONDS } from '../sim/cinematics';
import { variableName } from './trigger-doc';

export type MapCinematic = MapFile['cinematics'][number];
export type MapActor = MapCinematic['actors'][number];
export type MapCinematicEvent = MapCinematic['events'][number];
export type CinematicEventType = MapCinematicEvent['type'];

/** Las pistas de la línea de tiempo y los eventos que van en cada una. */
export const TRACKS: readonly { id: string; name: string; types: readonly CinematicEventType[] }[] =
  [
    { id: 'camara', name: 'Cámara', types: ['camera'] },
    { id: 'personajes', name: 'Personajes', types: ['show', 'hide', 'move', 'animate'] },
    { id: 'dialogo', name: 'Diálogo', types: ['line'] },
    { id: 'pantalla', name: 'Pantalla', types: ['fade'] },
    { id: 'sonido', name: 'Sonido', types: ['sound', 'music'] },
  ];

/** Lo que se lee de cada tipo de evento en el editor. */
export const EVENT_NAMES: Readonly<Record<CinematicEventType, string>> = {
  camera: 'Mover la cámara',
  show: 'Enseñar un actor',
  hide: 'Esconder un actor',
  move: 'Llevar andando',
  animate: 'Animar',
  line: 'Línea de diálogo',
  fade: 'Fundido',
  sound: 'Sonido',
  music: 'Música',
};

/** La pista de un tipo de evento. */
export function trackOf(type: CinematicEventType): string {
  return TRACKS.find((t) => t.types.includes(type))?.id ?? 'camara';
}

/** Un segundo de la línea de tiempo: de décima en décima, entre 0 y el máximo. */
export function snapTime(seconds: number): number {
  return Math.min(MAX_CINEMATIC_SECONDS, Math.max(0, Math.round(seconds * 10) / 10));
}

/** El centro del mapa (donde empiezan la cámara y los actores). */
function center(doc: MapFile): { x: number; y: number } {
  return { x: Math.floor(doc.width / 2) + 0.5, y: Math.floor(doc.height / 2) + 0.5 };
}

/** Añade una cinemática que empieza desde negro con la cámara en el centro del mapa. */
export function addCinematic(doc: MapFile): MapFile {
  const ids = doc.cinematics.map((c) => c.id);
  let n = 1;
  while (ids.includes(`cinematica-${n}`)) n++;
  const c = center(doc);
  const cinematic: MapCinematic = {
    id: `cinematica-${n}`,
    name: `Cinemática ${n}`,
    actors: [],
    events: [
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: c.x, y: c.y, zoom: 1 },
    ],
  };
  return { ...doc, cinematics: [...doc.cinematics, cinematic] };
}

export function updateCinematic(doc: MapFile, index: number, c: MapCinematic): MapFile {
  return { ...doc, cinematics: doc.cinematics.map((x, k) => (k === index ? c : x)) };
}

export function removeCinematic(doc: MapFile, index: number): MapFile {
  return { ...doc, cinematics: doc.cinematics.filter((_, k) => k !== index) };
}

/** Añade un actor (de ese tipo de unidad, azul, en el centro); su id sale del nombre. */
export function addActor(doc: MapFile, index: number, name: string, kind: string): MapFile {
  const c = doc.cinematics[index];
  const id = variableName(name);
  if (!c || !id || c.actors.some((a) => a.id === id) || c.actors.length >= 20) return doc;
  const at = center(doc);
  const actor: MapActor = { id, kind, team: 'azul', x: at.x, y: at.y };
  return updateCinematic(doc, index, { ...c, actors: [...c.actors, actor] });
}

export function updateActor(
  doc: MapFile,
  index: number,
  id: string,
  patch: Partial<Omit<MapActor, 'id'>>,
): MapFile {
  const c = doc.cinematics[index];
  if (!c) return doc;
  return updateCinematic(doc, index, {
    ...c,
    actors: c.actors.map((a) => (a.id === id ? { ...a, ...patch } : a)),
  });
}

/** Quita un actor y los eventos que lo nombran. */
export function removeActor(doc: MapFile, index: number, id: string): MapFile {
  const c = doc.cinematics[index];
  if (!c) return doc;
  return updateCinematic(doc, index, {
    ...c,
    actors: c.actors.filter((a) => a.id !== id),
    events: c.events.filter((e) => !('actor' in e) || e.actor !== id),
  });
}

/**
 * Un evento nuevo de ese tipo en el segundo `at`, con lo más probable; null si
 * no se puede (los de actores, si la cinemática no tiene).
 */
export function newCinematicEvent(
  doc: MapFile,
  index: number,
  type: CinematicEventType,
  at: number,
): MapCinematicEvent | null {
  const c = doc.cinematics[index];
  if (!c) return null;
  const time = snapTime(at);
  const actor = c.actors[0];
  const middle = center(doc);
  switch (type) {
    case 'camera':
      return { type, at: time, duration: 2, x: middle.x, y: middle.y, zoom: 1 };
    case 'show':
    case 'hide':
      return actor ? { type, at: time, actor: actor.id } : null;
    case 'move':
      return actor
        ? {
            type,
            at: time,
            duration: 2,
            actor: actor.id,
            x: Math.min(doc.width, actor.x + 2),
            y: actor.y,
          }
        : null;
    case 'animate':
      return actor ? { type, at: time, duration: 1, actor: actor.id, anim: 'atacar' } : null;
    case 'line':
      return {
        type,
        at: time,
        duration: 3,
        character: 'narrador',
        text: 'Escribe aquí lo que dice',
        audio: null,
      };
    case 'fade':
      return { type, at: time, duration: 1, to: 1 };
    case 'sound':
      return { type, at: time, sound: Object.keys(AUDIO.sounds)[0] ?? 'boton' };
    case 'music':
      return { type, at: time, play: false };
  }
}

export function addEvent(doc: MapFile, index: number, event: MapCinematicEvent): MapFile {
  const c = doc.cinematics[index];
  if (!c) return doc;
  return updateCinematic(doc, index, { ...c, events: [...c.events, event] });
}

export function updateEvent(
  doc: MapFile,
  index: number,
  k: number,
  event: MapCinematicEvent,
): MapFile {
  const c = doc.cinematics[index];
  if (!c) return doc;
  return updateCinematic(doc, index, {
    ...c,
    events: c.events.map((e, j) => (j === k ? event : e)),
  });
}

export function removeEvent(doc: MapFile, index: number, k: number): MapFile {
  const c = doc.cinematics[index];
  if (!c) return doc;
  return updateCinematic(doc, index, { ...c, events: c.events.filter((_, j) => j !== k) });
}

/** Lleva un evento a otro segundo (de décima en décima). */
export function moveEvent(doc: MapFile, index: number, k: number, at: number): MapFile {
  const e = doc.cinematics[index]?.events[k];
  if (!e) return doc;
  const time = snapTime(at);
  return time === e.at ? doc : updateEvent(doc, index, k, { ...e, at: time });
}

/** Lo que dice un evento en su bloque de la línea de tiempo. */
export function eventLabel(doc: MapFile, e: MapCinematicEvent): string {
  switch (e.type) {
    case 'camera':
      return `Cámara a (${e.x}, ${e.y})`;
    case 'show':
      return `Aparece ${e.actor}`;
    case 'hide':
      return `Se va ${e.actor}`;
    case 'move':
      return `${e.actor} anda a (${e.x}, ${e.y})`;
    case 'animate':
      return `${e.actor}: ${e.anim}`;
    case 'line': {
      const who =
        [...doc.characters, ...CHARACTERS].find((c) => c.id === e.character)?.name ?? e.character;
      return `${who}: ${e.text}`;
    }
    case 'fade':
      return e.to >= 1 ? 'A negro' : e.to <= 0 ? 'Desde negro' : `Fundido al ${e.to * 100} %`;
    case 'sound':
      return `Sonido: ${e.sound}`;
    case 'music':
      return e.play ? 'Vuelve la música' : 'Calla la música';
  }
}
