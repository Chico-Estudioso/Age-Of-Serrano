import { describe, expect, it } from 'vitest';
import { CATALOG } from '../data/catalog';
import { HOUSE, VILLAGE } from '../data/village';
import { build, freeSpot, newVillage, type VillageState } from './village';
import { harvestText, placementOk, villageView } from './village-model';
import { localVillageStore, totalWins, villageKey } from './village-store';

const data = VILLAGE;

describe('pantalla de la aldea', () => {
  it('la barra: recursos, respeto, nivel y el siguiente personaje', () => {
    const view = villageView(newVillage(data), data, CATALOG, null);
    expect(view.level).toBe(1);
    expect(view.resources.map((r) => [r.id, r.amount])).toEqual([
      ['oro', 80],
      ['madera', 200],
      ['comida', 150],
    ]);
    expect(view.nextUnlock).toBe('Faltan 20 de respeto para Polifemo');
    expect(view.selected).toBeNull();
  });

  it('construir: lo que se puede y por qué no lo demás; lo único ya hecho no sale', () => {
    const view = villageView(newVillage(data), data, CATALOG, null);
    const option = (kind: string) => view.build.find((b) => b.kind === kind);
    expect(option(HOUSE)).toBeUndefined();
    expect(option('granja')).toMatchObject({ problem: null, cost: [{ id: 'madera', amount: 60 }] });
    expect(option('mercado')?.problem).toBe('necesita la casa del héroe a nivel 3');
  });

  it('el elegido: su nivel, lo que da, lo que cuesta mejorarlo y por qué no se puede', () => {
    let s: VillageState = newVillage(data);
    const spot = freeSpot(s, data, [2, 2])!;
    s = build(s, data, 'granja', spot.x, spot.y);
    const farm = s.buildings.at(-1)!;
    const view = villageView(s, data, CATALOG, farm.id);
    expect(view.selected).toMatchObject({
      name: 'Granja',
      level: 1,
      maxLevel: 5,
      yields: ['160 de comida por jornada'],
      upgradeProblem: 'necesita la casa del héroe a nivel 2',
      movable: true,
    });
    const house = villageView(s, data, CATALOG, s.buildings[0]!.id).selected!;
    expect(house.movable).toBe(false);
    expect(view.buildings.find((b) => b.id === farm.id)).toMatchObject({
      label: 'Granja (nivel 1)',
      selected: true,
    });
  });

  it('los personajes: bloqueados hasta su respeto y el elegido marcado', () => {
    const s = { ...newVillage(data), respect: 25, choices: { soldado: 'polifemo' } };
    const view = villageView(s, data, CATALOG, null);
    expect(view.characters[0]).toMatchObject({
      name: 'Polifemo',
      replacesName: 'Soldado',
      unlocked: true,
      chosen: true,
    });
    expect(view.characters[1]).toMatchObject({ name: 'Cerbero', unlocked: false, chosen: false });
  });

  it('el aviso de lo recogido, en palabras', () => {
    expect(harvestText({ days: 0, resources: {}, respect: 0 }, CATALOG)).toBeNull();
    expect(harvestText({ days: 2, resources: { comida: 320, oro: 50 }, respect: 6 }, CATALOG)).toBe(
      'Desde tu última visita (2 jornadas): +50 de oro, +320 de comida y +6 de respeto',
    );
    expect(harvestText({ days: 1, resources: {}, respect: 0 }, CATALOG)).toBe(
      'Desde tu última visita (1 jornada): nada, aún no tienes edificios que produzcan',
    );
  });

  it('el fantasma: verde donde cabe y se puede pagar; al mover, sin contarse a sí mismo', () => {
    const s = newVillage(data);
    const house = s.buildings[0]!;
    expect(placementOk(s, data, 'granja', 0, 0)).toBe(true);
    expect(placementOk(s, data, 'granja', house.x, house.y)).toBe(false);
    expect(placementOk(s, data, HOUSE, house.x + 1, house.y, house.id)).toBe(true);
  });
});

describe('guardado de la aldea', () => {
  it('una por cuenta, y se lee lo que se guardó', async () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => void memory.set(k, v),
    };
    const store = localVillageStore(storage, 'abc');
    expect(await store.load()).toBeNull();
    const s = newVillage(data);
    await store.save(s);
    expect(memory.has(villageKey('abc'))).toBe(true);
    expect(await store.load()).toEqual(s);
    expect(await localVillageStore(storage, 'otra').load()).toBeNull();
  });

  it('las jornadas salen de las misiones ganadas de todas las campañas', () => {
    expect(totalWins({ a: ['uno', 'dos'], b: ['tres'] })).toBe(3);
    expect(totalWins({})).toBe(0);
  });
});
