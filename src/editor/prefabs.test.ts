import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import { createWorld } from '../sim/world';
import { blankMap, paintTerrain } from './map-doc';
import { forcesOf } from './mission-doc';
import { campaignMission, placePrefab, PREFABS, prefabPieces } from './prefabs';

const rules = rulesFrom(CATALOG);
const doc = () => blankMap({ name: 'Zonas', width: 40, height: 40, terrain: 'h', level: 1 });

describe('zonas prefabricadas', () => {
  it('cada una pone algo válido para el juego en un mapa de hierba', () => {
    for (const prefab of PREFABS) {
      // Los peces van en el agua: para ellos, un lago.
      let map = doc();
      if (prefab.id === 'peces') {
        map = paintTerrain(map, { i0: 10, j0: 10, i1: 30, j1: 30 }, 'p');
      }
      const { doc: placed, placed: count } = placePrefab(map, prefab.id, 20, 20, 1, CATALOG, rules);
      expect(count, prefab.id).toBeGreaterThan(0);
      expect(parseMap(placed), prefab.id).toEqual(placed);
    }
  });

  it('el mismo sitio da siempre el mismo bosque', () => {
    expect(prefabPieces('bosque', 12.3, 8.7, 0)).toEqual(prefabPieces('bosque', 12.3, 8.7, 0));
    const trees = prefabPieces('bosque', 20, 20, 0).length;
    expect(trees).toBeGreaterThan(12);
    expect(trees).toBeLessThan(30);
  });

  it('la base inicial es del dueño elegido: centro urbano y tres aldeanos, con recursos alrededor', () => {
    const { doc: map } = placePrefab(doc(), 'base', 20, 20, 2, CATALOG, rules);
    expect(forcesOf(map, 2).map((f) => [f.kind, f.count])).toEqual([
      ['aldeano', 3],
      ['centro-urbano', 1],
    ]);
    const kinds = new Set(map.nodes.map((n) => n.kind));
    expect([...kinds].sort()).toEqual(['arbol', 'arbusto-bayas', 'mina-oro']);
    expect(map.units.filter((u) => u.kind === 'ciervo' && u.owner === 0)).toHaveLength(4);
  });

  it('lo que no cabe (fuera del mapa, en el agua o encima de otra cosa) no se pone', () => {
    let map = doc();
    map = placePrefab(map, 'mina', 20, 20, 0, CATALOG, rules).doc;
    const again = placePrefab(map, 'mina', 20, 20, 0, CATALOG, rules);
    expect(again.placed).toBe(0);
    expect(again.skipped).toBe(1);
    const corner = placePrefab(doc(), 'base', 1, 1, 1, CATALOG, rules);
    expect(corner.skipped).toBeGreaterThan(0);
    expect(parseMap(corner.doc)).toEqual(corner.doc);
  });

  it('una misión de campaña nueva: tú contra un enemigo de la IA, con bases, recursos y objetivo', () => {
    const map = campaignMission('La primera', 64, 64, CATALOG, rules);
    expect(parseMap(map)).toEqual(map);
    expect(map.players).toMatchObject([
      { id: 1, side: 1, ai: null },
      { id: 2, name: 'Enemigo', side: 2, ai: 'normal' },
    ]);
    expect(forcesOf(map, 1).map((f) => f.kind)).toContain('centro-urbano');
    expect(forcesOf(map, 2).map((f) => f.kind)).toEqual(
      expect.arrayContaining(['centro-urbano', 'cuartel', 'soldado']),
    );
    expect(map.objectives).toMatchObject([
      { type: 'conquer', player: 2, text: 'Derrota a Enemigo' },
    ]);
    // Y se juega: la partida se crea sin problemas.
    const world = createWorld(mapToWorldOptions(map, 1), rules);
    expect(world.buildings.length).toBeGreaterThanOrEqual(4);
  });
});
