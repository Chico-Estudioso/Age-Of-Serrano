import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryFirestore } from '../src/cloud/firestore';
import { type CampaignData, campaignsFrom } from '../src/data/campaigns';
import { type MapFile, readMap } from '../src/data/map-format';
import { type Published, parsePublished } from '../src/data/published';
import {
  assembleCampaign,
  type CampaignDraft,
  campaignVersion,
  parseDrafts,
} from '../src/editor/campaign-doc';
import { saveCampaignPackage } from '../src/editor/campaign-import';
import { MemoryMapStore } from '../src/editor/map-store';
import {
  planEmpty,
  planPublication,
  planSummary,
  type PublishPlan,
  settlePublished,
} from '../src/editor/publish';
import {
  type Publication,
  PUBLICATION_PATH,
  publicationFields,
  readPublication,
  sha256,
} from '../src/editor/publication';
import { MemoryMediaStore } from '../src/game/media-store';
import { uploadPublication } from '../src/team/publications';
import {
  addReview,
  installPublication,
  pendingPublication,
  plainFields,
  pullRequestBody,
  type ReadDoc,
  sortFailures,
} from '../tools/campaigns/publish';

/**
 * «Publicar en el juego» de punta a punta (docs/PUBLICAR.md): el panel compara y
 * sube, el robot descarga e instala en una copia del repositorio, y el panel
 * reconoce lo suyo cuando le llega el juego nuevo.
 */

const CAMPAIGNS_DIR = 'src/data/campaigns';
const wav = (n: number) =>
  new Uint8Array([...new TextEncoder().encode('RIFF\0\0\0\0WAVEfmt '), n, n, n]);
/** ffmpeg de mentira: deja un m4a que recuerda de qué grabación sale. */
const toAac = (data: Uint8Array) =>
  new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, data.at(-1)!]);

/** Un repositorio con la campaña de ejemplo, como el de verdad. */
function repository(): string {
  const root = mkdtempSync(join(tmpdir(), 'publicar-'));
  mkdirSync(join(root, CAMPAIGNS_DIR), { recursive: true });
  cpSync(
    new URL('../src/data/campaigns/ejemplo', import.meta.url),
    join(root, CAMPAIGNS_DIR, 'ejemplo'),
    { recursive: true },
  );
  const none: Published = { id: '', date: 0, version: '', media: {}, maps: [], review: [] };
  writeFileSync(join(root, CAMPAIGNS_DIR, 'published.json'), JSON.stringify(none));
  return root;
}

