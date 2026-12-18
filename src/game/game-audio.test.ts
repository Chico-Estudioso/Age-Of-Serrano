import { describe, expect, it } from 'vitest';
import { FakeAudioContext } from '../audio/fake-context';
import { DEFAULT_VOLUMES } from '../audio/volume';
import { AUDIO, type AudioData } from '../data/audio';
import { CATALOG, rulesFrom } from '../data/catalog';
import { flatMap } from '../sim/terrain';
import { createWorld, spawnUnit, type World } from '../sim/world';
import type { MoveMarker } from './controller';
import { type AudioView, GameAudio, spatialMix } from './game-audio';

const RULES = rulesFrom(CATALOG);

function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(40, 40),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      fog: false,
    },
    RULES,
  );
}

/** Una pantalla de 1000 x 500 en la que cada casilla es un píxel y todo se ve. */
const VIEW: AudioView = {
  width: 1000,
  height: 500,
  toScreen: (x, y) => ({ x, y }),
  visible: () => true,
};

/** Los mismos sonidos con una música que siempre calla, para contar solo los efectos. */
const SILENT: AudioData = {
  ...AUDIO,
  music: { ...AUDIO.music, tracks: AUDIO.music.tracks.map((track) => ({ ...track, rest: 1 })) },
};

/** El audio de una partida con un contexto de mentira. */
function newAudio(data: AudioData = SILENT): { ctx: FakeAudioContext; audio: GameAudio } {
  const ctx = new FakeAudioContext();
  return { ctx, audio: new GameAudio(ctx.asContext(), data, 1, DEFAULT_VOLUMES) };
}

describe('mezcla según la pantalla', () => {
  it('dentro se oye a tope; fuera baja hasta nada a un cuarto de pantalla', () => {
    expect(spatialMix(500, 250, 1000, 500)).toEqual({ gain: 1, pan: 0 });
    expect(spatialMix(1125, 250, 1000, 500)?.gain).toBeCloseTo(0.5);
    expect(spatialMix(1250, 250, 1000, 500)).toBeNull();
    expect(spatialMix(500, -200, 1000, 500)).toBeNull();
  });

  it('lo de la izquierda suena por la izquierda, sin llegar a un solo lado', () => {
    expect(spatialMix(0, 250, 1000, 500)?.pan).toBeCloseTo(-0.6);
    expect(spatialMix(1000, 250, 1000, 500)?.pan).toBeCloseTo(0.6);
  });
});

describe('sonido de la partida', () => {
  it('cada efecto espera su tiempo antes de volver a sonar', () => {
    const { ctx, audio } = newAudio();
    const start = audio.played;
    expect(audio.cue('espada')).toBe(true);
    expect(audio.cue('espada')).toBe(false);
    expect(audio.cue('flecha')).toBe(true);
    ctx.advance(AUDIO.sounds.espada!.cooldown);
    expect(audio.cue('espada')).toBe(true);
    expect(audio.cue('no-existe')).toBe(false);
    expect(audio.played - start).toBe(3);
  });

  it('lo que pasa fuera de la pantalla o en la niebla no se oye', () => {
    const { ctx, audio } = newAudio();
    const world = newWorld();
    const unit = spawnUnit(world, RULES, { owner: 2, kind: 'soldado', x: 5, y: 5 });
    const hidden: AudioView = { ...VIEW, visible: () => false };
    audio.update(world, RULES, VIEW, [], []);
    world.units = [];
    const before = audio.played;
    audio.update(world, RULES, hidden, [], []);
    expect(audio.played).toBe(before);

    world.units = [unit];
    audio.update(world, RULES, VIEW, [], []);
    ctx.advance(1);
    unit.x = 5000;
    audio.update(world, RULES, VIEW, [], []);
    world.units = [];
    const after = audio.played;
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.played).toBe(after);
  });

  it('el aviso de que te atacan solo suena si no se ve', () => {
    const { ctx, audio } = newAudio();
    const world = newWorld();
    const unit = spawnUnit(world, RULES, { owner: 1, kind: 'soldado', x: 5, y: 5 });
    audio.update(world, RULES, VIEW, [], []);
    unit.damage = 5;
    let before = audio.played;
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.played).toBe(before);
    ctx.advance(1);
    unit.x = 3000;
    unit.damage = 10;
    before = audio.played;
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.played).toBe(before + 1);
  });

  it('elegir suena al añadir algo, no al quitar; cada orden suena una vez', () => {
    const { ctx, audio } = newAudio();
    const world = newWorld();
    audio.update(world, RULES, VIEW, [], []);
    let before = audio.played;
    audio.update(world, RULES, VIEW, [1, 2], []);
    expect(audio.played).toBe(before + 1);
    ctx.advance(1);
    before = audio.played;
    audio.update(world, RULES, VIEW, [1], []);
    expect(audio.played).toBe(before);

    const markers: MoveMarker[] = [{ x: 1, y: 1, age: 0 }];
    before = audio.played;
    audio.update(world, RULES, VIEW, [1], markers);
    ctx.advance(1);
    audio.update(world, RULES, VIEW, [1], markers);
    expect(audio.played).toBe(before + 1);
  });

  it('la música suena sola; al acabar la partida calla y suena el final', () => {
    const { ctx, audio } = newAudio(AUDIO);
    const world = newWorld();
    ctx.advance(1);
    let before = audio.played;
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.played).toBeGreaterThan(before);

    audio.end('victoria');
    ctx.advance(5);
    before = audio.played;
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.played).toBe(before);

    audio.resumeMusic();
    ctx.advance(1);
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.played).toBeGreaterThan(before);
  });

  it('mientras habla un diálogo o una cinemática, la música baja; vuelve cuando ya no habla nadie', () => {
    const { ctx, audio } = newAudio();
    // El volumen que baja con las voces: el que va de la música al general.
    const duck = ctx.gains[3]!.gain;
    const lowered = () => duck.events.filter(([kind, value]) => kind === 'linear' && value < 1);
    const raised = () => duck.events.filter(([kind, value]) => kind === 'linear' && value === 1);
    expect(audio.musicDucked).toBe(false);

    audio.voice('dialog', true);
    expect(audio.musicDucked).toBe(true);
    expect(lowered()).toHaveLength(1);
    // Que lo diga otra vez, o que hable también una cinemática, no la baja más.
    audio.voice('dialog', true);
    audio.cinematicVoice(true);
    expect(lowered()).toHaveLength(1);
    // Calla el diálogo, pero la cinemática sigue hablando: sigue baja.
    audio.voice('dialog', false);
    expect(audio.musicDucked).toBe(true);
    expect(raised()).toHaveLength(0);
    audio.cinematicVoice(false);
    expect(audio.musicDucked).toBe(false);
    expect(raised()).toHaveLength(1);
    // Acabar una que ya había acabado no hace nada.
    audio.cinematicVoice(false);
    expect(raised()).toHaveLength(1);
  });
});

