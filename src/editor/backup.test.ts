import { describe, expect, it } from 'vitest';
import { BACKUP_FILE, backupSummary, buildBackup, mergeDrafts, readBackup } from './backup';
import type { CampaignDraft } from './campaign-doc';
import { blankMap } from './map-doc';
import { makeZip, readZip } from './zip';

const m4a = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 7]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]);
// Un WAV mínimo: la cabecera RIFF/WAVE basta para reconocerlo.
const wav = new Uint8Array([...'RIFF\0\0\0\0WAVE'].map((c) => c.charCodeAt(0)));
// Un MP3 con su etiqueta ID3 al principio.
const mp3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);

const draft: CampaignDraft = {
  id: 'la-saga',
  name: 'La saga',
  description: 'Prólogo',
  author: 'Mauro',
  missions: ['mapa-1'],
  village: [],
  scenes: [],
};

describe('copia de seguridad del panel', () => {
  it('lleva los mapas, las campañas, las voces, los retratos y la música, y se lee igual', async () => {
    const map = blankMap({ name: 'Aldea', width: 16, height: 16, terrain: 'h', level: 1 });
    const { zip, skipped } = buildBackup(
      {
        maps: [{ id: 'mapa-1', savedAt: 123, map }],
        drafts: [draft],
        media: [
          { path: 'voces/aldea-01.m4a', data: m4a, said: '¡A las armas!' },
          // Una voz convertida en el editor: se guarda como .m4a pero es un WAV.
          { path: 'voces/aldea-02.m4a', data: wav },
          { path: 'retratos/abuela.png', data: png },
          // La música, también (en MP3 sale como .mp3).
          { path: 'musica/calma.m4a', data: mp3 },
          // Un archivo roto no entra.
          { path: 'voces/rota.m4a', data: new Uint8Array([1, 2, 3]) },
        ],
      },
      1000,
    );
    expect(skipped).toEqual(['voces/rota.m4a']);
    const names = (await readZip(zip)).map((e) => e.name);
    expect(names).toEqual([
      BACKUP_FILE,
      'mapas/mapa-1.json',
      'voces/aldea-01.m4a',
      'voces/aldea-02.wav',
      'retratos/abuela.png',
      'musica/calma.mp3',
    ]);

    const back = await readBackup(zip);
    expect(back.createdAt).toBe(1000);
    expect(back.maps).toEqual([{ id: 'mapa-1', savedAt: 123, map }]);
    expect(back.drafts).toEqual([draft]);
    // Y lo que dice cada voz, si se sabe.
    expect(back.media.map((m) => m.said)).toEqual(['¡A las armas!', null, null, null]);
    expect(back.media.map((m) => m.path)).toEqual([
      'voces/aldea-01.m4a',
      'voces/aldea-02.m4a',
      'retratos/abuela.png',
      'musica/calma.m4a',
    ]);
    expect(back.ignored).toEqual([]);
    expect(backupSummary(back)).toBe('1 mapa, 1 campaña y 4 archivos');
  });

  it('vale aunque el ZIP se rehaga con una carpeta, y deja fuera lo que no es suyo', async () => {
    const manifest = new TextEncoder().encode(
      JSON.stringify({ format: 'copia-age-of-serrano', version: 1, createdAt: 5, maps: [] }),
    );
    const zip = makeZip([
      { name: `copia/${BACKUP_FILE}`, data: manifest },
      { name: 'copia/mapas/otro.json', data: new TextEncoder().encode('{"name":"Otro"}') },
      { name: 'copia/notas.txt', data: new TextEncoder().encode('hola') },
    ]);
    const back = await readBackup(zip);
    expect(back.maps).toEqual([{ id: 'otro', savedAt: 5, map: { name: 'Otro' } }]);
    expect(back.ignored).toEqual(['copia/notas.txt']);
    expect(back.drafts).toEqual([]);
  });

  it('dice por qué no es una copia', async () => {
    await expect(readBackup(makeZip([{ name: 'mapa.json', data: m4a }]))).rejects.toThrow(
      /no es una copia de seguridad/,
    );
    const other = makeZip([
      { name: BACKUP_FILE, data: new TextEncoder().encode('{"format":"x"}') },
    ]);
    await expect(readBackup(other)).rejects.toThrow(/no es una copia de seguridad del panel/);
  });

  it('las campañas de la copia sustituyen a las del mismo id', () => {
    const other: CampaignDraft = { ...draft, id: 'otra', name: 'Otra' };
    const merged = mergeDrafts([draft, other], [{ ...draft, name: 'La saga (copia)' }]);
    expect(merged.map((d) => d.name)).toEqual(['Otra', 'La saga (copia)']);
  });
});
