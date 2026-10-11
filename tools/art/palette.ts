/**
 * Paleta para los editores de píxeles: genera art/paleta.gpl (formato de GIMP, que
 * importan Piskel, Aseprite y LibreSprite) a partir de tools/art/palette.json, con
 * los 4 tonos de magenta del color de equipo al final.
 *
 * Uso: node tools/art/palette.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export interface Palette {
  name: string;
  outline: string;
  teamRamp: number[];
  colors: string[];
}

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function line([r, g, b]: [number, number, number], name: string): string {
  return `${String(r).padStart(3)} ${String(g).padStart(3)} ${String(b).padStart(3)}\t${name}`;
}

export function toGpl(palette: Palette): string {
  const colors = palette.colors.map((hex, i) =>
    line(rgb(hex), hex === palette.outline ? `${hex} (contorno)` : `${hex} (${i + 1})`),
  );
  const team = palette.teamRamp.map((level, i) => {
    const v = Math.floor(level * 255);
    return line([v, 0, v], `equipo ${i + 1} de ${palette.teamRamp.length}`);
  });
  return [
    'GIMP Palette',
    `Name: ${palette.name}`,
    'Columns: 8',
    '# Generada por tools/art/palette.ts a partir de tools/art/palette.json: no la edites a mano.',
    '# Los magentas del final son el color de equipo (el juego los tiñe con el color de cada jugador).',
    ...colors,
    ...team,
    '',
  ].join('\n');
}

export function readPalette(root: string): Palette {
  return JSON.parse(readFileSync(join(root, 'tools/art/palette.json'), 'utf8')) as Palette;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(join(process.cwd(), 'art/paleta.gpl'), toGpl(readPalette(process.cwd())));
  console.log('art/paleta.gpl');
}
