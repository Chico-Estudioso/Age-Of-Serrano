import { describe, expect, it } from 'vitest';
import { type Cinematic, cinematicImages, cinematicTracks } from '../sim/cinematics';
import { AUDIO } from '../data/audio';
import {
  advanceWithVoice,
  cinematicCues,
  cinematicFrame,
  EXPLOSION_SOUND,
  imagesAt,
  imageTransform,
  standIns,
} from './cinematic';

const LLEGADA: Cinematic = {
  id: 'llegada',
  name: 'Llegada',
  actors: [{ id: 'heroe', kind: 'soldado', team: 'azul', x: 2, y: 2, fromMap: false }],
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

  it('una explosión pasa de golpe, como un sonido, y su estruendo es uno de los del juego', () => {
    const boom: Cinematic = {
      ...LLEGADA,
      events: [...LLEGADA.events, { type: 'explosion', at: 3.5, x: 8, y: 4, size: 2 }],
    };
    expect(cinematicCues(boom, 3, 4)).toEqual([
      { type: 'explosion', at: 3.5, x: 8, y: 4, size: 2 },
    ]);
    // No cambia lo que se ve de la cinemática (lo dibuja el mapa).
    expect(cinematicFrame(boom, 4)).toEqual(cinematicFrame(LLEGADA, 4));
    expect(AUDIO.sounds[EXPLOSION_SOUND]).toBeDefined();
  });
});

describe('actores que hacen de tropas del mapa', () => {
  it('cada uno se queda con la unidad de su tipo más cerca (a una casilla o menos), una para cada uno', () => {
    const actor = (id: string, kind: string, x: number, fromMap = true) => ({
      id,
      kind,
      team: 'azul',
      x,
      y: 5,
      fromMap,
    });
    const actors = [
      actor('a', 'soldado', 5),
      actor('b', 'soldado', 5.2),
      actor('c', 'aldeano', 9),
      actor('d', 'soldado', 5, false),
    ];
    const units = [
      { id: 1, kind: 'soldado', x: 5.1, y: 5 },
      { id: 2, kind: 'soldado', x: 5.9, y: 5 },
      // Lejos de su actor, y de otro tipo junto a otro.
      { id: 3, kind: 'aldeano', x: 10.5, y: 5 },
      { id: 4, kind: 'aldeano', x: 5, y: 5 },
    ];
    expect([...standIns({ actors }, units)]).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
    // Sin unidades (han muerto o se han ido), ninguno: los actores salen igual.
    expect(standIns({ actors }, []).size).toBe(0);
  });
});

