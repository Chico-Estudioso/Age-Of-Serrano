import { describe, expect, it } from 'vitest';
import llegada from '../data/campaigns/ejemplo/la-llegada.json';
import type { CampaignData } from '../data/campaigns';
import { type MapFile, parseMap, readMap } from '../data/map-format';
import type { CampaignDraft } from '../editor/campaign-doc';
import { MemoryMapStore } from '../editor/map-store';
import { MemoryMediaStore } from '../game/media-store';
import { Approvals } from './voice-approval';
import { approval, missionLines, newVoiceRequest, redo, type VoiceRequest } from './voices';

/** Una misión con dos líneas de Jefa; las del juego no siempre llevan nombre de audio. */
function mission(name: string, audios: readonly (string | null)[]): MapFile {
  return {
    ...parseMap(llegada),
    name,
    characters: [{ id: 'jefa', name: 'Jefa', portrait: null }],
    dialogs: [
      {
        id: 'intro',
        name: 'Intro',
        lines: [
          { character: 'jefa', text: 'Bienvenidos', audio: audios[0] ?? null },
          { character: 'jefa', text: 'Adelante', audio: audios[1] ?? null },
        ],
      },
    ],
    cinematics: [],
    triggers: [],
  };
}

const game: CampaignData = {
  campaign: {
    format: 'age-of-serrano-campana',
    version: 1,
    id: 'valle',
    name: 'El valle',
    description: '',
    author: '',
    nodes: [{ type: 'mision', map: 'uno', aldea: false }],
  },
  maps: { uno: mission('Uno', ['uno-1', 'uno-2']) },
};

/** Una voz enviada de la primera línea, pedida con el mapa `mapId`. */
function voice(mapId: string, patch: Partial<VoiceRequest> = {}): VoiceRequest {
  const line = { ...missionLines(mission('Uno', ['uno-1']))[0]!, audio: 'uno-1' };
  return {
    ...newVoiceRequest({
      mapId,
      campaign: 'El valle',
      mission: 'Uno',
      line,
      para: 'ana@x.com',
      notes: '',
      now: 1,
    }),
    estado: 'enviada',
    partes: 1,
    tipo: 'audio/wav',
    ...patch,
  };
}

function home(published: { date: number; media: Record<string, string> } = { date: 0, media: {} }) {
  const maps = new MemoryMapStore();
  const media = new MemoryMediaStore();
  let drafts: CampaignDraft[] = [];
  const saved = new Map<string, string>();
  const approvals = new Approvals({
    maps: async () => maps,
    media: async () => media,
    drafts: { load: () => drafts, save: (next) => (drafts = [...next]) },
    games: { valle: game },
    published,
    storage: {
      getItem: (k) => saved.get(k) ?? null,
      setItem: (k, v) => void saved.set(k, v),
    },
    now: () => 100,
    random: () => 0.5,
  });
  const texts = async (id: string) =>
    missionLines(readMap(await maps.get(id))).map((l) => [l.audio, l.text]);
  return { maps, media, approvals, texts, drafts: () => drafts };
}

const audio = async () => new Uint8Array([1, 2, 3]);
const decided = (r: VoiceRequest, texto: string, now = 50): VoiceRequest => ({
  ...r,
  ...approval(r, texto, now),
});

