import { describe, expect, it } from 'vitest';
import { trackAt } from '../game/cinematic';
import type { MapCinematic } from './cinematic-doc';
import {
  curveHandles,
  dragHandle,
  gainCurves,
  lengthForVoice,
  musicCurve,
  musicSegments,
  rulerStep,
  segmentVolume,
  soundCues,
  voiceCues,
  voiceIsCut,
  volumePoint,
  zoomed,
} from './timeline-audio';

const line = (at: number, duration: number, audio: string | null = null) =>
  ({ type: 'line', at, duration, character: 'narrador', text: 'Habla.', audio }) as const;

const MUSICA: MapCinematic = {
  id: 'musica',
  name: 'Con música',
  actors: [],
  events: [
    { type: 'track', at: 1, track: 'tension', volume: 0.8, fade: 2, duck: 1 },
    { type: 'musicVolume', at: 5, duration: 2, to: 0.4 },
    { type: 'track', at: 10, track: 'tension', volume: 1, fade: 1, duck: 1 },
    { type: 'track', at: 12, track: 'final', volume: 0.5, fade: 3, duck: 1 },
    { type: 'track', at: 20, track: null, volume: 0.8, fade: 1, duck: 1 },
    { type: 'fade', at: 24, duration: 1, to: 1 },
  ],
};

describe('zoom de la línea de tiempo', () => {
  it('acercar y alejar van de nivel en nivel y se quedan en los extremos', () => {
    expect(zoomed(48, 1)).toBe(96);
    expect(zoomed(48, -1)).toBe(24);
    expect(zoomed(192, 1)).toBe(192);
    expect(zoomed(12, -1)).toBe(12);
    // Uno que no está: desde el más cercano.
    expect(zoomed(50, 1)).toBe(96);
  });

  it('la regla pone menos marcas cuanto más lejos', () => {
    expect(rulerStep(48)).toBe(1);
    expect(rulerStep(24)).toBe(2);
    expect(rulerStep(12)).toBe(5);
  });
});

describe('curva de la música', () => {
  it('los trozos: cada pista desde que entra hasta que otra la cambia o la quita, con su fundido', () => {
    expect(musicSegments(MUSICA)).toEqual([
      // La misma pista con otro volumen sigue en el mismo trozo.
      { track: 'tension', from: 1, to: 12, fadeOut: 3 },
      { track: 'final', from: 12, to: 20, fadeOut: 1 },
    ]);
    // La última que queda se va al acabar la cinemática, en un segundo.
    const open = { events: MUSICA.events.slice(0, 2).concat(MUSICA.events[5]!) };
    expect(musicSegments(open)).toEqual([{ track: 'tension', from: 1, to: 25, fadeOut: 1 }]);
    expect(musicSegments({ events: [] })).toEqual([]);
  });

  it('el volumen de un trozo: el de la cinemática mientras dura y baja en su fundido al acabar', () => {
    const [tension, final] = musicSegments(MUSICA);
    expect(segmentVolume(MUSICA, tension!, 0.5, true)).toBe(0);
    expect(segmentVolume(MUSICA, tension!, 4, true)).toBeCloseTo(trackAt(MUSICA, 4)!.volume);
    // En el segundo 12 entra «final» y «tensión» (al 100 %) se va en 3 s.
    expect(segmentVolume(MUSICA, tension!, 13.5, true)).toBeCloseTo(0.5);
    expect(segmentVolume(MUSICA, tension!, 15, true)).toBe(0);
    expect(segmentVolume(MUSICA, final!, 13.5, true)).toBeCloseTo(0.25);
    // «Ninguna» en el 20: «final» (al 50 %) se va en 1 s.
    expect(segmentVolume(MUSICA, final!, 20.5, true)).toBeCloseTo(0.25);
    expect(segmentVolume(MUSICA, final!, 21, true)).toBe(0);
  });

  it('con las voces: la línea de la curva no baja y lo que suena sí', () => {
    const c: MapCinematic = {
      ...MUSICA,
      events: [
        { type: 'track', at: 0, track: 'tension', volume: 1, fade: 0, duck: 0.25 },
        line(4, 2),
      ],
    };
    const curve = musicCurve(c, 0.5);
    const at = (t: number) => curve.find((p) => Math.abs(p.t - t) < 1e-9)!;
    expect(at(5)).toEqual({ t: 5, level: 1, volume: 0.25 });
    expect(at(2)).toEqual({ t: 2, level: 1, volume: 1 });
    // Ordenada, y con puntos justo donde empieza y acaba de bajar.
    expect(curve.map((p) => p.t)).toEqual([...curve.map((p) => p.t)].sort((a, b) => a - b));
    expect(curve.some((p) => Math.abs(p.t - 3.6) < 1e-9)).toBe(true);
    expect(curve.some((p) => Math.abs(p.t - 6.8) < 1e-9)).toBe(true);
    expect(musicCurve({ events: [line(0, 2)] }, 0.5)).toEqual([]);
  });

  it('las esquinas de los tramos salen donde están', () => {
    const curve = musicCurve(MUSICA, 1);
    const at = (t: number) => curve.find((p) => Math.abs(p.t - t) < 1e-9)!.level;
    expect(at(3)).toBeCloseTo(0.8);
    expect(at(5)).toBeCloseTo(0.8);
    expect(at(7)).toBeCloseTo(0.4);
    // Antes de la primera pista y después de quitarla, nada.
    expect(at(1)).toBe(0);
    expect(at(21)).toBe(0);
  });

  it('los puntos que se arrastran: donde llega cada tramo y donde acaba de entrar cada pista', () => {
    expect(curveHandles(MUSICA)).toEqual([
      { k: 0, t: 3, volume: 0.8 },
      { k: 1, t: 7, volume: 0.4 },
      { k: 2, t: 11, volume: 1 },
      { k: 3, t: 15, volume: 0.5 },
    ]);
  });

  it('arrastrar un punto: de lado cambia lo que dura, de arriba abajo el volumen (de 5 en 5 %)', () => {
    const [entra, tramo] = MUSICA.events;
    expect(dragHandle(tramo!, 8.04, 0.62)).toEqual({
      type: 'musicVolume',
      at: 5,
      duration: 3,
      to: 0.6,
    });
    // No antes de que empiece, ni por encima del 100 %.
    expect(dragHandle(tramo!, 2, 1.4)).toMatchObject({ duration: 0, to: 1 });
    expect(dragHandle(entra!, 4.5, -1)).toMatchObject({ fade: 3.5, volume: 0 });
    expect(dragHandle(line(1, 2), 5, 0.5)).toEqual(line(1, 2));
  });

  it('un punto nuevo llega a su volumen en ese segundo, desde uno antes', () => {
    expect(volumePoint(6.33, 0.31)).toEqual({ type: 'musicVolume', at: 5.3, duration: 1, to: 0.3 });
    expect(volumePoint(0.4, 0.5)).toEqual({ type: 'musicVolume', at: 0, duration: 0.4, to: 0.5 });
  });
});

