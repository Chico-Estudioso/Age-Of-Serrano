import { describe, expect, it } from 'vitest';
import { buildCatalog, CATALOG, rulesFrom } from './catalog';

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
    });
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
});
