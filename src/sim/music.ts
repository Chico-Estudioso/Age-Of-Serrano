/**
 * Qué música suena en la partida: la del juego (sintetizada), ninguna o una
 * pista (`public/musica/<pista>.m4a` o la subida al navegador) con su volumen.
 * La simulación solo guarda qué toca; la suena la partida (src/game).
 */
export type MusicChoice =
  | { kind: 'synth' }
  | { kind: 'silence' }
  /** `volume`, de 0 a 1, multiplica al de la música del menú. */
  | { kind: 'track'; track: string; volume: number };

/** La música de ahora: la del mapa al empezar o la última que ha puesto un trigger. */
export interface MusicState {
  choice: MusicChoice;
  /** Segundos que tarda en pasar de la de antes a esta (0: de golpe). */
  fade: number;
  /** Tick en que se puso (la partida cambia la que suena al verlo cambiar). */
  tick: number;
}

/** La de siempre: la del juego. */
export const SYNTH_MUSIC: MusicChoice = { kind: 'synth' };

/** Lo más que dura un fundido de música (s). */
export const MAX_MUSIC_FADE = 30;

export function copyMusicChoice(choice: MusicChoice): MusicChoice {
  return { ...choice };
}

export function copyMusicState(music: MusicState): MusicState {
  return { ...music, choice: copyMusicChoice(music.choice) };
}

/** Las dos eligen lo mismo (la misma pista con el mismo volumen, o la misma sin pista). */
export function sameMusic(a: MusicChoice, b: MusicChoice): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'track' && b.kind === 'track') {
    return a.track === b.track && a.volume === b.volume;
  }
  return true;
}