describe('voces en la línea de tiempo', () => {
  it('lo que tiene que durar una línea para que no se corte su voz', () => {
    expect(lengthForVoice(2.31)).toBe(2.4);
    expect(lengthForVoice(2.3)).toBe(2.3);
    expect(lengthForVoice(90)).toBe(60);
    expect(voiceIsCut(3, 3.02)).toBe(false);
    expect(voiceIsCut(3, 3.4)).toBe(true);
  });
});

describe('reproducir desde un segundo', () => {
  const c: MapCinematic = {
    ...MUSICA,
    events: [
      line(1, 3, 'uno'),
      line(5, 2, 'dos'),
      line(8, 2),
      { type: 'sound', at: 2, sound: 'boton' },
      { type: 'sound', at: 6, sound: 'boton' },
      { type: 'track', at: 0, track: 'tension', volume: 1, fade: 0, duck: 1 },
      { type: 'track', at: 6, track: null, volume: 1, fade: 2, duck: 1 },
    ],
  };

  it('las voces: las que quedan, la que va por la mitad desde donde va, y cortadas al acabar su línea', () => {
    expect(voiceCues(c, 0)).toEqual([
      { audio: 'uno', when: 1, offset: 0, until: 4 },
      { audio: 'dos', when: 5, offset: 0, until: 7 },
    ]);
    expect(voiceCues(c, 2.5)).toEqual([
      { audio: 'uno', when: 0, offset: 1.5, until: 1.5 },
      { audio: 'dos', when: 2.5, offset: 0, until: 4.5 },
    ]);
    expect(voiceCues(c, 4)).toEqual([{ audio: 'dos', when: 1, offset: 0, until: 3 }]);
  });

  it('los efectos: los que aún no han sonado', () => {
    expect(soundCues(c, 0)).toEqual([
      { sound: 'boton', when: 2 },
      { sound: 'boton', when: 6 },
    ]);
    expect(soundCues(c, 3)).toEqual([{ sound: 'boton', when: 3 }]);
  });

  it('una explosión suena con su estruendo', () => {
    const boom: MapCinematic = {
      ...c,
      events: [...c.events, { type: 'explosion', at: 4, x: 2, y: 2, size: 1 }],
    };
    expect(soundCues(boom, 3)).toEqual([
      { sound: 'explosion', when: 1 },
      { sound: 'boton', when: 3 },
    ]);
  });

  it('la música: desde dónde de la pista, cuánto suena y su volumen hasta que se va', () => {
    const [curve] = gainCurves(c, 3, 0.5);
    expect(curve).toMatchObject({ track: 'tension', when: 0, position: 3, duration: 5 });
    // Del 3 al 8 cada medio segundo: entera hasta el 6 y se va en 2 s.
    expect([...curve!.values]).toEqual([1, 1, 1, 1, 1, 1, 1, 0.75, 0.5, 0.25, 0]);
    // Empezando después de que se vaya, nada.
    expect(gainCurves(c, 9)).toEqual([]);
  });
});
