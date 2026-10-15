import { describe, expect, it } from 'vitest';
import { canAfford, earn, populationCap, populationUsed, spend, stock } from './economy';
import type { Rules } from './rules';
import { flatMap } from './terrain';
import { placeBuilding } from './structures';
import { createWorld } from './world';

const RULES: Rules = {
  units: {
    aldeano: { id: 'aldeano', speed: 1, sight: 4, radius: 0.3, domain: 'land' },
    elefante: { id: 'elefante', speed: 1, sight: 4, radius: 0.5, domain: 'land', population: 3 },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: { startingResources: { oro: 50, madera: 100 }, basePopulationCap: 2, maxPopulation: 30 },
  buildings: {
    casa: { id: 'casa', size: [2, 2], sight: 2, population: 10, dropSite: [] },
  },
};

function world() {
  return createWorld(
    {
      seed: 1,
      map: flatMap(10, 10),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo', resources: { oro: 7 } },
      ],
      units: [
        { owner: 1, kind: 'aldeano', x: 1.5, y: 1.5 },
        { owner: 1, kind: 'elefante', x: 3.5, y: 1.5 },
        { owner: 2, kind: 'aldeano', x: 8.5, y: 8.5 },
      ],
      fog: false,
    },
    RULES,
  );
}

describe('economía', () => {
  it('cada jugador empieza con los recursos de las reglas o los del mapa', () => {
    const [me, rival] = world().players;
    expect(me!.resources).toEqual({ oro: 50, madera: 100 });
    expect(rival!.resources).toEqual({ oro: 7 });
    expect(stock(rival!, 'madera')).toBe(0);
  });

  it('los recursos de cada jugador no se comparten con las reglas', () => {
    const a = world();
    a.players[0]!.resources.oro = 0;
    expect(world().players[0]!.resources.oro).toBe(50);
  });

  it('cobra solo si puede pagar todo', () => {
    const me = world().players[0]!;
    expect(canAfford(me, { oro: 50, madera: 100 })).toBe(true);
    expect(spend(me, { oro: 60 })).toBe(false);
    expect(me.resources).toEqual({ oro: 50, madera: 100 });
    expect(spend(me, { oro: 20, madera: 30 })).toBe(true);
    expect(me.resources).toEqual({ oro: 30, madera: 70 });
    earn(me, 'comida', 15);
    expect(stock(me, 'comida')).toBe(15);
  });

  it('cuenta la población por plazas', () => {
    const w = world();
    expect(populationUsed(w, RULES, 1)).toBe(4);
    expect(populationUsed(w, RULES, 2)).toBe(1);
  });

  it('la población máxima es la base más la de los edificios propios, sin pasar del máximo', () => {
    const w = world();
    expect(populationCap(w, RULES, 1)).toBe(2);
    placeBuilding(w, RULES, { owner: 1, kind: 'casa', x: 5, y: 1 });
    placeBuilding(w, RULES, { owner: 2, kind: 'casa', x: 5, y: 5 });
    expect(populationCap(w, RULES, 1)).toBe(12);
    placeBuilding(w, RULES, { owner: 1, kind: 'casa', x: 1, y: 5 });
    placeBuilding(w, RULES, { owner: 1, kind: 'casa', x: 1, y: 7 });
    expect(populationCap(w, RULES, 1)).toBe(30);
    expect(populationCap(w, { ...RULES, economy: undefined }, 1)).toBe(Infinity);
  });
});
