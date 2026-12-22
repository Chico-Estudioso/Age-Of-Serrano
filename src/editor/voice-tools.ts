import { looksLike, type MediaStore, mediaType } from '../game/media-store';
import { button, element } from './dom';
import { voiceForStore } from './voice-file';

/** De dónde salen y adónde van las voces y retratos subidos: el almacén del navegador. */
export interface MediaAccess {
  /** Las voces y retratos guardados en el navegador (null si no deja). */
  media(): Promise<MediaStore | null>;
}

/**
 * Guarda en el navegador la voz de una línea con su ruta: el `.m4a` tal cual o,
 * en otro formato, convertida a WAV para que suene también en el iPad. `said`: lo
 * que dice la línea, para avisar si después cambia. Dice el motivo si no se puede.
 */
export async function saveVoice(
  form: MediaAccess,
  path: string,
  file: Blob,
  said: string,
): Promise<boolean> {
  const store = await form.media();
  if (!store) {
    alert('Este navegador no deja guardar archivos.');
    return false;
  }
  try {
    await store.put(path, await voiceForStore(file), said);
    return true;
  } catch (error) {
    alert(`No se puede guardar la voz: ${error instanceof Error ? error.message : error}.`);
    return false;
  }
}

/**
 * Botón para subir al navegador una voz (en cualquier formato de audio) o un
 * retrato (`.png`) con esa ruta: la partida y el paquete de la misión los toman
 * de ahí antes que de `public/`. `said`: lo que dice la línea de esa voz.
 */
export function uploadButton(
  form: MediaAccess,
  path: string,
  label: string,
  after: () => void = () => {},
  said: () => string = () => '',
): HTMLElement {
  const png = path.endsWith('.png');
  const wrap = element('span');
  const input = element('input');
  input.type = 'file';
  input.hidden = true;
  input.accept = png ? '.png,image/png' : 'audio/*,.m4a,.mp3,.wav,.webm,.ogg,.opus,.flac,.aac';
  input.setAttribute('aria-label', label);
  const b = button('Subir');
  b.title = `${label} (se guarda en este navegador como ${path})`;
  b.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void upload(file);
  });
  async function upload(file: File): Promise<void> {
    if (!png) {
      if (await saveVoice(form, path, file, said())) after();
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!looksLike(path, bytes)) {
      alert('Tiene que ser una imagen PNG.');
      return;
    }
    const store = await form.media();
    if (!store) {
      alert('Este navegador no deja guardar archivos.');
      return;
    }
    await store.put(path, new Blob([bytes as BlobPart], { type: mediaType(path) }));
    after();
  }
  wrap.append(b, input);
  return wrap;
}

/** Reproduce una voz: la subida al navegador o, si no, la del juego. */
export async function playVoice(form: MediaAccess, path: string): Promise<void> {
  const blob = await (await form.media())?.get(path);
  const url = blob ? URL.createObjectURL(blob) : path;
  await new Audio(url)
    .play()
    .catch(() => alert(`No está ${path}: ni subida a este navegador ni en public/.`));
}