describe('lo aprobado, en el navegador del autor', () => {
  it('la voz y el texto nuevo van a su misión, y ya no espera nada', async () => {
    const h = home();
    await h.maps.put('m1', mission('Uno', ['uno-1', 'uno-2']), 1);
    const ok = decided(voice('m1'), 'Muy buenas');
    expect(h.approvals.waiting(ok)).toBe(true);
    expect(await h.approvals.bring(ok, audio)).toBe('lista');
    expect(await h.texts('m1')).toEqual([
      ['uno-1', 'Muy buenas'],
      ['uno-2', 'Adelante'],
    ]);
    expect(h.media.files.has('voces/uno-1.m4a')).toBe(true);
    expect(await h.media.said('voces/uno-1.m4a')).toBe('Muy buenas');
    expect(h.approvals.waiting(ok)).toBe(false);
    // Aprobada otra vez después (en otro aparato): vuelve a esperar.
    expect(h.approvals.waiting({ ...ok, aprobada: 60 })).toBe(true);
  });

  it('sin cambiar el texto, el que el autor haya puesto en la misión se queda', async () => {
    const h = home();
    const map = mission('Uno', ['uno-1']);
    map.dialogs[0]!.lines[0]!.text = 'Retocado por el autor';
    await h.maps.put('m1', map, 1);
    await h.approvals.bring(decided(voice('m1'), 'Bienvenidos'), audio);
    expect((await h.texts('m1'))[0]).toEqual(['uno-1', 'Retocado por el autor']);
  });

  it('un texto aprobado con la voz por repetir: solo el texto, sin audio', async () => {
    const h = home();
    await h.maps.put('m1', mission('Uno', ['uno-1']), 1);
    const sent = voice('m1');
    const again = { ...sent, ...redo(sent, { texto: 'Pasad', comentario: 'Más alto' }, 50) };
    expect(await h.approvals.bring(again, audio)).toBe('lista');
    expect((await h.texts('m1'))[0]).toEqual(['uno-1', 'Pasad']);
    expect(h.media.files.size).toBe(0);
  });

  it('la línea que perdió su nombre lo recupera; la que ya no está, se dice', async () => {
    const h = home();
    await h.maps.put('m1', mission('Uno', [null]), 1);
    expect(await h.approvals.bring(decided(voice('m1'), 'Bienvenidos'), audio)).toBe('lista');
    expect((await h.texts('m1'))[0]![0]).toBe('uno-1');
    const other = mission('Uno', ['otra']);
    other.dialogs[0]!.lines[0]!.text = 'Ahora dice otra cosa';
    await h.maps.put('m2', other, 1);
    expect(await h.approvals.bring(decided(voice('m2'), 'Bienvenidos'), audio)).toBe('sin-linea');
    expect((await h.texts('m2'))[0]![0]).toBe('otra');
  });

  it('en un navegador sin la campaña no hace nada; al publicar, la copia y la trae', async () => {
    const h = home();
    const ok = decided(voice('uno'), 'Muy buenas');
    expect(await h.approvals.bring(ok, audio)).toBe('sin-mision');
    expect(h.media.files.size).toBe(0);
    const seen: number[] = [];
    const { missing, copied } = await h.approvals.bringAll([ok], audio, (n) => seen.push(n));
    expect([missing, copied, seen]).toEqual([[], ['El valle'], [1]]);
    const copy = h.drafts()[0]!;
    expect(copy.source?.campaign).toBe('valle');
    expect(copy.texts).toEqual({ 'uno-1': 'Muy buenas' });
    expect((await h.texts(copy.missions[0]!))[0]).toEqual(['uno-1', 'Muy buenas']);
    // Con la copia hecha, otra voz de la misma misión la encuentra por su audio.
    const next = decided(voice('uno', { id: 'voz~uno-2', ruta: 'uno-2' }), 'Adelante todos');
    expect(await h.approvals.bring({ ...next, cambiado: true }, audio)).toBe('lista');
    expect((await h.texts(copy.missions[0]!))[1]).toEqual(['uno-2', 'Adelante todos']);
  });

  it('si su copia aún no tiene la misión, no la copia otra vez: dice cuál falta', async () => {
    const h = home();
    const { copied } = await h.approvals.bringAll([decided(voice('uno'), 'A')], audio);
    expect(copied).toHaveLength(1);
    await h.maps.remove(h.drafts()[0]!.missions[0]!);
    const late = decided(voice('uno'), 'B', 70);
    const result = await h.approvals.bringAll([late], audio);
    expect(result.missing.map((r) => r.mision)).toEqual(['Uno']);
    expect(h.drafts()).toHaveLength(1);
  });

  it('las aprobadas antes de que se apuntaran no pisan la voz que ya está', async () => {
    const h = home();
    await h.maps.put('m1', mission('Uno', ['uno-1']), 1);
    await h.media.put('voces/uno-1.m4a', new Blob(['retocada']), 'Bienvenidos');
    await h.approvals.bring(voice('m1', { estado: 'aceptada', actualizada: 5 }), audio);
    expect(await (await h.media.get('voces/uno-1.m4a'))!.text()).toBe('retocada');
  });
});

describe('lo que falta por publicar', () => {
  it('lo aprobado después de publicar o sin su archivo en el juego', async () => {
    const h = home({ date: 60, media: { 'voces/uno-1.m4a': 'x' } });
    const before = decided(voice('uno'), 'Bienvenidos', 50);
    const after = decided(voice('uno'), 'Bienvenidos', 70);
    const fresh = decided(voice('uno', { ruta: 'uno-2' }), 'Adelante', 50);
    const loose = { ...after, campana: '' };
    expect(h.approvals.unpublished([before, after, fresh, loose, voice('uno')])).toEqual([
      after,
      fresh,
    ]);
    // Publicado desde un navegador con la campaña al que no llegó: también falta.
    await h.approvals.bringAll([after], audio);
    expect(h.approvals.unpublished([before])).toEqual([before]);
  });
});
