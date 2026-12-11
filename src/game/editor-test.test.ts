import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import { addCinematic } from '../editor/cinematic-doc';
import { blankMap } from '../editor/map-doc';
import {
  clearCampaignTest,
  clearEditorTest,
  editorKindFrom,
  editorUrl,
  readEditorKind,
  saveEditorKind,
  previewMap,
  readCampaignTest,
  readEditorTest,
  saveCampaignTest,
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
    // De una misión de campaña también se vuelve al editor sin ella.
    expect(editorUrl('https://juego.test/?campana=mia&mision=2')).toBe(
      'https://juego.test/?editor=',
    );
  });

  it('vuelve al mismo editor: el libre o el de campaña', () => {
    const storage = memory();
    expect(readEditorKind(storage)).toBe('libre');
    saveEditorKind(storage, 'campana');
    expect(readEditorKind(storage)).toBe('campana');
    expect(editorUrl('https://juego.test/?probar', readEditorKind(storage))).toBe(
      'https://juego.test/?editor=campana',
    );
    expect(editorKindFrom('?editor=campana')).toBe('campana');
    expect(editorKindFrom('?editor')).toBe('libre');
    expect(editorKindFrom('?mapa=prueba')).toBeNull();
  });

  it('una campaña del editor va a la partida y se quita al volver', () => {
    const storage = memory();
    expect(readCampaignTest(storage)).toBeNull();
    saveCampaignTest(storage, { campaign: { id: 'mia' }, maps: { uno: { name: 'Uno' } } });
    expect(readCampaignTest(storage)).toEqual({
      campaign: { id: 'mia' },
      maps: { uno: { name: 'Uno' } },
    });
    // La del equipo dice de dónde viene (para volver al panel); lo demás no se cuela.
    saveCampaignTest(storage, { campaign: {}, maps: {}, origin: 'equipo' });
    expect(readCampaignTest(storage)?.origin).toBe('equipo');
    // Y la del panel de administrador, para volver a él.
    saveCampaignTest(storage, { campaign: {}, maps: {}, origin: 'admin' });
    expect(readCampaignTest(storage)?.origin).toBe('admin');
    storage.setItem('age-of-serrano:probar-campana', '{"campaign":{},"maps":{},"origin":"otro"}');
    expect(readCampaignTest(storage)).toEqual({ campaign: {}, maps: {} });
    clearCampaignTest(storage);
    expect(readCampaignTest(storage)).toBeNull();
    storage.setItem('age-of-serrano:probar-campana', '{"campaign":{},"maps":[]}');
    expect(readCampaignTest(storage)).toBeNull();
    storage.setItem('age-of-serrano:probar-campana', '{roto');
    expect(readCampaignTest(storage)).toBeNull();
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
