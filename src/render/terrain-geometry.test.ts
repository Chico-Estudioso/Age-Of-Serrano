import { describe, expect, it } from 'vitest';
import { flatMap, type MapState } from '../sim/terrain';
import { mapToWorld } from './iso';
import {
  buildTerrainChunk,
  fogAtCorner,
  fogAtTile,
  GROUND_VERTICES,
  hexToRgb,
  shadeOf,
  type TerrainLook,
  terrainLook,
  tileAlbedo,
  tileColor,
} from './terrain-geometry';

const LOOKS: Record<string, TerrainLook> = {
  h: { color: [0.4, 0.6, 0.3], water: false },
  t: { color: [0.55, 0.35, 0.2], water: false },
  p: { color: [0.2, 0.3, 0.5], water: true },
  m: { color: [0.4, 0.6, 0.3], water: false, detail: 'matas' },
};

/** Color (r, g, b) del vértice `v`. */
function colorAt(data: { colors: Float32Array }, v: number): number[] {
  return [data.colors[v * 3]!, data.colors[v * 3 + 1]!, data.colors[v * 3 + 2]!];
}

describe('geometría del terreno', () => {
  it('cuatro triángulos (12 vértices) por casilla, alrededor de su centro', () => {
    expect(GROUND_VERTICES).toBe(12);
    const data = buildTerrainChunk(flatMap(3, 2), LOOKS, 0, 0);
    expect(data.positions.length).toBe(3 * 2 * 12 * 2);
    expect(data.colors.length).toBe(3 * 2 * 12 * 3);
    expect(data.tile.length).toBe(3 * 2 * 12);
    expect(data.indices.length).toBe(3 * 2 * 12);
  });

  it('respeta los límites del trozo y del mapa', () => {
    const data = buildTerrainChunk(flatMap(40, 40), LOOKS, 32, 32, 32);
    expect(data.indices.length).toBe(8 * 8 * 12);
  });

  it('los vértices caen en el centro y en las esquinas proyectadas, con su altura', () => {
    const map = flatMap(1, 1, 'h', 2);
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    const middle = mapToWorld(0.5, 0.5, 2);
    const top = mapToWorld(0, 0, 2);
    expect([data.positions[0], data.positions[1]]).toEqual([middle.x, middle.y]);
    expect([data.positions[2], data.positions[3]]).toEqual([top.x, top.y]);
  });

  it('el centro lleva el color de su casilla y las esquinas, la mezcla con las de al lado', () => {
    // Hierba a la izquierda y tierra a la derecha: la esquina de arriba que comparten (1, 0).
    const map: MapState = { width: 2, height: 1, terrain: ['ht'], heights: ['000', '000'] };
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    const grass = tileColor(LOOKS.h!, 0, 0);
    const dirt = tileColor(LOOKS.t!, 1, 0);
    colorAt(data, 0).forEach((c, k) => expect(c).toBeCloseTo(grass[k]!));
    // Primer triángulo de la hierba: centro, esquina (0, 0) y esquina (1, 0), la compartida.
    expect([data.corners[4], data.corners[5]]).toEqual([1, 0]);
    colorAt(data, 2).forEach((c, k) => expect(c).toBeCloseTo((grass[k]! + dirt[k]!) / 2));
  });

  it('cada casilla tiene su tono, parecido al de su terreno y siempre el mismo', () => {
    const tones = Array.from({ length: 40 }, (_, k) => tileColor(LOOKS.h!, k * 3, k * 7));
    expect(new Set(tones.map((t) => t.join())).size).toBeGreaterThan(30);
    for (const tone of tones) {
      tone.forEach((c, k) => expect(Math.abs(c - LOOKS.h!.color[k]!)).toBeLessThan(0.08));
    }
    expect(tileColor(LOOKS.h!, 12, 5)).toEqual(tileColor(LOOKS.h!, 12, 5));
  });

  it('los detalles salen en algunas casillas, encima del suelo y siempre los mismos', () => {
    const plain = buildTerrainChunk(flatMap(16, 16, 'h'), LOOKS, 0, 0);
    expect(plain.tile.length).toBe(16 * 16 * GROUND_VERTICES);
    const map = flatMap(16, 16, 'm');
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    const extra = data.tile.length - 16 * 16 * GROUND_VERTICES;
    // Matas en más o menos un tercio de las casillas (9 vértices cada una), no en todas.
    expect(extra).toBeGreaterThan(16 * 16 * 0.15 * 9);
    expect(extra).toBeLessThan(16 * 16 * 9);
    expect(extra % 3).toBe(0);
    // Van después del suelo y toman la niebla de su casilla.
    for (let v = 16 * 16 * GROUND_VERTICES; v < data.tile.length; v++) expect(data.tile[v]).toBe(1);
    expect(buildTerrainChunk(map, LOOKS, 0, 0).positions).toEqual(data.positions);
  });

  it('terrainLook lee el color, si es agua y sus detalles de los datos', () => {
    expect(terrainLook({ color: '#ff8000', land: false, water: true, detail: 'olas' })).toEqual({
      color: [1, 128 / 255, 0],
      water: true,
      detail: 'olas',
    });
    // El agua somera se pisa: se sombrea como la tierra, y ondula menos.
    expect(terrainLook({ color: '#000000', land: true, water: true })).toEqual({
      color: [0, 0, 0],
      water: false,
      shimmer: 0.5,
    });
    expect(terrainLook({ color: '#000000', land: true, water: false })).toEqual({
      color: [0, 0, 0],
      water: false,
    });
  });

  it('el agua hirviendo y la lava se ven como líquidos aunque no se naveguen', () => {
    const boiling = terrainLook({
      color: '#000000',
      land: false,
      water: false,
      liquid: 'hirviendo',
    });
    expect(boiling).toMatchObject({ water: true, hot: true });
    expect(boiling.glow).toBeUndefined();
    expect(boiling.shimmer).toBeGreaterThan(1);
    const lava = terrainLook({
      color: '#000000',
      land: false,
      water: false,
      detail: 'costra',
      liquid: 'lava',
    });
    expect(lava).toMatchObject({ water: true, hot: true, glow: true, detail: 'costra' });
    expect(lava.shimmer).toBeGreaterThan(boiling.shimmer!);
  });

  it('la orilla de la lava no hace espuma; la del agua hirviendo, sí', () => {
    const looks: Record<string, TerrainLook> = {
      ...LOOKS,
      l: terrainLook({ color: '#e0561c', land: false, water: false, liquid: 'lava' }),
      v: terrainLook({ color: '#4e7d74', land: false, water: false, liquid: 'hirviendo' }),
    };
    const lava = buildTerrainChunk(
      { width: 2, height: 1, terrain: ['lh'], heights: ['000', '000'] },
      looks,
      0,
      0,
    );
    expect(lava.shore.every((v) => v === 0)).toBe(true);
    // Pero late: la esquina que comparte con la hierba, a medias.
    expect(lava.water[2]).toBeCloseTo(lava.water[0]! / 2);
    const boiling = buildTerrainChunk(
      { width: 2, height: 1, terrain: ['vh'], heights: ['000', '000'] },
      looks,
      0,
      0,
    );
    expect(boiling.shore[2]).toBe(1);
  });

  it('la ceniza, la lava y el agua hirviendo tienen sus detalles', () => {
    for (const [detail, color] of [
      ['brasas', '#5b534d'],
      ['costra', '#e0561c'],
      ['burbujas', '#4e7d74'],
    ] as const) {
      const look = terrainLook({ color, land: true, water: false, detail });
      const data = buildTerrainChunk(flatMap(16, 16, 'x'), { x: look }, 0, 0);
      expect(data.indices.length, detail).toBeGreaterThan(16 * 16 * GROUND_VERTICES);
    }
  });

  it('el llano tiene tono 1 y la ladera al sol es más clara que la de sombra', () => {
    expect(
      shadeOf([
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
      ]),
    ).toBe(1);
    // Sube hacia +x: mira hacia -x, donde está el sol.
    const sunny = shadeOf([
      [0, 0, 0],
      [1, 0, 2],
      [1, 1, 2],
    ]);
    const shady = shadeOf([
      [0, 0, 2],
      [1, 0, 0],
      [1, 1, 0],
    ]);
    expect(sunny).toBeGreaterThan(1);
    expect(shady).toBeLessThan(1);
  });

  it('el agua no se sombrea por pendiente', () => {
    const map: MapState = { width: 1, height: 1, terrain: ['p'], heights: ['03', '00'] };
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    for (let k = 0; k < data.colors.length; k += 3) expect(data.colors[k]).toBe(data.colors[0]);
  });

  it('cada vértice sabe cuánta agua tiene: 1 dentro, mezcla en la orilla, 0 en tierra', () => {
    // Agua a la izquierda y hierba a la derecha.
    const map: MapState = { width: 2, height: 1, terrain: ['ph'], heights: ['000', '000'] };
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    expect(data.water.length).toBe(data.tile.length);
    // Agua: centro 1, esquina (0, 0) solo agua, esquina (1, 0) compartida con la hierba.
    expect([data.water[0], data.water[1], data.water[2]]).toEqual([1, 1, 0.5]);
    // Hierba: centro 0, su esquina de arriba (1, 0) compartida y la de la derecha (2, 0), seca.
    const grass = GROUND_VERTICES;
    expect([data.water[grass], data.water[grass + 1], data.water[grass + 2]]).toEqual([0, 0.5, 0]);
    // El agua somera ondula a medias.
    const shallow = buildTerrainChunk(
      flatMap(1, 1, 's'),
      { s: { ...LOOKS.h!, shimmer: 0.5 } },
      0,
      0,
    );
    expect(shallow.water[0]).toBe(0.5);
  });

  it('la espuma va en las esquinas de la orilla, entre agua y tierra', () => {
    const map: MapState = { width: 3, height: 1, terrain: ['php'], heights: ['0000', '0000'] };
    const data = buildTerrainChunk(map, LOOKS, 0, 0);
    expect(data.shore.length).toBe(data.tile.length);
    // Agua de la izquierda: centro 0, esquina (0, 0) solo agua, esquina (1, 0) orilla.
    expect([data.shore[0], data.shore[1], data.shore[2]]).toEqual([0, 0, 1]);
    // Todo agua o todo tierra: sin espuma.
    expect(buildTerrainChunk(flatMap(2, 2, 'h'), LOOKS, 0, 0).shore.every((v) => v === 0)).toBe(
      true,
    );
  });

  it('cada vértice sabe de dónde toma la niebla: su casilla (el centro) o su esquina', () => {
    const data = buildTerrainChunk(flatMap(2, 2), LOOKS, 0, 0);
    // El centro de la casilla (0, 0) y luego sus esquinas (0, 0) y (1, 0).
    expect([data.tile[0], data.corners[0], data.corners[1]]).toEqual([1, 0, 0]);
    expect([data.tile[1], data.corners[2], data.corners[3]]).toEqual([0, 0, 0]);
    expect([data.tile[2], data.corners[4], data.corners[5]]).toEqual([0, 1, 0]);
    // El último triángulo de la casilla (1, 1) cierra en su esquina de arriba.
    const last = data.corners.length - 2;
    expect([data.corners[last], data.corners[last + 1]]).toEqual([1, 1]);
  });

  it('la niebla en una esquina es la media de sus cuatro casillas', () => {
    // 2 x 2: visible, explorado / oculto, visible.
    const levels = Uint8Array.from([2, 1, 0, 2]);
    expect(fogAtCorner(levels, 2, 2, 1, 1)).toBeCloseTo((1 + 0.42 + 0 + 1) / 4);
    expect(fogAtCorner(levels, 2, 2, 0, 0)).toBe(1);
    expect(fogAtCorner(levels, 2, 2, 0, 2)).toBe(0);
    expect(fogAtCorner(levels, 2, 2, 5, 5)).toBe(0);
    // El centro de una casilla, la media de sus cuatro esquinas.
    const corners = [
      fogAtCorner(levels, 2, 2, 1, 0),
      fogAtCorner(levels, 2, 2, 2, 0),
      fogAtCorner(levels, 2, 2, 1, 1),
      fogAtCorner(levels, 2, 2, 2, 1),
    ];
    expect(fogAtTile(levels, 2, 2, 1, 0)).toBeCloseTo(corners.reduce((a, b) => a + b) / 4);
    expect(fogAtTile(levels, 2, 2, 5, 5)).toBe(0);
  });

  it('hexToRgb convierte colores', () => {
    expect(hexToRgb('#ff8000')).toEqual([1, 128 / 255, 0]);
  });

  it('cada vértice del suelo lleva su punto en la rejilla y su sombreado; los detalles, cero', () => {
    const data = buildTerrainChunk(flatMap(2, 2), LOOKS, 0, 0);
    expect(data.ground.length).toBe(data.tile.length * 3);
    // El primer vértice de cada casilla es su centro.
    expect(data.ground[0]).toBeCloseTo(0.5);
    expect(data.ground[1]).toBeCloseTo(0.5);
    expect(data.ground[2]).toBeGreaterThan(0);
    const detailed = buildTerrainChunk(flatMap(4, 4, 'm'), LOOKS, 0, 0);
    const groundVertices = 4 * 4 * GROUND_VERTICES;
    expect(detailed.tile.length).toBeGreaterThanOrEqual(groundVertices);
    for (let v = groundVertices; v < detailed.tile.length; v++) {
      expect(detailed.ground[v * 3 + 2]).toBe(0);
    }
  });

  it('la textura de casillas lleva su color y opacidad solo en tierra firme', () => {
    const albedo = tileAlbedo(flatMap(2, 1, 'p'), LOOKS);
    expect(albedo.length).toBe(2 * 1 * 4);
    const [r, g, b] = tileColor(LOOKS.p!, 0, 0);
    expect(Array.from(albedo.slice(0, 4))).toEqual([
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255),
      0,
    ]);
    // Solo pone al día la región que se le pide.
    const land = tileAlbedo(flatMap(2, 1), LOOKS, new Uint8Array(8), [1, 0, 1, 0]);
    expect(Array.from(land.slice(0, 4))).toEqual([0, 0, 0, 0]);
  });
});
