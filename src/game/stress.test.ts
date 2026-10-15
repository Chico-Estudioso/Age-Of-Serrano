import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import prueba from '../data/maps/prueba.json';
import { navGrid, passableTile } from '../sim/nav';
import { createWorld, spawnUnit } from '../sim/world';
import { MAX_STRESS_UNITS, stressCountFrom, stressSpawns } from './stress';

describe('modo de estrés', () => {
  it('lee ?estres=N de la URL con límites', () => {
    expect(stressCountFrom('?estres=300')).toBe(300);
    expect(stressCountFrom('?debug=1')).toBe(0);
    expect(stressCountFrom('?estres=abc')).toBe(0);
    expect(stressCountFrom('?estres=-5')).toBe(0);
    expect(stressCountFrom('?estres=999999')).toBe(MAX_STRESS_UNITS);
  });

  it('reparte las unidades entre los jugadores, siempre en casillas libres', () => {
    const rules = rulesFrom(CATALOG);
    const world = createWorld(mapToWorldOptions(parseMap(prueba), 1), rules);
    const grid = navGrid(world, rules, 'land');
    const free = (x: number, y: number) => passableTile(grid, Math.floor(x), Math.floor(y));
    const { width, height } = world.map;
    const spawns = stressSpawns(width, height, free, [1, 2], 300);
    expect(spawns).toHaveLength(300);
    expect(spawns.filter((s) => s.owner === 1)).toHaveLength(150);
    for (const s of spawns) expect(free(s.x, s.y)).toBe(true);
    expect(stressSpawns(width, height, free, [1, 2], 300)).toEqual(spawns);
    // Ninguna cae encima de un árbol o un edificio.
    for (const s of spawns) spawnUnit(world, rules, s);
  });
});
