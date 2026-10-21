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
});
