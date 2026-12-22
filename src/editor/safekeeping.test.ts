import { describe, expect, it } from 'vitest';
import { MemoryMediaStore } from '../game/media-store';
import { askToKeepStorage } from './author-stores';
import type { CampaignDraft } from './campaign-doc';
import { blankMap } from './map-doc';
import { MemoryMapStore } from './map-store';
import {
  expiredKept,
  type KeptInfo,
  MAX_SNAPSHOTS,
  MAX_TRASH_BYTES,
  mapsWithTrash,
  mediaWithTrash,
  MemoryKeptStore,
  recoverableFiles,
  Safekeeping,
} from './safekeeping';

const map = (name: string) => blankMap({ name, width: 16, height: 16, terrain: 'h', level: 1 });
const voice = (text: string) => new Blob([text], { type: 'audio/wav' });
const DAY = 24 * 60 * 60 * 1000;

const draft: CampaignDraft = {
  id: 'la-saga',
  name: 'La saga',
  description: '',
  author: '',
  missions: ['a'],
  village: [],
  scenes: [],
  texts: { 'uno-hola-01': 'Buenas' },
};

function info(id: string, at: number, extra: Partial<KeptInfo> = {}): KeptInfo {
  return { id, kind: 'archivo', key: `voces/${id}.m4a`, title: id, at, size: 1, ...extra };
}

describe('papelera', () => {
  it('un mapa borrado se queda en ella tal como estaba', async () => {
    const kept = new MemoryKeptStore();
    const maps = mapsWithTrash(new MemoryMapStore(), new Safekeeping(kept, () => 5000));
    await maps.put('a', map('El puente'), 1234);
    await maps.remove('a');
    expect(await maps.list()).toEqual([]);
    const [item] = await kept.list();
    expect(item).toMatchObject({ kind: 'mapa', key: 'a', title: 'El puente', at: 5000 });
    expect(await kept.get(item!.id)).toEqual({
      kind: 'mapa',
      map: { id: 'a', savedAt: 1234, map: map('El puente') },
    });
    // Borrar lo que no está no deja nada.
    await maps.remove('a');
    expect(await kept.list()).toHaveLength(1);
  });

  it('guarda la voz borrada y la toma que se cambia por otra, pero no la que es igual', async () => {
    const kept = new MemoryKeptStore();
    const media = mediaWithTrash(new MemoryMediaStore(), new Safekeeping(kept, () => 5000));
    await media.put('voces/x.m4a', voice('una'), 'Hola');
    // La misma grabación con otro texto («Vale así») no deja nada.
    await media.put('voces/x.m4a', voice('una'), 'Hola a todos');
    expect(await kept.list()).toEqual([]);
    await media.put('voces/x.m4a', voice('dos'), 'Buenas');
    expect(await media.said('voces/x.m4a')).toBe('Buenas');
    await media.remove('voces/x.m4a');
    const list = await kept.list();
    expect(list.map((k) => [k.key, k.replaced ?? false])).toEqual([
      ['voces/x.m4a', false],
      ['voces/x.m4a', true],
    ]);
    expect(list.map((k) => k.said)).toEqual(['Buenas', 'Hola a todos']);
    const texts = [];
    for (const k of list) {
      const content = await kept.get(k.id);
      texts.push(content?.kind === 'archivo' ? await content.blob.text() : null);
    }
    expect(texts).toEqual(['dos', 'una']);
  });

  it('si no cabe, lo que se borra no se borra, y lo que se graba se guarda igual', async () => {
    const full = new MemoryKeptStore();
    full.put = () => Promise.reject(new Error('no cabe'));
    const media = mediaWithTrash(new MemoryMediaStore(), new Safekeeping(full));
    await media.put('voces/x.m4a', voice('una'));
    await expect(media.remove('voces/x.m4a')).rejects.toThrow('no cabe');
    expect(await (await media.get('voces/x.m4a'))!.text()).toBe('una');
    await media.put('voces/x.m4a', voice('dos'));
    expect(await (await media.get('voces/x.m4a'))!.text()).toBe('dos');
  });

  it('la copia automática lleva todos los mapas y las campañas, y quedan las últimas', async () => {
    const kept = new MemoryKeptStore();
    let now = 1000;
    const safe = new Safekeeping(kept, () => now);
    const maps = new MemoryMapStore();
    await maps.put('a', map('Uno'), 1);
    await maps.put('b', map('Dos'), 2);
    await safe.keepFile('voces/x.m4a', voice('una'));
    for (let k = 0; k < MAX_SNAPSHOTS + 2; k++) {
      now += 1000;
      await safe.snapshot(`Copia ${k}`, maps, [draft]);
    }
    const copies = (await kept.list()).filter((k) => k.kind === 'copia');
    expect(copies.map((k) => k.title)).toEqual([
      'Copia 6',
      'Copia 5',
      'Copia 4',
      'Copia 3',
      'Copia 2',
    ]);
    const content = await kept.get(copies[0]!.id);
    expect(content).toMatchObject({ kind: 'copia', drafts: [draft] });
    expect(content?.kind === 'copia' && content.maps.map((m) => m.id).sort()).toEqual(['a', 'b']);
    // Las copias no echan a lo de la papelera.
    expect((await kept.list()).filter((k) => k.kind === 'archivo')).toHaveLength(1);
  });

  it('muchas cosas borradas a la vez: cada una con su clave', async () => {
    const kept = new MemoryKeptStore();
    const safe = new Safekeeping(kept, () => 5000);
    await Promise.all(
      Array.from({ length: 30 }, (_, k) => safe.keepFile(`voces/${k}.m4a`, voice(String(k)))),
    );
    expect(await kept.list()).toHaveLength(30);
  });

  it('tira lo de hace más de 30 días y lo más viejo si no cabe', () => {
    const now = 100 * DAY;
    expect(
      expiredKept(
        [info('nueva', now), info('justa', now - 30 * DAY), info('vieja', now - 31 * DAY)],
        now,
      ),
    ).toEqual(['vieja']);
    const half = MAX_TRASH_BYTES / 2;
    expect(
      expiredKept(
        [
          info('1', now - 3, { size: half }),
          info('2', now - 2, { size: half }),
          info('3', now - 1, { size: half }),
        ],
        now,
      ),
    ).toEqual(['1']);
  });

  it('para devolver de una vez: de cada archivo que falta, el último', () => {
    const kept = [
      info('x1', 1, { key: 'voces/x.m4a' }),
      info('x2', 2, { key: 'voces/x.m4a' }),
      info('y', 3, { key: 'voces/y.m4a' }),
      info('mapa', 4, { kind: 'mapa', key: 'a' }),
    ];
    expect(recoverableFiles(kept, (path) => path === 'voces/y.m4a').map((k) => k.id)).toEqual([
      'x2',
    ]);
  });
});

describe('pedir al navegador que no lo borre', () => {
  it('no vuelve a pedirlo si ya está concedido, y no falla si no se puede preguntar', async () => {
    let asked = 0;
    const persist = () => {
      asked++;
      return Promise.resolve(false);
    };
    expect(await askToKeepStorage({ persisted: () => Promise.resolve(true), persist })).toBe(true);
    expect(asked).toBe(0);
    expect(await askToKeepStorage({ persisted: () => Promise.resolve(false), persist })).toBe(
      false,
    );
    expect(asked).toBe(1);
    expect(await askToKeepStorage({})).toBeNull();
    expect(await askToKeepStorage({ persist: () => Promise.reject(new Error('no')) })).toBeNull();
  });
});
