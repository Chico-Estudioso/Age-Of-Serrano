import { describe, expect, it } from 'vitest';
import cuartel from '../data/campaigns/ejemplo/el-cuartel.json';
import llegada from '../data/campaigns/ejemplo/la-llegada.json';
import { MemoryFirestore } from '../cloud/firestore';
import type { CampaignDraft } from '../editor/campaign-doc';
import { readZip } from '../editor/zip';
import {
  campaignPackage,
  campaignProblem,
  campaignSummary,
  firestoreCampaignStore,
  MAX_CAMPAIGN_PARTS,
  openCampaignPackage,
  packageProblem,
  type PublishedCampaign,
  publishedFields,
  publishedFromDoc,
  sortPublished,
} from './campaigns';
import { PART_BYTES } from './voices';

const draft: CampaignDraft = {
  id: 'borrador-1',
  name: 'Prueba del equipo',
  description: 'Para que la jueguen',
  author: 'Autor',
  missions: ['m1', 'm2'],
  village: [],
  scenes: [],
};

const maps = [
  { name: 'La llegada', map: llegada },
  { name: 'El cuartel', map: cuartel },
];

const published = (overrides: Partial<PublishedCampaign> = {}): PublishedCampaign => ({
  id: 'prueba-del-equipo',
  nombre: 'Prueba del equipo',
  descripcion: '',
  misiones: ['La llegada', 'El cuartel'],
  partes: 0,
  tamano: 0,
  publicada: 5,
  ...overrides,
});

describe('la campaña en desarrollo', () => {
  it('lo que falta para publicar y cuánto ocupa', () => {
    expect(campaignProblem(undefined)).toMatch(/Elige/);
    expect(campaignProblem({ ...draft, missions: [] })).toMatch(/no tiene misiones/);
    expect(campaignProblem(draft)).toBeNull();
    expect(packageProblem(new Uint8Array(10))).toBeNull();
    expect(packageProblem(new Uint8Array(PART_BYTES * MAX_CAMPAIGN_PARTS + 1))).toMatch(
      /demasiado grande/,
    );
    expect(campaignSummary(published({ tamano: 1_250_000 }))).toBe('2 misiones · 1,3 MB');
    expect(campaignSummary(published({ misiones: ['Una'], tamano: 45_300 }))).toBe(
      '1 misión · 45 KB',
    );
  });

  it('el paquete: la campaña del editor con sus mapas y lo que encuentra; se abre igual', async () => {
    const found: string[] = [];
    const { info, zip, missing } = await campaignPackage(
      draft,
      maps,
      async (path) => {
        found.push(path);
        return null;
      },
      9,
    );
    expect(info).toMatchObject({
      id: 'prueba-del-equipo',
      nombre: 'Prueba del equipo',
      descripcion: 'Para que la jueguen',
      misiones: ['La llegada', 'El cuartel'],
      partes: 1,
      tamano: zip.length,
      publicada: 9,
    });
    expect(missing).toEqual(found);
    expect((await readZip(zip)).map((e) => e.name)).toContain('campana.json');
    const opened = await openCampaignPackage(zip);
    expect(opened.id).toBe('prueba-del-equipo');
    expect(Object.keys(opened.test.maps)).toHaveLength(2);
    expect(opened.media).toEqual([]);
  });

  it('una misión que no vale no se publica', async () => {
    await expect(
      campaignPackage(
        draft,
        [{ name: 'Rota', map: { nombre: 'no es un mapa' } }],
        async () => null,
        1,
      ),
    ).rejects.toThrow();
  });

  it('el documento y las publicadas, la más reciente primero', () => {
    const one = published({ misiones: ['Uno', 'Dos'], partes: 2, tamano: 7 });
    expect(publishedFromDoc({ id: one.id, fields: publishedFields(one) })).toEqual(one);
    expect(publishedFromDoc({ id: 'x', fields: {} })).toBeNull();
    expect(
      sortPublished([
        published({ id: 'a', publicada: 1 }),
        published({ id: 'b', publicada: 2 }),
      ]).map((c) => c.id),
    ).toEqual(['b', 'a']);
  });
});

describe('la campaña en Firestore', () => {
  it('publicar, descargar, publicar más pequeña (los trozos que sobran se van) y quitar', async () => {
    const db = new MemoryFirestore();
    const store = firestoreCampaignStore(db, 4);
    const big = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await store.publish(published({ partes: 3, tamano: big.length }), big);
    let [mine] = await store.all();
    expect(mine).toMatchObject({ partes: 3, tamano: big.length });
    expect(await store.download(mine!)).toEqual(big);

    const small = new Uint8Array([1, 2, 3]);
    await store.publish(published({ partes: 1, tamano: 3, publicada: 6 }), small);
    [mine] = await store.all();
    expect(mine).toMatchObject({ partes: 1, publicada: 6 });
    expect(db.docs.has('campanas/prueba-del-equipo/partes/1')).toBe(false);
    expect(await store.download(mine!)).toEqual(small);

    await store.remove(mine!);
    expect(db.docs.size).toBe(0);
  });

  it('mientras se publica (0 trozos), lo dice', async () => {
    await expect(
      firestoreCampaignStore(new MemoryFirestore()).download(published()),
    ).rejects.toThrow('aún se está publicando');
  });
});
