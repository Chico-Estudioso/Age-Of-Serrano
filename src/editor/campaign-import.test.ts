import { describe, expect, it } from 'vitest';
import { readMap } from '../data/map-format';
import { MemoryMediaStore } from '../game/media-store';
import { assembleCampaign, type CampaignDraft } from './campaign-doc';
import { refreshCampaignPackage, saveCampaignPackage } from './campaign-import';
import { blankMap } from './map-doc';
import { MemoryMapStore } from './map-store';

const m4a = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 7]);
const map = (name: string) => blankMap({ name, width: 16, height: 16, terrain: 'h', level: 1 });

describe('importar una campaña', () => {
  it('guarda sus mapas como nuevos, sus voces y una campaña con las misiones en orden', async () => {
    const maps = new MemoryMapStore();
    const media = new MemoryMediaStore();
    let n = 0;
    const saved = await saveCampaignPackage(
      {
        campaign: {
          name: 'La saga',
          description: 'Prólogo',
          author: 'Mauro',
          nodes: [{ map: 'uno' }, { map: 'dos', aldea: true }, { type: 'escena', map: 'tres' }],
        },
        maps: { uno: map('Uno'), dos: map('Dos'), tres: map('Tres') },
        media: [{ name: 'voces/uno-01.m4a', data: m4a }],
      },
      { maps, media, drafts: [], now: () => 1000 + n++, random: () => 0.5 },
    );
    expect(saved.draft).toMatchObject({ name: 'La saga', author: 'Mauro', description: 'Prólogo' });
    expect(saved.draft.missions).toHaveLength(3);
    expect(saved.draft.village).toEqual([saved.draft.missions[1]]);
    expect(saved.draft.scenes).toEqual([saved.draft.missions[2]]);
    expect(saved.drafts).toEqual([saved.draft]);
    expect(saved.withoutMedia).toBe(false);
    expect((await maps.list()).map((m) => m.name).sort()).toEqual(['Dos', 'Tres', 'Uno']);
    expect(await media.list()).toEqual(['voces/uno-01.m4a']);
  });

  it('se pone al día con la versión nueva: mismos mapas, los nuevos en su sitio y las voces de antes', async () => {
    const maps = new MemoryMapStore();
    let n = 0;
    const deps = { maps, media: null, now: () => 1000 + n++, random: () => n / 100 };
    // La primera versión: dos misiones, y la primera línea de "Uno" ya grabada.
    const first = await saveCampaignPackage(
      {
        campaign: { name: 'La saga', nodes: [{ map: 'uno' }, { map: 'dos' }] },
        maps: { uno: map('Uno'), dos: map('Dos') },
        media: [],
      },
      { ...deps, drafts: [] },
    );
    const [uno, dos] = first.draft.missions as [string, string];
    const voiced = {
      ...map('Uno'),
      dialogs: [
        {
          id: 'hola',
          name: 'Hola',
          lines: [
            { character: 'narrador', text: 'Hola', audio: 'uno-hola-01' },
            { character: 'narrador', text: 'Adiós', audio: null },
          ],
        },
      ],
    };
    await maps.put(uno, readMap(voiced), 1);
    // Añado yo un paso al final.
    const mine = 'mapa-mio';
    await maps.put(mine, map('Mío'), 2);
    const drafts = first.drafts.map((d) => ({ ...d, missions: [...d.missions, mine] }));

    // La nueva: "Uno" cambia (sin nombres de audio), sale "Medio" entre las dos y "Dos" es escena.
    const fresh = await refreshCampaignPackage(
      {
        campaign: {
          name: 'La saga',
          description: 'Más larga',
          nodes: [{ map: 'uno' }, { map: 'medio', aldea: true }, { type: 'escena', map: 'dos' }],
        },
        maps: {
          uno: {
            ...voiced,
            description: 'Nueva',
            dialogs: [
              {
                ...voiced.dialogs[0],
                lines: voiced.dialogs[0]!.lines.map((l) => ({ ...l, audio: null })),
              },
            ],
          },
          medio: map('Medio'),
          dos: map('Dos'),
        },
        media: [],
      },
      first.draft.id,
      { ...deps, drafts },
    );
    expect(fresh).toMatchObject({ updated: 2, added: 1 });
    const [a, medio, b, c] = fresh.draft.missions;
    expect([a, b, c]).toEqual([uno, dos, mine]);
    expect(fresh.draft.village).toEqual([medio]);
    expect(fresh.draft.scenes).toEqual([dos]);
    expect(fresh.draft.description).toBe('Más larga');
    // Sin mapas repetidos, y la línea grabada sigue con su voz.
    expect((await maps.list()).map((m) => m.name).sort()).toEqual(['Dos', 'Medio', 'Mío', 'Uno']);
    const now = readMap(await maps.get(uno));
    expect(now.description).toBe('Nueva');
    expect(now.dialogs[0]!.lines.map((l) => l.audio)).toEqual(['uno-hola-01', null]);
  });

  it('al ponerse al día vuelve a poner los textos que cambiaste y olvida los que el juego ya trae', async () => {
    const maps = new MemoryMapStore();
    let n = 0;
    const deps = { maps, media: null, now: () => 1000 + n++, random: () => n / 100 };
    const lines = (a: string, b: string) => ({
      ...map('Uno'),
      dialogs: [
        {
          id: 'hola',
          name: 'Hola',
          lines: [
            { character: 'narrador', text: a, audio: 'uno-hola-01' },
            { character: 'narrador', text: b, audio: 'uno-hola-02' },
          ],
        },
      ],
    });
    const pack = (a: string, b: string) => ({
      campaign: { name: 'La saga', nodes: [{ map: 'uno' }] },
      maps: { uno: lines(a, b) },
      media: [],
    });
    const first = await saveCampaignPackage(pack('Hola', 'Adiós'), { ...deps, drafts: [] });
    const drafts = first.drafts.map((d) => ({
      ...d,
      texts: { 'uno-hola-01': 'Hola, amigo', 'uno-hola-02': 'Hasta luego' },
    }));
    // El juego cambia la primera línea a lo mismo que pusiste tú; la segunda, a otra cosa.
    const fresh = await refreshCampaignPackage(
      pack('Hola, amigo', 'Adiós, adiós'),
      first.draft.id,
      {
        ...deps,
        drafts,
      },
    );
    const now = readMap(await maps.get(fresh.draft.missions[0]!));
    expect(now.dialogs[0]!.lines.map((l) => l.text)).toEqual(['Hola, amigo', 'Hasta luego']);
    expect(fresh.draft.texts).toEqual({ 'uno-hola-02': 'Hasta luego' });
    // Cuando el juego trae ya todos tus textos, la campaña no apunta ninguno.
    const again = await refreshCampaignPackage(pack('Hola, amigo', 'Hasta luego'), first.draft.id, {
      ...deps,
      drafts: fresh.drafts,
    });
    expect(again.draft).not.toHaveProperty('texts');
  });

  it('se monta otra vez como campaña y dice si le falta un mapa', async () => {
    const draft: CampaignDraft = {
      id: 'saga',
      name: 'Saga',
      description: '',
      author: '',
      missions: ['a', 'b'],
      village: [],
      scenes: [],
    };
    const stored: Record<string, unknown> = { a: map('A'), b: map('B') };
    const get = async (id: string) =>
      stored[id] ? { name: String((stored[id] as { name: string }).name), map: stored[id] } : null;
    const built = await assembleCampaign(draft, get);
    expect(built.kind).toBe('ok');
    if (built.kind === 'ok') expect(Object.keys(built.maps)).toEqual(['a', 'b']);
    delete stored.b;
    expect(await assembleCampaign(draft, get)).toEqual({ kind: 'missing', mapId: 'b' });
  });
});
