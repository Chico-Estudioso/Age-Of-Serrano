import { ILLUSTRATION_SIZE } from '../data/illustrations';
import type { MediaStore } from '../game/media-store';
import { button, element } from './dom';

/** El tamaño que cabe en `max` sin deformarse ni agrandarse. */
export function fitInside(
  width: number,
  height: number,
  max: { width: number; height: number } = ILLUSTRATION_SIZE,
): { width: number; height: number } {
  const scale = Math.min(1, max.width / width, max.height / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Calidad de los JPEG de las ilustraciones (de 0 a 1). */
const JPEG_QUALITY = 0.86;

/**
 * Una imagen cualquiera (PNG, JPEG, WebP…) como se guarda una ilustración: un
 * JPEG de hasta 1920 × 1080 (lo transparente, negro). Así ocupa poco en el
 * juego, que se guarda entero en el aparato.
 */
export async function illustrationForStore(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const size = fitInside(bitmap.width, bitmap.height);
  const canvas = element('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('el navegador no deja dibujarla');
  g.fillStyle = '#000';
  g.fillRect(0, 0, size.width, size.height);
  g.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('no se ha podido pasar a JPEG'))),
      'image/jpeg',
      JPEG_QUALITY,
    ),
  );
}

/**
 * Botón para subir una ilustración al navegador con esa ruta
 * (`ilustraciones/<nombre>.jpg`), pasada a JPEG. Dice el motivo si no se puede.
 */
export function uploadIllustrationButton(
  media: () => Promise<MediaStore | null>,
  path: string,
  label: string,
  after: () => void,
): HTMLElement {
  const wrap = element('span');
  const input = element('input');
  input.type = 'file';
  input.hidden = true;
  input.accept = 'image/*,.png,.jpg,.jpeg,.webp';
  input.setAttribute('aria-label', label);
  const b = button('Subir imagen');
  b.title = `${label} (PNG, JPEG o WebP; se guarda en este navegador como ${path}, en JPEG de hasta 1920 × 1080)`;
  b.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void upload(file);
  });
  async function upload(file: File): Promise<void> {
    const store = await media();
    if (!store) {
      alert('Este navegador no deja guardar archivos.');
      return;
    }
    try {
      await store.put(path, await illustrationForStore(file));
      after();
    } catch (error) {
      alert(
        `No se puede guardar la ilustración: ${error instanceof Error ? error.message : error}.`,
      );
    }
  }
  wrap.append(b, input);
  return wrap;
}
