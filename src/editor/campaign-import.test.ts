import { describe, expect, it } from 'vitest';
import { readMap } from '../data/map-format';
import { MemoryMediaStore } from '../game/media-store';
import { assembleCampaign, type CampaignDraft } from './campaign-doc';
import { refreshCampaignPackage, saveCampaignPackage } from './campaign-import';
import { fillAudioNames } from './dialog-doc';
import { blankMap } from './map-doc';
import { pieceHashes } from './map-merge';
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
    // "Dos" es igual que antes: no cuenta como cambiado.
    expect(fresh).toMatchObject({ updated: 1, added: 1 });
    const [a, medio, b, c] = fresh!.draft.missions;
    expect([a, b, c]).toEqual([uno, dos, mine]);
    expect(fresh!.draft.village).toEqual([medio]);
    expect(fresh!.draft.scenes).toEqual([dos]);
    expect(fresh!.draft.description).toBe('Más larga');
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
    const now = readMap(await maps.get(fresh!.draft.missions[0]!));
    expect(now.dialogs[0]!.lines.map((l) => l.text)).toEqual(['Hola, amigo', 'Hasta luego']);
    expect(fresh!.draft.texts).toEqual({ 'uno-hola-02': 'Hasta luego' });
    // Cuando el juego trae ya todos tus textos, la campaña no apunta ninguno.
    const again = await refreshCampaignPackage(pack('Hola, amigo', 'Hasta luego'), first.draft.id, {
      ...deps,
      drafts: fresh!.drafts,
    });
    expect(again!.draft).not.toHaveProperty('texts');
  });

  describe('juntar tus cambios con los del juego', () => {
    const trigger = (id: string, name: string) => ({
      id,
      name,
      event: { type: 'start' },
      actions: [{ type: 'victory' }],
    });
    const uno = (over: Record<string, unknown> = {}) => ({
      ...map('Uno'),
      triggers: [trigger('a', 'Primero'), trigger('b', 'Segundo')],
      ...over,
    });
    const pack = (m: unknown) => ({
      campaign: { name: 'La saga', nodes: [{ map: 'uno' }] },
      maps: { uno: m },
      media: [],
    });

    async function setup() {
      const maps = new MemoryMapStore();
      let n = 0;
      const deps = { maps, media: null, now: () => 1000 + n++, random: () => n / 100 };
      const first = await saveCampaignPackage(pack(uno()), { ...deps, drafts: [] });
      const id = first.draft.missions[0]!;
      return { maps, deps, first, id };
    }

    it('con las huellas, lo que cambiaste tú se queda y lo que cambió el juego entra, sin preguntar', async () => {
      const { maps, deps, first, id } = await setup();
      // Tú cambias la descripción; el juego, el trigger "a".
      await maps.put(id, readMap(uno({ description: 'La mía' })), 5);
      let asked = false;
      const fresh = await refreshCampaignPackage(
        pack(uno({ triggers: [trigger('a', 'Primero nuevo'), trigger('b', 'Segundo')] })),
        first.draft.id,
        {
          ...deps,
          drafts: first.drafts,
          bases: first.bases,
          resolve: async () => {
            asked = true;
            return {};
          },
        },
      );
      expect(asked).toBe(false);
      expect(fresh).toMatchObject({ updated: 1, kept: 1 });
      const now = readMap(await maps.get(id));
      expect(now.description).toBe('La mía');
      expect(now.triggers.map((t) => t.name)).toEqual(['Primero nuevo', 'Segundo']);
      // Las huellas nuevas son las del mapa del juego: lo tuyo sigue contando como tuyo.
      expect(fresh!.bases[id]).toEqual(pieceHashes({ ...now, description: '' }));
    });

    it('al ponerla al día otra vez, lo que era tuyo sigue siendo tuyo', async () => {
      const { maps, deps, first, id } = await setup();
      await maps.put(id, readMap(uno({ description: 'La mía' })), 5);
      let last = first as Pick<typeof first, 'drafts' | 'bases'>;
      for (const name of ['Primero 2', 'Primero 3']) {
        last = (await refreshCampaignPackage(
          pack(uno({ triggers: [trigger('a', name), trigger('b', 'Segundo')] })),
          first.draft.id,
          { ...deps, drafts: last.drafts, bases: last.bases, resolve: async () => ({}) },
        ))!;
        const now = readMap(await maps.get(id));
        expect(now.triggers[0]!.name).toBe(name);
        expect(now.description).toBe('La mía');
      }
    });

    it('lo que cambiasteis los dos se pregunta, y se queda lo que eliges', async () => {
      const { maps, deps, first, id } = await setup();
      await maps.put(
        id,
        readMap(uno({ triggers: [trigger('a', 'Primero mío'), trigger('b', 'Segundo')] })),
        5,
      );
      const asked: unknown[] = [];
      const fresh = await refreshCampaignPackage(
        pack(uno({ triggers: [trigger('a', 'Primero del juego'), trigger('b', 'Segundo')] })),
        first.draft.id,
        {
          ...deps,
          drafts: first.drafts,
          bases: first.bases,
          resolve: async (conflicts) => {
            asked.push(...conflicts);
            return { [id]: { 'trigger:a': 'mine' } };
          },
        },
      );
      expect(asked).toEqual([
        {
          mapId: id,
          name: 'Uno',
          conflicts: [
            expect.objectContaining({ key: 'trigger:a', label: 'Trigger «Primero del juego»' }),
          ],
        },
      ]);
      expect(fresh).toMatchObject({ updated: 0, kept: 1 });
      expect(readMap(await maps.get(id)).triggers[0]!.name).toBe('Primero mío');
    });

    it('si no eliges (cancelas), no cambia nada', async () => {
      const { maps, deps, first, id } = await setup();
      const before = readMap(uno({ description: 'La mía' }));
      await maps.put(id, before, 5);
      const fresh = await refreshCampaignPackage(
        pack(uno({ description: 'La del juego' })),
        first.draft.id,
        { ...deps, drafts: first.drafts, bases: first.bases, resolve: async () => null },
      );
      expect(fresh).toBeNull();
      expect(readMap(await maps.get(id))).toEqual(before);
    });

    it('sin huellas (una copia de antes), todo lo distinto se pregunta', async () => {
      const { maps, deps, first, id } = await setup();
      await maps.put(id, readMap(uno({ description: 'La mía' })), 5);
      let keys: string[] = [];
      await refreshCampaignPackage(
        pack(uno({ triggers: [trigger('a', 'Primero nuevo'), trigger('b', 'Segundo')] })),
        first.draft.id,
        {
          ...deps,
          drafts: first.drafts,
          resolve: async (conflicts) => {
            keys = conflicts.flatMap((c) => c.conflicts.map((x) => x.key));
            return {};
          },
        },
      );
      expect(keys).toEqual(['datos', 'trigger:a']);
      // Sin elegir nada, va lo del juego (como antes).
      expect(readMap(await maps.get(id)).description).toBe('');
    });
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

  it('al ponerla al día, un paso cuyo mapa ya no está se quita, y se puede parar antes de guardar', async () => {
    const maps = new MemoryMapStore();
    let n = 0;
    const deps = { maps, media: null, now: () => 1000 + n++, random: () => n / 100 };
    const pack = {
      campaign: { name: 'La saga', nodes: [{ map: 'uno' }, { map: 'dos' }] },
      maps: { uno: map('Uno'), dos: map('Dos') },
      media: [],
    };
    const first = await saveCampaignPackage(pack, { ...deps, drafts: [] });
    const [uno, dos] = first.draft.missions as [string, string];
    await maps.put('mapa-mio', map('Mío'), 1);
    const drafts = first.drafts.map((d) => ({ ...d, missions: [...d.missions, 'mapa-mio'] }));
    await maps.remove(dos);

    // Si lo de antes de guardar dice que no, todo se queda como estaba.
    const before = await maps.list();
    const stopped = await refreshCampaignPackage(pack, first.draft.id, {
      ...deps,
      drafts,
      beforeSave: () => Promise.resolve(false),
    });
    expect(stopped).toBeNull();
    expect(await maps.list()).toEqual(before);

    const fresh = await refreshCampaignPackage(pack, first.draft.id, { ...deps, drafts });
    expect(fresh).toMatchObject({ added: 1, updated: 0 });
    // «Dos» vuelve con otro id en su sitio; el paso que no llevaba a nada no se queda detrás.
    expect(fresh!.draft.missions).toHaveLength(3);
    expect(fresh!.draft.missions[0]).toBe(uno);
    expect(fresh!.draft.missions).not.toContain(dos);
    expect(fresh!.draft.missions[2]).toBe('mapa-mio');
  });

  it('un mapa que se borró vuelve unido con las voces que se habían grabado', async () => {
    const maps = new MemoryMapStore();
    const media = new MemoryMediaStore();
    let n = 0;
    const deps = { maps, media, now: () => 1000 + n++, random: () => n / 100 };
    const line = (text: string, audio: string | null = null) => ({
      character: 'narrador',
      text,
      audio,
    });
    const uno = readMap({
      ...map('Uno'),
      dialogs: [{ id: 'hola', name: 'Hola', lines: [line('Hola'), line('Adiós')] }],
    });
    const pack = {
      campaign: { name: 'La saga', nodes: [{ map: 'uno' }] },
      maps: { uno },
      media: [],
    };
    const first = await saveCampaignPackage(pack, { ...deps, drafts: [] });
    // Se grabó la segunda línea (con el nombre sugerido) y luego se borró el mapa.
    await media.put('voces/uno-hola-02.m4a', new Blob(['adiós']));
    await maps.remove(first.draft.missions[0]!);
    const fresh = await refreshCampaignPackage(pack, first.draft.id, {
      ...deps,
      drafts: first.drafts,
    });
    const back = readMap(await maps.get(fresh!.draft.missions[0]!));
    expect(back.dialogs[0]!.lines.map((l) => l.audio)).toEqual([null, 'uno-hola-02']);
  });

  it('si el juego mete una línea en medio, cada frase conserva su voz', async () => {
    const maps = new MemoryMapStore();
    let n = 0;
    const deps = { maps, media: null, now: () => 1000 + n++, random: () => n / 100 };
    const uno = (...texts: string[]) =>
      readMap({
        ...map('Uno'),
        dialogs: [
          {
            id: 'hola',
            name: 'Hola',
            lines: texts.map((text) => ({ character: 'narrador', text, audio: null })),
          },
        ],
      });
    const pack = (m: unknown) => ({
      campaign: { name: 'La saga', nodes: [{ map: 'uno' }] },
      maps: { uno: m },
      media: [],
    });
    const first = await saveCampaignPackage(pack(uno('Hola', 'Adiós')), { ...deps, drafts: [] });
    const id = first.draft.missions[0]!;
    await maps.put(id, fillAudioNames(readMap(await maps.get(id))), 2);
    await refreshCampaignPackage(pack(uno('Hola', 'Espera', 'Adiós')), first.draft.id, {
      ...deps,
      drafts: first.drafts,
      bases: first.bases,
    });
    const fresh = readMap(await maps.get(id));
    expect(fresh.dialogs[0]!.lines.map((l) => [l.text, l.audio])).toEqual([
      ['Hola', 'uno-hola-01'],
      ['Espera', null],
      ['Adiós', 'uno-hola-02'],
    ]);
    // Y la nueva no se graba encima de la otra.
    expect(fillAudioNames(fresh).dialogs[0]!.lines[1]!.audio).toBe('uno-hola-02-2');
  });
});
