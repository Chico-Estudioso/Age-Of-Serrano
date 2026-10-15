import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import prueba from '../data/maps/prueba.json';
import { hashWorld } from '../sim/snapshot';
import { createWorld, step } from '../sim/world';
import {
  gameTimeText,
  loadSavedWorld,
  loadUrl,
  MemorySaveStore,
  newSave,
  saveDetail,
  saveErrorText,
} from './saves';

const rules = rulesFrom(CATALOG);
const MAP = { id: 'prueba', name: 'Prueba' };

function newWorld() {
  return createWorld(mapToWorldOptions(parseMap(prueba), 1), rules);
}

describe('partidas guardadas', () => {
  it('se cargan y la partida sigue exactamente igual que sin cortar', async () => {
    const straight = newWorld();
    const saved = newWorld();
    const center = saved.buildings.find((b) => b.owner === 1 && b.kind === 'centro-urbano')!;
    const train = { type: 'train', player: 1, building: center.id, unit: 'aldeano' } as const;
    step(straight, rules, [train]);
    step(saved, rules, [train]);
    for (let t = 0; t < 99; t++) {
      step(straight, rules);
      step(saved, rules);
    }

    const store = new MemorySaveStore();
    const game = newSave(saved, MAP, 1_000, { x: 10, y: 20, zoom: 2 });
    await store.put(game);
    const loaded = loadSavedWorld((await store.get(game.id))!, rules);
    for (let t = 0; t < 300; t++) {
      step(straight, rules);
      step(loaded, rules);
    }
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
    expect((await store.get(game.id))!.view).toEqual({ x: 10, y: 20, zoom: 2 });
  });

  it('la lista va de la más reciente a la más antigua y se pueden borrar', async () => {
    const store = new MemorySaveStore();
    const world = newWorld();
    await store.put(newSave(world, MAP, 2_000));
    world.tick = 1200;
    await store.put(newSave(world, MAP, 5_000));
    await store.put(newSave(world, { id: 'valle', name: 'Valle' }, 3_000));
    const list = await store.list();
    expect(list.map((s) => s.savedAt)).toEqual([5_000, 3_000, 2_000]);
    expect(list[0]).toEqual({
      id: 'partida-5000',
      name: 'Prueba',
      mapId: 'prueba',
      savedAt: 5_000,
      tick: 1200,
    });
    await store.remove('partida-3000');
    expect((await store.list()).map((s) => s.id)).toEqual(['partida-5000', 'partida-2000']);
    expect(await store.get('partida-3000')).toBeNull();
  });

  it('no carga lo que es de otra versión o usa cosas que ya no existen', () => {
    const game = newSave(newWorld(), MAP, 1);
    expect(() =>
      loadSavedWorld({ ...game, snapshot: { ...game.snapshot, version: 999 } }, rules),
    ).toThrow(/versión más nueva/);
    const old = structuredClone(game);
    old.snapshot.world.units[0]!.kind = 'dragon';
    old.snapshot.world.players[0]!.techs.push('magia');
    expect(() => loadSavedWorld(old, rules)).toThrow(
      'usa cosas que ya no están en el juego (dragon, magia)',
    );
  });

  it('dicen cuándo se guardaron y cuánto se llevaba jugado', () => {
    expect(gameTimeText(0)).toBe('0:00');
    expect(gameTimeText(20 * 65)).toBe('1:05');
    expect(gameTimeText(20 * 3725)).toBe('1:02:05');
    const info = {
      id: 'a',
      name: 'Valle',
      mapId: 'valle',
      savedAt: Date.UTC(2026, 9, 15, 19, 4),
      tick: 20 * 750,
    };
    expect(saveDetail(info, 'Europe/Madrid')).toBe('15 oct 2026, 21:04 · 12:30 de juego');
  });

  it('la dirección de cargar mantiene lo demás', () => {
    expect(loadUrl('https://x.app/?mapa=prueba', 'partida-5')).toBe(
      'https://x.app/?mapa=prueba&cargar=partida-5',
    );
    expect(loadUrl('https://x.app/?cargar=partida-5&debug', null)).toBe('https://x.app/?debug=');
  });

  it('explican por qué no se ha podido guardar', () => {
    expect(saveErrorText(new DOMException('lleno', 'QuotaExceededError'))).toBe(
      'no queda espacio: borra alguna partida guardada',
    );
    expect(saveErrorText(new Error('algo raro'))).toBe('algo raro');
    expect(saveErrorText('?')).toBe('error desconocido');
  });
});
