// Sin nada que Node no sepa quitar de TypeScript: lo usa tools/campaigns/install.ts.

/**
 * Las rutas de archivo que se pueden guardar: voces en AAC (`.m4a`) o WAV
 * (`.wav`, las convertidas en el editor) y retratos en PNG, con nombre estable.
 */
export function isMediaPath(path: string): boolean {
  return /^(voces\/[a-z0-9-]{1,60}\.(m4a|wav)|retratos\/[a-z0-9-]{1,40}\.png)$/.test(path);
}

/** ¿Es un WAV? Empieza con `RIFF` y lleva `WAVE` en el byte 8. */
export function isWav(bytes: Uint8Array): boolean {
  const text = (from: number) => String.fromCharCode(...bytes.subarray(from, from + 4));
  return bytes.length >= 12 && text(0) === 'RIFF' && text(8) === 'WAVE';
}

/**
 * ¿Es de verdad lo que dice su ruta? Un `.m4a` lleva `ftyp` en el byte 4, un
 * `.wav` es RIFF/WAVE y un PNG empieza con su firma. Sirve también para no tomar
 * por voz la página de "no encontrado" que algunos servidores devuelven en su lugar.
 */
export function looksLike(path: string, bytes: Uint8Array): boolean {
  if (path.endsWith('.m4a')) {
    return bytes.length >= 8 && String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp';
  }
  if (path.endsWith('.wav')) return isWav(bytes);
  if (path.endsWith('.png')) {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return png.every((b, k) => bytes[k] === b);
  }
  return false;
}

/**
 * En el navegador, cada voz se guarda con la ruta que pide la partida
 * (`voces/<nombre>.m4a`), aunque sea un WAV convertido en el editor: su tipo va
 * en el archivo guardado. Esta es la ruta con que se guarda uno que se llama así
 * en un paquete (`voces/<nombre>.wav` pasa a `.m4a`).
 */
export function mediaKey(file: string): string {
  return file.replace(/^(voces\/[a-z0-9-]{1,60})\.wav$/, '$1.m4a');
}

/**
 * Y al revés: el nombre del archivo en un paquete de lo guardado con esa ruta
 * (`.wav` si la voz es un WAV), o null si no es lo que dice.
 */
export function mediaFile(key: string, bytes: Uint8Array): string | null {
  if (looksLike(key, bytes)) return key;
  const wav = key.replace(/\.m4a$/, '.wav');
  return wav !== key && isMediaPath(wav) && isWav(bytes) ? wav : null;
}
