import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import { addCinematic } from '../editor/cinematic-doc';
import { blankMap } from '../editor/map-doc';
import {
  clearEditorTest,
  editorUrl,
  previewMap,
  readEditorTest,
  saveEditorTest,
  type TestStorage,
  testUrl,
  wantsTest,
} from './editor-test';

function memory(): TestStorage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

describe('probar un mapa del editor', () => {
  it('guarda el mapa para la partida y lo devuelve al editor', () => {
    const storage = memory();
    expect(readEditorTest(storage)).toBeNull();
    saveEditorTest(storage, { map: { name: 'Charca' }, mapId: 'mapa-1', saved: false });
    expect(readEditorTest(storage)).toEqual({
      map: { name: 'Charca' },
      mapId: 'mapa-1',
      saved: false,
      preview: null,
    });
    clearEditorTest(storage);
    expect(readEditorTest(storage)).toBeNull();
  });

  it('lo que no se entiende es como si no hubiera nada', () => {
    const storage = memory();
    storage.setItem('age-of-serrano:probar', '{roto');
    expect(readEditorTest(storage)).toBeNull();
    storage.setItem('age-of-serrano:probar', '"texto"');
    expect(readEditorTest(storage)).toBeNull();
    storage.setItem('age-of-serrano:probar', '{"map":{},"mapId":3}');
    expect(readEditorTest(storage)).toEqual({ map: {}, mapId: null, saved: false, preview: null });
    expect(readEditorTest(null)).toBeNull();
  });

  it('va del editor a la portada y vuelve', () => {
    const test = testUrl('https://juego.test/?editor&cargar=x');
    expect(test).toBe('https://juego.test/?probar=');
    expect(wantsTest(new URL(test).search)).toBe(true);
    expect(editorUrl(test)).toBe('https://juego.test/?editor=');
    expect(wantsTest('?editor')).toBe(false);
  });

  it('la vista previa de una cinemática la pone al empezar, solo en la partida', () => {
    const map = parseMap(
      addCinematic(blankMap({ name: 'Cine', width: 16, height: 16, terrain: 'h', level: 1 })),
    );
    const storage = memory();
    saveEditorTest(storage, { map, mapId: null, saved: true, preview: 'cinematica-1' });
    expect(readEditorTest(storage)!.preview).toBe('cinematica-1');
    const game = previewMap(map, 'cinematica-1');
    expect(game.triggers[0]).toMatchObject({
      event: { type: 'start' },
      actions: [{ type: 'cinematic', cinematic: 'cinematica-1' }],
    });
    expect(parseMap(game).triggers).toHaveLength(1);
    expect(map.triggers).toEqual([]);
  });
});