describe('música de las cinemáticas', () => {
  const line = (at: number, duration: number) =>
    ({ type: 'line', at, duration, character: 'narrador', text: 'Habla.', audio: null }) as const;
  const MUSICA: Cinematic = {
    id: 'musica',
    name: 'Con música',
    actors: [],
    events: [
      { type: 'track', at: 1, track: 'tension', volume: 0.8, fade: 2, duck: 1 },
      { type: 'musicVolume', at: 5, duration: 2, to: 0.4 },
      { type: 'track', at: 10, track: 'tension', volume: 1, fade: 1, duck: 1 },
      { type: 'track', at: 12, track: 'final', volume: 0.5, fade: 3, duck: 1 },
      { type: 'track', at: 20, track: null, volume: 0.8, fade: 1, duck: 1 },
    ],
  };
  const at = (t: number, c: Cinematic = MUSICA) => cinematicFrame(c, t).track;

  it('hasta su primera pista no tiene música propia; después, la pista con su fundido de entrada', () => {
    expect(at(0.5)).toBeNull();
    expect(at(1)).toEqual({ track: 'tension', volume: 0, fade: 2 });
    expect(at(2)!.volume).toBeCloseTo(0.4);
    expect(at(3)!.volume).toBeCloseTo(0.8);
    expect(cinematicFrame({ ...MUSICA, events: [] }, 3).track).toBeNull();
  });

  it('por tramos: el volumen va a lo que diga cada tramo, y la misma pista no vuelve a entrar', () => {
    expect(at(5)!.volume).toBeCloseTo(0.8);
    expect(at(6)!.volume).toBeCloseTo(0.6);
    expect(at(8)!.volume).toBeCloseTo(0.4);
    // Otra vez la misma pista con otro volumen: sube en su fundido, sin volver a empezar.
    expect(at(10)!.volume).toBeCloseTo(0.4);
    expect(at(10.5)!.volume).toBeCloseTo(0.7);
    expect(at(11)!.volume).toBeCloseTo(1);
    // Otra pista: entra desde cero con su fundido (la de antes se va a la vez).
    expect(at(12)).toEqual({ track: 'final', volume: 0, fade: 3 });
    expect(at(13.5)!.volume).toBeCloseTo(0.25);
    // Ninguna: calla.
    expect(at(21)).toEqual({ track: null, volume: 0, fade: 1 });
  });

  it('con las voces baja a su parte: un poco antes de la línea, durante y un poco después', () => {
    const c: Cinematic = {
      ...MUSICA,
      events: [
        { type: 'track', at: 0, track: 'tension', volume: 1, fade: 0, duck: 0.25 },
        line(4, 2),
      ],
    };
    expect(at(3, c)!.volume).toBeCloseTo(1);
    expect(at(3.8, c)!.volume).toBeCloseTo(0.625);
    expect(at(4, c)!.volume).toBeCloseTo(0.25);
    expect(at(5.9, c)!.volume).toBeCloseTo(0.25);
    expect(at(6.4, c)!.volume).toBeCloseTo(0.625);
    expect(at(7, c)!.volume).toBeCloseTo(1);
    // Sin bajar (100 %), igual.
    const flat = { ...c, events: [{ ...c.events[0]!, duck: 1 }, c.events[1]!] } as Cinematic;
    expect(at(5, flat)!.volume).toBeCloseTo(1);
  });

  it('las pistas que pone (sin repetir) y que es determinista', () => {
    expect(cinematicTracks(MUSICA)).toEqual(['tension', 'final']);
    let step = 0;
    for (let k = 0; k < 140; k++) step = at(k / 10)?.volume ?? 0;
    expect(step).toBeCloseTo(at(13.9)!.volume);
  });
});

describe('ilustraciones de las cinemáticas', () => {
  const image = (at: number, duration: number, name: string, fade = 1) =>
    ({ type: 'image', at, duration, image: name, effect: 'acercar', fade }) as const;
  const LIBRO: Cinematic = {
    id: 'libro',
    name: 'Como un libro',
    actors: [],
    events: [image(0, 4, 'uno'), image(4, 4, 'dos'), image(10, 4, 'tres')],
  };
  const shown = (t: number) =>
    imagesAt(LIBRO, t).map((f) => [f.image, Number(f.opacity.toFixed(2))]);

  it('entra en su fundido y, si la sigue otra justo al acabar, se queda entera debajo hasta que la otra ha entrado', () => {
    expect(shown(0)).toEqual([['uno', 0]]);
    expect(shown(0.5)).toEqual([['uno', 0.5]]);
    expect(shown(3)).toEqual([['uno', 1]]);
    expect(shown(4.5)).toEqual([
      ['uno', 1],
      ['dos', 0.5],
    ]);
    // Ya ha entrado la otra: la de debajo no hace falta.
    expect(shown(5)).toEqual([['dos', 1]]);
  });

  it('la última de una tanda se va en su fundido al acabar; entre medias no hay ninguna', () => {
    expect(shown(7.5)).toEqual([['dos', 0.5]]);
    expect(shown(9)).toEqual([]);
    expect(shown(13.5)).toEqual([['tres', 0.5]]);
    expect(shown(14)).toEqual([]);
    // Muy corta: el fundido no pasa de la mitad.
    expect(imagesAt({ events: [image(0, 1, 'flash', 2)] }, 0.5)[0]!.opacity).toBeCloseTo(1);
  });

  it('su movimiento va de 0 a 1 mientras se ve, también mientras se funde con la siguiente', () => {
    expect(imagesAt(LIBRO, 2.5)[0]!.progress).toBeCloseTo(0.5);
    expect(imagesAt(LIBRO, 4.5)[0]!.progress).toBeCloseTo(4.5 / 5);
    expect(imagesAt(LIBRO, 12)[0]!.progress).toBeCloseTo(0.5);
    // En el cuadro de la cinemática, con su número de evento.
    expect(cinematicFrame(LIBRO, 12).images).toEqual([
      { key: 2, image: 'tres', effect: 'acercar', progress: 0.5, opacity: 1 },
    ]);
    expect(cinematicImages({ events: [...LIBRO.events, image(20, 1, 'uno')] })).toEqual([
      'uno',
      'dos',
      'tres',
    ]);
  });

  it('cada efecto: se acerca, se aleja o se desliza sin que se vean los bordes', () => {
    expect(imageTransform('quieta', 0.5)).toEqual({ scale: 1, x: 0 });
    expect(imageTransform('acercar', 0).scale).toBe(1);
    expect(imageTransform('acercar', 1).scale).toBeCloseTo(1.12);
    expect(imageTransform('alejar', 0).scale).toBeCloseTo(1.12);
    expect(imageTransform('alejar', 1).scale).toBe(1);
    const left = [0, 0.5, 1].map((p) => imageTransform('izquierda', p).x);
    expect(left[0]).toBeCloseTo(0.06);
    expect(left[1]).toBeCloseTo(0);
    expect(left[2]).toBeCloseTo(-0.06);
    expect(imageTransform('derecha', 0).x).toBeCloseTo(-0.06);
    // Desplazada, nunca más que lo que sobra por el lado al agrandarla.
    for (const p of [0, 0.3, 1]) {
      const { scale, x } = imageTransform('derecha', p);
      expect(Math.abs(x)).toBeLessThanOrEqual((scale - 1) / 2 + 1e-9);
    }
  });
});

