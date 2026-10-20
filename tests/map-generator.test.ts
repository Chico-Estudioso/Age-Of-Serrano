import { describe, expect, it } from 'vitest';

import { CATALOG } from '../src/data/catalog';
import { generateMap, type MapSizes } from '../src/data/map-generator';
import valle from '../src/data/maps/valle.json';
import { gameSizes } from '../tools/maps/generate';

const sizes: MapSizes = gameSizes();

describe('generador de mapas (src/data/map-generator.ts)', () => {
  it('Valle es lo que sale del generador con su semilla', () => {
    expect(generateMap({ size: 96, seed: 2026, name: 'Valle' }, sizes)).toEqual(valle);
  });

  it('con la misma semilla sale el mismo mapa y con otra, otro', () => {
    const a = generateMap({ size: 64, seed: 7, name: 'A' }, sizes);
    expect(generateMap({ size: 64, seed: 7, name: 'A' }, sizes)).toEqual(a);
    expect(generateMap({ size: 64, seed: 8, name: 'A' }, sizes).nodes).not.toEqual(a.nodes);
  });

  it('las medidas del catálogo (las que usa el juego) son las de los datos', () => {
    const fromCatalog = {
      buildings: Object.fromEntries(Object.values(CATALOG.buildings).map((b) => [b.id, b.size])),
      nodes: Object.fromEntries(Object.values(CATALOG.nodes).map((n) => [n.id, n.size])),
    };
    expect(fromCatalog).toEqual(sizes);
  });
});
