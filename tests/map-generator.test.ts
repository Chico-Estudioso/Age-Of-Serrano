import { describe, expect, it } from 'vitest';

import valle from '../src/data/maps/valle.json';
import { generateMap } from '../tools/maps/generate';

describe('generador de mapas (tools/maps/generate.ts)', () => {
  it('Valle es lo que sale del generador con su semilla', () => {
    expect(generateMap({ size: 96, seed: 2026, name: 'Valle' })).toEqual(valle);
  });

  it('con la misma semilla sale el mismo mapa y con otra, otro', () => {
    const a = generateMap({ size: 64, seed: 7, name: 'A' });
    expect(generateMap({ size: 64, seed: 7, name: 'A' })).toEqual(a);
    expect(generateMap({ size: 64, seed: 8, name: 'A' }).nodes).not.toEqual(a.nodes);
  });
});
