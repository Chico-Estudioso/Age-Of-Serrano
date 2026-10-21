import { describe, expect, it } from 'vitest';

import { CATALOG, rulesFrom } from '../catalog';
import { mapToWorldOptions, parseMap } from '../map-format';
import { DEFAULT_MAP, MAPS } from '.';
import valle from './valle.json';
import { navGrid, zoneAt } from '../../sim/nav';
import { createWorld } from '../../sim/world';

const rules = rulesFrom(CATALOG);

describe('mapas del juego', () => {
  it('todos son válidos y crean el mundo', () => {
    for (const [id, raw] of Object.entries(MAPS)) {
      const world = createWorld(mapToWorldOptions(parseMap(raw), 1), rules);
      expect(world.buildings.length, id).toBeGreaterThan(0);
    }
  });

  it('la misión de ejemplo tiene objetivos, derrota y un rival de la IA', () => {
    const map = parseMap(MAPS['mision-ejemplo']);
    expect(map.objectives.map((o) => o.type)).toEqual(['build', 'gather', 'destroy', 'reach']);
    expect(map.defeat).toHaveLength(2);
    expect(map.players.map((p) => p.ai)).toEqual([null, 'facil']);
    const world = createWorld(mapToWorldOptions(map, 1), rules);
    expect(world.mission?.player).toBe(1);
  });

  it('el de por defecto es Valle', () => {
    expect(DEFAULT_MAP).toBe('valle');
    expect(DEFAULT_MAP in MAPS).toBe(true);
  });

  describe('Valle', () => {
    const map = parseMap(valle);
    const n = map.width;

    it('mide 96 x 96 y cada jugador tiene centro urbano, 3 aldeanos y 5 soldados', () => {
      expect([map.width, map.height]).toEqual([96, 96]);
      for (const owner of [1, 2]) {
        expect(map.buildings.filter((b) => b.owner === owner)).toHaveLength(1);
        const units = map.units.filter((u) => u.owner === owner);
        expect(units.filter((u) => u.kind === 'aldeano')).toHaveLength(3);
        expect(units.filter((u) => u.kind === 'soldado')).toHaveLength(5);
      }
      expect(map.nodes.filter((nd) => nd.kind === 'mina-oro').length).toBeGreaterThanOrEqual(4);
      expect(map.nodes.filter((nd) => nd.kind === 'arbol').length).toBeGreaterThan(300);
    });

    it('es simétrico respecto al centro: lo que tiene un jugador lo tiene el otro', () => {
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          expect(map.terrain[j]![i]).toBe(map.terrain[n - 1 - j]![n - 1 - i]);
        }
      }
      for (let j = 0; j <= n; j++) {
        for (let i = 0; i <= n; i++) {
          expect(map.heights[j]![i]).toBe(map.heights[n - j]![n - i]);
        }
      }
      const key = (kind: string, x: number, y: number) => `${kind}@${x},${y}`;
      const nodes = new Set(map.nodes.map((nd) => key(nd.kind, nd.x, nd.y)));
      for (const nd of map.nodes) {
        const [w, h] = CATALOG.nodes[nd.kind]!.size;
        expect(nodes.has(key(nd.kind, n - nd.x - w, n - nd.y - h)), key(nd.kind, nd.x, nd.y)).toBe(
          true,
        );
      }
    });

    it('el relieve nunca sube más de un nivel entre esquinas vecinas', () => {
      for (let j = 0; j <= n; j++) {
        for (let i = 0; i < n; i++) {
          expect(
            Math.abs(Number(map.heights[j]![i]) - Number(map.heights[j]![i + 1])),
          ).toBeLessThan(2);
          if (j < n) {
            expect(
              Math.abs(Number(map.heights[j]![i]) - Number(map.heights[j + 1]![i])),
            ).toBeLessThan(2);
          }
        }
      }
    });

    it('se puede ir andando de una base a la otra', () => {
      const world = createWorld(mapToWorldOptions(map, 1), rules);
      const grid = navGrid(world, rules, 'land');
      const [a, b] = [1, 2].map((owner) => world.units.find((u) => u.owner === owner)!);
      expect(zoneAt(grid, a!.x, a!.y)).toBeGreaterThan(0);
      expect(zoneAt(grid, a!.x, a!.y)).toBe(zoneAt(grid, b!.x, b!.y));
    });
  });
});
