/**
 * Empaqueta las hojas de sprites de art/<asset>/ en los atlas que usa el juego
 * (public/art/<asset>.png + .json, formato de spritesheet de PixiJS), con cada
 * fotograma recortado a lo que se ve. No
 * necesita Python ni Blender: se ejecuta solo antes de `npm run dev` y de
 * `npm run build` (y a mano con `npm run art`).
 *
 * Cada hoja es una tira con los fotogramas de izquierda a derecha. El color de
 * equipo va pintado en magenta: se separa en una capa gris que el juego tiñe.
 * Una hoja retocada a mano en art/<id>/sprites/ tiene prioridad sobre la del
 * render (art/<id>/render/).
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { type Asset, ICONS_FOLDER, loadAssets } from './asset.ts';
import { checkSheet, paletteSet } from './check.ts';
import { blank, encodePng, isTeamColor, readPng, type Rgba, teamShade } from './image.ts';
import { checkModel } from './model.ts';

export { encodePng, isTeamColor, readPng, type Rgba, teamShade } from './image.ts';

/** Tamaño máximo de un atlas (textura segura en el iPad). */
const MAX_ATLAS = 2048;

export interface ArtConfig {
  directions: string[];
  mirrored: Record<string, string>;
}

/**
 * Tono de gris de la capa de metal para cada color de metal de la ficha
 * (0xrrggbb): su luminosidad, con el más claro en blanco. Así, teñido con un
 * material, el metal conserva sus luces y sombras.
 */
export function metalShades(colors: readonly string[]): Map<number, number> {
  const rgb = colors.map((c) => Number.parseInt(c.slice(1), 16));
  const luma = (v: number) => 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255);
  const brightest = Math.max(1, ...rgb.map(luma));
  return new Map(rgb.map((v) => [v, Math.round((255 * luma(v)) / brightest)]));
}

/**
 * Separa un fotograma de la hoja en base y capa de equipo (gris). Con `metal`
 * (de metalShades), saca además la capa de metal: los píxeles de esos colores en
 * gris, que siguen también en la base (sin mejora, el metal se ve como siempre).
 */
export function splitFrame(
  sheet: Rgba,
  frame: number,
  cellW: number,
  cellH: number,
  ramp: readonly number[],
  metal?: ReadonlyMap<number, number>,
): { base: Rgba; team: Rgba; metal?: Rgba } {
  const base = blank(cellW, cellH);
  const team = blank(cellW, cellH);
  const shine = metal ? blank(cellW, cellH) : undefined;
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
        const gray = metal?.get((r << 16) | (g << 8) | b);
        if (gray !== undefined) shine!.data.set([gray, gray, gray, 255], dst);
      }
    }
  }
  return shine ? { base, team, metal: shine } : { base, team };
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
  /** Avisos de las comprobaciones (colores fuera de paleta, bordes…). */
  warnings: string[];
}

