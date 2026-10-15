import { describe, expect, it } from 'vitest';
import { buildNavGrid, navGrid, zoneAt } from './nav';
import { findPath, hasLineOfSight, type PathPoint, reachableGoal } from './path';
import type { Rules } from './rules';
import type { MapState } from './terrain';
import { createWorld, type World } from './world';

const RULES: Rules = {
  units: {},
  terrains: {
    h: { id: 'hierba', land: true, water: false },
    s: { id: 'somera', land: true, water: true },
    p: { id: 'profunda', land: false, water: true },
    r: { id: 'roca', land: false, water: false },
  },
};

/** Mapa a partir de filas de letras (las alturas no importan para los caminos). */
function mapOf(rows: string[]): MapState {
  const width = rows[0]!.length;
  return {
    width,
    height: rows.length,
    terrain: rows,
    heights: Array.from({ length: rows.length + 1 }, () => '0'.repeat(width + 1)),
  };
}

/** Partida vacía en ese mapa (la rejilla de navegación es de la partida). */
function worldOf(map: MapState): World {
  return createWorld({ seed: 1, map, players: [], fog: false }, RULES);
}

function land(rows: string[]) {
  return buildNavGrid(mapOf(rows), RULES, 'land');
}

/** Longitud total del camino desde `from`. */
function lengthOf(from: PathPoint, points: readonly PathPoint[]): number {
  let total = 0;
  let prev = from;
  for (const p of points) {
    const dx = p.x - prev.x;
    const dy = p.y - prev.y;
    total += Math.sqrt(dx * dx + dy * dy);
    prev = p;
  }
  return total;
}

/** Comprueba que cada tramo del camino es recto y transitable. */
function expectWalkable(grid: ReturnType<typeof land>, from: PathPoint, points: PathPoint[]) {
  let prev = from;
  for (const p of points) {
    expect(hasLineOfSight(grid, prev.x, prev.y, p.x, p.y), `tramo hasta ${p.x},${p.y}`).toBe(true);
    prev = p;
  }
}

describe('rejilla de navegación', () => {
  it('separa en zonas lo que no está conectado', () => {
    const grid = land(['hhrhh', 'hhrhh', 'hhrhh']);
    expect(zoneAt(grid, 0.5, 0.5)).toBe(zoneAt(grid, 1.5, 2.5));
    expect(zoneAt(grid, 0.5, 0.5)).not.toBe(zoneAt(grid, 4.5, 0.5));
    expect(zoneAt(grid, 2.5, 1.5)).toBe(0);
    expect(zoneAt(grid, -1, 0)).toBe(0);
  });

  it('dos casillas que solo se tocan por la esquina no están conectadas', () => {
    const grid = land(['hr', 'rh']);
    expect(zoneAt(grid, 0.5, 0.5)).not.toBe(zoneAt(grid, 1.5, 1.5));
  });

  it('tierra y agua tienen rejillas distintas; el agua somera sirve a las dos', () => {
    const world = worldOf(mapOf(['hsp']));
    const water = navGrid(world, RULES, 'water');
    expect([...navGrid(world, RULES, 'land').passable]).toEqual([1, 1, 0]);
    expect([...water.passable]).toEqual([0, 1, 1]);
  });

  it('se recalcula cuando cambia el terreno', () => {
    const world = worldOf(mapOf(['hhh']));
    const before = navGrid(world, RULES, 'land');
    expect(navGrid(world, RULES, 'land')).toBe(before);
    world.map.terrain[0] = 'hrh';
    expect([...navGrid(world, RULES, 'land').passable]).toEqual([1, 0, 1]);
  });
});

describe('línea recta', () => {
  const grid = land(['hhhhh', 'hhrhh', 'hhhhh']);

  it('ve en campo abierto y no a través de la roca', () => {
    expect(hasLineOfSight(grid, 0.5, 0.5, 4.5, 0.5)).toBe(true);
    expect(hasLineOfSight(grid, 0.5, 1.5, 4.5, 1.5)).toBe(false);
    expect(hasLineOfSight(grid, 1.5, 0.5, 3.5, 2.5)).toBe(false);
  });

  it('no se cuela en diagonal entre dos casillas bloqueadas', () => {
    const corner = land(['hr', 'rh']);
    expect(hasLineOfSight(corner, 0.5, 0.5, 1.5, 1.5)).toBe(false);
  });

  it('puede pasar por una esquina solo si las casillas laterales están libres', () => {
    expect(hasLineOfSight(grid, 0.5, 0.5, 1.5, 1.5)).toBe(true);
    expect(hasLineOfSight(grid, 1.5, 1.5, 2.5, 0.5)).toBe(false);
  });
});

