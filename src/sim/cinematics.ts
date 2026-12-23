// Cinemáticas del mapa: datos planos. La simulación solo guarda las del mapa y
// apunta cuándo un trigger lanza una; las reproduce la interfaz con la partida
// parada (src/game/cinematic.ts), así que no cambian el mundo.

/** Zooms de cámara que puede pedir una cinemática (los mismos que el juego: pixel art nítido). */
export const CINEMATIC_ZOOMS = [0.5, 1, 2, 3, 4] as const;

/** Animaciones que se pueden pedir a un actor; si su sprite no la tiene, se queda en reposo. */
export const CINEMATIC_ANIMS = ['andar', 'trabajar', 'atacar', 'hablar'] as const;

/**
 * Cómo se mueve una ilustración mientras se ve (despacio): quieta, acercándose,
 * alejándose o deslizándose hacia la izquierda o hacia la derecha.
 */
export const CINEMATIC_IMAGE_EFFECTS = [
  'quieta',
  'acercar',
  'alejar',
  'izquierda',
  'derecha',
] as const;
export type CinematicImageEffect = (typeof CINEMATIC_IMAGE_EFFECTS)[number];

/** Lo grande que puede ser una explosión (1, la de un barco; 3, la de una fortaleza). */
export const MAX_EXPLOSION_SIZE = 3;

/** Lo más que dura una cinemática (s). */
export const MAX_CINEMATIC_SECONDS = 300;

/** Un personaje de la cinemática: el sprite de un tipo de unidad, con un color, en una casilla. */
export interface CinematicActor {
  id: string;
  /** Tipo de unidad del que toma el sprite. */
  kind: string;
  /** Color de equipo. */
  team: string;
  /** Dónde está al empezar (coordenadas de mapa). Empieza escondido. */
  x: number;
  y: number;
  /**
   * Hace de una tropa del mapa: la unidad de su tipo que tiene debajo al empezar
   * se esconde mientras dura la cinemática (y después sigue donde estaba).
   */
  fromMap: boolean;
}

/**
 * Lo que pasa en un momento (`at`, en segundos desde que empieza). Los que
 * tienen `duration` duran eso; los demás son instantáneos.
 */
export type CinematicEvent =
  /** Llevar la cámara a un punto del mapa (con `duration` 0, de golpe) y con ese zoom. */
  | { type: 'camera'; at: number; duration: number; x: number; y: number; zoom: number }
  | { type: 'show'; at: number; actor: string }
  | { type: 'hide'; at: number; actor: string }
  /** Llevar un actor andando hasta un punto, en línea recta. */
  | { type: 'move'; at: number; duration: number; actor: string; x: number; y: number }
  /** Una animación del actor durante un rato (trabajar, atacar…). */
  | { type: 'animate'; at: number; duration: number; actor: string; anim: string }
  /** Una línea de diálogo, como subtítulo y con su voz si la tiene. */
  | {
      type: 'line';
      at: number;
      duration: number;
      character: string;
      text: string;
      audio: string | null;
    }
  /** Fundido a negro (`to` 1) o desde negro (`to` 0). */
  | { type: 'fade'; at: number; duration: number; to: number }
  /** Un efecto de sonido del juego. */
  | { type: 'sound'; at: number; sound: string }
  /**
   * Una explosión en un punto del mapa: una bola de fuego, humo, chispas y
   * escombros, con su estruendo. `size` va de 0,5 a `MAX_EXPLOSION_SIZE`.
   */
  | { type: 'explosion'; at: number; x: number; y: number; size: number }
  /** Parar o volver a poner la música de la misión. */
  | { type: 'music'; at: number; play: boolean }
  /**
   * Música propia de la cinemática: desde `at` suena esa pista en bucle (null:
   * ninguna) con su volumen, entrando en `fade` s; la de la misión calla hasta
   * que acaba. Con `duck` por debajo de 1, baja a esa parte mientras hablan.
   */
  | {
      type: 'track';
      at: number;
      track: string | null;
      volume: number;
      fade: number;
      duck: number;
    }
  /** Un tramo de volumen: lleva el de la música de la cinemática a `to` en `duration` s. */
  | { type: 'musicVolume'; at: number; duration: number; to: number }
  /**
   * Una ilustración a pantalla completa (encima del mapa y debajo de los
   * subtítulos), que entra en `fade` s y se mueve con su efecto. Si la sigue
   * otra, se funde con ella; si no, se va en `fade` s al acabar.
   */
  | {
      type: 'image';
      at: number;
      duration: number;
      image: string;
      effect: CinematicImageEffect;
      fade: number;
    };

export interface Cinematic {
  id: string;
  name: string;
  actors: CinematicActor[];
  events: CinematicEvent[];
}

/** Las pistas de música que pone una cinemática (sin repetir). */
export function cinematicTracks(c: Pick<Cinematic, 'events'>): string[] {
  const tracks = c.events.flatMap((e) => (e.type === 'track' && e.track !== null ? [e.track] : []));
  return [...new Set(tracks)];
}

/** Las ilustraciones que enseña una cinemática (sin repetir). */
export function cinematicImages(c: Pick<Cinematic, 'events'>): string[] {
  return [...new Set(c.events.flatMap((e) => (e.type === 'image' ? [e.image] : [])))];
}

/** Las líneas de diálogo de una cinemática (para buscar sus voces). */
export function cinematicLines(
  c: Pick<Cinematic, 'events'>,
): Extract<CinematicEvent, { type: 'line' }>[] {
  return c.events.filter((e): e is Extract<CinematicEvent, { type: 'line' }> => e.type === 'line');
}

/** Lo que dura una cinemática: hasta que acaba su último evento (s). */
export function cinematicLength(c: Pick<Cinematic, 'events'>): number {
  let end = 0;
  for (const e of c.events) end = Math.max(end, e.at + ('duration' in e ? e.duration : 0));
  return end;
}
