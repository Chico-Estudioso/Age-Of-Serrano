import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../src/data/catalog';
import { parseMap } from '../src/data/map-format';
import prueba from '../src/data/maps/prueba.json';
import valle from '../src/data/maps/valle.json';
import { playMatch } from '../tools/balance/match';
import { balanceReport } from '../tools/balance/report';
import { TURNS, turnedMap } from '../tools/balance/turned';

const rules = rulesFrom(CATALOG);

describe('simulaciones de equilibrio', () => {
  it('juega una partida corta IA contra IA y cuenta lo que pasa, siempre igual', () => {
    const setup = {
      label: 'Prueba, normal contra fácil',
      map: prueba,
      ai: { 1: 'normal', 2: 'facil' } as const,
      seed: 3,
      maxMinutes: 3,
    };
    const result = playMatch(setup, rules);
    expect(result.winner).toBeNull();
    expect(result.minutes).toBe(3);
    expect(result.players[1]?.difficulty).toBe('normal');
    expect(result.players[1]?.race).toBe('sergones');
    expect(result.players[1]?.trained.aldeano).toBeGreaterThan(0);
    expect(result.players[2]?.peakVillagers).toBeGreaterThanOrEqual(3);
    expect(playMatch(setup, rules)).toEqual(result);
  });

  it('gira Valle sin cambiar lo que hay: válido, con cada cosa en su terreno y distinto', () => {
    expect(turnedMap(valle, rules, 0)).toEqual(valle);
    // El terreno que pisan los árboles (de una casilla), en su orden.
    const ground = (map: typeof valle) =>
      map.nodes.filter((n) => n.kind === 'arbol').map((n) => map.terrain[n.y]![n.x]);
    const layouts = new Set<string>();
    for (let turn = 0; turn < TURNS; turn++) {
      const map = turnedMap(valle, rules, turn);
      expect(() => parseMap(map)).not.toThrow();
      expect(ground(map)).toEqual(ground(valle));
      layouts.add(map.nodes.map((n) => `${n.x},${n.y}`).join(' '));
    }
    expect(layouts.size).toBe(TURNS);
    // Dos veces el mismo reflejo deja el terreno y los edificios como estaban.
    for (const turn of [1, 2]) {
      const back = turnedMap(turnedMap(valle, rules, turn), rules, turn);
      expect(back.terrain).toEqual(valle.terrain);
      expect(back.heights).toEqual(valle.heights);
      expect(back.nodes).toEqual(valle.nodes);
      expect(back.buildings).toEqual(valle.buildings);
    }
  });

  it('acaba en cuanto alguien gana', () => {
    const map = structuredClone(prueba);
    map.units = map.units.filter((u) => u.owner !== 2);
    map.buildings = map.buildings.filter((b) => b.owner !== 2);
    const result = playMatch(
      { label: 'Sin rival', map, ai: { 1: 'normal', 2: 'normal' }, seed: 1, maxMinutes: 10 },
      rules,
    );
    expect(result.winner).toBe(1);
    expect(result.minutes).toBeLessThan(0.1);
  });

  it('cada jugador juega con la raza que se le dé, y el informe las compara', () => {
    const result = playMatch(
      {
        label: 'Prueba entre razas',
        map: prueba,
        ai: { 1: 'normal', 2: 'normal' },
        races: { 1: 'lohloboh', 2: 'sevix' },
        seed: 1,
        maxMinutes: 2,
      },
      rules,
    );
    expect(result.players[1]?.race).toBe('lohloboh');
    expect(result.players[2]?.race).toBe('sevix');
    const report = balanceReport([{ title: 'Razas', results: [result] }], {
      lohloboh: 'Lohloboh',
      sevix: 'Sevix',
    });
    expect(report).toContain('| Lohloboh | Sevix | 1 | 0 | 0 |');
    expect(report).toContain('| Sevix | Lohloboh | 1 | 0 | 0 |');
    expect(result.players[1]?.armyLost).toBe(0);
    expect(result.players[1]?.techs).toBeGreaterThanOrEqual(0);
    expect(report).toContain('## Cada raza');
    expect(report).toMatch(/^\| Lohloboh \| 1 \| 0 \| /m);
    expect(report).toMatch(/^\| Sevix \| 0,0 \| 0,0 \| – \| 0,0 \| 0,0 \|/m);
    expect(report).toMatch(/^\| Lohloboh \| aldeano \| \d+,\d \| 0,0 \|/m);
  });

  it('el informe resume los grupos, las dificultades, las unidades y cada partida', () => {
    const result = playMatch(
      {
        label: 'Prueba corta',
        map: prueba,
        ai: { 1: 'dificil', 2: 'facil' },
        seed: 1,
        maxMinutes: 2,
      },
      rules,
    );
    const report = balanceReport([{ title: 'Difícil contra fácil', results: [result] }], {
      aldeano: 'Aldeano',
    });
    expect(report).toContain('| Difícil contra fácil | 1 | 0 | 0 | 1 | 2,0 |');
    expect(report).toContain('| difícil | fácil | 1 | 0 | 0 |');
    expect(report).toMatch(/\| Aldeano \| \d+ \| \d+ \|/);
    expect(report).toContain('| Prueba corta | nadie | 2,0 |');
  });
});