describe('destino alcanzable', () => {
  it('si el destino está en el agua, va a la orilla más cercana', () => {
    const grid = land(['hhhpppp', 'hhhpppp', 'hhhpppp']);
    const zone = zoneAt(grid, 0.5, 0.5);
    const goal = reachableGoal(grid, zone, { x: 5.5, y: 1.5 });
    expect(goal.x).toBeCloseTo(2.95);
    expect(goal.y).toBe(1.5);
  });

  it('si el destino está en otra isla, se queda en la propia', () => {
    const grid = land(['hhpphh', 'hhpphh']);
    const zone = zoneAt(grid, 0.5, 0.5);
    const goal = reachableGoal(grid, zone, { x: 5.5, y: 0.5 });
    expect(zoneAt(grid, goal.x, goal.y)).toBe(zone);
    expect(goal.x).toBeCloseTo(1.95);
  });

  it('un destino alcanzable no cambia', () => {
    const grid = land(['hhh']);
    expect(reachableGoal(grid, 1, { x: 2.25, y: 0.75 })).toEqual({ x: 2.25, y: 0.75 });
  });
});

describe('A*', () => {
  it('en campo abierto va en línea recta sin buscar', () => {
    const grid = land(['hhhhhhhh', 'hhhhhhhh']);
    const path = findPath(grid, { x: 0.5, y: 0.5 }, { x: 7.5, y: 1.5 })!;
    expect(path.points).toEqual([{ x: 7.5, y: 1.5 }]);
    expect(path.expanded).toBe(0);
  });

  it('rodea un muro por el hueco', () => {
    const rows = ['hhhhrhhhh', 'hhhhrhhhh', 'hhhhrhhhh', 'hhhhrhhhh', 'hhhhhhhhh'];
    const grid = land(rows);
    const from = { x: 1.5, y: 0.5 };
    const path = findPath(grid, from, { x: 7.5, y: 0.5 })!;
    expectWalkable(grid, from, path.points);
    expect(path.points.at(-1)).toEqual({ x: 7.5, y: 0.5 });
    // Baja hasta la fila del hueco y vuelve a subir: pocos puntos tras estirar la cuerda.
    expect(path.points.length).toBeLessThanOrEqual(3);
    expect(path.points.some((p) => p.y > 4)).toBe(true);
    expect(lengthOf(from, path.points)).toBeLessThan(11);
  });

  it('cruza un laberinto', () => {
    const rows = ['hhhhhhhhhh', 'rrrrrrrrhh', 'hhhhhhhhhh', 'hhrrrrrrrr', 'hhhhhhhhhh'];
    const grid = land(rows);
    const from = { x: 0.5, y: 0.5 };
    const path = findPath(grid, from, { x: 9.5, y: 4.5 })!;
    expectWalkable(grid, from, path.points);
    expect(path.points.at(-1)).toEqual({ x: 9.5, y: 4.5 });
  });

  it('lleva a los barcos por el agua y no por la hierba', () => {
    const grid = navGrid(worldOf(mapOf(['pppppp', 'phhhhp', 'pppppp'])), RULES, 'water');
    const from = { x: 0.5, y: 1.5 };
    const path = findPath(grid, from, { x: 5.5, y: 1.5 })!;
    expectWalkable(grid, from, path.points);
    expect(path.points.at(-1)).toEqual({ x: 5.5, y: 1.5 });
    expect(path.points.length).toBeGreaterThan(1);
  });

  it('a otra isla, llega hasta la orilla de la suya', () => {
    const grid = land(['hhpphh', 'hhpphh', 'hhpphh']);
    const path = findPath(grid, { x: 0.5, y: 0.5 }, { x: 5.5, y: 2.5 })!;
    expect(path.goal.x).toBeCloseTo(1.95);
    expect(path.goal.y).toBe(2.5);
  });

  it('sin casilla de salida transitable no hay camino', () => {
    const grid = land(['rh']);
    expect(findPath(grid, { x: 0.5, y: 0.5 }, { x: 1.5, y: 0.5 })).toBeNull();
  });

  it('el camino es óptimo en coste (8 vecinos)', () => {
    // Una U: hay que salir por abajo.
    const rows = ['hhhhhhh', 'hrrrrrh', 'hrhhhrh', 'hrhhhrh', 'hhhhhhh'];
    const grid = land(rows);
    const from = { x: 3.5, y: 2.5 };
    const path = findPath(grid, from, { x: 3.5, y: 0.5 })!;
    expectWalkable(grid, from, path.points);
    // Baja 2, rodea por un lado (sube 4) y vuelve: unas 10 casillas, no más de 12.
    const length = lengthOf(from, path.points);
    expect(length).toBeGreaterThan(8);
    expect(length).toBeLessThan(12);
  });

  it('es determinista y reutilizable entre búsquedas', () => {
    const rows = Array.from({ length: 40 }, (_, j) =>
      Array.from({ length: 40 }, (_, i) => ((i * 7 + j * 13) % 11 === 5 ? 'r' : 'h')).join(''),
    );
    const grid = land(rows);
    const a = findPath(grid, { x: 0.5, y: 0.5 }, { x: 39.5, y: 39.5 });
    findPath(grid, { x: 20.5, y: 0.5 }, { x: 0.5, y: 39.5 });
    const b = findPath(grid, { x: 0.5, y: 0.5 }, { x: 39.5, y: 39.5 });
    expect(a).not.toBeNull();
    expect(b).toEqual(a);
  });
});
