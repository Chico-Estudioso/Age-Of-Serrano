import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Lee ancho y alto de la cabecera IHDR de un PNG. */
function pngSize(path: string): { width: number; height: number } {
  const buf = readFileSync(path);
  expect(buf.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe('iconos de la PWA', () => {
  it.each([
    ['public/icons/icon-192.png', 192],
    ['public/icons/icon-512.png', 512],
    ['public/icons/icon-maskable-512.png', 512],
    ['public/apple-touch-icon.png', 180],
  ])('%s existe y mide %ipx', (path, size) => {
    expect(pngSize(path)).toEqual({ width: size, height: size });
  });

  it('existe el favicon', () => {
    expect(existsSync('public/favicon.svg')).toBe(true);
  });
});
