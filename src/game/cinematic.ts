import { type Cinematic, type CinematicEvent, cinematicLength } from '../sim/cinematics';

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
  /** Si la música tiene que sonar (null: como estaba). */
  music: boolean | null;
  /** Ya ha acabado. */
  done: boolean;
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
      case 'sound':
        break;
    }
  }
  return { camera, fade, actors: [...actors.values()], line, music, done: t >= cinematicLength(c) };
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

/**
 * Lo que empieza entre `from` (sin contarlo) y `to`: los efectos de sonido y
 * las líneas (para que suene su voz). Desde el principio, `from` es -1.
 */
export function cinematicCues(
  c: Pick<Cinematic, 'events'>,
  from: number,
  to: number,
): Extract<CinematicEvent, { type: 'sound' | 'line' }>[] {
  return sortedEvents(c).filter(
    (e): e is Extract<CinematicEvent, { type: 'sound' | 'line' }> =>
      (e.type === 'sound' || e.type === 'line') && e.at > from && e.at <= to,
  );
}
