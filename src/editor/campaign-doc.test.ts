import { describe, expect, it } from 'vitest';
import { parseCampaign } from '../data/campaign-format';
import { addCinematic } from './cinematic-doc';
import { blankMap } from './map-doc';
import {
  addDraft,
  addMission,
  buildCampaign,
  DRAFTS_KEY,
  loadDrafts,
  moveMission,
  parseDrafts,
  campaignVersion,
  removeDraft,
  rememberText,
  removeMission,
  saveDrafts,
  setMissions,
  setScene,
  setVillage,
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
      village: [],
      scenes: [],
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
      {
        id: 'b',
        name: 'B',
        description: '',
        author: '',
        missions: ['m'],
        village: [],
        scenes: [],
      },
    ]);
    expect(() => saveDrafts(null, renamed)).toThrow('no deja guardar');
  });

  it('una copia de una campaña del juego recuerda cuál es y con qué versión', () => {
    const text = JSON.stringify([
      { id: 'c', name: 'C', missions: [], source: { campaign: 'durotan', version: 'abc' } },
      { id: 'd', name: 'D', missions: [], source: { campaign: 3 } },
    ]);
    const [c, d] = parseDrafts(text);
    expect(c!.source).toEqual({ campaign: 'durotan', version: 'abc' });
    expect(d!.source).toBeUndefined();
  });

  it('y las huellas de las partes de cada mapa, sin lo que no se entiende', () => {
    const source = {
      campaign: 'durotan',
      version: 'abc',
      game: { m1: { terreno: '0a1b2c3d', 'trigger:a': 5 }, m2: 'mal', m3: ['x'] },
      // Las de antes no valen: al poner al día se perdía lo tuyo.
      maps: { m1: { terreno: '0a1b2c3d' } },
    };
    const [c] = parseDrafts(JSON.stringify([{ id: 'c', name: 'C', missions: [], source }]));
    expect(c!.source).toEqual({
      campaign: 'durotan',
      version: 'abc',
      game: { m1: { terreno: '0a1b2c3d' } },
    });
  });

  it('la huella de una campaña del juego es la misma si nada cambia, y otra si cambia un mapa', () => {
    const data = { campaign: { name: 'C', nodes: [{ map: 'a' }] }, maps: { a: { name: 'A' } } };
    const same = { campaign: { name: 'C', nodes: [{ map: 'a' }] }, maps: { a: { name: 'A' } } };
    const changed = { campaign: data.campaign, maps: { a: { name: 'A', width: 2 } } };
    expect(campaignVersion(data)).toMatch(/^[0-9a-f]{8}$/);
    expect(campaignVersion(same)).toBe(campaignVersion(data));
    expect(campaignVersion(changed)).not.toBe(campaignVersion(data));
    expect(campaignVersion(data)).toBe(campaignVersion(data));
  });

  it('apunta los textos cambiados en las campañas que llevan el mapa, y se guardan', () => {
    const a = { ...addDraft([], 'A').draft, missions: ['m1', 'm2'] };
    const b = { ...addDraft([a], 'B').draft, missions: ['m3'] };
    let drafts = rememberText([a, b], 'm2', 'a-hola-01', 'Hola');
    drafts = rememberText(drafts, 'm2', 'a-hola-02', 'Adiós');
    drafts = rememberText(drafts, 'm2', 'a-hola-01', 'Buenas');
    expect(drafts[0]!.texts).toEqual({ 'a-hola-01': 'Buenas', 'a-hola-02': 'Adiós' });
    expect(drafts[1]).not.toHaveProperty('texts');
    expect(parseDrafts(JSON.stringify(drafts))).toEqual(drafts);
    // Lo que no es texto se deja fuera; sin ninguno, la campaña no lleva la lista.
    const odd = [
      { ...a, texts: { x: 3, y: '', z: 'Vale' } },
      { ...b, texts: ['no'] },
    ];
    const parsed = parseDrafts(JSON.stringify(odd));
    expect(parsed[0]!.texts).toEqual({ z: 'Vale' });
    expect(parsed[1]).not.toHaveProperty('texts');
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
    const built = buildCampaign(draft, [
      map('El río'),
      { ...map('El río'), aldea: true },
      map('La Cima'),
    ]);
    expect(built.campaign).toMatchObject({
      format: 'age-of-serrano/campana',
      id: 'mi-campana',
      name: 'Mi campaña',
      author: 'Mauro',
      nodes: [
        { type: 'mision', map: 'el-rio' },
        { type: 'mision', map: 'el-rio-2', aldea: true },
        { type: 'mision', map: 'la-cima' },
      ],
    });
    expect(Object.keys(built.maps)).toEqual(['el-rio', 'el-rio-2', 'la-cima']);
    const loaded = parseCampaign(built.campaign, built.maps);
    expect(loaded.maps.map((m) => m.name)).toEqual(['El río', 'El río', 'La Cima']);
    expect(loaded.campaign.nodes.map((n) => n.type === 'mision' && n.aldea)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it('"Aldea al ganarla" se pone y se quita por misión, y se guarda', () => {
    const { drafts } = addDraft([], 'Uno');
    let next = setVillage(drafts, 'uno', 'm1', true);
    next = setVillage(next, 'uno', 'm2', true);
    next = setVillage(next, 'uno', 'm1', false);
    expect(next[0]!.village).toEqual(['m2']);
    expect(setVillage(next, 'otra', 'm1', true)).toEqual(next);
    expect(parseDrafts(JSON.stringify(next))).toEqual(next);
  });

  it('una escena: se marca por paso (sin aldea), se guarda y sale como escena en la campaña', () => {
    const { drafts } = addDraft([], 'Uno');
    let next = setScene(drafts, 'uno', 'm1', true);
    next = setScene(next, 'uno', 'm2', true);
    next = setScene(next, 'uno', 'm2', false);
    expect(next[0]!.scenes).toEqual(['m1']);
    expect(parseDrafts(JSON.stringify(next))).toEqual(next);

    const intro = addCinematic(
      blankMap({ name: 'Prólogo', width: 16, height: 16, terrain: 'h', level: 1 }),
    );
    const first = blankMap({ name: 'La Cima', width: 16, height: 16, terrain: 'h', level: 1 });
    const built = buildCampaign(next[0]!, [
      { name: 'Prólogo', map: intro, escena: true, aldea: true },
      { name: 'La Cima', map: first },
    ]);
    expect((built.campaign as { nodes: unknown }).nodes).toEqual([
      { type: 'escena', map: 'prologo' },
      { type: 'mision', map: 'la-cima' },
    ]);
    expect(parseCampaign(built.campaign, built.maps).campaign.nodes[0]!.type).toBe('escena');
  });
});
