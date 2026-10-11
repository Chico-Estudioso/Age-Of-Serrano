/**
 * Comprobaciones de una hoja de sprites antes de empaquetarla, con mensajes
 * pensados para quien dibuja: qué está mal, dónde y cómo arreglarlo.
 * Los errores impiden empaquetar; los avisos solo se muestran.
 */
import { isTeamColor, type Rgba } from './image.ts';

export interface SheetReport {
  errors: string[];
  warnings: string[];
}

/** Colores permitidos (paleta + contorno) como enteros 0xRRGGBB. */
export function paletteSet(colors: readonly string[]): Set<number> {
  return new Set(colors.map((hex) => Number.parseInt(hex.slice(1), 16)));
}

function hex(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}

/** ¿Es la hoja una ampliación exacta (cada píxel repetido en un bloque de `factor` x `factor`)? */
export function isUpscaled(sheet: Rgba, factor: number): boolean {
  if (sheet.width % factor !== 0 || sheet.height % factor !== 0) return false;
  const d = sheet.data;
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      const src = ((y - (y % factor)) * sheet.width + (x - (x % factor))) * 4;
      const dst = (y * sheet.width + x) * 4;
      for (let c = 0; c < 4; c++) if (d[src + c] !== d[dst + c]) return false;
    }
  }
  return true;
}

/**
 * Comprueba una hoja: `label` es como se nombra en los mensajes (la ruta del
 * archivo), `cell` el tamaño de cada fotograma y `frames` cuántos debe tener.
 */
export function checkSheet(
  sheet: Rgba,
  label: string,
  cell: readonly [number, number],
  frames: number,
  /** Colores permitidos; sin paleta no se comprueban los colores. */
  palette?: ReadonlySet<number>,
): SheetReport {
  const [cellW, cellH] = cell;
  const errors: string[] = [];
  const warnings: string[] = [];
  const expected = `${cellW * frames}x${cellH} (${frames} fotogramas de ${cellW}x${cellH})`;

  for (const factor of [2, 3, 4]) {
    if (
      sheet.width === cellW * frames * factor &&
      sheet.height === cellH * factor &&
      isUpscaled(sheet, factor)
    ) {
      errors.push(
        `${label}: parece exportada al ${factor * 100} %. Expórtala a tamaño real (100 %): ${expected}.`,
      );
      return { errors, warnings };
    }
  }
  if (sheet.height !== cellH) {
    errors.push(
      `${label}: mide ${sheet.height} px de alto y cada fotograma debe medir ${cellH}. Tamaño correcto: ${expected}.`,
    );
  } else if (sheet.width % cellW !== 0) {
    errors.push(
      `${label}: el ancho (${sheet.width} px) no es múltiplo del de un fotograma (${cellW} px): ` +
        `los fotogramas van en una sola fila, uno junto a otro. Tamaño correcto: ${expected}.`,
    );
  } else if (sheet.width / cellW !== frames) {
    errors.push(
      `${label}: tiene ${sheet.width / cellW} fotogramas y asset.json dice ${frames}. ` +
        `Añade o quita fotogramas, o cambia "frames" en asset.json.`,
    );
  }
  if (errors.length > 0) return { errors, warnings };

  let translucent = 0;
  let offPalette = 0;
  let example = '';
  const empty: number[] = [];
  const clipped: number[] = [];
  for (let f = 0; f < frames; f++) {
    let opaque = 0;
    let touches = false;
    for (let y = 0; y < cellH; y++) {
      for (let x = 0; x < cellW; x++) {
        const i = (y * sheet.width + f * cellW + x) * 4;
        const a = sheet.data[i + 3]!;
        if (a === 0) continue;
        if (a !== 255) translucent++;
        if (a < 128) continue;
        opaque++;
        if (x === 0 || y === 0 || x === cellW - 1 || y === cellH - 1) touches = true;
        const r = sheet.data[i]!;
        const g = sheet.data[i + 1]!;
        const b = sheet.data[i + 2]!;
        if (!palette || isTeamColor(r, g, b)) continue;
        const rgb = (r << 16) | (g << 8) | b;
        if (palette.has(rgb)) continue;
        offPalette++;
        if (!example) example = `${hex(rgb)} en el fotograma ${f + 1} (x ${x}, y ${y})`;
      }
    }
    if (opaque === 0) empty.push(f + 1);
    if (touches) clipped.push(f + 1);
  }

  if (offPalette > 0) {
    warnings.push(
      `${label}: ${offPalette} ${offPalette === 1 ? 'píxel' : 'píxeles'} con colores fuera de la paleta ` +
        `(por ejemplo, ${example}). Usa los colores de tools/art/palette.json; el color de equipo, en magenta.`,
    );
  }
  if (translucent > 0) {
    warnings.push(
      `${label}: ${translucent} ${translucent === 1 ? 'píxel semitransparente' : 'píxeles semitransparentes'}. ` +
        `En el juego cada píxel se ve entero o no se ve: usa solo transparente u opaco.`,
    );
  }
  if (empty.length > 0) {
    warnings.push(`${label}: ${listFrames(empty)} vacío${empty.length === 1 ? '' : 's'}.`);
  }
  if (clipped.length > 0) {
    warnings.push(
      `${label}: el dibujo toca el borde de la celda en ${listFrames(clipped)}; ` +
        `puede verse cortado. Deja al menos un píxel libre alrededor.`,
    );
  }
  return { errors, warnings };
}

function listFrames(frames: number[]): string {
  return frames.length === 1 ? `el fotograma ${frames[0]}` : `los fotogramas ${frames.join(', ')}`;
}
