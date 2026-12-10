import { describe, expect, it } from 'vitest';
import { type Cinematic, cinematicTracks } from '../sim/cinematics';
import { cinematicCues, cinematicFrame, standIns } from './cinematic';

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