/** Monta el atlas de un asset con todas sus animaciones y direcciones. */
export function packAsset(
  asset: Asset,
  config: ArtConfig,
  ramp: readonly number[],
  artDir: string,
  /** Colores permitidos (paleta y contorno); sin ella no se comprueban los colores. */
  palette?: ReadonlySet<number>,
): PackedAsset {
  const [cellW, cellH] = asset.cell;
  const directions = storedDirections(asset, config, artDir);
  const anchor = { x: asset.anchor[0], y: asset.anchor[1] };
  const cells: [string, Rgba][] = [];
  // Rectángulo con todo lo que se ve en algún fotograma, en píxeles de la celda.
  const seen = { x0: cellW, y0: cellH, x1: -1, y1: -1 };
  // Lo que se ve en reposo (sin el arma levantada ni la azada): ahí va la barra de vida.
  const restSeen = { x0: cellW, y0: cellH, x1: -1, y1: -1 };
  const restAnim = 'reposo' in asset.animations ? 'reposo' : Object.keys(asset.animations)[0];
  let drawn = 0;
  const warnings: string[] = [];
  const animations: Record<string, string[]> = {};
  const metal = asset.metal ? metalShades(asset.metal) : undefined;

  for (const [anim, spec] of Object.entries(asset.animations)) {
    for (const direction of directions) {
      const { file, drawn: byHand } = findSheet(artDir, asset, anim, direction);
      if (!existsSync(file)) {
        throw new Error(`${asset.id}: falta la hoja ${relative(process.cwd(), file)}`);
      }
      if (byHand) drawn++;
      const sheet = readPng(file);
      const report = checkSheet(
        sheet,
        relative(process.cwd(), file),
        asset.cell,
        spec.frames,
        // Los del render salen con los colores que mejor los pintan; los dibujados, con la paleta.
        byHand ? palette : undefined,
      );
      if (report.errors.length > 0) throw new Error(report.errors.join('\n'));
      warnings.push(...report.warnings);
      const key = `${asset.id}/${anim}/${direction}`;
      const baseFrames: string[] = [];
      const teamFrames: string[] = [];
      const metalFrames: string[] = [];
      for (let frame = 0; frame < spec.frames; frame++) {
        const layers = splitFrame(sheet, frame, cellW, cellH, ramp, metal);
        const { base, team } = layers;
        growBounds(seen, base);
        growBounds(seen, team);
        if (anim === restAnim) {
          growBounds(restSeen, base);
          growBounds(restSeen, team);
        }
        cells.push([`${key}/${frame}`, base], [`${key}/${frame}/equipo`, team]);
        baseFrames.push(`${key}/${frame}`);
        teamFrames.push(`${key}/${frame}/equipo`);
        if (layers.metal) {
          cells.push([`${key}/${frame}/metal`, layers.metal]);
          metalFrames.push(`${key}/${frame}/metal`);
        }
      }
      animations[key] = baseFrames;
      animations[`${key}/equipo`] = teamFrames;
      if (metal) animations[`${key}/metal`] = metalFrames;
    }
  }

  const { atlas, rects } = layOut(cells, asset.id);
  const frames: Record<string, unknown> = {};
  for (const [name] of cells) {
    const { x, y, w, h, left, top } = rects.get(name)!;
    frames[name] = {
      frame: { x, y, w, h },
      rotated: false,
      trimmed: true,
      spriteSourceSize: { x: left, y: top, w, h },
      sourceSize: { w: cellW, h: cellH },
      anchor,
    };
  }

  const mirrored = Object.fromEntries(
    Object.entries(config.mirrored).filter(
      ([target, source]) => !directions.includes(target) && directions.includes(source),
    ),
  );
  // Lo que se ve, respecto al punto de apoyo (para saber qué se toca); si se refleja, a los dos lados.
  let bounds = { x: 0, y: 0, w: 0, h: 0 };
  if (seen.x1 >= 0) {
    const ox = anchor.x * cellW;
    const oy = anchor.y * cellH;
    let left = seen.x0 - ox;
    let right = seen.x1 + 1 - ox;
    if (Object.keys(mirrored).length > 0)
      [left, right] = [Math.min(left, -right), Math.max(right, -left)];
    bounds = { x: left, y: seen.y0 - oy, w: right - left, h: seen.y1 + 1 - seen.y0 };
  }
  // Arriba de lo que se ve en reposo, respecto al punto de apoyo.
  const restTop = restSeen.y1 >= 0 ? restSeen.y0 - anchor.y * cellH : bounds.y;
  return {
    image: atlas,
    drawn,
    warnings,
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
        bounds,
        restTop,
        fps: Object.fromEntries(Object.entries(asset.animations).map(([a, s]) => [a, s.fps])),
        hits: Object.fromEntries(
          Object.entries(asset.animations).flatMap(([a, s]) => (s.hit ? [[a, s.hit]] : [])),
        ),
      },
    },
  };
}

/** Dónde queda un fotograma en el atlas y qué trozo de su celda es. */
interface Placed {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Esquina del trozo dentro de la celda. */
  left: number;
  top: number;
}

/** Píxeles vacíos entre dos fotogramas del atlas, para que uno no asome en el otro. */
const GAP = 1;

/**
 * Coloca los fotogramas en el atlas recortados a lo que se ve: el hueco de
 * alrededor de cada celda es casi todo lo que ocuparía. Los que son iguales (la
 * capa de equipo de una pose que no cambia, los vacíos) se guardan una sola vez.
 */
