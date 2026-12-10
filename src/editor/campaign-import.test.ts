import { describe, expect, it } from 'vitest';
import { MemoryMediaStore } from '../game/media-store';
import { assembleCampaign, type CampaignDraft } from './campaign-doc';
import { saveCampaignPackage } from './campaign-import';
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
