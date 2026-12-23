import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Asset } from '../tools/art/asset';
import {
  encodePng,
  isTeamColor,
  metalShades,
  packAsset,
  readPng,
  type Rgba,
  splitFrame,
  teamShade,
} from '../tools/art/pack';

const RAMP = [0.42, 0.62, 0.82, 1.0];
const CONFIG = { directions: ['S', 'N'], mirrored: { NE: 'N', SE: 'S', E: 'O' } };

/** Hoja de `frames` fotogramas de 2x2: píxel (0,0) verde, (1,0) magenta, el resto vacío. */
function sheet(frames: number, w = 2, h = 2): Rgba {
  const data = new Uint8Array(w * frames * h * 4);
  for (let f = 0; f < frames; f++) {
    data.set([40, 160, 60, 255], (f * w + 0) * 4);
    data.set([200, 0, 210, 255], (f * w + 1) * 4);
  }
  return { width: w * frames, height: h, data };
}

const ASSET: Asset = {
  id: 'prueba',
  name: 'Prueba',
  type: 'unit',
  source: { kind: 'procedural', model: 'soldier' },
  cell: [2, 2],
  anchor: [0.5, 1],
  animations: { andar: { frames: 3, fps: 8, hit: 0.5 } },
};

/** Carpeta de arte temporal; las claves son rutas dentro de art/prueba/ (por defecto, render/). */
function artDir(sheets: Record<string, Rgba>): string {
  const dir = mkdtempSync(join(tmpdir(), 'pack-'));
  mkdirSync(join(dir, 'prueba', 'render'), { recursive: true });
  mkdirSync(join(dir, 'prueba', 'sprites'), { recursive: true });
  for (const [name, image] of Object.entries(sheets)) {
    const path = name.includes('/') ? name : `render/${name}`;
    writeFileSync(join(dir, 'prueba', path), encodePng(image));
  }
  return dir;
}

/** Hoja de un solo color (sin magenta). */
function solid(frames: number, rgb: [number, number, number]): Rgba {
  const image = sheet(frames);
  for (let i = 0; i < image.data.length; i += 4) image.data.set([...rgb, 255], i);
  return image;
}

function pixel(image: Rgba, x: number, y: number): number[] {
  const i = (y * image.width + x) * 4;
  return [...image.data.slice(i, i + 4)];
}

describe('color de equipo en magenta', () => {
  it('reconoce el magenta con margen y no confunde otros colores', () => {
    expect(isTeamColor(255, 0, 255)).toBe(true);
    expect(isTeamColor(107, 0, 107)).toBe(true);
    expect(isTeamColor(200, 30, 230)).toBe(true);
    expect(isTeamColor(94, 74, 110)).toBe(false); // morado de la paleta
    expect(isTeamColor(255, 0, 0)).toBe(false);
    expect(isTeamColor(20, 0, 20)).toBe(false); // casi negro
    expect(isTeamColor(240, 240, 240)).toBe(false);
  });

  it('lleva cada magenta al tono más cercano de la rampa', () => {
    expect(teamShade(255, 255, RAMP)).toBe(255);
    expect(teamShade(107, 107, RAMP)).toBe(107);
    expect(teamShade(150, 170, RAMP)).toBe(158);
  });

  it('separa base y equipo y descarta lo semitransparente', () => {
    const s = sheet(1);
    s.data.set([10, 10, 10, 100], 2 * 4 * 1); // (0,1) casi transparente
    const { base, team } = splitFrame(s, 0, 2, 2, RAMP);
    expect([...base.data.slice(0, 4)]).toEqual([40, 160, 60, 255]);
    expect([...base.data.slice(4, 8)]).toEqual([0, 0, 0, 0]);
    expect([...team.data.slice(4, 8)]).toEqual([209, 209, 209, 255]);
    expect(base.data[8 + 3]).toBe(0);
  });
});

describe('PNG', () => {
  /** Imagen de 32 x 16 con `colors` colores distintos, algunos semitransparentes. */
  function many(colors: number): Rgba {
    const image: Rgba = { width: 32, height: 16, data: new Uint8Array(32 * 16 * 4) };
    for (let i = 0; i < 32 * 16; i++) {
      const c = i % colors;
      image.data.set([c & 255, 255 - (c & 255), c >> 8, c % 5 === 0 ? 128 : 255], i * 4);
    }
    return image;
  }

  /** Lo guarda, lo vuelve a leer y dice de qué tipo es (3, con paleta; 6, RGBA). */
  function roundTrip(image: Rgba): { read: Rgba; type: number | undefined } {
    const file = join(mkdtempSync(join(tmpdir(), 'png-')), 'imagen.png');
    const bytes = encodePng(image);
    writeFileSync(file, bytes);
    return { read: readPng(file), type: bytes[25] };
  }

  it('con 256 colores o menos va con paleta, y se lee idéntico', () => {
    for (const image of [many(1), many(256), sheet(3)]) {
      expect(roundTrip(image)).toEqual({ read: image, type: 3 });
    }
  });

  it('con más de 256 colores va entero, sin perder ninguno', () => {
    expect(roundTrip(many(257))).toEqual({ read: many(257), type: 6 });
  });
});

