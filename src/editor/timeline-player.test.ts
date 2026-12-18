import { describe, expect, it } from 'vitest';
import { AUDIO } from '../data/audio';
import { FakeAudioContext } from '../audio/fake-context';
import { DUCK_DOWN, DUCK_HOLD, DUCK_UP, VOICE_DUCK } from '../audio/synth';
import { DEFAULT_VOLUMES } from '../audio/volume';
import type { Cinematic } from '../sim/cinematics';
import { AudioLibrary, TimelinePlayer } from './timeline-player';

const SOUND = Object.keys(AUDIO.sounds)[0]!;

const CINE: Pick<Cinematic, 'events'> = {
  events: [
    { type: 'line', at: 1, duration: 3, character: 'narrador', text: 'Uno.', audio: 'uno' },
    { type: 'line', at: 5, duration: 2, character: 'narrador', text: 'Falta.', audio: 'falta' },
    { type: 'sound', at: 2, sound: SOUND },
    { type: 'track', at: 0, track: 'tension', volume: 1, fade: 0, duck: 1 },
  ],
};

/** Audio abierto de mentira: solo importa lo que dura. */
const buffer = (duration: number) => ({ duration }) as AudioBuffer;

interface Played {
  buffer: unknown;
  started: number;
  stopped: number;
  offset: number;
  loop: boolean;
}

/** Lo que suena de las voces y las pistas (no los efectos, que también usan búferes). */
const played = (ctx: FakeAudioContext) =>
  (ctx.sources as unknown as Played[]).filter(
    (s) => typeof s.buffer === 'object' && s.buffer !== null && 'duration' in s.buffer,
  );

function setup(files: Record<string, number> = { 'voces/uno.m4a': 4, 'musica/tension.m4a': 10 }) {
  const contexts: FakeAudioContext[] = [];
  const player = new TimelinePlayer(() => {
    const ctx = new FakeAudioContext();
    contexts.push(ctx);
    return ctx as unknown as AudioContext;
  });
  const asked: string[] = [];
  const library = {
    load: (path: string) => {
      asked.push(path);
      return Promise.resolve(path in files ? buffer(files[path]!) : null);
    },
  };
  return { player, contexts, library, asked };
}

describe('reproducir en la línea de tiempo', () => {
  it('desde el principio: la voz a su segundo y cortada al acabar su línea, la música en bucle', async () => {
    const { player, contexts, library, asked } = setup();
    expect(await player.play(CINE, 0, library, DEFAULT_VOLUMES)).toBe(true);
    expect(asked.sort()).toEqual(['musica/tension.m4a', 'voces/falta.m4a', 'voces/uno.m4a']);
    const ctx = contexts[0]!;
    const sources = played(ctx);
    // La voz que falta no suena: se queda en subtítulo.
    const [voice, music] = sources;
    expect(voice).toMatchObject({ started: 1.05, offset: 0, stopped: 4.05, loop: false });
    expect(music).toMatchObject({ started: 0.05, offset: 0, loop: true });
    expect(music!.stopped).toBeCloseTo(0.05 + 8);
    expect(player.time).toBeCloseTo(0);
    ctx.currentTime = 2.05;
    expect(player.time).toBeCloseTo(2);
  });

  it('como en la partida, la música baja mientras suena la voz (no la que falta)', async () => {
    const { player, contexts, library } = setup();
    await player.play(CINE, 0, library, DEFAULT_VOLUMES);
    // El volumen que baja con las voces: el que va de la música al general.
    const duck = contexts[0]!.gains[3]!.gain;
    const release = 4.05 + DUCK_HOLD;
    expect(duck.events).toEqual([
      ['set', 1, 1.05],
      ['linear', VOICE_DUCK, 1.05 + DUCK_DOWN],
      ['set', VOICE_DUCK, release],
      ['linear', 1, release + DUCK_UP],
    ]);
  });

  it('desde la mitad: la voz desde donde va y la música por donde iría', async () => {
    const { player, contexts, library } = setup();
    await player.play(CINE, 2.5, library, DEFAULT_VOLUMES);
    const sources = played(contexts[0]!);
    expect(sources[0]).toMatchObject({ started: 0.05, offset: 1.5, stopped: 1.55 });
    expect(sources[1]).toMatchObject({ started: 0.05, offset: 2.5 });
    // Dando la vuelta a la pista (dura 10 s).
    await player.play(CINE, 12.5, library, DEFAULT_VOLUMES);
    expect(played(contexts[1]!)).toHaveLength(0);
  });

  it('parar cierra su audio; y si se para mientras abre, ya no empieza', async () => {
    const { player, contexts, library } = setup();
    await player.play(CINE, 0, library, DEFAULT_VOLUMES);
    player.stop();
    expect(contexts[0]!.closed).toBe(true);
    expect(player.time).toBeNull();
    const playing = player.play(CINE, 0, library, DEFAULT_VOLUMES);
    expect(player.waiting).toBe(true);
    player.stop();
    expect(await playing).toBe(false);
    expect(contexts[1]!.closed).toBe(true);
    expect(contexts[1]!.sources).toHaveLength(0);
  });

  it('los efectos suenan a su segundo', async () => {
    const { player, contexts, library } = setup();
    await player.play(CINE, 0, library, DEFAULT_VOLUMES);
    const ctx = contexts[0]!;
    const effects = ctx.sources.filter((s) => !played(ctx).includes(s as unknown as Played));
    expect(effects.length).toBeGreaterThan(0);
    expect(effects.every((s) => s.started !== null && s.started >= 2.05)).toBe(true);
  });
});

describe('voces y pistas abiertas', () => {
  it('la del navegador antes que la del juego, una sola vez, y otra vez si se ha cambiado', async () => {
    let decoded = 0;
    const decoder = {
      decodeAudioData: (data: ArrayBuffer) => {
        decoded++;
        return Promise.resolve(buffer(data.byteLength));
      },
    } as unknown as BaseAudioContext;
    const downloads: string[] = [];
    const store = {
      get: (path: string) =>
        Promise.resolve(path === 'voces/subida.m4a' ? new Blob([new Uint8Array(3)]) : undefined),
    };
    const library = new AudioLibrary(
      () => Promise.resolve(store as never),
      () => decoder,
      (path) => {
        downloads.push(path);
        return Promise.resolve(path === 'voces/juego.m4a' ? new ArrayBuffer(7) : null);
      },
    );
    expect((await library.load('voces/subida.m4a'))!.duration).toBe(3);
    expect((await library.load('voces/juego.m4a'))!.duration).toBe(7);
    expect(await library.load('voces/no.m4a')).toBeNull();
    expect(library.peek('voces/juego.m4a')!.duration).toBe(7);
    expect(library.peek('voces/otra.m4a')).toBeUndefined();
    await library.load('voces/juego.m4a');
    expect(decoded).toBe(2);
    library.forget('voces/juego.m4a');
    expect(library.peek('voces/juego.m4a')).toBeUndefined();
    await library.load('voces/juego.m4a');
    expect(decoded).toBe(3);
    expect(downloads).toEqual(['voces/juego.m4a', 'voces/no.m4a', 'voces/juego.m4a']);
  });

  it('si no se entiende, null', async () => {
    const library = new AudioLibrary(
      () => Promise.resolve(null),
      () =>
        ({
          decodeAudioData: () => Promise.reject(new Error('no es audio')),
        }) as unknown as BaseAudioContext,
      () => Promise.resolve(new ArrayBuffer(4)),
    );
    expect(await library.load('musica/rara.m4a')).toBeNull();
  });
});
