import { describe, expect, it } from 'vitest';
import { SIM_TICKS_PER_SECOND } from './constants';
import { buyPrice, marketPrice, sellPrice, tradeProblem } from './market';
import type { Rules } from './rules';
import { restoreWorld, serializeWorld } from './snapshot';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type World } from './world';

const RULES: Rules = {
  units: {},
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: {
    startingResources: { oro: 500, comida: 300, madera: 300 },
    basePopulationCap: 0,
    maxPopulation: 200,
    market: {
      currency: 'oro',
      goods: ['comida', 'madera'],
      lot: 100,
      basePrice: 100,
      minPrice: 25,
      maxPrice: 300,
      step: 5,
      commission: 0.3,
      recoverSeconds: 10,
    },
  },
  buildings: {
    mercado: {
      id: 'mercado',
      size: [3, 3],
      sight: 4,
      population: 0,
      dropSite: [],
      market: true,
    },
    almacen: { id: 'almacen', size: [2, 2], sight: 2, population: 0, dropSite: [] },
  },
  nodes: {},
};

function world(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(20, 20),
      players: [
        { id: 1, name: 'Uno', team: 'azul' },
        { id: 2, name: 'Dos', team: 'rojo' },
      ],
      buildings: [
        { owner: 1, kind: 'mercado', x: 2, y: 2 },
        { owner: 1, kind: 'almacen', x: 8, y: 2 },
        { owner: 2, kind: 'mercado', x: 12, y: 12 },
      ],
      fog: false,
    },
    RULES,
  );
}

const trade = (player: number, building: number, resource: string, sell = false): Command => ({
  type: 'trade',
  player,
  building,
  resource,
  sell,
});

function resources(w: World, player: number): Record<string, number> {
  return { ...w.players.find((p) => p.id === player)!.resources };
}

describe('mercado', () => {
  it('comprar cuesta el precio más la comisión; vender da el precio menos la comisión', () => {
    const w = world();
    expect(marketPrice(w, RULES, 'comida')).toBe(100);
    expect(buyPrice(w, RULES, 'comida')).toBe(130);
    expect(sellPrice(w, RULES, 'comida')).toBe(70);
    const market = w.buildings[0]!.id;
    step(w, RULES, [trade(1, market, 'comida')]);
    expect(resources(w, 1)).toEqual({ oro: 370, comida: 400, madera: 300 });
    step(w, RULES, [trade(1, market, 'madera', true)]);
    expect(resources(w, 1)).toEqual({ oro: 440, comida: 400, madera: 200 });
  });

  it('cada compra sube el precio y cada venta lo baja, para todos los jugadores', () => {
    const w = world();
    const mine = w.buildings[0]!.id;
    const theirs = w.buildings[2]!.id;
    step(w, RULES, [trade(1, mine, 'comida'), trade(1, mine, 'comida')]);
    expect(marketPrice(w, RULES, 'comida')).toBe(110);
    expect(marketPrice(w, RULES, 'madera')).toBe(100);
    // El otro jugador compra ya a 110 más la comisión.
    expect(buyPrice(w, RULES, 'comida')).toBe(143);
    step(w, RULES, [trade(2, theirs, 'comida')]);
    expect(resources(w, 2).oro).toBe(500 - 143);
    step(w, RULES, [trade(2, theirs, 'madera', true)]);
    expect(marketPrice(w, RULES, 'madera')).toBe(95);
    expect(sellPrice(w, RULES, 'madera')).toBe(67);
  });

  it('los precios no pasan del mínimo ni del máximo', () => {
    const w = world();
    const market = w.buildings[0]!.id;
    w.players[0]!.resources = { oro: 100_000, comida: 100_000, madera: 0 };
    for (let i = 0; i < 60; i++) {
      step(w, RULES, [trade(1, market, 'madera'), trade(1, market, 'comida', true)]);
    }
    expect(marketPrice(w, RULES, 'madera')).toBe(300);
    expect(marketPrice(w, RULES, 'comida')).toBe(25);
  });

  it('con el tiempo los precios vuelven poco a poco al de partida', () => {
    const w = world();
    const market = w.buildings[0]!.id;
    step(w, RULES, [trade(1, market, 'comida'), trade(1, market, 'madera', true)]);
    expect(w.market).toEqual({ comida: 105, madera: 95 });
    // Un punto cada 10 s.
    for (let i = 0; i < 10 * SIM_TICKS_PER_SECOND; i++) step(w, RULES);
    expect(w.market).toEqual({ comida: 104, madera: 96 });
    for (let i = 0; i < 60 * SIM_TICKS_PER_SECOND; i++) step(w, RULES);
    expect(w.market).toEqual({ comida: 100, madera: 100 });
  });

  it('no se compra sin oro ni se vende sin el lote, ni en un edificio que no es mercado o no es tuyo', () => {
    const w = world();
    const [mine, store, theirs] = w.buildings;
    w.players[0]!.resources = { oro: 129, comida: 99, madera: 100 };
    expect(tradeProblem(w, RULES, 1, mine!, 'comida', false)).toBe('faltan recursos');
    expect(tradeProblem(w, RULES, 1, mine!, 'comida', true)).toBe('faltan recursos');
    expect(tradeProblem(w, RULES, 1, mine!, 'madera', true)).toBeNull();
    expect(tradeProblem(w, RULES, 1, mine!, 'oro', true)).toBe('eso no se compra ni se vende');
    expect(tradeProblem(w, RULES, 1, store!, 'madera', true)).toBe('aquí no se comercia');
    expect(tradeProblem(w, RULES, 1, theirs!, 'madera', true)).toBe('el edificio no es tuyo');
    step(w, RULES, [
      trade(1, mine!.id, 'comida'),
      trade(1, mine!.id, 'comida', true),
      trade(1, store!.id, 'madera', true),
      trade(1, theirs!.id, 'madera', true),
    ]);
    expect(resources(w, 1)).toEqual({ oro: 129, comida: 99, madera: 100 });
    expect(w.market).toEqual({});
  });

  it('unos cimientos de mercado aún no comercian', () => {
    const w = world();
    w.buildings[0]!.built = false;
    expect(tradeProblem(w, RULES, 1, w.buildings[0]!, 'madera', true)).toBe(
      'aún está en construcción',
    );
  });

  it('los precios se guardan con la partida', () => {
    const w = world();
    step(w, RULES, [trade(1, w.buildings[0]!.id, 'comida')]);
    const back = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(w))));
    expect(back.market).toEqual({ comida: 105 });
    expect(back.market).not.toBe(w.market);
  });
});