describe('las líneas con voz grabada', () => {
  const line = {
    type: 'line' as const,
    at: 1,
    duration: 2,
    character: 'narrador',
    text: 'Llega.',
    audio: 'a-01',
  };

  it('sin voz, o con una que cabe en la línea, la cinemática va a su paso', () => {
    expect(advanceWithVoice(1.5, 0.1, line, null)).toBeCloseTo(1.6);
    expect(advanceWithVoice(1.5, 0.1, null, { elapsed: 0, duration: 9 })).toBeCloseTo(1.6);
    expect(advanceWithVoice(1.5, 0.1, line, { elapsed: 0.5, duration: 1.5 })).toBeCloseTo(1.6);
  });

  it('si la voz dura más que la línea, todo va más despacio y la línea acaba con la voz', () => {
    // La línea dura 2 s y la voz 3: dos tercios de la velocidad.
    expect(advanceWithVoice(1, 0.3, line, { elapsed: 0, duration: 3 })).toBeCloseTo(1.2);
    // Paso a paso, en 3 s de verdad llega al final de la línea, ni antes ni después.
    let t = 1;
    let heard = 0;
    for (; heard < 3 - 1e-9; heard += 0.05) {
      t = advanceWithVoice(t, 0.05, line, { elapsed: heard, duration: 3 });
      expect(t).toBeLessThan(3);
    }
    expect(t).toBeGreaterThan(2.99);
    // Y, acabada la voz, sigue a su paso.
    expect(advanceWithVoice(t, 0.5, line, null)).toBeCloseTo(t + 0.5);
  });

  it('mientras suene la voz no pasa del final de la línea, aunque aún no se sepa cuánto dura', () => {
    const end = line.at + line.duration;
    expect(advanceWithVoice(2.9, 1, line, { elapsed: 1.9, duration: null })).toBeLessThan(end);
    expect(advanceWithVoice(2.9, 1, line, { elapsed: 2.95, duration: 3 })).toBeLessThan(end);
    // La línea sigue siendo la que suena (y no la siguiente, ni el final).
    const t = advanceWithVoice(2.9, 1, line, { elapsed: 1.9, duration: null });
    expect(cinematicFrame(LLEGADA, t).line?.text).toBe('Llega.');
  });
});
