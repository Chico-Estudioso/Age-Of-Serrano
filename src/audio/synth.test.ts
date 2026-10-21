import { describe, expect, it } from 'vitest';
import { SoundLayerSchema } from '../data/audio';
import { FakeAudioContext } from './fake-context';
import { layerEnd, MAX_EFFECT_VOICES, Synth } from './synth';
import { DEFAULT_VOLUMES } from './volume';

const beep = [SoundLayerSchema.parse({ wave: 'sine', freq: 440, attack: 0.01, release: 0.1 })];

describe('sintetizador', () => {
  it('la duración de una capa suma espera, subida, mantenida y caída; sostener la alarga', () => {
    const layer = SoundLayerSchema.parse({
      wave: 'sine',
      delay: 0.1,
      attack: 0.05,
      hold: 0.2,
      release: 0.3,
    });
    expect(layerEnd(layer)).toBeCloseTo(0.65);
    expect(layerEnd(layer, 1)).toBeCloseTo(0.1 + 0.05 + 0.95 + 0.3);
    // Una nota más corta que lo que ya mantiene no la acorta.
    expect(layerEnd(layer, 0.1)).toBeCloseTo(0.65);
  });

  it('cada capa programa su onda, su envolvente y su filtro, con el tono multiplicado', () => {
    const ctx = new FakeAudioContext();
    ctx.currentTime = 2;
    const synth = new Synth(ctx.asContext(), DEFAULT_VOLUMES);
    const layers = [
      SoundLayerSchema.parse({ wave: 'square', freq: 200, freqEnd: 100, release: 0.2 }),
      SoundLayerSchema.parse({
        wave: 'noise',
        delay: 0.1,
        filter: { type: 'bandpass', freq: 1000 },
      }),
    ];
    expect(synth.play(layers, 'effects', { pitch: 2 })).toBe(true);
    const [osc, noise] = ctx.sources as unknown as {
      started: number;
      stopped: number;
      type?: string;
      frequency?: { events: [string, number, number][] };
    }[];
    expect(osc!.type).toBe('square');
    expect(osc!.started).toBe(2);
    expect(osc!.frequency!.events).toEqual([
      ['set', 400, 2],
      ['exp', 200, expect.closeTo(2.205, 5)],
    ]);
    expect(noise!.started).toBeCloseTo(2.1);
    expect(noise!.stopped).toBeGreaterThan(noise!.started);
    expect(synth.played).toBe(1);
  });

  it('no programa nada en el pasado', () => {
    const ctx = new FakeAudioContext();
    ctx.currentTime = 5;
    const synth = new Synth(ctx.asContext(), DEFAULT_VOLUMES);
    synth.play(beep, 'music', { when: 3 });
    expect((ctx.sources[0] as unknown as { started: number }).started).toBe(5);
  });

  it('los efectos tienen un tope de voces que se libera al acabar de sonar', () => {
    const ctx = new FakeAudioContext();
    const synth = new Synth(ctx.asContext(), DEFAULT_VOLUMES);
    for (let k = 0; k < MAX_EFFECT_VOICES; k++) expect(synth.play(beep, 'effects')).toBe(true);
    expect(synth.play(beep, 'effects')).toBe(false);
    // La música no cuenta para el tope.
    expect(synth.play(beep, 'music')).toBe(true);
    ctx.advance(1);
    expect(synth.play(beep, 'effects')).toBe(true);
  });

  it('el lado se pone con un panorama; en el centro no hace falta', () => {
    const ctx = new FakeAudioContext();
    const synth = new Synth(ctx.asContext(), DEFAULT_VOLUMES);
    synth.play(beep, 'effects');
    expect(ctx.panners).toHaveLength(0);
    synth.play(beep, 'effects', { pan: 3 });
    expect(ctx.panners[0]?.pan.value).toBe(1);
  });

  it('los volúmenes van con curva: el general, el de efectos y el de música', () => {
    const ctx = new FakeAudioContext();
    const synth = new Synth(ctx.asContext(), { general: 1, effects: 0.5, music: 0 });
    const [master, effects, music] = ctx.gains;
    expect(master?.gain.value).toBe(1);
    expect(effects?.gain.value).toBe(0.25);
    expect(music?.gain.value).toBe(0);
    synth.setVolumes({ general: 0.5, effects: 1, music: 1 });
    expect(master?.gain.value).toBe(0.25);
  });
});
