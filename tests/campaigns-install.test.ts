import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { campaignsFrom } from '../src/data/campaigns';
import { parseCampaign } from '../src/data/campaign-format';
import { makeZip } from '../src/editor/zip';
import { encodeWav } from '../src/editor/voice-file';
import { looksLike } from '../src/game/media-paths';
import { ffmpegToAac, installCampaign } from '../tools/campaigns/install';
import llegada from '../src/data/campaigns/ejemplo/la-llegada.json';

const m4a = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 7]);
const enc = (v: unknown) => new TextEncoder().encode(JSON.stringify(v));
const campaign = {
  format: 'age-of-serrano/campana',
  version: 1,
  id: 'la-saga',
  name: 'La saga',
  nodes: [{ type: 'mision', map: 'la-llegada' }],
};

function pack(extra: { name: string; data: Uint8Array }[] = []) {
  return makeZip([
    { name: 'campana.json', data: enc(campaign) },
    { name: 'mapas/la-llegada.json', data: enc(llegada) },
    { name: 'voces/saga-01.m4a', data: m4a },
    ...extra,
  ]);
}

describe('instalar una campaña exportada', () => {
  it('deja el guion y los mapas en su carpeta y las voces en public/; el juego la lee', async () => {
    const root = mkdtempSync(join(tmpdir(), 'campana-'));
    const done = await installCampaign(pack([{ name: 'notas.txt', data: enc('x') }]), { root });
    expect(done).toMatchObject({
      id: 'la-saga',
      name: 'La saga',
      missions: 1,
      media: ['voces/saga-01.m4a'],
      kept: [],
      ignored: ['notas.txt'],
    });
    const folder = join(root, 'src/data/campaigns/la-saga');
    expect(existsSync(join(root, 'public/voces/saga-01.m4a'))).toBe(true);
    // Lo que verá el juego (src/data/campaigns/index.ts): por carpetas.
    const files = {
      './la-saga/campana.json': JSON.parse(readFileSync(join(folder, 'campana.json'), 'utf8')),
      './la-saga/la-llegada.json': JSON.parse(
        readFileSync(join(folder, 'la-llegada.json'), 'utf8'),
      ),
    };
    const data = campaignsFrom(files)['la-saga']!;
    expect(parseCampaign(data.campaign, data.maps).maps[0]!.name).toBe('La llegada');
  });

  it('no cambia una que ya está (salvo con --force) ni pisa una voz distinta', async () => {
    const root = mkdtempSync(join(tmpdir(), 'campana-'));
    mkdirSync(join(root, 'public/voces'), { recursive: true });
    writeFileSync(join(root, 'public/voces/saga-01.m4a'), 'otra');
    expect((await installCampaign(pack(), { root })).kept).toEqual(['voces/saga-01.m4a']);
    expect(readFileSync(join(root, 'public/voces/saga-01.m4a'), 'utf8')).toBe('otra');
    await expect(installCampaign(pack(), { root })).rejects.toThrow('ya hay una campaña "la-saga"');
    await expect(installCampaign(pack(), { root, force: true })).resolves.toMatchObject({
      id: 'la-saga',
    });
  });

  it('las voces en WAV (convertidas en el editor) se pasan a AAC en public/', async () => {
    const root = mkdtempSync(join(tmpdir(), 'campana-'));
    const wav = new TextEncoder().encode('RIFF\0\0\0\0WAVEfmt ');
    const converted: string[] = [];
    const done = await installCampaign(pack([{ name: 'voces/saga-02.wav', data: wav }]), {
      root,
      toAac: (data) => {
        converted.push(new TextDecoder().decode(data.subarray(0, 4)));
        return m4a;
      },
    });
    expect(converted).toEqual(['RIFF']);
    expect(done.media).toEqual(['voces/saga-01.m4a', 'voces/saga-02.m4a']);
    expect(new Uint8Array(readFileSync(join(root, 'public/voces/saga-02.m4a')))).toEqual(m4a);
    expect(existsSync(join(root, 'public/voces/saga-02.wav'))).toBe(false);
  });

  it('la música en MP3 o WAV va a public/musica/ en AAC (estéreo); la M4A, tal cual', async () => {
    const root = mkdtempSync(join(tmpdir(), 'campana-'));
    const mp3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);
    const kinds: string[] = [];
    const done = await installCampaign(
      pack([
        { name: 'musica/batalla.mp3', data: mp3 },
        { name: 'musica/calma.m4a', data: m4a },
      ]),
      {
        root,
        toAac: (_data, kind) => {
          kinds.push(kind);
          return m4a;
        },
      },
    );
    expect(kinds).toEqual(['musica']);
    expect(done.media).toEqual(['voces/saga-01.m4a', 'musica/batalla.m4a', 'musica/calma.m4a']);
    expect(new Uint8Array(readFileSync(join(root, 'public/musica/batalla.m4a')))).toEqual(m4a);
    expect(existsSync(join(root, 'public/musica/batalla.mp3'))).toBe(false);
  });

  const ffmpeg = !spawnSync('ffmpeg', ['-version']).error;
  it.skipIf(!ffmpeg)('con ffmpeg, una voz WAV de verdad sale en AAC', () => {
    // Medio segundo de un pitido a 440 Hz, como los que escribe el editor.
    const samples = new Float32Array(11_025).map(
      (_, k) => 0.5 * Math.sin((2 * Math.PI * 440 * k) / 22_050),
    );
    expect(looksLike('voces/a.m4a', ffmpegToAac(encodeWav(samples, 22_050)))).toBe(true);
    expect(looksLike('musica/a.m4a', ffmpegToAac(encodeWav(samples, 22_050), 'musica'))).toBe(true);
  });

  it('dice por qué no instala un paquete que no vale', async () => {
    const root = mkdtempSync(join(tmpdir(), 'campana-'));
    const without = makeZip([{ name: 'campana.json', data: enc(campaign) }]);
    await expect(installCampaign(without, { root })).rejects.toThrow('le faltan mapas: la-llegada');
    const badId = makeZip([{ name: 'campana.json', data: enc({ ...campaign, id: 'Mala Id' }) }]);
    await expect(installCampaign(badId, { root })).rejects.toThrow('no tiene un id válido');
    const map = makeZip([{ name: 'mapa.json', data: enc(llegada) }]);
    await expect(installCampaign(map, { root })).rejects.toThrow('no es un paquete de campaña');
  });
});

describe('campañas del juego por carpetas', () => {
  it('agrupa los JSON de cada carpeta; sin campana.json no hay campaña', () => {
    expect(
      campaignsFrom({
        './b/campana.json': { id: 'b' },
        './b/uno.json': 1,
        './a/campana.json': { id: 'a' },
        './c/suelto.json': 2,
        './suelto.json': 3,
      }),
    ).toEqual({
      a: { campaign: { id: 'a' }, maps: {} },
      b: { campaign: { id: 'b' }, maps: { uno: 1 } },
    });
  });
});
