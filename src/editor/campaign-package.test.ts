import { describe, expect, it } from 'vitest';
import { parseCampaign } from '../data/campaign-format';
import { addDraft, buildCampaign } from './campaign-doc';
import { buildCampaignPackage, CAMPAIGN_FILE, readCampaignPackage } from './campaign-package';
import { addCharacter, addDialog, updateCharacter, updateLine } from './dialog-doc';
import { blankMap } from './map-doc';
import { missionMediaPaths } from './mission-package';
import { makeZip, readZip } from './zip';

const m4a = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 7]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]);

function mission(name: string, voice: string) {
  let map = blankMap({ name, width: 16, height: 16, terrain: 'h', level: 1 });
  map = addCharacter(addDialog(map), 'Abuela');
  map = updateCharacter(map, 'abuela', { portrait: { image: 'abuela' } });
  return updateLine(map, 0, 0, { character: 'abuela', text: 'Hola', audio: voice });
}

describe('paquete de campaña', () => {
  it('lleva el guion, los mapas y sus voces y retratos (una vez cada uno), y se lee igual', async () => {
    const one = mission('Uno', 'uno-01');
    const two = mission('Dos', 'dos-01');
    const built = buildCampaign(addDraft([], 'Mi campaña').draft, [
      { name: one.name, map: one },
      { name: two.name, map: two },
    ]);
    const files: Record<string, Uint8Array> = {
      'retratos/abuela.png': png,
      'voces/uno-01.m4a': m4a,
    };
    const { zip, missing } = await buildCampaignPackage(
      built.campaign,
      { uno: one, dos: two },
      async (path) => files[path] ?? null,
      missionMediaPaths,
    );
    expect(missing).toEqual(['voces/dos-01.m4a']);
    expect((await readZip(zip)).map((e) => e.name)).toEqual([
      CAMPAIGN_FILE,
      'mapas/uno.json',
      'mapas/dos.json',
      'retratos/abuela.png',
      'voces/uno-01.m4a',
    ]);

    const back = await readCampaignPackage(zip);
    expect(back.campaign).toEqual(built.campaign);
    expect(Object.keys(back.maps)).toEqual(['uno', 'dos']);
    expect(back.media.map((e) => e.name)).toEqual(['retratos/abuela.png', 'voces/uno-01.m4a']);
    expect(back.ignored).toEqual([]);
    expect(parseCampaign(back.campaign, back.maps).maps).toHaveLength(2);
  });

  it('vale rehecho con la carpeta dentro; deja fuera lo que no es suyo y dice si no es de campaña', async () => {
    const one = mission('Uno', 'uno-01');
    const enc = (v: unknown) => new TextEncoder().encode(JSON.stringify(v));
    const zip = makeZip([
      { name: 'mi-campana/campana.json', data: enc({ id: 'x' }) },
      { name: 'mi-campana/mapas/uno.json', data: enc(one) },
      { name: 'mi-campana/notas.txt', data: enc('hola') },
      { name: 'mi-campana/voces/uno-01.m4a', data: png },
    ]);
    const back = await readCampaignPackage(zip);
    expect(Object.keys(back.maps)).toEqual(['uno']);
    expect(back.ignored).toEqual(['mi-campana/notas.txt', 'mi-campana/voces/uno-01.m4a']);
    await expect(
      readCampaignPackage(makeZip([{ name: 'mapa.json', data: enc(one) }])),
    ).rejects.toThrow('no es un paquete de campaña');
    await expect(
      readCampaignPackage(makeZip([{ name: CAMPAIGN_FILE, data: new Uint8Array([1, 2]) }])),
    ).rejects.toThrow('campana.json no es JSON');
  });
});
