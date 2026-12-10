import { describe, expect, it } from 'vitest';
import { FakeAudioContext } from './fake-context';
import { TrackPlayer, type TrackElement, type TrackSlot } from './track-player';

/** Un `<audio>` de mentira: apunta qué le piden. */
class FakeElement implements TrackElement {
  src = '';
  loop = false;
  currentTime = 0;
  playing = false;
  private onError: (() => void) | null = null;

  play(): Promise<void> {
    this.playing = true;
    return Promise.resolve();
  }

  pause(): void {
    this.playing = false;
  }

  addEventListener(_type: 'error', listener: () => void): void {
    this.onError = listener;
  }

  fail(): void {
    this.onError?.();
  }
}

/** Dos ranuras con su volumen, un reloj que se avanza a mano y las pausas programadas. */
function setup() {
  const ctx = new FakeAudioContext();
  const elements = [new FakeElement(), new FakeElement()];
  const slots: TrackSlot[] = elements.map((element) => ({
    element,
    gain: ctx.createGain() as unknown as { gain: AudioParam },
  }));
  const waits: { at: number; then: () => void }[] = [];
  const failed: string[] = [];
  const player = new TrackPlayer(
    ctx,
    slots,
    (url) => failed.push(url),
    (seconds, then) => waits.push({ at: ctx.currentTime + seconds, then }),
  );
  /** Avanza el reloj y hace lo que tocaba hasta entonces. */
  const advance = (seconds: number) => {
    ctx.currentTime += seconds;
    for (const w of waits.splice(0)) {
      if (w.at <= ctx.currentTime) w.then();
      else waits.push(w);
    }
  };
  const ramps = (k: number) =>
    (slots[k]!.gain.gain as unknown as { events: [string, number, number][] }).events.filter(
      (e) => e[0] === 'linear',
    );
  return { ctx, elements, player, advance, ramps, failed };
}

describe('pistas de música', () => {
  it('suena en bucle, con su volumen al cuadrado como los deslizadores', () => {
    const { elements, player, ramps } = setup();
    player.play('musica/batalla.m4a', 0.5, 2);
    expect(elements[0]!.src).toBe('musica/batalla.m4a');
    expect(elements[0]!.loop).toBe(true);
    expect(elements[0]!.playing).toBe(true);
    expect(ramps(0).at(-1)).toEqual(['linear', 0.25, 2]);
    expect(player.playing).toBe('musica/batalla.m4a');
  });

  it('al cambiar de pista, la nueva entra por la otra ranura y la de antes se funde y se para', () => {
    const { elements, player, advance, ramps } = setup();
    player.play('musica/a.m4a', 1, 0);
    player.play('musica/b.m4a', 1, 3);
    expect(elements[1]!.src).toBe('musica/b.m4a');
    expect(ramps(0).at(-1)).toEqual(['linear', 0, 3]);
    expect(ramps(1).at(-1)).toEqual(['linear', 1, 3]);
    advance(2);
    expect(elements[0]!.playing).toBe(true);
    advance(1);
    expect(elements[0]!.playing).toBe(false);
    expect(elements[1]!.playing).toBe(true);
  });

  it('la misma pista otra vez solo cambia el volumen', () => {
    const { elements, player, ramps } = setup();
    player.play('musica/a.m4a', 1, 0);
    elements[0]!.currentTime = 42;
    player.play('musica/a.m4a', 0.2, 1);
    expect(elements[0]!.currentTime).toBe(42);
    expect(ramps(0).at(-1)?.[1]).toBeCloseTo(0.04);
    expect(elements[1]!.src).toBe('');
  });

  it('pausar y seguir (una cinemática) no pierde por dónde iba', () => {
    const { elements, player, advance, ramps } = setup();
    player.play('musica/a.m4a', 1, 0);
    elements[0]!.currentTime = 30;
    player.pause();
    expect(ramps(0).at(-1)?.[1]).toBe(0);
    advance(1);
    expect(elements[0]!.playing).toBe(false);
    player.resume();
    expect(elements[0]!.playing).toBe(true);
    expect(elements[0]!.currentTime).toBe(30);
    expect(ramps(0).at(-1)?.[1]).toBe(1);
  });

  it('lo que se pone en pausa empieza al seguir', () => {
    const { elements, player } = setup();
    player.pause();
    player.play('musica/a.m4a', 1, 0);
    expect(elements[0]!.playing).toBe(false);
    player.resume();
    expect(elements[0]!.playing).toBe(true);
  });

  it('parar funde la de ahora; una pausa vieja no para la que se ha vuelto a poner', () => {
    const { elements, player, advance } = setup();
    player.play('musica/a.m4a', 1, 0);
    player.stop(2);
    expect(player.playing).toBeNull();
    // Se vuelve a poner antes de que acabe el fundido: sigue sonando.
    player.play('musica/b.m4a', 1, 0);
    player.play('musica/a.m4a', 1, 0);
    advance(5);
    expect(elements.filter((e) => e.playing).map((e) => e.src)).toEqual(['musica/a.m4a']);
  });

  it('avisa si la que suena no se puede cargar', () => {
    const { elements, player, failed } = setup();
    player.play('musica/no-esta.m4a', 1, 0);
    elements[0]!.fail();
    expect(failed).toEqual(['musica/no-esta.m4a']);
  });
});
