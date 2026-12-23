import { describe, expect, it } from 'vitest';
import { CATALOG } from '../src/data/catalog';
import { SCATTER_SPRITE } from '../src/render/scatter-mesh';
import { loadAssets } from '../tools/art/asset';

describe('detalles del suelo', () => {
  it('los detalles repartidos por el suelo existen en su hoja y dejan sitio libre', () => {
    const sheet = loadAssets('art').find((a) => a.id === SCATTER_SPRITE)!;
    const used = new Set<string>();
    for (const terrain of Object.values(CATALOG.terrains)) {
      const rules = terrain.scatter ?? [];
      for (const rule of rules) {
        expect(sheet.animations, `${terrain.id}: ${rule.sprite}`).toHaveProperty(rule.sprite);
        used.add(rule.sprite);
      }
      // Que el suelo no compita con las unidades: de media, menos de un tercio de las casillas.
      expect(rules.reduce((sum, r) => sum + r.chance, 0)).toBeLessThan(1 / 3);
      if (!terrain.buildable) expect(rules).toEqual([]);
    }
    expect([...used].sort()).toEqual(Object.keys(sheet.animations).sort());
  });
});
