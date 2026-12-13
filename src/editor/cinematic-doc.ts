import { AUDIO } from '../data/audio';
import { CHARACTERS } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { SOUNDTRACK, trackName } from '../data/soundtrack';
import {
  type CinematicImageEffect,
  CINEMATIC_ZOOMS,
  MAX_CINEMATIC_SECONDS,
} from '../sim/cinematics';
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
    { id: 'ilustraciones', name: 'Ilustraciones', types: ['image'] },
    { id: 'dialogo', name: 'Diálogo', types: ['line'] },
    { id: 'pantalla', name: 'Pantalla', types: ['fade', 'explosion'] },
    { id: 'sonido', name: 'Sonido', types: ['sound'] },
    { id: 'musica', name: 'Música', types: ['track', 'musicVolume', 'music'] },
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
  explosion: 'Explosión',
  music: 'Música de la misión',
  track: 'Pista de música',
  musicVolume: 'Volumen de la música',
  image: 'Ilustración',
};

/** Cómo se dice cada efecto de una ilustración. */
export const IMAGE_EFFECT_NAMES: Readonly<Record<CinematicImageEffect, string>> = {
  quieta: 'Quieta',
  acercar: 'Se acerca',
  alejar: 'Se aleja',
  izquierda: 'Hacia la izquierda',
  derecha: 'Hacia la derecha',
};

/**
 * El nombre que se sugiere para la ilustración número `n` (desde 0) de una
 * cinemática: `<mapa>-<cinemática>-imagen-<número>`, para que no se pisen.
 */
export function suggestedImage(doc: Pick<MapFile, 'name'>, cinematicId: string, n: number): string {
  const map = variableName(doc.name) || 'mapa';
  return `${map}-${cinematicId}-imagen-${String(n + 1).padStart(2, '0')}`.slice(0, 60);
}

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

/** Lo que se ve en el editor: dónde mira la cámara, su zoom y las unidades en pantalla. */
export interface EditorView {
  x: number;
  y: number;
  zoom: number;
  units: readonly { kind: string; owner: number; x: number; y: number }[];
}

/** Lo más que caben en una cinemática. */
const MAX_ACTORS = 20;

/** El zoom de cinemática más parecido a uno cualquiera (el del editor). */
export function cinematicZoom(zoom: number): number {
  let best: number = CINEMATIC_ZOOMS[0];
  for (const z of CINEMATIC_ZOOMS) if (Math.abs(z - zoom) < Math.abs(best - zoom)) best = z;
  return best;
}

/**
 * Una cinemática nueva con lo que se ve: la cámara donde está y con su zoom, y
 * de actores las tropas de los jugadores que hay en pantalla (hasta 20, las
 * del centro primero), cada una haciendo de la del mapa y a la vista desde el
 * principio. Empieza desde negro, como las demás.
 */
export function cinematicFromView(doc: MapFile, view: EditorView): MapFile {
  const added = addCinematic(doc);
  const index = added.cinematics.length - 1;
  const c = added.cinematics[index]!;
  const round = (n: number, max: number) => Math.min(max, Math.max(0, Math.round(n * 10) / 10));
  const x = round(view.x, doc.width);
  const y = round(view.y, doc.height);
  const troops = view.units
    .filter((u) => doc.players.some((p) => p.id === u.owner))
    .map((u) => ({ u, d: (u.x - x) ** 2 + (u.y - y) ** 2 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, MAX_ACTORS)
    .map(({ u }) => u);
  const counts = new Map<string, number>();
  const actors: MapActor[] = troops.map((u) => {
    const n = (counts.get(u.kind) ?? 0) + 1;
    counts.set(u.kind, n);
    return {
      id: `${variableName(u.kind) || 'actor'}-${n}`,
      kind: u.kind,
      team: doc.players.find((p) => p.id === u.owner)?.team ?? 'azul',
      x: u.x,
      y: u.y,
      fromMap: true,
    };
  });
  const events: MapCinematicEvent[] = [
    ...c.events.map((e) =>
      e.type === 'camera' ? { ...e, x, y, zoom: cinematicZoom(view.zoom) } : e,
    ),
    ...actors.map((a): MapCinematicEvent => ({ type: 'show', at: 0, actor: a.id })),
  ];
  return updateCinematic(added, index, { ...c, actors, events });
}

/** Los triggers que lanzan una cinemática (sus nombres). */
export function launchersOf(doc: MapFile, id: string): string[] {
  return doc.triggers
    .filter((t) => t.actions.some((a) => a.type === 'cinematic' && a.cinematic === id))
    .map((t) => t.name || t.id);
}

/** Un trigger que la lanza al empezar la partida (si no hay ya uno que la lance). */
export function launchAtStart(doc: MapFile, id: string): MapFile {
  const c = doc.cinematics.find((x) => x.id === id);
  if (!c || launchersOf(doc, id).length > 0) return doc;
  const ids = doc.triggers.map((t) => t.id);
  let n = 1;
  while (ids.includes(`trigger-${n}`)) n++;
  const trigger: MapFile['triggers'][number] = {
    id: `trigger-${n}`,
    name: `Al empezar: ${c.name || c.id}`.slice(0, 80),
    enabled: true,
    once: true,
    event: { type: 'start' },
    conditions: [],
    actions: [{ type: 'cinematic', cinematic: id }],
  };
  return { ...doc, triggers: [...doc.triggers, trigger] };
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
  const actor: MapActor = { id, kind, team: 'azul', x: at.x, y: at.y, fromMap: false };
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
  /** Las pistas de música del navegador (para elegir una al poner la primera). */
  library: readonly string[] = [],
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
    case 'explosion':
      return { type, at: time, x: middle.x, y: middle.y, size: 1 };
    case 'music':
      return { type, at: time, play: false };
    case 'track': {
      // La que ya pone la cinemática (para cambiarle el volumen) o la primera que haya.
      const before = c.events.findLast((e) => e.type === 'track' && e.track !== null);
      const track =
        (before?.type === 'track' ? before.track : null) ??
        library[0] ??
        SOUNDTRACK.tracks[0]?.id ??
        null;
      return { type, at: time, track, volume: 0.8, fade: 1, duck: 1 };
    }
    case 'musicVolume':
      return { type, at: time, duration: 1, to: 0.3 };
    case 'image': {
      const n = c.events.filter((e) => e.type === 'image').length;
      return {
        type,
        at: time,
        duration: 5,
        image: suggestedImage(doc, c.id, n),
        effect: 'acercar',
        fade: 1,
      };
    }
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
    case 'explosion':
      return `Explosión en (${e.x}, ${e.y})${e.size === 1 ? '' : `, de tamaño ${e.size}`}`;
    case 'music':
      return e.play ? 'Vuelve la música' : 'Calla la música';
    case 'track':
      if (e.track === null) return 'Quita la música';
      return `Música: ${trackName(e.track)} al ${percent(e.volume)}${e.duck < 1 ? `, con las voces al ${percent(e.duck)}` : ''}`;
    case 'musicVolume':
      return `Música al ${percent(e.to)}`;
    case 'image':
      return `Ilustración: ${e.image}${e.effect === 'quieta' ? '' : ` (${IMAGE_EFFECT_NAMES[e.effect].toLowerCase()})`}`;
  }
}

/** 0,8 → "80 %". */
function percent(v: number): string {
  return `${Math.round(v * 100)} %`;
}
