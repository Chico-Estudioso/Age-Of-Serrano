import { describe, expect, it } from 'vitest';
import { buildCatalog, CATALOG, rulesFrom } from './catalog';
import CATALOG_UNITS from './units.json';

describe('catálogo', () => {
  it('carga las unidades del juego', () => {
    expect(CATALOG.units.soldado?.name).toBe('Soldado');
  });

  it('genera las reglas de la simulación', () => {
    expect(rulesFrom(CATALOG).units.soldado).toEqual({
      id: 'soldado',
      speed: 1.2,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      population: 1,
    });
    expect(rulesFrom(CATALOG).economy?.basePopulationCap).toBe(10);
  });

  it('rechaza datos inválidos', () => {
    const bad = { id: 'x', name: 'X', domain: 'aire', speed: 1, sight: 1, sprite: 'x' };
    expect(() => buildCatalog([bad])).toThrow();
  });

  it('rechaza ids repetidos', () => {
    const unit = {
      id: 'x',
      name: 'X',
      domain: 'land',
      speed: 1,
      sight: 1,
      radius: 0.3,
      sprite: 'x',
    };
    expect(() => buildCatalog([unit, unit])).toThrow(/repetidos/);
  });

  it('carga recursos y órdenes', () => {
    expect(CATALOG.resources.map((r) => r.id)).toEqual(['oro', 'madera', 'comida']);
    expect(CATALOG.commands.parar?.key).toBe('S');
    expect(CATALOG.units.soldado?.commands).toEqual(['atacar-mover', 'parar']);
  });

  it('rechaza unidades con órdenes desconocidas o en la misma tecla', () => {
    const unit = (commands: string[]) => ({
      id: 'x',
      name: 'X',
      domain: 'land',
      speed: 1,
      sight: 1,
      radius: 0.3,
      sprite: 'x',
      commands,
    });
    expect(() => buildCatalog([unit(['volar'])])).toThrow(/no existen/);
    const commands = [
      { id: 'a', name: 'A', key: 'Q' },
      { id: 'b', name: 'B', key: 'Q' },
    ];
    expect(() => buildCatalog([unit(['a', 'b'])], undefined, commands)).toThrow(/misma tecla/);
  });

  it('rechaza órdenes en teclas fuera de la botonera', () => {
    expect(() =>
      buildCatalog(CATALOG_UNITS, undefined, [{ id: 'a', name: 'A', key: 'P' }]),
    ).toThrow();
  });

  it('valida la economía y sus recursos', () => {
    expect(CATALOG.economy.startingResources).toEqual({ oro: 100, madera: 200, comida: 200 });
    const economy = { startingResources: { plata: 5 }, basePopulationCap: 10, maxPopulation: 200 };
    expect(() => buildCatalog(CATALOG_UNITS, undefined, undefined, undefined, economy)).toThrow(
      /recursos que no existen: plata/,
    );
  });
});
