import { describe, expect, it } from 'vitest';
import type { Cinematic } from '../sim/cinematics';
import { cinematicFrame } from './cinematic';
import { HOLD_TO_SKIP_MS, lineSkipTarget, SKIP_LEGEND_MS, SkipControl } from './cinematic-skip';

const line = (at: number, duration: number, text: string) =>
  ({ type: 'line', at, duration, character: 'narrador', text, audio: null }) as const;

const ESCENA: Cinematic = {
  id: 'escena',
  name: 'Escena',
  actors: [],
  events: [
    { type: 'camera', at: 0, duration: 0, x: 0, y: 0, zoom: 1 },
    line(1, 3, 'Primera.'),
    // Un hueco sin texto, con la cámara moviéndose.
    { type: 'camera', at: 5, duration: 3, x: 10, y: 0, zoom: 1 },
    line(8, 2, 'Segunda.'),
    line(10, 2, 'Tercera.'),
    { type: 'fade', at: 12, duration: 2, to: 1 },
  ],
};

const text = (t: number) => cinematicFrame(ESCENA, t).line?.text ?? null;

describe('pasar el texto de una cinemática', () => {
  it('con una línea a la vista, el toque lleva al final de esa línea', () => {
    expect(lineSkipTarget(ESCENA, 1)).toBe(4);
    expect(lineSkipTarget(ESCENA, 2.5)).toBe(4);
    expect(text(4)).toBeNull();
    // Si la siguiente va pegada, se ve la siguiente.
    expect(lineSkipTarget(ESCENA, 9)).toBe(10);
    expect(text(10)).toBe('Tercera.');
  });

  it('sin texto a la vista, lleva al principio de la siguiente línea', () => {
    expect(lineSkipTarget(ESCENA, 0)).toBe(1);
    expect(lineSkipTarget(ESCENA, 4)).toBe(8);
    expect(lineSkipTarget(ESCENA, 6.5)).toBe(8);
    expect(text(8)).toBe('Segunda.');
  });

  it('pasada la última línea, el toque no hace nada (no salta el final)', () => {
    expect(lineSkipTarget(ESCENA, 11)).toBe(12);
    expect(lineSkipTarget(ESCENA, 12)).toBeNull();
    expect(lineSkipTarget(ESCENA, 13)).toBeNull();
    expect(lineSkipTarget({ events: [] }, 0)).toBeNull();
  });

  it('con dos líneas a la vez, pasa la que se ve (la última que empezó)', () => {
    const solapadas = { events: [line(0, 10, 'Larga.'), line(2, 2, 'Corta.')] };
    expect(lineSkipTarget(solapadas, 3)).toBe(4);
    // Y luego vuelve a verse la larga, que se pasa a su final.
    expect(lineSkipTarget(solapadas, 4)).toBe(10);
  });

  it('con la voz alargando la línea (justo antes de su final), el toque la acaba', () => {
    expect(lineSkipTarget(ESCENA, 3.999)).toBe(4);
  });
});

describe('tocar y mantener pulsado durante una cinemática', () => {
  it('el primer toque solo enseña la leyenda; con ella a la vista, un toque pasa el texto', () => {
    const control = new SkipControl();
    expect(control.legend).toBe(false);
    control.press();
    expect(control.legend).toBe(true);
    control.tick(100);
    expect(control.release()).toBeNull();
    expect(control.legend).toBe(true);
    control.tick(1000);
    control.press();
    control.tick(100);
    expect(control.release()).toBe('line');
    control.press();
    expect(control.release()).toBe('line');
  });

  it('la leyenda se va a los pocos segundos de soltar, y entonces el toque vuelve a solo enseñarla', () => {
    const control = new SkipControl();
    control.press();
    control.release();
    control.tick(SKIP_LEGEND_MS - 1);
    expect(control.legend).toBe(true);
    control.tick(1);
    expect(control.legend).toBe(false);
    control.press();
    expect(control.release()).toBeNull();
  });

  it('mantener pulsado la salta entera al llenarse la barra, también sin la leyenda a la vista', () => {
    const control = new SkipControl();
    control.press();
    expect(control.progress).toBe(0);
    expect(control.tick(HOLD_TO_SKIP_MS / 2)).toBeNull();
    expect(control.progress).toBeCloseTo(0.5);
    expect(control.tick(HOLD_TO_SKIP_MS / 2)).toBe('skip');
    // Al soltar ese mismo toque no pasa nada más (ni pasa el texto de la siguiente).
    expect(control.release()).toBeNull();
    expect(control.progress).toBe(0);
  });

  it('un toque largo que no llega a llenar la barra cuenta como toque', () => {
    const control = new SkipControl();
    control.press();
    control.release();
    control.press();
    expect(control.tick(HOLD_TO_SKIP_MS - 1)).toBeNull();
    expect(control.release()).toBe('line');
  });

  it('si el navegador cancela el toque, no pasa el texto ni la salta', () => {
    const control = new SkipControl();
    control.press();
    control.release();
    control.press();
    control.cancel();
    expect(control.release()).toBeNull();
    expect(control.tick(HOLD_TO_SKIP_MS)).toBeNull();
  });

  it('pulsar otra vez sin soltar no vuelve a empezar la barra', () => {
    const control = new SkipControl();
    control.press();
    control.tick(HOLD_TO_SKIP_MS - 10);
    control.press();
    expect(control.tick(10)).toBe('skip');
  });

  it('al acabar las cinemáticas vuelve a como al principio', () => {
    const control = new SkipControl();
    control.press();
    control.release();
    control.reset();
    expect(control.legend).toBe(false);
    control.press();
    expect(control.release()).toBeNull();
  });
});
