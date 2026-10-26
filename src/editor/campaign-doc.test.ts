import { describe, expect, it } from 'vitest';
import { parseCampaign } from '../data/campaign-format';
import { blankMap } from './map-doc';
import {
  addDraft,
  addMission,
  buildCampaign,
  DRAFTS_KEY,
  loadDrafts,
  moveMission,
  parseDrafts,
  removeDraft,
  removeMission,
  saveDrafts,
  setMissions,
  uniqueId,
  updateDraft,
} from './campaign-doc';

describe('campañas del editor', () => {
  it('una campaña nueva toma el id de su nombre, sin repetir', () => {
    const one = addDraft([], 'La Saga de Serrano');
    expect(one.draft).toEqual({
      id: 'la-saga-de-serrano',
      name: 'La Saga de Serrano',
      description: '',
      author: '',
      missions: [],
    });
    // La clave en el editor no se repite (el id en el juego sale del nombre al montarla).
    const two = addDraft(one.drafts, 'La saga de Serrano');
    expect(two.draft.id).toBe('la-saga-de-serrano-2');
    expect(addDraft([], '¡¡!!').draft.id).toBe('campana');
    expect(uniqueId('x'.repeat(80), new Set(), 'mapa')).toHaveLength(37);
  });

  it('se cambia, se borra y se guarda; lo que no se entiende se ignora', () => {
    const { drafts } = addDraft([], 'Uno');
    const renamed = updateDraft(drafts, 'uno', { name: 'Primera', author: 'Mauro' });
    // El id no cambia al cambiar de nombre: el progreso sigue valiendo.
    expect(renamed[0]).toMatchObject({ id: 'uno', name: 'Primera', author: 'Mauro' });
    expect(removeDraft(renamed, 'uno')).toEqual([]);

    const items = new Map<string, string>();
    const storage = {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => void items.set(k, v),
    };
    saveDrafts(storage, renamed);
    expect(items.has(DRAFTS_KEY)).toBe(true);
    expect(loadDrafts(storage)).toEqual(renamed);
    expect(parseDrafts('{roto')).toEqual([]);
    expect(parseDrafts('[{"id":"a"},{"id":"b","name":"B","missions":["m",3]}]')).toEqual([
      { id: 'b', name: 'B', description: '', author: '', missions: ['m'] },
    ]);
    expect(() => saveDrafts(null, renamed)).toThrow('no deja guardar');
  });

  it('las misiones se añaden una vez, se mueven y se quitan', () => {
    let missions = addMission(addMission(addMission([], 'a'), 'b'), 'a');
    expect(missions).toEqual(['a', 'b']);
    missions = addMission(missions, 'c');
    expect(moveMission(missions, 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moveMission(missions, 0, -1)).toBe(missions);
    expect(moveMission(missions, 2, 1)).toBe(missions);
    expect(removeMission(missions, 1)).toEqual(['a', 'c']);
    const { drafts } = addDraft([], 'Uno');
    expect(setMissions(drafts, 'uno', (m) => addMission(m, 'x'))[0]!.missions).toEqual(['x']);
  });

  it('monta la campaña con sus mapas, ids del nombre de cada mapa, y el juego la acepta', () => {
    const draft = {
      ...addDraft([], 'Mi campaña').draft,
      author: 'Mauro',
      description: 'De prueba',
    };
    const map = (name: string) => ({
      name,
      map: blankMap({ name, width: 16, height: 16, terrain: 'h', level: 1 }),
    });
    const built = buildCampaign(draft, [map('El río'), map('El río'), map('La Cima')]);
    expect(built.campaign).toMatchObject({
      format: 'age-of-serrano/campana',
      id: 'mi-campana',
      name: 'Mi campaña',
      author: 'Mauro',
      nodes: [
        { type: 'mision', map: 'el-rio' },
        { type: 'mision', map: 'el-rio-2' },
        { type: 'mision', map: 'la-cima' },
      ],
    });
    expect(Object.keys(built.maps)).toEqual(['el-rio', 'el-rio-2', 'la-cima']);
    const loaded = parseCampaign(built.campaign, built.maps);
    expect(loaded.maps.map((m) => m.name)).toEqual(['El río', 'El río', 'La Cima']);
  });
});
