import { describe, expect, it } from 'vitest';
import { MemoryMediaStore } from '../game/media-store';
import {
  encodeWavChannels,
  libraryTracks,
  musicFormat,
  musicFromValue,
  musicOptions,
  musicValue,
  saveTrack,
  trackIdFrom,
  trackOfPath,
} from './music-library';

const m4a = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 7]);
const mp3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);
const frameMp3 = new Uint8Array([0xff, 0xfb, 0x90, 0x64, 0, 0]);
const wav = new Uint8Array([...'RIFF\0\0\0\0WAVEfmt '].map((c) => c.charCodeAt(0)));

describe('biblioteca de música', () => {
  it('el nombre de una pista sale del archivo: minúsculas, sin tildes ni signos', () => {
    expect(trackIdFrom('Batalla Final (versión 2).MP3')).toBe('batalla-final-version-2');
    expect(trackIdFrom('Canción del Ñandú.m4a')).toBe('cancion-del-nandu');
    expect(trackIdFrom('¡¡¡.wav')).toBe('');
    expect(trackIdFrom(`${'a'.repeat(70)}.mp3`)).toHaveLength(60);
    expect(trackOfPath('musica/calma.m4a')).toBe('calma');
    expect(trackOfPath('voces/calma.m4a')).toBeNull();
    expect(trackOfPath('musica/Calma.m4a')).toBeNull();
  });

  it('reconoce AAC, MP3 (con ID3 o sin él) y WAV; lo demás, no', () => {
    expect(musicFormat(m4a)).toBe('M4A');
    expect(musicFormat(mp3)).toBe('MP3');
    expect(musicFormat(frameMp3)).toBe('MP3');
    expect(musicFormat(wav)).toBe('WAV');
    expect(musicFormat(new TextEncoder().encode('OggS'))).toBeNull();
  });

  it('guarda tal cual AAC, MP3 y WAV, y lista solo las pistas', async () => {
    const store = new MemoryMediaStore();
    await store.put('voces/hola.m4a', new Blob([m4a]));
    expect(await saveTrack(store, 'calma', new Blob([mp3]))).toBe(false);
    expect(await saveTrack(store, 'batalla', new Blob([wav]))).toBe(false);
    const saved = await store.get('musica/calma.m4a');
    expect(saved?.type).toBe('audio/mpeg');
    expect(new Uint8Array(await saved!.arrayBuffer())).toEqual(mp3);
    expect(await libraryTracks(store)).toEqual(['batalla', 'calma']);
    expect(await libraryTracks(null)).toEqual([]);
  });

  it('en las listas: la del juego, ninguna y las pistas (también la elegida aunque falte)', () => {
    const soundtrack = { tracks: [{ id: 'tema', name: 'Tema principal' }], menu: null };
    const track = { kind: 'track' as const, track: 'perdida', volume: 0.3 };
    expect(musicOptions(track, ['calma'], soundtrack)).toEqual([
      ['juego', 'La del juego'],
      ['nada', 'Sin música'],
      ['pista:tema', 'Tema principal'],
      ['pista:calma', 'calma'],
      ['pista:perdida', 'perdida'],
    ]);
    expect(musicValue({ kind: 'synth' })).toBe('juego');
    expect(musicValue({ kind: 'silence' })).toBe('nada');
    expect(musicValue(track)).toBe('pista:perdida');
    // Al cambiar de pista se queda el volumen; si no era una pista, el de siempre.
    expect(musicFromValue('pista:calma', track)).toEqual({
      kind: 'track',
      track: 'calma',
      volume: 0.3,
    });
    expect(musicFromValue('pista:calma', { kind: 'synth' })).toEqual({
      kind: 'track',
      track: 'calma',
      volume: 0.8,
    });
    expect(musicFromValue('nada', track)).toEqual({ kind: 'silence' });
    expect(musicFromValue('juego', track)).toEqual({ kind: 'synth' });
  });

  it('un WAV estéreo de 16 bits con los canales intercalados', () => {
    const left = new Float32Array([0, 1, -1]);
    const right = new Float32Array([0.5, -0.5, 2]);
    const bytes = encodeWavChannels([left, right], 44_100);
    expect(musicFormat(bytes)).toBe('WAV');
    const view = new DataView(bytes.buffer);
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(24, true)).toBe(44_100);
    expect(view.getUint32(40, true)).toBe(3 * 2 * 2);
    const samples = Array.from({ length: 6 }, (_, k) => view.getInt16(44 + k * 2, true));
    // Lo que se pasa de 1 se queda en el máximo.
    expect(samples).toEqual([0, 16384, 32767, -16383, -32767, 32767]);
  });
});