function layOut(
  cells: readonly (readonly [string, Rgba])[],
  id: string,
): { atlas: Rgba; rects: Map<string, Placed> } {
  const unique = new Map<string, { image: Rgba; names: [string, number, number][] }>();
  for (const [name, cell] of cells) {
    const seen = { x0: cell.width, y0: cell.height, x1: -1, y1: -1 };
    growBounds(seen, cell);
    // Un fotograma vacío ocupa un píxel transparente.
    const [left, top, right, bottom] =
      seen.x1 < 0 ? [0, 0, 0, 0] : [seen.x0, seen.y0, seen.x1, seen.y1];
    const image = blank(right - left + 1, bottom - top + 1);
    for (let row = 0; row < image.height; row++) {
      const from = ((top + row) * cell.width + left) * 4;
      image.data.set(cell.data.subarray(from, from + image.width * 4), row * image.width * 4);
    }
    const key = `${image.width}x${image.height}:${Buffer.from(image.data).toString('base64')}`;
    const same = unique.get(key);
    if (same) same.names.push([name, left, top]);
    else unique.set(key, { image, names: [[name, left, top]] });
  }

  // En estantes, de más alto a más bajo; se queda con el ancho que menos ocupa.
  const pieces = [...unique.values()].sort(
    (a, b) => b.image.height - a.image.height || b.image.width - a.image.width,
  );
  const widest = Math.max(...pieces.map((p) => p.image.width));
  let best: { width: number; height: number; at: [number, number][] } | null = null;
  for (let width = Math.min(MAX_ATLAS, Math.max(64, widest)); width <= MAX_ATLAS; width += 32) {
    const at: [number, number][] = [];
    let x = 0;
    let y = 0;
    let shelf = 0;
    let used = 0;
    for (const { image } of pieces) {
      if (x > 0 && x + image.width > width) {
        x = 0;
        y += shelf + GAP;
        shelf = 0;
      }
      at.push([x, y]);
      used = Math.max(used, x + image.width);
      x += image.width + GAP;
      shelf = Math.max(shelf, image.height);
    }
    const height = y + shelf;
    if (height > MAX_ATLAS) continue;
    if (!best || used * height < best.width * best.height) best = { width: used, height, at };
  }
  if (!best) {
    throw new Error(`${id}: el atlas no cabe en ${MAX_ATLAS}x${MAX_ATLAS} (demasiados fotogramas)`);
  }

  const atlas = blank(best.width, best.height);
  const rects = new Map<string, Placed>();
  pieces.forEach(({ image, names }, k) => {
    const [x, y] = best.at[k]!;
    for (let row = 0; row < image.height; row++) {
      atlas.data.set(
        image.data.subarray(row * image.width * 4, (row + 1) * image.width * 4),
        ((y + row) * atlas.width + x) * 4,
      );
    }
    for (const [name, left, top] of names) {
      rects.set(name, { x, y, w: image.width, h: image.height, left, top });
    }
  });
  return { atlas, rects };
}

function growBounds(seen: { x0: number; y0: number; x1: number; y1: number }, image: Rgba): void {
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (image.data[(y * image.width + x) * 4 + 3] === 0) continue;
      if (x < seen.x0) seen.x0 = x;
      if (x > seen.x1) seen.x1 = x;
      if (y < seen.y0) seen.y0 = y;
      if (y > seen.y1) seen.y1 = y;
    }
  }
}

/** Empaqueta todos los assets de `root/art` en `outDir`. Devuelve un resumen por asset. */
export function packAll(
  root: string,
  outDir: string,
  warn: (message: string) => void = () => {},
): string[] {
  const config = JSON.parse(readFileSync(join(root, 'tools/art/config.json'), 'utf8')) as ArtConfig;
  const palette = JSON.parse(readFileSync(join(root, 'tools/art/palette.json'), 'utf8')) as {
    teamShades: number[];
    colors: string[];
    outline: string;
  };
  const allowed = paletteSet([...palette.colors, palette.outline]);
  const artDir = join(root, 'art');
  mkdirSync(outDir, { recursive: true });
  const icons = packIcons(join(artDir, ICONS_FOLDER), join(outDir, ICONS_FOLDER), allowed, warn);
  const lines = loadAssets(artDir).map((asset) => {
    const { image, json, drawn, warnings } = packAsset(
      asset,
      config,
      palette.teamShades,
      artDir,
      allowed,
    );
    for (const message of [...warnings, ...checkModel(asset, artDir)]) warn(message);
    writeFileSync(join(outDir, `${asset.id}.png`), encodePng(image));
    writeFileSync(join(outDir, `${asset.id}.json`), `${JSON.stringify(json)}\n`);
    const count = Object.keys(json.frames as object).length;
    const hand =
      drawn > 0 ? ` (${drawn} ${drawn === 1 ? 'hoja retocada' : 'hojas retocadas'} a mano)` : '';
    return `${asset.id}: ${count} sprites en un atlas de ${image.width}x${image.height}${hand}`;
  });
  if (icons.length > 0) lines.push(`iconos: ${icons.join(', ')}`);
  const portraits = packRacePortraits(root, join(outDir, PORTRAITS_FOLDER), palette.teamShades);
  if (portraits.length > 0) lines.push(`retratos de raza: ${portraits.join(', ')}`);
  return lines;
}

