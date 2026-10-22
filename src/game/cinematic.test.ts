import { describe, expect, it } from 'vitest';
import type { Cinematic } from '../sim/cinematics';
import { cinematicCues, cinematicFrame } from './cinematic';

const LLEGADA: Cinematic = {
  id: 'llegada',
  name: 'Llegada',
  actors: [{ id: 'heroe', kind: 'soldado', team: 'azul', x: 2, y: 2 }],
  events: [
    { type: 'fade', at: 0, duration: 1, to: 0 },
    { type: 'camera', at: 0, duration: 0, x: 10, y: 10, zoom: 1 },
    { type: 'camera', at: 1, duration: 2, x: 20, y: 10, zoom: 2 },
    { type: 'show', at: 0.5, actor: 'heroe' },
    { type: 'move', at: 1, duration: 2, actor: 'heroe', x: 6, y: 2 },
    { type: 'animate', at: 3, duration: 1, actor: 'heroe', anim: 'atacar' },
    { type: 'line', at: 1, duration: 2, character: 'narrador', text: 'Llega.', audio: 'a-01' },
    { type: 'sound', at: 3, sound: 'espada' },
    { type: 'music', at: 0, play: false },
    { type: 'hide', at: 4.5, actor: 'heroe' },
    { type: 'fade', at: 4, duration: 1, to: 1 },
  ],
};
// Empieza en negro: un fundido instantáneo a negro al principio de todo.
LLEGADA.events.unshift({ type: 'fade', at: 0, duration: 0, to: 1 });

const heroe = (t: number) => cinematicFrame(LLEGADA, t).actors[0]!;

describe('cinemáticas', () => {
  it('la cámara salta a su primer punto y después se mueve despacio al siguiente', () => {
    expect(cinematicFrame(LLEGADA, 0).camera).toEqual({ x: 10, y: 10, zoom: 1 });
    // A mitad de camino (con entrada y salida suaves, en la mitad está en la mitad).
    expect(cinematicFrame(LLEGADA, 2).camera).toEqual({ x: 15, y: 10, zoom: 2 });
    expect(cinematicFrame(LLEGADA, 1.5).camera!.x).toBeLessThan(12.5);
    expect(cinematicFrame(LLEGADA, 9).camera).toEqual({ x: 20, y: 10, zoom: 2 });
  });

  it('fundidos: empieza en negro, se aclara y vuelve a negro al final', () => {
    expect(cinematicFrame(LLEGADA, 0).fade).toBe(1);
    expect(cinematicFrame(LLEGADA, 0.5).fade).toBe(0.5);
    expect(cinematicFrame(LLEGADA, 2).fade).toBe(0);
    expect(cinematicFrame(LLEGADA, 4.5).fade).toBe(0.5);
    expect(cinematicFrame(LLEGADA, 5).fade).toBe(1);
  });

  it('el actor aparece, anda hasta su punto mirando hacia allí, ataca y se va', () => {
    expect(heroe(0)).toMatchObject({ visible: false, x: 2, y: 2, anim: 'reposo' });
    expect(heroe(0.5).visible).toBe(true);
    expect(heroe(2)).toMatchObject({ x: 4, y: 2, anim: 'andar', dx: 4, dy: 0 });
    expect(heroe(3.5)).toMatchObject({ x: 6, y: 2, anim: 'atacar', dx: 4, dy: 0 });
    expect(heroe(4.2)).toMatchObject({ anim: 'reposo', visible: true });
    expect(heroe(4.5).visible).toBe(false);
  });

  it('la línea suena lo que dura; la música, como diga el último evento', () => {
    expect(cinematicFrame(LLEGADA, 0.9).line).toBeNull();
    expect(cinematicFrame(LLEGADA, 1).line).toMatchObject({ text: 'Llega.', audio: 'a-01' });
    expect(cinematicFrame(LLEGADA, 3).line).toBeNull();
    expect(cinematicFrame(LLEGADA, 0).music).toBe(false);
    expect(cinematicFrame({ ...LLEGADA, events: [] }, 0).music).toBeNull();
  });

  it('acaba con su último evento', () => {
    expect(cinematicFrame(LLEGADA, 4.9).done).toBe(false);
    expect(cinematicFrame(LLEGADA, 5).done).toBe(true);
    expect(cinematicFrame({ ...LLEGADA, events: [] }, 0).done).toBe(true);
  });

  it('es determinista: el mismo instante da lo mismo, se llegue paso a paso o de golpe', () => {
    let stepped = cinematicFrame(LLEGADA, 0);
    for (let k = 1; k <= 37; k++) stepped = cinematicFrame(LLEGADA, k / 10);
    expect(stepped).toEqual(cinematicFrame(LLEGADA, 3.7));
    expect(JSON.stringify(cinematicFrame(LLEGADA, 2.25))).toBe(
      JSON.stringify(cinematicFrame(structuredClone(LLEGADA), 2.25)),
    );
  });

  it('avisa de los sonidos y las líneas que empiezan en cada tramo, una sola vez', () => {
    const cues = (from: number, to: number) => cinematicCues(LLEGADA, from, to).map((e) => e.type);
    expect(cues(-1, 0.5)).toEqual([]);
    expect(cues(0.5, 1)).toEqual(['line']);
    expect(cues(1, 2.9)).toEqual([]);
    expect(cues(2.9, 3)).toEqual(['sound']);
    expect(cues(-1, 10)).toEqual(['line', 'sound']);
  });
});
