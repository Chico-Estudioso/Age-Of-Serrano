import { describe, expect, it } from 'vitest';
import { CATALOG } from '../data/catalog';
import { HOUSE, parseVillageData, VILLAGE, type VillageData } from '../data/village';
import rawVillage from '../data/village.json';
import { gameCampaigns } from './campaign';
import {
  addWins,
  build,
  buildProblem,
  choose,
  collect,
  freeSpot,
  move,
  newVillage,
  nextCharacter,
  parseVillageState,
  unlockedCharacters,
  upgrade,
  upgradeProblem,
  villageBonus,
  type VillageState,
  villageLevel,
} from './village';

const data = VILLAGE;
const house = (s: VillageState) => s.buildings.find((b) => b.kind === HOUSE)!;
const rich = (s: VillageState): VillageState => ({
  ...s,
  resources: { comida: 99999, madera: 99999, oro: 99999 },
});

/** Construye `kind` en el primer sitio libre. */
function place(s: VillageState, kind: string): VillageState {
  const size = data.buildings.find((b) => b.id === kind)!.size;
  const spot = freeSpot(s, data, size)!;
  return build(s, data, kind, spot.x, spot.y);
}

describe('aldea', () => {
  it('empieza con la casa del héroe a nivel 1 y los recursos del principio', () => {
    const s = newVillage(data);
    expect(villageLevel(s)).toBe(1);
    expect(s.resources).toEqual(data.start.resources);
    expect(s).toMatchObject({ days: 0, respect: 0, wins: 0 });
  });

  it('cada misión ganada desde la última visita es una jornada; se recogen al entrar', () => {
    let s = place(newVillage(data), 'granja');
    const food = s.resources.comida!;
    s = addWins(s, 3);
    expect(s.days).toBe(3);
    // Contar otra vez las mismas no da jornadas nuevas.
    expect(addWins(s, 3)).toBe(s);
    const { state, harvest } = collect(s, data);
    expect(harvest).toEqual({ days: 3, resources: { comida: 480 }, respect: 0 });
    expect(state.resources.comida).toBe(food + 480);
    expect(state.days).toBe(0);
  });

  it('lo que no cabe en el almacén se pierde', () => {
    let s = place(newVillage(data), 'granja');
    s = { ...s, resources: { ...s.resources, comida: data.storage - 10 } };
    const { state, harvest } = collect(addWins(s, 5), data);
    expect(state.resources.comida).toBe(data.storage);
    expect(harvest.resources.comida).toBe(10);
  });

  it('el mercado convierte en respeto su parte de lo producido (1 por cada 2)', () => {
    let s = rich(newVillage(data));
    s = upgrade(upgrade(s, data, house(s).id), data, house(s).id);
    s = place(place(s, 'granja'), 'mercado');
    s = { ...s, resources: { comida: 0, madera: 0, oro: 0 } };
    const { state, harvest } = collect(addWins(s, 3), data);
    // 160 de comida al día: 16 al mercado y 144 al almacén. 48 en 3 días: 24 de respeto.
    expect(harvest).toEqual({ days: 3, resources: { comida: 432 }, respect: 24 });
    expect(state.respect).toBe(24);
  });

  it('no se construye lo que no se puede: único, nivel de casa, coste o sitio', () => {
    const s = newVillage(data);
    const spot = freeSpot(s, data, [3, 3])!;
    expect(buildProblem(s, data, HOUSE, spot.x, spot.y)).toBe('ya lo tienes');
    expect(buildProblem(rich(s), data, 'mercado', spot.x, spot.y)).toBe(
      'necesita la casa del héroe a nivel 3',
    );
    const poor = { ...s, resources: {} };
    expect(buildProblem(poor, data, 'granja', spot.x, spot.y)).toBe('no tienes bastantes recursos');
    const h = house(s);
    expect(buildProblem(s, data, 'granja', h.x, h.y)).toBe('no cabe ahí');
    expect(buildProblem(s, data, 'granja', data.size - 1, 0)).toBe('no cabe ahí');
    expect(build(poor, data, 'granja', spot.x, spot.y)).toBe(poor);
  });

  it('construir y mejorar es al momento; ningún edificio pasa de la casa', () => {
    let s = rich(place(rich(newVillage(data)), 'granja'));
    const farm = s.buildings.at(-1)!;
    expect(farm.level).toBe(1);
    expect(upgradeProblem(s, data, farm.id)).toBe('necesita la casa del héroe a nivel 2');
    s = upgrade(s, data, house(s).id);
    expect(villageLevel(s)).toBe(2);
    s = upgrade(s, data, farm.id);
    expect(s.buildings.find((b) => b.id === farm.id)!.level).toBe(2);
    for (let k = 0; k < 10; k++) s = upgrade(rich(s), data, house(s).id);
    expect(villageLevel(s)).toBe(5);
    expect(upgradeProblem(s, data, house(s).id)).toBe('ya está al máximo');
  });

  it('se mueve a un sitio libre; encima de otro, no', () => {
    let s = place(newVillage(data), 'granja');
    const farm = s.buildings.at(-1)!;
    const h = house(s);
    expect(move(s, data, farm.id, h.x, h.y)).toBe(s);
    s = move(s, data, farm.id, 0, 0);
    expect(s.buildings.find((b) => b.id === farm.id)).toMatchObject({ x: 0, y: 0 });
    // Moverse un poco sobre sí mismo sí se puede.
    expect(move(s, data, farm.id, 1, 0).buildings.find((b) => b.id === farm.id)!.x).toBe(1);
  });

  it('el respeto desbloquea personajes, y solo se elige uno desbloqueado', () => {
    const first = data.characters[0]!;
    let s = newVillage(data);
    expect(unlockedCharacters(s, data)).toEqual([]);
    expect(nextCharacter(s, data)).toEqual({ character: first, missing: first.respect });
    expect(choose(s, data, first.replaces, first.unit)).toBe(s);
    s = { ...s, respect: first.respect };
    expect(unlockedCharacters(s, data)).toEqual([first]);
    s = choose(s, data, first.replaces, first.unit);
    expect(s.choices).toEqual({ [first.replaces]: first.unit });
    expect(choose(s, data, first.replaces, null).choices).toEqual({});
  });

  it('las tiendas de guerra mejoran en las misiones a las tropas de sus clases', () => {
    let s = rich(newVillage(data));
    expect(villageBonus(s, data)).toEqual({ bonuses: [], swaps: {} });
    s = place(upgrade(s, data, house(s).id), 'tienda-infanteria');
    const attack = villageBonus(s, data).bonuses.find((b) => b.type === 'attack');
    expect(attack).toMatchObject({ multiply: 1.05 });
    const units = attack?.units ?? [];
    // Infantería y lanceros de todas las razas, también los personajes; no los héroes.
    expect(units).toEqual(expect.arrayContaining(['soldado', 'lancero', 'can', 'polifemo']));
    expect(units).not.toContain('pistolero');
    expect(units).not.toContain('aldeano');
    expect(units.some((id) => CATALOG.units[id]?.hero)).toBe(false);
    expect(villageBonus(s, data).bonuses.find((b) => b.type === 'armor')).toMatchObject({
      add: 0.05,
    });
    // Al nivel 2, además, equipo de diamante.
    expect(villageBonus(s, data).bonuses.some((b) => b.type === 'equipment')).toBe(false);
    s = upgrade(rich(s), data, s.buildings.at(-1)!.id);
    expect(villageBonus(s, data).bonuses.find((b) => b.type === 'equipment')).toMatchObject({
      material: 'diamante',
    });
  });

  it('el personaje elegido va a las misiones mientras siga desbloqueado', () => {
    const first = data.characters[0]!;
    const s = choose(
      { ...newVillage(data), respect: first.respect },
      data,
      first.replaces,
      first.unit,
    );
    expect(villageBonus(s, data).swaps).toEqual({ [first.replaces]: first.unit });
    expect(villageBonus({ ...s, respect: 0 }, data).swaps).toEqual({});
  });

  it('se guarda y se lee igual; una versión desconocida no', () => {
    const s = place(addWins(newVillage(data), 2), 'granja');
    expect(parseVillageState(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(() => parseVillageState({ ...s, version: 99 })).toThrow(/Aldea/);
    expect(() => parseVillageState({ ...s, respect: -1 })).toThrow(/respect/);
  });

  it('una aldea normal llega al último personaje al acabar el juego', () => {
    // El juego entero, o las misiones que ya hay si son más.
    const missions = Math.max(
      data.fullGameMissions,
      gameCampaigns().reduce((sum, c) => sum + c.campaign.nodes.length, 0),
    );
    let s = newVillage(data);
    for (let win = 1; win <= missions; win++) {
      s = collect(addWins(s, win), data).state;
      s = spendLikeAPlayer(s, data);
    }
    const last = data.characters.at(-1)!;
    expect(s.respect).toBeGreaterThanOrEqual(last.respect);
    // Y no antes de la mitad: los personajes se van desbloqueando por el camino.
    let half = newVillage(data);
    for (let win = 1; win <= Math.floor(missions / 2); win++) {
      half = spendLikeAPlayer(collect(addWins(half, win), data).state, data);
    }
    expect(half.respect).toBeLessThan(last.respect);
  });

  it('los datos de la aldea se comprueban', () => {
    const raw = structuredClone(rawVillage) as unknown as VillageData;
    expect(() =>
      parseVillageData({ ...raw, buildings: raw.buildings.filter((b) => b.id !== HOUSE) }),
    ).toThrow(/casa del héroe/);
    expect(() => parseVillageData({ ...raw, characters: [...raw.characters].reverse() })).toThrow(
      /de menos a más/,
    );
    expect(() =>
      parseVillageData({
        ...raw,
        characters: [{ respect: 5, unit: 'x', name: 'X', replaces: 'no-existe' }],
      }),
    ).toThrow(/no-existe/);
  });
});

/**
 * Lo que haría alguien normal en cada visita: mejorar la casa cuando pueda,
 * tener un edificio de cada (el mercado en cuanto se pueda) y, con lo que sobre,
 * mejorar el más bajo.
 */
function spendLikeAPlayer(start: VillageState, data: VillageData): VillageState {
  let s = start;
  for (let guard = 0; guard < 30; guard++) {
    const before = s;
    s = upgrade(s, data, house(s).id);
    for (const kind of ['granja', 'aserradero', 'mina', 'mercado', 'almacen']) {
      if (!s.buildings.some((b) => b.kind === kind)) s = place(s, kind);
    }
    const lowest = [...s.buildings]
      .filter((b) => b.kind !== HOUSE && !b.kind.startsWith('tienda'))
      .sort((a, b) => a.level - b.level)[0];
    if (lowest) s = upgrade(s, data, lowest.id);
    if (s === before) break;
  }
  return s;
}