/** Carpeta (dentro de los atlas) de los retratos de las razas para los menús. */
export const PORTRAITS_FOLDER = 'razas';
/** Color con que se pinta el equipo en los retratos de raza (el oro de la interfaz). */
const PORTRAIT_TEAM: readonly [number, number, number] = [0xc9, 0xa0, 0x32];

/**
 * Retratos de las razas para los menús (`razas/<raza>.png`): el primer fotograma
 * de la unidad de `portrait` (src/data/races.json) en reposo y de frente, con el
 * color de equipo en oro y recortado a lo que se ve. Devuelve las razas.
 */
export function packRacePortraits(root: string, outDir: string, ramp: readonly number[]): string[] {
  const races = JSON.parse(readFileSync(join(root, 'src/data/races.json'), 'utf8')) as {
    id: string;
    portrait?: string;
  }[];
  const units = JSON.parse(readFileSync(join(root, 'src/data/units.json'), 'utf8')) as {
    id: string;
    sprite: string;
  }[];
  const artDir = join(root, 'art');
  const assets = new Map(loadAssets(artDir).map((a) => [a.id, a]));
  const done: string[] = [];
  for (const race of races) {
    const sprite = units.find((u) => u.id === race.portrait)?.sprite;
    const asset = sprite ? assets.get(sprite) : undefined;
    if (!asset) continue;
    const { file } = findSheet(artDir, asset, 'reposo', 'S');
    if (!existsSync(file)) continue;
    const sheet = readPng(file);
    const [cellW, cellH] = asset.cell;
    // Lo que se ve del primer fotograma, con un píxel de margen.
    let x0 = cellW;
    let y0 = cellH;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < cellH; y++) {
      for (let x = 0; x < cellW; x++) {
        if (sheet.data[(y * sheet.width + x) * 4 + 3]! === 0) continue;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
    }
    if (x1 < 0) continue;
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    const out = blank(Math.min(cellW, x1 + 2) - x0, Math.min(cellH, y1 + 2) - y0);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) {
        const from = ((y0 + y) * sheet.width + (x0 + x)) * 4;
        const to = (y * out.width + x) * 4;
        const [r, g, b, a] = [...sheet.data.subarray(from, from + 4)] as [
          number,
          number,
          number,
          number,
        ];
        if (a > 0 && isTeamColor(r, g, b)) {
          // teamShade da el gris de 0 a 255: el oro, igual de claro u oscuro.
          const shade = teamShade(r, b, ramp) / 255;
          out.data.set(
            PORTRAIT_TEAM.map((c) => Math.round(c * shade)),
            to,
          );
          out.data[to + 3] = a;
        } else {
          out.data.set([r, g, b, a], to);
        }
      }
    }
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `${race.id}.png`), encodePng(out));
    done.push(race.id);
  }
  return done;
}

/** Lado de los iconos de los recursos y la población, en píxeles. */
export const ICON_SIZE = 24;
/** Lado de los iconos de los botones y de los datos del panel, en píxeles. */
export const BUTTON_ICON_SIZE = 40;

/**
 * Comprueba los iconos del HUD (`art/iconos/<id>.png`, cuadrados de ICON_SIZE o de
 * BUTTON_ICON_SIZE) y los copia a `outDir`. Devuelve sus ids.
 */
export function packIcons(
  iconsDir: string,
  outDir: string,
  palette: ReadonlySet<number> | undefined,
  warn: (message: string) => void,
): string[] {
  if (!existsSync(iconsDir)) return [];
  mkdirSync(outDir, { recursive: true });
  const ids: string[] = [];
  for (const name of readdirSync(iconsDir).sort()) {
    if (!name.endsWith('.png')) continue;
    const file = join(iconsDir, name);
    const image = readPng(file);
    const size = image.height === BUTTON_ICON_SIZE ? BUTTON_ICON_SIZE : ICON_SIZE;
    const report = checkSheet(image, relative(process.cwd(), file), [size, size], 1, palette);
    if (report.errors.length > 0) throw new Error(report.errors.join('\n'));
    for (const message of report.warnings) warn(message);
    copyFileSync(file, join(outDir, name));
    ids.push(name.slice(0, -'.png'.length));
  }
  return ids;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const warnings: string[] = [];
    for (const line of packAll(process.cwd(), join(process.cwd(), 'public/art'), (w) =>
      warnings.push(w),
    )) {
      console.log(line);
    }
    for (const message of warnings) console.warn(`Aviso: ${message}`);
  } catch (error) {
    console.error(`\nNo se han podido empaquetar los atlas:\n${(error as Error).message}\n`);
    process.exit(1);
  }
}
