/**
 * Empaqueta las hojas de sprites de art/<asset>/ en los atlas que usa el juego
 * (public/art/<asset>.png + .json, formato de spritesheet de PixiJS). No
 * necesita Python ni Blender: se ejecuta solo antes de `npm run dev` y de
 * `npm run build` (y a mano con `npm run art`).
 *
 * Cada hoja es una tira con los fotogramas de izquierda a derecha. El color de
 * equipo va pintado en magenta: se separa en una capa gris que el juego tiñe.
 * Una hoja retocada a mano en art/<id>/sprites/ tiene prioridad sobre la del
 * render (art/<id>/render/).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { type Asset, loadAssets } from './asset.ts';

export interface ArtConfig {
  directions: string[];
  mirrored: Record<string, string>;
}

/** Imagen RGBA en memoria. */
export interface Rgba {
  width: number;
  height: number;
  data: Uint8Array;
}

/** Tamaño máximo de un atlas (textura segura en el iPad). */
const MAX_ATLAS = 2048;

export function readPng(path: string): Rgba {
  const png = PNG.sync.read(readFileSync(path));
  return { width: png.width, height: png.height, data: new Uint8Array(png.data) };
}

export function encodePng(image: Rgba): Buffer {
  const png = new PNG({ width: image.width, height: image.height });
  png.data = Buffer.from(image.data.buffer, image.data.byteOffset, image.data.byteLength);
  return PNG.sync.write(png, { deflateLevel: 9 });
}

function blank(width: number, height: number): Rgba {
  return { width, height, data: new Uint8Array(width * height * 4) };
}

/**
 * ¿Es un píxel de color de equipo? Magenta con algo de margen para lo pintado a
 * mano: rojo y azul parecidos y casi nada de verde.
 */
export function isTeamColor(r: number, g: number, b: number): boolean {
  const high = Math.max(r, b);
  const low = Math.min(r, b);
  return high >= 48 && g <= low * 0.35 && high - low <= high * 0.25;
}

/** Tono de gris de la capa de equipo más cercano a un magenta, según la rampa de la paleta. */
export function teamShade(r: number, b: number, ramp: readonly number[]): number {
  const level = (r + b) / 2 / 255;
  let best = ramp[0] ?? 1;
  for (const value of ramp) if (Math.abs(value - level) < Math.abs(best - level)) best = value;
  return Math.floor(best * 255);
}

/** Separa un fotograma de la hoja en base y capa de equipo (gris). */
export function splitFrame(
  sheet: Rgba,
  frame: number,
  cellW: number,
  cellH: number,
  ramp: readonly number[],
): { base: Rgba; team: Rgba } {
  const base = blank(cellW, cellH);
  const team = blank(cellW, cellH);
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      const src = (y * sheet.width + frame * cellW + x) * 4;
      const dst = (y * cellW + x) * 4;
      const [r, g, b, a] = [
        sheet.data[src]!,
        sheet.data[src + 1]!,
        sheet.data[src + 2]!,
        sheet.data[src + 3]!,
      ];
      // Pixel art: cada píxel o se ve entero o no se ve.
      if (a < 128) continue;
      if (isTeamColor(r, g, b)) {
        const gray = teamShade(r, b, ramp);
        team.data.set([gray, gray, gray, 255], dst);
      } else {
        base.data.set([r, g, b, 255], dst);
      }
    }
  }
  return { base, team };
}

/**
 * Hoja de una animación en una dirección: la retocada a mano
 * (`art/<id>/sprites/<anim>-<dir>.png`) si existe; si no, la del render.
 */
export function findSheet(
  artDir: string,
  asset: Asset,
  anim: string,
  direction: string,
): { file: string; drawn: boolean } {
  const name = `${anim}-${direction}.png`;
  const drawn = join(artDir, asset.id, 'sprites', name);
  // Un asset sin modelo solo tiene hojas dibujadas: si falta, se avisa de esa ruta.
  if (existsSync(drawn) || asset.source.kind === 'sprites') return { file: drawn, drawn: true };
  return { file: join(artDir, asset.id, 'render', name), drawn: false };
}

/**
 * Direcciones que se guardan en el atlas: las de la ficha y, además, las que
 * normalmente se dibujan reflejadas si alguien las ha dibujado a mano (por
 * ejemplo, para que el escudo siga en el brazo izquierdo mirando al este).
 */
export function storedDirections(asset: Asset, config: ArtConfig, artDir: string): string[] {
  const base = asset.directions ?? config.directions;
  const extra = Object.keys(config.mirrored).filter(
    (direction) =>
      !base.includes(direction) &&
      Object.keys(asset.animations).some((anim) =>
        existsSync(join(artDir, asset.id, 'sprites', `${anim}-${direction}.png`)),
      ),
  );
  return [...base, ...extra];
}

export interface PackedAsset {
  image: Rgba;
  json: Record<string, unknown>;
  /** Hojas que venían retocadas a mano (art/<id>/sprites/). */
  drawn: number;
}

