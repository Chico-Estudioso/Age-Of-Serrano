import { describe, expect, it } from 'vitest';
import {
  isMediaPath,
  localMediaUrls,
  looksLike,
  MemoryMediaStore,
  mediaFile,
  mediaKey,
  mediaType,
} from './media-store';

const m4a = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const wav = new TextEncoder().encode('RIFF\0\0\0\0WAVEfmt ');

describe('voces y retratos guardados en el navegador', () => {
  it('solo voces .m4a o .wav y retratos .png con nombre estable', () => {
    expect(isMediaPath('voces/intro-01.m4a')).toBe(true);
    expect(isMediaPath('voces/intro-01.wav')).toBe(true);
    expect(isMediaPath('retratos/abuela.png')).toBe(true);
    expect(isMediaPath('voces/Intro.m4a')).toBe(false);
    expect(isMediaPath('voces/intro.mp3')).toBe(false);
    expect(isMediaPath('../voces/intro.m4a')).toBe(false);
    expect(isMediaPath('mapa.json')).toBe(false);
  });

  it('mira que el contenido sea lo que dice la ruta', () => {
    expect(looksLike('voces/a.m4a', m4a)).toBe(true);
    expect(looksLike('retratos/a.png', png)).toBe(true);
    expect(looksLike('voces/a.m4a', png)).toBe(false);
    expect(looksLike('voces/a.m4a', new TextEncoder().encode('<!doctype html>'))).toBe(false);
    expect(looksLike('voces/a.wav', wav)).toBe(true);
    expect(looksLike('voces/a.wav', m4a)).toBe(false);
    expect(mediaType('voces/a.m4a')).toBe('audio/mp4');
    expect(mediaType('voces/a.wav')).toBe('audio/wav');
    expect(mediaType('retratos/a.png')).toBe('image/png');
  });

  it('una voz WAV se guarda con la ruta de la partida (.m4a) y va al paquete como .wav', () => {
    expect(mediaKey('voces/a-01.wav')).toBe('voces/a-01.m4a');
    expect(mediaKey('voces/a-01.m4a')).toBe('voces/a-01.m4a');
    expect(mediaKey('retratos/a.png')).toBe('retratos/a.png');
    expect(mediaFile('voces/a-01.m4a', wav)).toBe('voces/a-01.wav');
    expect(mediaFile('voces/a-01.m4a', m4a)).toBe('voces/a-01.m4a');
    expect(mediaFile('retratos/a.png', png)).toBe('retratos/a.png');
    // Lo que no es lo que dice (la página de "no encontrado"), fuera.
    expect(mediaFile('voces/a-01.m4a', png)).toBeNull();
    expect(mediaFile('retratos/a.png', wav)).toBeNull();
  });

  it('la música: AAC, MP3 o WAV, guardada con la ruta de la partida (.m4a)', () => {
    const id3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0]);
    const frame = new Uint8Array([0xff, 0xfb, 0x90, 0x64]);
    expect(isMediaPath('musica/batalla.m4a')).toBe(true);
    expect(isMediaPath('musica/batalla.mp3')).toBe(true);
    expect(isMediaPath('musica/batalla.wav')).toBe(true);
    expect(isMediaPath('musica/batalla.ogg')).toBe(false);
    expect(looksLike('musica/a.mp3', id3)).toBe(true);
    expect(looksLike('musica/a.mp3', frame)).toBe(true);
    expect(looksLike('musica/a.mp3', m4a)).toBe(false);
    expect(mediaType('musica/a.mp3')).toBe('audio/mpeg');
    expect(mediaKey('musica/a.mp3')).toBe('musica/a.m4a');
    expect(mediaKey('musica/a.wav')).toBe('musica/a.m4a');
    expect(mediaFile('musica/a.m4a', id3)).toBe('musica/a.mp3');
    expect(mediaFile('musica/a.m4a', wav)).toBe('musica/a.wav');
    expect(mediaFile('musica/a.m4a', m4a)).toBe('musica/a.m4a');
    // Una voz no puede ser MP3.
    expect(mediaFile('voces/a.m4a', id3)).toBeNull();
  });

  it('las ilustraciones: JPEG en ilustraciones/', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16]);
    expect(isMediaPath('ilustraciones/llegada-01.jpg')).toBe(true);
    expect(isMediaPath('ilustraciones/llegada.png')).toBe(false);
    expect(isMediaPath('ilustraciones/Llegada.jpg')).toBe(false);
    expect(looksLike('ilustraciones/a.jpg', jpeg)).toBe(true);
    expect(looksLike('ilustraciones/a.jpg', png)).toBe(false);
    expect(mediaType('ilustraciones/a.jpg')).toBe('image/jpeg');
    expect(mediaKey('ilustraciones/a.jpg')).toBe('ilustraciones/a.jpg');
    expect(mediaFile('ilustraciones/a.jpg', jpeg)).toBe('ilustraciones/a.jpg');
  });

  it('da dirección solo a lo guardado; lo demás sale de public/', async () => {
    const store = new MemoryMediaStore();
    await store.put('voces/a-01.m4a', new Blob([m4a], { type: 'audio/mp4' }));
    const urls = await localMediaUrls(store, ['voces/a-01.m4a', 'voces/a-02.m4a']);
    expect([...urls.keys()]).toEqual(['voces/a-01.m4a']);
    expect(urls.get('voces/a-01.m4a')).toMatch(/^blob:/);
    expect((await localMediaUrls(null, ['voces/a-01.m4a'])).size).toBe(0);
  });
});
