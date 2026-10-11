import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { parseMap, toMapState } from '../data/map-format';
import prueba from '../data/maps/prueba.json';
import { isPassable } from '../sim/terrain';
import { MAX_STRESS_UNITS, stressCountFrom, stressSpawns } from './stress';

describe('modo de estrés', () => {
  it('lee ?estres=N de la URL con límites', () => {
    expect(stressCountFrom('?estres=300')).toBe(300);
    expect(stressCountFrom('?debug=1')).toBe(0);
    expect(stressCountFrom('?estres=abc')).toBe(0);
    expect(stressCountFrom('?estres=-5')).toBe(0);
    expect(stressCountFrom('?estres=999999')).toBe(MAX_STRESS_UNITS);
  });

  it('reparte las unidades entre los jugadores, siempre en terreno transitable', () => {
    const rules = rulesFrom(CATALOG);
    const map = toMapState(parseMap(prueba));
    const spawns = stressSpawns(map, rules, [1, 2], 300);
    expect(spawns).toHaveLength(300);
    expect(spawns.filter((s) => s.owner === 1)).toHaveLength(150);
    for (const s of spawns) expect(isPassable(map, rules, 'land', s.x, s.y)).toBe(true);
    expect(stressSpawns(map, rules, [1, 2], 300)).toEqual(spawns);
  });
});
