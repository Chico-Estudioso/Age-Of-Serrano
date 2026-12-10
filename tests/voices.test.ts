import { describe, expect, it } from 'vitest';
import { ffmpegArgs, mapVoices, voiceName } from '../tools/voices/compress';

describe('herramienta de voces', () => {
  it('el nombre de la voz sale del archivo grabado, si vale', () => {
    expect(voiceName('mision-1-intro-01.webm')).toBe('mision-1-intro-01');
    expect(voiceName('colina-02.WAV')).toBe('colina-02');
    expect(voiceName('Mal Nombre.wav')).toBeNull();
    expect(voiceName('notas.txt')).toBeNull();
  });

  it('la deja en AAC mono, sin silencios en los extremos y con el volumen igualado', () => {
    const args = ffmpegArgs('in.webm', 'out.m4a');
    expect(args.slice(args.indexOf('-i'), args.indexOf('-i') + 2)).toEqual(['-i', 'in.webm']);
    expect(args.at(-1)).toBe('out.m4a');
    expect(args.join(' ')).toContain('-c:a aac -b:a 64k');
    expect(args.join(' ')).toContain('-ac 1');
    expect(args[args.indexOf('-af') + 1]).toMatch(/silenceremove.*areverse.*loudnorm/);
  });

  it('las del navegador (editor y estudio) se pasan a AAC sin tocar su recorte ni su volumen', () => {
    const args = ffmpegArgs('in.wav', 'out.m4a', { keepLevel: true });
    expect(args).not.toContain('-af');
    expect(args.join(' ')).toContain('-ac 1 -ar 44100 -c:a aac -b:a 64k');
  });

  it('lee los audios de las líneas de un mapa', () => {
    const map = {
      dialogs: [{ lines: [{ audio: 'a-01' }, { audio: null }] }, { lines: [{ audio: 'b-01' }] }],
    };
    expect(mapVoices(map)).toEqual(['a-01', 'b-01']);
    expect(mapVoices({})).toEqual([]);
    // Y las de las cinemáticas.
    const cinematics = [
      {
        events: [
          { type: 'camera', at: 0 },
          { type: 'line', audio: 'c-01' },
          { type: 'line', audio: null },
        ],
      },
    ];
    expect(mapVoices({ ...map, cinematics })).toEqual(['a-01', 'b-01', 'c-01']);
  });
});
