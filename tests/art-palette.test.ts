import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readPalette, toGpl } from '../tools/art/palette';

describe('paleta para los editores de píxeles', () => {
  it('art/paleta.gpl está al día con tools/art/palette.json (node tools/art/palette.ts)', () => {
    expect(readFileSync('art/paleta.gpl', 'utf8')).toBe(toGpl(readPalette(process.cwd())));
  });

  it('lleva los 32 colores y los 4 magentas del equipo', () => {
    const lines = toGpl(readPalette(process.cwd()))
      .split('\n')
      .filter((l) => /^\s*\d/.test(l));
    expect(lines).toHaveLength(36);
    expect(lines.at(-1)).toMatch(/^255\s+0 255\tequipo 4 de 4$/);
  });
});