describe('capa de metal', () => {
  it('cada color de metal va a un gris según su luz, con el más claro en blanco', () => {
    const shades = metalShades(['#a3a9b8', '#737a8c', '#d5d9e0']);
    expect(shades.get(0xd5d9e0)).toBe(255);
    expect(shades.get(0xa3a9b8)).toBe(199);
    expect(shades.get(0x737a8c)).toBe(144);
    expect(shades.size).toBe(3);
  });

  it('saca el metal en gris y lo deja también en la base', () => {
    const s = sheet(1);
    s.data.set([0xa3, 0xa9, 0xb8, 255], 2 * 4); // (0,1): metal
    const metal = metalShades(['#a3a9b8']);
    const { base, team, metal: shine } = splitFrame(s, 0, 2, 2, RAMP, metal);
    expect(pixel(shine!, 0, 1)).toEqual([255, 255, 255, 255]);
    expect(pixel(base, 0, 1)).toEqual([0xa3, 0xa9, 0xb8, 255]);
    // Lo que no es metal no entra en la capa.
    expect(pixel(shine!, 0, 0)).toEqual([0, 0, 0, 0]);
    expect(pixel(shine!, 1, 0)).toEqual([0, 0, 0, 0]);
    expect(pixel(team, 1, 0)[3]).toBe(255);
    expect(splitFrame(s, 0, 2, 2, RAMP).metal).toBeUndefined();
  });
});

