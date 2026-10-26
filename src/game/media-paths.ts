// Sin nada que Node no sepa quitar de TypeScript: lo usa tools/campaigns/install.ts.

/** Las rutas que se pueden guardar: voces en AAC y retratos en PNG, con nombre estable. */
export function isMediaPath(path: string): boolean {
  return /^(voces\/[a-z0-9-]{1,60}\.m4a|retratos\/[a-z0-9-]{1,40}\.png)$/.test(path);
}

/**
 * ¿Es de verdad lo que dice su ruta? Un `.m4a` lleva `ftyp` en el byte 4 y un
 * PNG empieza con su firma. Sirve también para no tomar por voz la página de
 * "no encontrado" que algunos servidores devuelven en su lugar.
 */
export function looksLike(path: string, bytes: Uint8Array): boolean {
  if (path.endsWith('.m4a')) {
    return bytes.length >= 8 && String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp';
  }
  if (path.endsWith('.png')) {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return png.every((b, k) => bytes[k] === b);
  }
  return false;
}
