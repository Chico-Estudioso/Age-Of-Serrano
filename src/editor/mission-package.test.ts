import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import { addCharacter, addDialog, updateCharacter, updateLine } from './dialog-doc';
import { blankMap } from './map-doc';
import { buildPackage, missionMediaPaths, PACKAGE_MAP, readPackage } from './mission-package';
import { makeZip, readZip } from './zip';

const m4a = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 7]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]);
const html = new TextEncoder().encode('<!doctype html><title>Age of Serrano</title>');

function mission() {
  let map = blankMap({ name: 'Misión 1', width: 16, height: 16, terrain: 'h', level: 1 });
  map = addCharacter(addDialog(map), 'Abuela');
  map = updateCharacter(map, 'abuela', { portrait: { image: 'abuela' } });
  map = updateLine(map, 0, 0, { character: 'abuela', text: 'Hola', audio: 'mision-1-01' });
  return addDialog(map);
}

describe('paquete de misión', () => {
  it('lleva el mapa y las voces y retratos que encuentra; dice los que faltan', async () => {
    const doc = {
      ...updateLine(mission(), 1, 0, {
        character: 'narrador',
        text: 'Adiós',
        audio: 'mision-1-02',
      }),
      // Las voces de las cinemáticas también van.
      cinematics: [
        {
          id: 'final',
          name: 'Final',
          actors: [],
          events: [
            {
              type: 'line' as const,
              at: 0,
              duration: 2,
              character: 'narrador',
              text: 'Fin.',
              audio: 'mision-1-fin',
            },
          ],
        },
      ],
    };
    const files: Record<string, Uint8Array> = {
      'retratos/abuela.png': png,
      'voces/mision-1-01.m4a': m4a,
      // Lo que devuelve un servidor cuando no está el archivo: no es una voz.
      'voces/mision-1-02.m4a': html,
      'voces/mision-1-fin.m4a': m4a,
    };
    const { zip, missing } = await buildPackage(doc, async (path) => files[path] ?? null);
    expect(missing).toEqual(['voces/mision-1-02.m4a']);
    const names = (await readZip(zip)).map((e) => e.name);
    expect(names).toEqual([
      PACKAGE_MAP,
      'retratos/abuela.png',
      'voces/mision-1-01.m4a',
      'voces/mision-1-fin.m4a',
    ]);

    const read = await readPackage(zip);
    expect(parseMap(read.map)).toEqual(parseMap(doc));
    expect(read.media).toEqual([
      { name: 'retratos/abuela.png', data: png },
      { name: 'voces/mision-1-01.m4a', data: m4a },
      { name: 'voces/mision-1-fin.m4a', data: m4a },
    ]);
    expect(read.ignored).toEqual([]);
  });

  it('lleva la música del mapa y la de sus triggers (MP3 como .mp3), sin repetir', async () => {
    const mp3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);
    const doc = {
      ...blankMap({ name: 'Con música', width: 16, height: 16, terrain: 'h', level: 1 }),
      music: { kind: 'track' as const, track: 'calma', volume: 0.8 },
      triggers: [
        {
          id: 't',
          name: 'Batalla',
          enabled: true,
          once: true,
          event: { type: 'start' as const },
          conditions: [],
          actions: [
            {
              type: 'music' as const,
              music: { kind: 'track' as const, track: 'batalla', volume: 1 },
              fade: 2,
            },
            {
              type: 'music' as const,
              music: { kind: 'track' as const, track: 'calma', volume: 0.5 },
              fade: 2,
            },
          ],
        },
      ],
    };
    expect(missionMediaPaths(doc)).toEqual(['musica/calma.m4a', 'musica/batalla.m4a']);
    // Y la de sus cinemáticas.
    const track = { type: 'track' as const, at: 0, volume: 0.8, fade: 1, duck: 1 };
    const withCinematic = {
      ...doc,
      cinematics: [
        {
          id: 'final',
          name: 'Final',
          actors: [],
          events: [
            { ...track, track: 'final' },
            { ...track, track: 'calma' },
            { ...track, track: null },
          ],
        },
      ],
    };
    expect(missionMediaPaths(withCinematic)).toEqual([
      'musica/calma.m4a',
      'musica/batalla.m4a',
      'musica/final.m4a',
    ]);
    // Y sus ilustraciones, sin repetir.
    const image = {
      type: 'image' as const,
      at: 0,
      duration: 2,
      effect: 'quieta' as const,
      fade: 1,
    };
    const withImages = {
      ...doc,
      cinematics: [
        {
          id: 'libro',
          name: 'Libro',
          actors: [],
          events: [
            { ...image, image: 'uno' },
            { ...image, image: 'dos' },
            { ...image, image: 'uno' },
          ],
        },
      ],
    };
    expect(missionMediaPaths(withImages)).toEqual([
      'musica/calma.m4a',
      'musica/batalla.m4a',
      'ilustraciones/uno.jpg',
      'ilustraciones/dos.jpg',
    ]);
    const files: Record<string, Uint8Array> = {
      'musica/calma.m4a': m4a,
      'musica/batalla.m4a': mp3,
    };
    const { zip, missing } = await buildPackage(doc, async (path) => files[path] ?? null);
    expect(missing).toEqual([]);
    expect((await readZip(zip)).map((e) => e.name)).toEqual([
      PACKAGE_MAP,
      'musica/calma.m4a',
      'musica/batalla.mp3',
    ]);
    expect((await readPackage(zip)).media.map((m) => m.name)).toEqual([
      'musica/calma.m4a',
      'musica/batalla.mp3',
    ]);
  });

  it('una voz convertida a WAV en el editor va como .wav y se lee igual', async () => {
    const wav = new TextEncoder().encode('RIFF\0\0\0\0WAVEfmt ');
    const { zip, missing } = await buildPackage(mission(), async (path) =>
      path === 'voces/mision-1-01.m4a' ? wav : null,
    );
    expect(missing).toEqual(['retratos/abuela.png']);
    expect((await readZip(zip)).map((e) => e.name)).toEqual([PACKAGE_MAP, 'voces/mision-1-01.wav']);
    expect((await readPackage(zip)).media).toEqual([{ name: 'voces/mision-1-01.wav', data: wav }]);
  });

  it('vale un paquete rehecho con su carpeta dentro, y deja fuera lo que no es suyo', async () => {
    const json = new TextEncoder().encode(JSON.stringify(mission()));
    const zip = makeZip([
      { name: 'mi-mision/mapa.json', data: json },
      { name: 'mi-mision/voces/mision-1-01.m4a', data: m4a },
      { name: 'mi-mision/voces/Mal Nombre.m4a', data: m4a },
      { name: 'mi-mision/voces/falsa.m4a', data: png },
      { name: '__MACOSX/mi-mision/._mapa.json', data: json },
    ]);
    const read = await readPackage(zip);
    expect(read.media.map((e) => e.name)).toEqual(['voces/mision-1-01.m4a']);
    expect(read.ignored).toEqual([
      'mi-mision/voces/Mal Nombre.m4a',
      'mi-mision/voces/falsa.m4a',
      '__MACOSX/mi-mision/._mapa.json',
    ]);
  });

  it('sin mapa.json, o si no es JSON, no es un paquete', async () => {
    await expect(readPackage(makeZip([{ name: 'voces/a.m4a', data: m4a }]))).rejects.toThrow(
      'el paquete no tiene mapa.json',
    );
    await expect(readPackage(makeZip([{ name: PACKAGE_MAP, data: html }]))).rejects.toThrow(
      'mapa.json no es JSON',
    );
  });
});