/** El juego que sale de ese repositorio, como lo carga el navegador. */
function game(root: string): { campaigns: Record<string, CampaignData>; published: Published } {
  const files: Record<string, unknown> = {};
  const read = (path: string) =>
    JSON.parse(readFileSync(join(root, CAMPAIGNS_DIR, path), 'utf8')) as unknown;
  for (const folder of readdirSync(join(root, CAMPAIGNS_DIR), { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    for (const file of readdirSync(join(root, CAMPAIGNS_DIR, folder.name))) {
      files[`./${folder.name}/${file}`] = read(`${folder.name}/${file}`);
    }
  }
  return { campaigns: campaignsFrom(files), published: parsePublished(read('published.json')) };
}

/** El navegador del autor: su copia de la campaña de ejemplo, sus mapas y sus voces. */
async function browser(root: string) {
  const maps = new MemoryMapStore();
  const media = new MemoryMediaStore();
  let clock = Date.UTC(2026, 11, 22, 9, 0);
  const deps = { maps, media, now: () => clock++, random: () => 0.5 };
  const { campaigns } = game(root);
  const data = campaigns.ejemplo!;
  const saved = await saveCampaignPackage(
    { campaign: data.campaign, maps: data.maps, media: [] },
    { ...deps, drafts: [] },
  );
  const self = {
    draft: {
      ...saved.draft,
      source: { campaign: 'ejemplo', version: campaignVersion(data), game: saved.bases },
    } as CampaignDraft,
    maps,
    media,
    /** El juego que tiene cargado (al recargar, el del repositorio). */
    game: game(root),
    db: new MemoryFirestore(),
    async change(index: number, edit: (map: MapFile) => MapFile) {
      const id = self.draft.missions[index]!;
      await maps.put(id, edit(readMap(await maps.get(id))), clock++);
    },
    record: (path: string, n: number) =>
      media.put(path, new Blob([wav(n) as BlobPart], { type: 'audio/wav' })),
    async plan() {
      const built = await assembleCampaign(self.draft, async (id) => {
        const map = (await maps.get(id)) as MapFile | null;
        return map && { name: map.name, map };
      });
      if (built.kind !== 'ok') throw new Error(JSON.stringify(built));
      return planPublication(self.draft, built, {
        games: self.game.campaigns,
        published: self.game.published,
        stored: async (path) => {
          const blob = await media.get(path);
          return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
        },
        now: (clock += 60_000),
        random: 0.25,
      });
    },
    async publish(): Promise<PublishPlan> {
      const result = await self.plan();
      if (result.kind !== 'ok') throw new Error(result.problem);
      await uploadPublication(self.db, result.plan, undefined, 20_000);
      self.draft = { ...self.draft, published: result.plan.record };
      return result.plan;
    },
    reload() {
      self.game = game(root);
      self.draft = settlePublished(self.draft, self.game.published, self.game.campaigns);
    },
  };
  return self;
}

const cloud =
  (db: MemoryFirestore): ReadDoc =>
  async (path) =>
    (await db.get(path))?.fields ?? null;

async function robot(root: string, db: MemoryFirestore) {
  const publication = await pendingPublication(cloud(db), root);
  if (!publication) return null;
  return installPublication(publication, cloud(db), { root, toAac });
}

const changeText = (text: string) => (map: MapFile) => ({
  ...map,
  dialogs: map.dialogs.map((d, k) =>
    k === 0 ? { ...d, lines: d.lines.map((l, n) => (n === 0 ? { ...l, text } : l)) } : d,
  ),
});
const firstVoice = async (author: Awaited<ReturnType<typeof browser>>, index = 0) => {
  const result = await author.plan();
  if (result.kind !== 'ok') throw new Error(result.problem);
  const map = readMap(await author.maps.get(author.draft.missions[index]!));
  const { fillAudioNames } = await import('../src/editor/dialog-doc');
  return `voces/${fillAudioNames(map).dialogs[0]!.lines[0]!.audio!}.m4a`;
};

describe('publicar en el juego', () => {
  it('lo que cambia en el panel llega al repositorio, y solo eso', async () => {
    const root = repository();
    const author = await browser(root);
    const voice = await firstVoice(author);
    await author.change(0, changeText('Un texto nuevo.'));
    await author.record(voice, 1);
    await author.record('voces/no-la-usa-nadie.m4a', 9);

    const before = game(root).campaigns.ejemplo!;
    const plan = await author.publish();
    expect(plan.changed.length).toBeGreaterThan(0);
    expect(plan.media.map((m) => m.path)).toEqual([voice]);
    expect(planSummary(plan)).toContain('1 voz nueva');

    const done = await robot(root, author.db);
    expect(done).toMatchObject({ removed: [], newMedia: [voice], changedMedia: [] });
    const after = game(root);
    const id = plan.publication.maps[0]!;
    expect(readMap(after.campaigns.ejemplo!.maps[id]).dialogs[0]!.lines[0]!.text).toBe(
      'Un texto nuevo.',
    );
    // Los mapas que no cambian se quedan como estaban, byte a byte.
    for (const map of Object.keys(before.maps)) {
      if (plan.publication.maps.includes(map)) continue;
      expect(after.campaigns.ejemplo!.maps[map]).toEqual(before.maps[map]);
    }
    expect([...readFileSync(join(root, 'public', voice))]).toEqual([...toAac(wav(1))]);
    expect(existsSync(join(root, 'public/voces/no-la-usa-nadie.m4a'))).toBe(false);
    expect(after.published).toMatchObject({
      id: plan.publication.id,
      media: { [voice]: await sha256(wav(1)) },
      maps: plan.publication.maps.map((map) => `ejemplo/${map}`).sort(),
    });
    expect(campaignVersion(after.campaigns.ejemplo!)).toBe(plan.publication.version);
    // Ya está: la siguiente pasada del robot no encuentra nada.
    expect(await robot(root, author.db)).toBeNull();
  });

  it('al llegar el juego nuevo, tu copia está al día y no queda nada por publicar', async () => {
    const root = repository();
    const author = await browser(root);
    await author.change(0, changeText('Un texto nuevo.'));
    await author.publish();
    // El navegador se acuerda de lo enviado aunque se cierre.
    expect(parseDrafts(JSON.stringify([author.draft]))[0]).toEqual(author.draft);
    author.reload();
    expect(author.draft.published).toBeDefined(); // Aún no ha llegado.
    await robot(root, author.db);
    author.reload();
    expect(author.draft.published).toBeUndefined();
    expect(author.draft.source!.version).toBe(campaignVersion(author.game.campaigns.ejemplo!));
    const result = await author.plan();
    expect(result.kind === 'ok' && planEmpty(result.plan)).toBe(true);
  });

  it('una voz regrabada sustituye a la publicada y las demás no se vuelven a subir', async () => {
    const root = repository();
    const author = await browser(root);
    const one = await firstVoice(author);
    await author.record(one, 1);
    await author.publish();
    await robot(root, author.db);
    author.reload();
    await author.record(one, 2);
    const plan = await author.publish();
    expect(planSummary(plan)).toEqual(['1 voz cambiada']);
    expect(await robot(root, author.db)).toMatchObject({ maps: [], changedMedia: [one] });
    expect([...readFileSync(join(root, 'public', one))]).toEqual([...toAac(wav(2))]);
  });

  it('se puede publicar otra vez sin esperar a que llegue lo anterior', async () => {
    const root = repository();
    const author = await browser(root);
    await author.change(0, changeText('Primera.'));
    await author.publish();
    await robot(root, author.db);
    // Sin recargar el juego: sigue teniendo el de antes.
    await author.change(0, changeText('Segunda.'));
    const plan = await author.publish();
    await robot(root, author.db);
    const map = game(root).campaigns.ejemplo!.maps[plan.publication.maps[0]!];
    expect(readMap(map).dialogs[0]!.lines[0]!.text).toBe('Segunda.');
  });

  it('ni aunque sean varias seguidas y alguna no llegue a salir', async () => {
    const root = repository();
    const author = await browser(root);
    const texts = ['Primera.', 'Segunda.', 'Tercera.', 'Cuarta.'];
    const map = 'la-llegada';
    const now = () => readMap(game(root).campaigns.ejemplo!.maps[map]).dialogs[0]!.lines[0]!.text;
    for (const text of texts.slice(0, 3)) {
      await author.change(0, changeText(text));
      await author.publish();
      // La segunda la sustituye la tercera antes de que pase el robot.
      if (text !== 'Segunda.') await robot(root, author.db);
    }
    expect(now()).toBe('Tercera.');
    expect(parseDrafts(JSON.stringify([author.draft]))[0]).toEqual(author.draft);

    // Con el juego de la primera recargado y otra ya enviada, tampoco hay que poner nada al día.
    const other = repository();
    const again = await browser(other);
    await again.change(0, changeText('Primera.'));
    await again.publish();
    await robot(other, again.db);
    await again.change(0, changeText('Segunda.'));
    await again.publish();
    again.reload();
    await again.change(0, changeText('Tercera.'));
    await again.publish();
    await robot(other, again.db);
    again.reload();
    expect(again.draft.published).toBeUndefined();
    const last = readMap(game(other).campaigns.ejemplo!.maps[map]);
    expect(last.dialogs[0]!.lines[0]!.text).toBe('Tercera.');
  });

  it('no pisa lo que haya cambiado el juego: antes hay que poner al día la copia', async () => {
    const root = repository();
    const author = await browser(root);
    await author.change(0, changeText('Lo mío.'));
    // El juego cambia por su lado después de que el navegador lo cargase.
    const file = join(root, CAMPAIGNS_DIR, 'ejemplo/campana.json');
    const script = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
    writeFileSync(file, JSON.stringify({ ...script, description: 'Otra descripción' }));
    await author.publish();
    await expect(robot(root, author.db)).rejects.toThrow('Poner al día mi copia');
    expect(game(root).published.id).toBe('');
    // Y con el juego nuevo cargado, ni se envía.
    author.reload();
    const result = await author.plan();
    expect(result.kind === 'problem' && result.problem).toContain('Poner al día mi copia');
  });

  it('cambiar el título de un mapa o de tu copia no la convierte en otra', async () => {
    const root = repository();
    const author = await browser(root);
    const ids = Object.keys(game(root).campaigns.ejemplo!.maps).sort();
    author.draft = { ...author.draft, name: 'Otro título' };
    await author.change(1, (map) => ({ ...map, name: 'La fragua' }));
    const plan = await author.publish();
    expect(plan).toMatchObject({ added: [], removed: [], order: true });
    expect(plan.changed).toContain('La fragua');
    await robot(root, author.db);
    const after = game(root).campaigns;
    expect(Object.keys(after)).toEqual(['ejemplo']);
    expect(Object.keys(after.ejemplo!.maps).sort()).toEqual(ids);
    expect(after.ejemplo!.campaign).toMatchObject({ id: 'ejemplo', name: 'Otro título' });
  });

  it('una campaña nueva entra entera; quitar un paso quita su mapa', async () => {
    const root = repository();
    const author = await browser(root);
    author.draft = { ...author.draft, name: 'La saga' };
    delete author.draft.source;
    const plan = await author.publish();
    expect(plan.publication).toMatchObject({ campaign: 'la-saga', base: '' });
    expect(plan.added).toHaveLength(author.draft.missions.length);
    await robot(root, author.db);
    author.reload();
    expect(author.draft.source!.campaign).toBe('la-saga');

    const gone = Object.keys(author.game.campaigns['la-saga']!.maps);
    author.draft = { ...author.draft, missions: author.draft.missions.slice(0, -1) };
    const less = await author.publish();
    expect(less.removed).toHaveLength(1);
    const done = await robot(root, author.db);
    expect(done!.removed).toHaveLength(1);
    expect(Object.keys(game(root).campaigns['la-saga']!.maps)).toHaveLength(gone.length - 1);
    expect(game(root).published.maps).not.toContain(`la-saga/${done!.removed[0]}`);
  });

  it('dos líneas distintas con la misma voz no se publican', async () => {
    const author = await browser(repository());
    await author.change(0, (map) => ({
      ...map,
      dialogs: map.dialogs.map((d, k) =>
        k === 0
          ? {
              ...d,
              lines: [
                { ...d.lines[0]!, audio: 'repe', text: 'Una cosa.' },
                { ...d.lines[0]!, audio: 'repe', text: 'Otra.' },
              ],
            }
          : d,
      ),
    }));
    const result = await author.plan();
    expect(result.kind === 'problem' && result.problem).toContain('la misma voz, «repe»');
  });

  it('si se corta la subida, no se ve nada a medias y al repetir no se vuelve a subir lo hecho', async () => {
    const root = repository();
    const author = await browser(root);
    await author.record(await firstVoice(author), 1);
    await author.change(0, changeText('Un texto nuevo.'));
    const result = await author.plan();
    if (result.kind !== 'ok') throw new Error(result.problem);
    const set = author.db.set.bind(author.db);
    let writes = 0;
    author.db.set = async (path, fields) => {
      writes++;
      if (path.startsWith('publicaciones/')) throw new Error('sin conexión');
      await set(path, fields);
    };
    await expect(uploadPublication(author.db, result.plan)).rejects.toThrow('sin conexión');
    expect(await pendingPublication(cloud(author.db), root)).toBeNull();
    writes = 0;
    await expect(uploadPublication(author.db, result.plan)).rejects.toThrow('sin conexión');
    expect(writes).toBe(1); // Solo el primer trozo de los mapas: la voz ya estaba.
  });

  it('un trozo que falta o llega mal no toca el repositorio', async () => {
    const root = repository();
    const author = await browser(root);
    const voice = await firstVoice(author);
    await author.record(voice, 1);
    await author.change(0, changeText('Un texto nuevo.'));
    await author.publish();
    const hash = await sha256(wav(1));
    await author.db.set(`medios/${hash}/partes/0`, { datos: wav(7) });
    await expect(robot(root, author.db)).rejects.toThrow('ha llegado mal: publica otra vez');
    await author.db.remove(`medios/${hash}/partes/0`);
    await expect(robot(root, author.db)).rejects.toThrow('falta un trozo');
    expect(game(root)).toEqual(author.game);
  });
});

describe('la ficha de una publicación', () => {
  const publication: Publication = {
    id: '20261222t0915-abcd',
    campaign: 'durotan',
    name: 'Durotan',
    base: '0123abcd',
    after: ['20261222t0900-0000'],
    version: 'deadbeef',
    maps: ['la-colonia'],
    parts: 2,
    hash: 'a'.repeat(64),
    media: [{ path: 'voces/colonia-01.m4a', hash: 'b'.repeat(64), parts: 1 }],
    date: 1_000,
  };

  it('va y vuelve, y se rechaza si algo no es lo que debe', () => {
    const fields = publicationFields(publication);
    expect(readPublication(fields)).toEqual(publication);
    const bad: Record<string, unknown>[] = [
      { id: '../fuera' },
      { campana: 'Durotan/..' },
      { mapas: '["../../package"]' },
      { tras: '[7]' },
      { mapas: 'no es una lista' },
      { medios: `[["../src/main.ts","${'b'.repeat(64)}",1]]` },
      { medios: '[["voces/a.m4a","corta",1]]' },
      { partes: 65 },
      { huella: 'x' },
      { fecha: 'ayer' },
    ];
    for (const change of bad) expect(readPublication({ ...fields, ...change })).toBeNull();
  });

  it('se entiende tal como la devuelve la API de Firestore', () => {
    expect(
      plainFields({
        id: { stringValue: 'p1' },
        partes: { integerValue: '2' },
        datos: { bytesValue: 'AQID' },
      }),
    ).toEqual({ id: 'p1', partes: 2, datos: new Uint8Array([1, 2, 3]) });
  });

  it('la PR cuenta lo que cambia', () => {
    const body = pullRequestBody(publication, {
      maps: ['la-colonia'],
      removed: [],
      newMedia: ['voces/colonia-01.m4a'],
      changedMedia: [],
    });
    expect(body).toContain('Mapas cambiados o nuevos: `la-colonia`');
    expect(body).toContain('Voces y archivos nuevos: 1');
    expect(PUBLICATION_PATH).toBe('publicaciones/juego');
  });
});

describe('lo que dicen las pruebas', () => {
  const file = (tests: [string, string[], string][], status = 'passed') => ({
    name: 'x.test.ts',
    status,
    assertionResults: tests.map(([title, ancestorTitles, result]) => ({
      status: result,
      ancestorTitles,
      fullName: [...ancestorTitles, title].join(' '),
    })),
  });

  it('los fallos de diseño de una misión se apuntan; los demás paran', () => {
    const colony = ['campaña de Durotan', 'La colonia (M19) [durotan/la-colonia]'];
    expect(
      sortFailures({
        testResults: [
          file([
            ['160 x 160', colony, 'failed'],
            ['se gana', colony, 'failed'],
            ['otra', ['x'], 'passed'],
          ]),
        ],
      }),
    ).toEqual({ review: ['durotan/la-colonia'], blocking: [] });
    expect(
      sortFailures({
        testResults: [file([['la partida empieza', ['campaña durotan'], 'failed']])],
      }),
    ).toEqual({ review: [], blocking: ['campaña durotan la partida empieza'] });
    // Un archivo que ni se ejecuta también para.
    expect(sortFailures({ testResults: [file([], 'failed')] }).blocking).toHaveLength(1);
  });

  it('se apuntan en published.json, sin repetir', () => {
    const root = repository();
    addReview(['ejemplo/b', 'ejemplo/a'], root);
    addReview(['ejemplo/a'], root);
    expect(game(root).published.review).toEqual(['ejemplo/a', 'ejemplo/b']);
  });
});
