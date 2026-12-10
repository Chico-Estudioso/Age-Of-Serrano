import { musicUrl, type Soundtrack, SOUNDTRACK, trackName } from '../data/soundtrack';
import { isM4a, isMp3, isWav } from '../game/media-paths.ts';
import type { MediaStore } from '../game/media-store';
import type { MusicChoice } from '../sim/music';

/**
 * La música subida al navegador: cada pista en `musica/<nombre>.m4a` (dentro,
 * AAC, MP3 o WAV), como las de `public/musica/`. La usan los mapas (su música y
 * la de sus triggers) y la portada.
 */
export const MUSIC_FOLDER = 'musica/';

/** El nombre de pista que sale de un archivo: minúsculas, números y guiones. */
export function trackIdFrom(fileName: string): string {
  return fileName
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}

/** La pista de una ruta guardada (`musica/<nombre>.m4a`), o null si no es música. */
export function trackOfPath(path: string): string | null {
  const match = /^musica\/([a-z0-9-]{1,60})\.m4a$/.exec(path);
  return match ? match[1]! : null;
}

/** Las pistas subidas a este navegador, por orden. */
export async function libraryTracks(store: MediaStore | null): Promise<string[]> {
  if (!store) return [];
  const paths = await store.list().catch(() => []);
  return paths
    .map(trackOfPath)
    .filter((t): t is string => t !== null)
    .sort();
}

/** Qué formato es (para enseñarlo), o null si no es uno que se guarde tal cual. */
export function musicFormat(bytes: Uint8Array): 'M4A' | 'MP3' | 'WAV' | null {
  if (isM4a(bytes)) return 'M4A';
  if (isMp3(bytes)) return 'MP3';
  if (isWav(bytes)) return 'WAV';
  return null;
}

/** La frecuencia de la música que se convierte en el navegador (la de un CD). */
const MUSIC_RATE = 44_100;

/** WAV de 16 bits con varios canales intercalados. */
export function encodeWavChannels(channels: readonly Float32Array[], rate: number): Uint8Array {
  const count = Math.max(1, channels.length);
  const frames = channels[0]?.length ?? 0;
  const bytes = new Uint8Array(44 + frames * count * 2);
  const view = new DataView(bytes.buffer);
  const text = (at: number, s: string) => {
    for (let k = 0; k < s.length; k++) view.setUint8(at + k, s.charCodeAt(k));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + frames * count * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, count, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * count * 2, true);
  view.setUint16(32, count * 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, frames * count * 2, true);
  for (let f = 0; f < frames; f++) {
    for (let c = 0; c < count; c++) {
      const s = Math.max(-1, Math.min(1, channels[c]?.[f] ?? 0));
      view.setInt16(44 + (f * count + c) * 2, Math.round(s * 0x7fff), true);
    }
  }
  return bytes;
}

/**
 * Lo que se guarda de una pista: MP3, M4A y WAV tal cual (los suenan todos los
 * navegadores, también Safari); en otro formato (OGG, FLAC…), un WAV estéreo
 * convertido en el navegador, que ocupa mucho más. Falla (con el motivo en
 * español) si el navegador no la entiende.
 */
export async function musicForStore(file: Blob): Promise<{ blob: Blob; converted: boolean }> {
  const data = await file.arrayBuffer();
  const format = musicFormat(new Uint8Array(data));
  if (format === 'M4A') return { blob: new Blob([data], { type: 'audio/mp4' }), converted: false };
  if (format === 'MP3') return { blob: new Blob([data], { type: 'audio/mpeg' }), converted: false };
  if (format === 'WAV') return { blob: new Blob([data], { type: 'audio/wav' }), converted: false };
  let decoded: AudioBuffer;
  try {
    decoded = await new OfflineAudioContext(2, 1, MUSIC_RATE).decodeAudioData(data);
  } catch {
    throw new Error('este navegador no entiende ese audio (prueba con MP3, M4A o WAV)');
  }
  const channels = Math.min(2, decoded.numberOfChannels);
  const length = Math.max(1, Math.ceil(decoded.duration * MUSIC_RATE));
  const context = new OfflineAudioContext(channels, length, MUSIC_RATE);
  const source = context.createBufferSource();
  source.buffer = decoded;
  source.connect(context.destination);
  source.start();
  const rendered = await context.startRendering();
  const wav = encodeWavChannels(
    Array.from({ length: channels }, (_, c) => rendered.getChannelData(c)),
    MUSIC_RATE,
  );
  return { blob: new Blob([wav as BlobPart], { type: 'audio/wav' }), converted: true };
}

/** Guarda una pista en el navegador con su nombre (sustituye a la que tuviera ese nombre). */
export async function saveTrack(store: MediaStore, id: string, file: Blob): Promise<boolean> {
  const { blob, converted } = await musicForStore(file);
  await store.put(musicUrl(id), blob);
  return converted;
}

/** El valor de una música en una lista para elegir: `juego`, `nada` o `pista:<nombre>`. */
export function musicValue(choice: MusicChoice): string {
  return choice.kind === 'synth'
    ? 'juego'
    : choice.kind === 'silence'
      ? 'nada'
      : `pista:${choice.track}`;
}

/** Y al revés, con el volumen que tenga (o el de siempre si no era una pista). */
export function musicFromValue(value: string, before: MusicChoice): MusicChoice {
  if (value === 'nada') return { kind: 'silence' };
  if (value.startsWith('pista:')) {
    return {
      kind: 'track',
      track: value.slice('pista:'.length),
      volume: before.kind === 'track' ? before.volume : 0.8,
    };
  }
  return { kind: 'synth' };
}

/**
 * Las músicas para elegir: la del juego, ninguna y las pistas (las del juego y
 * las del navegador, y la elegida aunque ya no esté, para no perderla).
 */
export function musicOptions(
  current: MusicChoice,
  library: readonly string[],
  soundtrack: Soundtrack = SOUNDTRACK,
): [string, string][] {
  const ids = new Set([...soundtrack.tracks.map((t) => t.id), ...library]);
  if (current.kind === 'track') ids.add(current.track);
  return [
    ['juego', 'La del juego'],
    ['nada', 'Sin música'],
    ...[...ids].map((id): [string, string] => [`pista:${id}`, trackName(id, soundtrack)]),
  ];
}
