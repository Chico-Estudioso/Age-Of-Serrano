import { type MenuMusic, type Soundtrack, SOUNDTRACK, TrackIdSchema } from '../data/soundtrack';
import { TrackPlayer, trackSlots } from './track-player';
import { sliderGain, type Volumes } from './volume';

/**
 * La música de la portada que se elige en el panel de administrador (en el
 * navegador, como los volúmenes): si no se elige ninguna, la del juego
 * (`soundtrack.json`).
 */
export const MENU_MUSIC_KEY = 'age-of-serrano/musica-portada';

/** Lo elegido: `undefined` si nada (la del juego), `null` si sin música. */
export function parseMenuMusic(text: string | null): MenuMusic | null | undefined {
  if (text === null) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (data === null) return null;
  if (typeof data !== 'object') return undefined;
  const { track, volume } = data as Record<string, unknown>;
  if (!TrackIdSchema.safeParse(track).success) return undefined;
  const v = typeof volume === 'number' && Number.isFinite(volume) ? volume : 0.8;
  return { track: track as string, volume: Math.min(Math.max(v, 0), 1) };
}

/** Lo elegido en este navegador (o `undefined` si no se puede leer). */
export function loadMenuMusic(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): MenuMusic | null | undefined {
  try {
    return parseMenuMusic(storage?.getItem(MENU_MUSIC_KEY) ?? null);
  } catch {
    return undefined;
  }
}

/** Lo guarda; con `undefined`, vuelve a la del juego. */
export function saveMenuMusic(
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null | undefined,
  music: MenuMusic | null | undefined,
): void {
  try {
    if (music === undefined) storage?.removeItem(MENU_MUSIC_KEY);
    else storage?.setItem(MENU_MUSIC_KEY, JSON.stringify(music));
  } catch {
    // Sin almacenamiento (modo privado de Safari, cuota llena): no se recuerda.
  }
}

/** La que suena en la portada: la elegida en el navegador o, si no, la del juego. */
export function menuMusic(
  storage: Pick<Storage, 'getItem'> | null | undefined,
  soundtrack: Soundtrack = SOUNDTRACK,
): MenuMusic | null {
  const chosen = loadMenuMusic(storage);
  return chosen === undefined ? soundtrack.menu : chosen;
}

/** Lo que tarda en entrar la música de la portada y en irse al empezar. */
const FADE_IN = 1.5;
const FADE_OUT = 0.6;

/**
 * Hace sonar la música de la portada. Se llama dentro de un toque (`ctx` y
 * `elements` ya desbloqueados); `url` puede tardar (la del navegador se lee de
 * IndexedDB). Al parar se va con un fundido y cierra su contexto.
 */
export function playMenuMusic(
  ctx: AudioContext,
  elements: readonly HTMLAudioElement[],
  music: MenuMusic,
  url: Promise<string>,
  volumes: Volumes,
): { stop(): void } {
  const out = ctx.createGain();
  out.gain.value = sliderGain(volumes.general) * sliderGain(volumes.music);
  out.connect(ctx.destination);
  let stopped = false;
  const player = new TrackPlayer(ctx, trackSlots(ctx, out, elements), () => player.stop(0));
  void url.then((src) => {
    if (!stopped) player.play(src, music.volume, FADE_IN);
  });
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      player.stop(FADE_OUT);
      setTimeout(() => void ctx.close().catch(() => {}), (FADE_OUT + 0.2) * 1000);
    },
  };
}
