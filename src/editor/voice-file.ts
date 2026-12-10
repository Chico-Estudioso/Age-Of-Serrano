import { looksLike } from '../game/media-paths.ts';

/**
 * Voces subidas o grabadas en el editor en cualquier formato que lea el
 * navegador (MP3, WAV, WebM de Chrome, OGG…): se guardan en WAV, que suena en
 * todas partes (también en el iPad), mono a 22 050 Hz, sin el silencio de los
 * extremos y con el volumen igualado, como hace `tools/voices/compress.ts` con
 * las del juego. Las que ya son AAC (`.m4a`) se guardan tal cual.
 */

/** Muestras por segundo: de sobra para una voz (unos 44 KB por segundo). */
export const VOICE_RATE = 22_050;
/** Por debajo de esto (unos -40 dB) es silencio. */
const SILENCE = 0.01;
/** Lo que se deja antes y después de la voz, en segundos. */
const MARGIN = 0.1;
/** El pico más alto queda aquí (-1 dB). */
const PEAK = 0.89;

/**
 * Quita el silencio del principio y del final (dejando un poco) y sube o baja
 * el volumen para que el pico quede en PEAK. Si todo es silencio, lo deja igual.
 */
export function prepareVoice(samples: Float32Array, rate: number): Float32Array {
  let first = 0;
  while (first < samples.length && Math.abs(samples[first]!) < SILENCE) first++;
  if (first === samples.length) return samples;
  let last = samples.length - 1;
  while (last > first && Math.abs(samples[last]!) < SILENCE) last--;
  const margin = Math.round(MARGIN * rate);
  const voice = samples.slice(
    Math.max(0, first - margin),
    Math.min(samples.length, last + margin + 1),
  );
  let peak = 0;
  for (const s of voice) peak = Math.max(peak, Math.abs(s));
  const gain = PEAK / peak;
  for (let k = 0; k < voice.length; k++) voice[k]! *= gain;
  return voice;
}

/** WAV PCM de 16 bits, mono. */
export function encodeWav(samples: Float32Array, rate: number): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => {
    for (let k = 0; k < value.length; k++) bytes[at + k] = value.charCodeAt(k);
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true); // tamaño del bloque fmt
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true); // bytes por segundo
  view.setUint16(32, 2, true); // bytes por muestra
  view.setUint16(34, 16, true); // bits por muestra
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, k) => {
    const clamped = Math.max(-1, Math.min(1, s));
    view.setInt16(44 + k * 2, Math.round(clamped * 0x7fff), true);
  });
  return bytes;
}

/**
 * ¿Es ya una voz como las del juego? WAV PCM de 16 bits, mono, a VOICE_RATE:
 * lo que guarda el estudio de grabación, con el recorte y el volumen que se
 * eligieron (no se vuelve a tocar).
 */
export function isGameWav(bytes: Uint8Array): boolean {
  if (bytes.length < 44) return false;
  const text = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return (
    text(0) === 'RIFF' &&
    text(8) === 'WAVE' &&
    text(12) === 'fmt ' &&
    view.getUint16(20, true) === 1 &&
    view.getUint16(22, true) === 1 &&
    view.getUint32(24, true) === VOICE_RATE &&
    view.getUint16(34, true) === 16
  );
}

/**
 * Una grabación o un archivo en cualquier formato que entienda el navegador,
 * en mono a VOICE_RATE. Falla (con el motivo en español) si no lo entiende.
 */
export async function decodeVoice(file: Blob): Promise<Float32Array> {
  const data = await file.arrayBuffer();
  let decoded: AudioBuffer;
  try {
    decoded = await new OfflineAudioContext(1, 1, VOICE_RATE).decodeAudioData(data);
  } catch {
    throw new Error('este navegador no entiende ese audio (prueba con MP3, WAV o M4A)');
  }
  // Pasarla a mono y a VOICE_RATE: se "toca" en un contexto sin altavoces.
  const length = Math.max(1, Math.ceil(decoded.duration * VOICE_RATE));
  const context = new OfflineAudioContext(1, length, VOICE_RATE);
  const source = context.createBufferSource();
  source.buffer = decoded;
  source.connect(context.destination);
  source.start();
  const rendered = await context.startRendering();
  return rendered.getChannelData(0);
}

/**
 * Lo que se guarda de una voz: el `.m4a` tal cual, la del estudio tal cual y,
 * en otro formato, el WAV convertido (sin silencios y con el volumen igualado).
 * Falla (con el motivo en español) si el navegador no la entiende.
 */
export async function voiceForStore(file: Blob): Promise<Blob> {
  const data = await file.arrayBuffer();
  const bytes = new Uint8Array(data);
  if (looksLike('voz.m4a', bytes)) return new Blob([data], { type: 'audio/mp4' });
  if (isGameWav(bytes)) return new Blob([data], { type: 'audio/wav' });
  const samples = await decodeVoice(new Blob([data]));
  const wav = encodeWav(prepareVoice(samples, VOICE_RATE), VOICE_RATE);
  return new Blob([wav as BlobPart], { type: 'audio/wav' });
}
