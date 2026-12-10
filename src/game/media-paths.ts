// Sin nada que Node no sepa quitar de TypeScript: lo usa tools/campaigns/install.ts.

/**
 * Las rutas de archivo que se pueden guardar: voces en AAC (`.m4a`) o WAV
 * (`.wav`, las convertidas en el editor), música en AAC, MP3 o WAV, retratos
 * en PNG e ilustraciones en JPEG, con nombre estable.
 */
export function isMediaPath(path: string): boolean {
  return /^(voces\/[a-z0-9-]{1,60}\.(m4a|wav)|musica\/[a-z0-9-]{1,60}\.(m4a|mp3|wav)|retratos\/[a-z0-9-]{1,40}\.png|ilustraciones\/[a-z0-9-]{1,60}\.jpg)$/.test(
    path,
  );
}

/** ¿Es un JPEG? Empieza con FF D8 FF. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/** ¿Es un WAV? Empieza con `RIFF` y lleva `WAVE` en el byte 8. */
export function isWav(bytes: Uint8Array): boolean {
  const text = (from: number) => String.fromCharCode(...bytes.subarray(from, from + 4));
  return bytes.length >= 12 && text(0) === 'RIFF' && text(8) === 'WAVE';
}

/** ¿Es un MP3? Empieza con la etiqueta `ID3` o con la marca de un fotograma (11 bits a 1). */
export function isMp3(bytes: Uint8Array): boolean {
  if (bytes.length < 3) return false;
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  return bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0;
}

/** ¿Es un AAC en MP4 (`.m4a`)? Lleva `ftyp` en el byte 4. */
export function isM4a(bytes: Uint8Array): boolean {
  return bytes.length >= 8 && String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp';
}

/**
 * ¿Es de verdad lo que dice su ruta? Un `.m4a` lleva `ftyp` en el byte 4, un
 * `.wav` es RIFF/WAVE y un PNG y un JPEG empiezan con su firma. Sirve también para no tomar
 * por voz la página de "no encontrado" que algunos servidores devuelven en su lugar.
 */
export function looksLike(path: string, bytes: Uint8Array): boolean {
  if (path.endsWith('.m4a')) return isM4a(bytes);
  if (path.endsWith('.mp3')) return isMp3(bytes);
  if (path.endsWith('.wav')) return isWav(bytes);
  if (path.endsWith('.jpg')) return isJpeg(bytes);
  if (path.endsWith('.png')) {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return png.every((b, k) => bytes[k] === b);
  }
  return false;
}

/**
 * En el navegador, cada voz y cada pista de música se guarda con la ruta que
 * pide la partida (`voces/<nombre>.m4a`, `musica/<nombre>.m4a`), aunque sea un
 * WAV convertido en el editor o un MP3: su tipo va en el archivo guardado. Esta
 * es la ruta con que se guarda uno que se llama así en un paquete
 * (`voces/<nombre>.wav` o `musica/<nombre>.mp3` pasan a `.m4a`).
 */
export function mediaKey(file: string): string {
  return file.replace(/^((voces|musica)\/[a-z0-9-]{1,60})\.(wav|mp3)$/, '$1.m4a');
}

/**
 * Y al revés: el nombre del archivo en un paquete de lo guardado con esa ruta
 * (`.wav` o `.mp3` si es eso lo que lleva), o null si no es lo que dice.
 */
export function mediaFile(key: string, bytes: Uint8Array): string | null {
  if (looksLike(key, bytes)) return key;
  for (const ext of ['.wav', '.mp3']) {
    const file = key.replace(/\.m4a$/, ext);
    if (file !== key && isMediaPath(file) && looksLike(file, bytes)) return file;
  }
  return null;
}