describe('empaquetado de un asset', () => {
  it('monta el atlas con todas las direcciones, la capa de equipo y los metadatos', () => {
    const dir = artDir({ 'andar-S.png': sheet(3), 'andar-N.png': sheet(3) });
    const { image, json } = packAsset(ASSET, CONFIG, RAMP, dir);
    const frames = json.frames as Record<string, object>;
    expect(Object.keys(frames)).toHaveLength(12);
    // Recortado a su único píxel, con el sitio que tenía en la celda.
    expect(frames['prueba/andar/N/2/equipo']).toMatchObject({
      frame: { w: 1, h: 1 },
      trimmed: true,
      spriteSourceSize: { x: 1, y: 0, w: 1, h: 1 },
      sourceSize: { w: 2, h: 2 },
      anchor: { x: 0.5, y: 1 },
    });
    expect(json.meta).toMatchObject({
      directions: ['S', 'N'],
      mirrored: { NE: 'N', SE: 'S' },
      fps: { andar: 8 },
      hits: { andar: 0.5 },
      size: { w: image.width, h: image.height },
    });
  });

  it('los fotogramas iguales se guardan una sola vez, sin pisarse con los demás', () => {
    const dir = artDir({ 'andar-S.png': sheet(3), 'andar-N.png': solid(3, [20, 40, 220]) });
    const { image, json } = packAsset(ASSET, CONFIG, RAMP, dir);
    const at = (name: string) =>
      (json.frames as Record<string, { frame: { x: number; y: number } }>)[name]!.frame;
    expect(at('prueba/andar/S/0')).toEqual(at('prueba/andar/S/2'));
    expect(at('prueba/andar/N/0')).toEqual(at('prueba/andar/N/1'));
    expect(pixel(image, at('prueba/andar/S/1').x, at('prueba/andar/S/1').y)).toEqual([
      40, 160, 60, 255,
    ]);
    // La capa de equipo de una dirección sin equipo es un píxel transparente.
    const empty = at('prueba/andar/N/0/equipo');
    expect(pixel(image, empty.x, empty.y)[3]).toBe(0);
    // Cuatro dibujos distintos: el verde, su equipo, el azul de 2 x 2 y el vacío.
    const places = new Set(Object.keys(json.frames as object).map((n) => `${at(n).x},${at(n).y}`));
    expect(places.size).toBe(4);
  });

  it('guarda lo que se ve respecto al punto de apoyo, también reflejado', () => {
    // Píxeles en (0, 0) y (1, 0) de una celda de 2 x 2 con el apoyo abajo en el centro (1, 2).
    const dir = artDir({ 'andar-S.png': sheet(3), 'andar-N.png': sheet(3) });
    expect(packAsset(ASSET, CONFIG, RAMP, dir).json.meta).toMatchObject({
      bounds: { x: -1, y: -2, w: 2, h: 1 },
    });
    const left = sheet(3);
    for (let f = 0; f < 3; f++) left.data.fill(0, (f * 2 + 1) * 4, (f * 2 + 2) * 4);
    const lopsided = artDir({ 'andar-S.png': left, 'andar-N.png': left });
    // Solo el píxel de la izquierda; reflejado, ocupa también el de la derecha.
    expect(packAsset(ASSET, CONFIG, RAMP, lopsided).json.meta).toMatchObject({
      bounds: { x: -1, y: -2, w: 2, h: 1 },
    });
    const still = artDir({ 'andar-S.png': left, 'andar-N.png': left });
    expect(packAsset(ASSET, { ...CONFIG, mirrored: {} }, RAMP, still).json.meta).toMatchObject({
      bounds: { x: -1, y: -2, w: 1, h: 1 },
    });
  });

  it('con colores de metal en la ficha, cada fotograma lleva también su capa de metal', () => {
    const metal = { ...sheet(3), data: sheet(3).data.slice() };
    for (let f = 0; f < 3; f++) metal.data.set([0xa3, 0xa9, 0xb8, 255], (f * 2 + 6) * 4);
    const dir = artDir({ 'andar-S.png': metal, 'andar-N.png': metal });
    const { image, json } = packAsset({ ...ASSET, metal: ['#a3a9b8'] }, CONFIG, RAMP, dir);
    const frames = json.frames as Record<
      string,
      { frame: { x: number; y: number }; spriteSourceSize: { x: number; y: number } }
    >;
    const animations = json.animations as Record<string, string[]>;
    expect(Object.keys(frames)).toHaveLength(18);
    expect(animations['prueba/andar/S/metal']).toEqual([
      'prueba/andar/S/0/metal',
      'prueba/andar/S/1/metal',
      'prueba/andar/S/2/metal',
    ]);
    const shine = frames['prueba/andar/N/1/metal']!;
    expect(shine.spriteSourceSize).toMatchObject({ x: 0, y: 1 });
    expect(pixel(image, shine.frame.x, shine.frame.y)).toEqual([255, 255, 255, 255]);
    // Sin colores de metal, no hay capa.
    const plain = packAsset(ASSET, CONFIG, RAMP, dir).json.animations as Record<string, unknown>;
    expect(plain).not.toHaveProperty('prueba/andar/S/metal');
  });

  it('dice qué hoja falta', () => {
    const dir = artDir({ 'andar-S.png': sheet(3) });
    expect(() => packAsset(ASSET, CONFIG, RAMP, dir)).toThrow(/falta la hoja .*andar-N\.png/);
  });

  it('no empaqueta una hoja mal recortada y dice por qué', () => {
    const dir = artDir({ 'andar-S.png': sheet(2), 'andar-N.png': sheet(3) });
    expect(() => packAsset(ASSET, CONFIG, RAMP, dir)).toThrow(
      /tiene 2 fotogramas y asset\.json dice 3/,
    );
  });

  it('una hoja retocada a mano en sprites/ tiene prioridad sobre el render', () => {
    const dir = artDir({
      'andar-S.png': solid(3, [10, 200, 10]),
      'andar-N.png': solid(3, [10, 200, 10]),
      'sprites/andar-N.png': solid(3, [20, 40, 220]),
    });
    const { image, json, drawn } = packAsset(ASSET, CONFIG, RAMP, dir);
    expect(drawn).toBe(1);
    const frames = json.frames as Record<string, { frame: { x: number; y: number } }>;
    const south = frames['prueba/andar/S/0']!.frame;
    const north = frames['prueba/andar/N/0']!.frame;
    expect(pixel(image, south.x, south.y)).toEqual([10, 200, 10, 255]);
    expect(pixel(image, north.x, north.y)).toEqual([20, 40, 220, 255]);
  });

  it('una dirección reflejada dibujada a mano se guarda y deja de reflejarse', () => {
    const dir = artDir({
      'andar-S.png': sheet(3),
      'andar-N.png': sheet(3),
      'sprites/andar-SE.png': sheet(3),
    });
    const { json } = packAsset(ASSET, CONFIG, RAMP, dir);
    expect(json.meta).toMatchObject({ directions: ['S', 'N', 'SE'], mirrored: { NE: 'N' } });
    expect((json.meta as { mirrored: object }).mirrored).not.toHaveProperty('SE');
  });

  it('un asset sin modelo solo usa sprites/ y avisa de esa ruta si falta una hoja', () => {
    const drawnOnly: Asset = { ...ASSET, source: { kind: 'sprites' } };
    const dir = artDir({ 'sprites/andar-S.png': sheet(3), 'andar-N.png': sheet(3) });
    expect(() => packAsset(drawnOnly, CONFIG, RAMP, dir)).toThrow(/sprites[\\/]andar-N\.png/);
  });
});