/** Monta el atlas de un asset con todas sus animaciones y direcciones. */
export function packAsset(
  asset: Asset,
  config: ArtConfig,
  ramp: readonly number[],
  artDir: string,
): PackedAsset {
  const [cellW, cellH] = asset.cell;
  const directions = storedDirections(asset, config, artDir);
  const anchor = { x: asset.anchor[0], y: asset.anchor[1] };
  const cells: [string, Rgba][] = [];
  let drawn = 0;
  const animations: Record<string, string[]> = {};

  for (const [anim, spec] of Object.entries(asset.animations)) {
    for (const direction of directions) {
      const { file, drawn: byHand } = findSheet(artDir, asset, anim, direction);
      if (!existsSync(file)) {
        throw new Error(`${asset.id}: falta la hoja ${relative(process.cwd(), file)}`);
      }
      if (byHand) drawn++;
      const sheet = readPng(file);
      if (sheet.width !== cellW * spec.frames || sheet.height !== cellH) {
        throw new Error(
          `${asset.id}: ${relative(process.cwd(), file)} mide ${sheet.width}x${sheet.height}, ` +
            `pero debería medir ${cellW * spec.frames}x${cellH} (${spec.frames} fotogramas de ${cellW}x${cellH})`,
        );
      }
      const key = `${asset.id}/${anim}/${direction}`;
      const baseFrames: string[] = [];
      const teamFrames: string[] = [];
      for (let frame = 0; frame < spec.frames; frame++) {
        const { base, team } = splitFrame(sheet, frame, cellW, cellH, ramp);
        cells.push([`${key}/${frame}`, base], [`${key}/${frame}/equipo`, team]);
        baseFrames.push(`${key}/${frame}`);
        teamFrames.push(`${key}/${frame}/equipo`);
      }
      animations[key] = baseFrames;
      animations[`${key}/equipo`] = teamFrames;
    }
  }

  // Rejilla lo más cuadrada posible, sin pasar del tamaño máximo de textura.
  const cols = Math.max(
    1,
    Math.min(
      cells.length,
      Math.floor(MAX_ATLAS / cellW),
      Math.ceil(Math.sqrt((cells.length * cellH) / cellW)),
    ),
  );
  const rows = Math.ceil(cells.length / cols);
  const atlas = blank(cols * cellW, rows * cellH);
  if (atlas.width > MAX_ATLAS || atlas.height > MAX_ATLAS) {
    throw new Error(
      `${asset.id}: el atlas no cabe en ${MAX_ATLAS}x${MAX_ATLAS} (demasiados fotogramas)`,
    );
  }
  const frames: Record<string, unknown> = {};
  cells.forEach(([name, pixels], i) => {
    const x = (i % cols) * cellW;
    const y = Math.floor(i / cols) * cellH;
    for (let row = 0; row < cellH; row++) {
      atlas.data.set(
        pixels.data.subarray(row * cellW * 4, (row + 1) * cellW * 4),
        ((y + row) * atlas.width + x) * 4,
      );
    }
    frames[name] = {
      frame: { x, y, w: cellW, h: cellH },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: cellW, h: cellH },
      sourceSize: { w: cellW, h: cellH },
      anchor,
    };
  });

  const mirrored = Object.fromEntries(
    Object.entries(config.mirrored).filter(
      ([target, source]) => !directions.includes(target) && directions.includes(source),
    ),
  );
  return {
    image: atlas,
    drawn,
    json: {
      frames,
      animations,
      meta: {
        app: 'Age of Serrano tools/art',
        image: `${asset.id}.png`,
        format: 'RGBA8888',
        size: { w: atlas.width, h: atlas.height },
        scale: '1',
        directions,
        mirrored,
        fps: Object.fromEntries(Object.entries(asset.animations).map(([a, s]) => [a, s.fps])),
      },
    },
  };
}

/** Empaqueta todos los assets de `root/art` en `outDir`. Devuelve un resumen por asset. */
export function packAll(root: string, outDir: string): string[] {
  const config = JSON.parse(readFileSync(join(root, 'tools/art/config.json'), 'utf8')) as ArtConfig;
  const palette = JSON.parse(readFileSync(join(root, 'tools/art/palette.json'), 'utf8')) as {
    teamRamp: number[];
  };
  const artDir = join(root, 'art');
  mkdirSync(outDir, { recursive: true });
  return loadAssets(artDir).map((asset) => {
    const { image, json, drawn } = packAsset(asset, config, palette.teamRamp, artDir);
    writeFileSync(join(outDir, `${asset.id}.png`), encodePng(image));
    writeFileSync(join(outDir, `${asset.id}.json`), `${JSON.stringify(json)}\n`);
    const count = Object.keys(json.frames as object).length;
    const hand =
      drawn > 0 ? ` (${drawn} ${drawn === 1 ? 'hoja retocada' : 'hojas retocadas'} a mano)` : '';
    return `${asset.id}: ${count} sprites en un atlas de ${image.width}x${image.height}${hand}`;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    for (const line of packAll(process.cwd(), join(process.cwd(), 'public/art'))) {
      console.log(line);
    }
  } catch (error) {
    console.error(`\nNo se han podido empaquetar los atlas:\n${(error as Error).message}\n`);
    process.exit(1);
  }
}