describe('la música de la misión', () => {
  /** Un `<audio>` de mentira para las pistas. */
  function element() {
    let fail = () => {};
    return {
      src: '',
      loop: false,
      currentTime: 0,
      playing: false,
      play() {
        this.playing = true;
        return Promise.resolve();
      },
      pause() {
        this.playing = false;
      },
      addEventListener(_type: 'error', listener: () => void) {
        fail = listener;
      },
      fail: () => fail(),
    };
  }

  function withTracks(count = 2) {
    const ctx = new FakeAudioContext();
    const elements = Array.from({ length: count }, element);
    const audio = new GameAudio(ctx.asContext(), AUDIO, 1, DEFAULT_VOLUMES, {
      slots: () =>
        elements.map((e) => ({
          element: e,
          gain: ctx.createGain() as unknown as { gain: AudioParam },
        })),
      url: (track) => `musica/${track}.m4a`,
    });
    return { ctx, elements, audio };
  }

  it('suena la pista que pide la partida y, al cambiarla un trigger, la nueva', () => {
    const { elements, audio } = withTracks();
    const world = newWorld();
    world.music = { choice: { kind: 'track', track: 'aldea', volume: 0.8 }, fade: 0, tick: 0 };
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.musicNow).toBe('pista:musica/aldea.m4a');
    expect(elements[0]!.playing).toBe(true);

    world.music = { choice: { kind: 'track', track: 'batalla', volume: 1 }, fade: 2, tick: 50 };
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.musicNow).toBe('pista:musica/batalla.m4a');
    expect(elements[1]!.src).toBe('musica/batalla.m4a');

    world.music = { choice: { kind: 'silence' }, fade: 1, tick: 90 };
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.musicNow).toBe('nada');

    world.music = { choice: { kind: 'synth' }, fade: 1, tick: 120 };
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.musicNow).toBe('juego');
  });

  it('una cinemática la calla y al acabar sigue la misma pista', () => {
    const { elements, audio } = withTracks();
    const world = newWorld();
    world.music = { choice: { kind: 'track', track: 'aldea', volume: 1 }, fade: 0, tick: 0 };
    audio.update(world, RULES, VIEW, [], []);
    audio.stopMusic();
    expect(audio.musicNow).toBe('nada');
    audio.resumeMusic();
    expect(audio.musicNow).toBe('pista:musica/aldea.m4a');
    expect(elements[0]!.playing).toBe(true);
  });

  it('la música de una cinemática suena aparte: la de la misión sigue donde iba al acabar', () => {
    const { elements, audio } = withTracks(4);
    const world = newWorld();
    world.music = { choice: { kind: 'track', track: 'aldea', volume: 1 }, fade: 0, tick: 0 };
    audio.update(world, RULES, VIEW, [], []);
    expect(audio.cinematicMusicNow).toBe('nada');

    // Lo que hace el reproductor de cinemáticas: calla la de la misión y pone la suya.
    audio.stopMusic();
    audio.cinematicTrack('tension', 0.5, 1);
    expect(audio.cinematicMusicNow).toBe('pista:musica/tension.m4a');
    expect(elements[2]!.src).toBe('musica/tension.m4a');
    expect(elements[2]!.playing).toBe(true);
    // Los tramos solo cambian el volumen; otra pista entra por la otra ranura.
    audio.cinematicTrack('tension', 0.2, 1);
    expect(elements[3]!.src).toBe('');
    audio.cinematicTrack('final', 0.8, 2);
    expect(elements[3]!.src).toBe('musica/final.m4a');
    audio.cinematicTrack(null, 0, 1);
    expect(audio.cinematicMusicNow).toBe('nada');

    audio.endCinematicTrack();
    audio.resumeMusic();
    expect(audio.musicNow).toBe('pista:musica/aldea.m4a');
    expect(elements[0]!.src).toBe('musica/aldea.m4a');
  });

  it('sin ranuras para las cinemáticas, su música no suena (ni falla)', () => {
    const { audio } = withTracks(2);
    audio.cinematicTrack('tension', 0.5, 1);
    expect(audio.cinematicMusicNow).toBe('nada');
  });

  it('si la pista no está, suena la del juego', () => {
    const { elements, audio } = withTracks();
    const world = newWorld();
    world.music = { choice: { kind: 'track', track: 'no-esta', volume: 1 }, fade: 0, tick: 0 };
    audio.update(world, RULES, VIEW, [], []);
    elements[0]!.fail();
    expect(audio.musicNow).toBe('juego');
  });
});
