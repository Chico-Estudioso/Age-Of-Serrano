import { describe, expect, it } from 'vitest';
import type { Cinematic } from '../sim/cinematics';
import { cinematicFrame } from './cinematic';
import { type SpeakerLook, speakerActor, withGestures } from './cinematic-gestures';

const actor = (id: string, kind: string, x: number, y: number, team = 'azul') => ({
  id,
  kind,
  team,
  x,
  y,
  fromMap: false,
});
const line = (at: number, duration: number, character: string) => ({
  type: 'line' as const,
  at,
  duration,
  character,
  text: 'Algo.',
  audio: null,
});

/** Durotan y RolCa hablan; un aldeano mira y un lancero, lejos, no se entera. */
const CHARLA: Cinematic = {
  id: 'charla',
  name: 'Charla',
  actors: [
    actor('d', 'durotan', 10, 10),
    actor('r', 'rolca', 13, 10),
    actor('a', 'aldeano', 10, 13),
    actor('l', 'lancero', 30, 30),
    actor('oculto', 'elma', 11, 11),
  ],
  events: [
    ...['d', 'r', 'a', 'l'].map((id) => ({ type: 'show' as const, at: 0, actor: id })),
    line(1, 3, 'durotan'),
    line(5, 3, 'rolca'),
    line(9, 2, 'narrador'),
    line(12, 2, 'elma'),
  ],
};
const LOOKS: Record<string, { unit: string; team: string }> = {
  durotan: { unit: 'durotan', team: 'azul' },
  rolca: { unit: 'rolca', team: 'azul' },
  elma: { unit: 'elma', team: 'rojo' },
};
const look: SpeakerLook = (id) => LOOKS[id] ?? null;
const at = (t: number, c: Cinematic = CHARLA, silent = false) => {
  const actors = withGestures(c, cinematicFrame(c, t), t, look, silent);
  return Object.fromEntries(actors.map((a) => [a.id, a]));
};

describe('gestos en las cinemáticas', () => {
  it('quien habla gesticula mientras dura su línea, y los demás no', () => {
    expect(at(0.5).d!.anim).toBe('reposo');
    expect(at(2).d!.anim).toBe('hablar');
    expect(at(2).r!.anim).toBe('reposo');
    expect(at(4.5).d!.anim).toBe('reposo');
    expect(at(6).r!.anim).toBe('hablar');
    expect(at(6).d!.anim).toBe('reposo');
  });

  it('si su voz acaba antes que la línea, deja de gesticular', () => {
    expect(at(2, CHARLA, true).d!.anim).toBe('reposo');
  });

  it('se miran: quien habla, a con quien habla; los de cerca, a quien habla', () => {
    const first = at(2);
    // Aún no ha hablado nadie más: mira al que tiene más cerca (los dos, a 3 casillas: el primero).
    expect(first.d).toMatchObject({ dx: 3, dy: 0 });
    expect(first.r).toMatchObject({ dx: -3, dy: 0 });
    expect(first.a).toMatchObject({ dx: 0, dy: -3 });
    // El que está lejos sigue como estaba.
    expect(first.l).toMatchObject({ dx: 1, dy: 1 });
    // Contesta RolCa: mira hacia Durotan, y el aldeano se vuelve hacia RolCa.
    expect(at(6).r).toMatchObject({ dx: -1, dy: 1 });
    expect(at(6).a).toMatchObject({ dx: 3, dy: -3 });
  });

  it('quien habla no da la espalda a la cámara: si el otro está detrás, se queda de lado', () => {
    const talk = (x: number, y: number) => {
      const actors = [actor('d', 'durotan', 10, 10), actor('r', 'rolca', x, y)];
      const { dx, dy } = at(2, { ...CHARLA, actors }).d!;
      return { dx, dy };
    };
    // Detrás a la izquierda, detrás del todo y detrás a la derecha.
    expect(talk(7, 9)).toEqual({ dx: -1, dy: 1 });
    expect(talk(8, 8)).toEqual({ dx: 1, dy: -1 });
    expect(talk(9, 7)).toEqual({ dx: 1, dy: -1 });
    // Delante o al lado, lo mira.
    expect(talk(12, 13)).toEqual({ dx: 2, dy: 3 });
    expect(talk(12, 8)).toEqual({ dx: 2, dy: -2 });
  });

  it('quien escucha tarda un poco en volverse, y al callarse todos se quedan mirando', () => {
    expect(at(5.1).a).toMatchObject({ dx: 0, dy: -3 });
    expect(at(8.5).a).toMatchObject({ dx: 3, dy: -3 });
  });

  it('el narrador y quien no se ve no mueven a nadie', () => {
    for (const t of [10, 13]) {
      expect(Object.values(at(t)).map((a) => a.anim)).not.toContain('hablar');
      expect(at(t).a).toMatchObject({ dx: 3, dy: -3 });
    }
  });

  it('quien anda sigue andando, y al llegar mira hacia donde iba si ya no hablan', () => {
    const walk: Cinematic = {
      ...CHARLA,
      events: [
        ...CHARLA.events.slice(0, 4),
        line(1, 3, 'durotan'),
        { type: 'move', at: 2, duration: 4, actor: 'a', x: 10, y: 17 },
        { type: 'move', at: 2, duration: 1, actor: 'r', x: 14, y: 10 },
      ],
    };
    expect(at(3, walk).a).toMatchObject({ anim: 'andar', dx: 0, dy: 4 });
    expect(at(7, walk).a).toMatchObject({ anim: 'reposo', dx: 0, dy: 4 });
    // RolCa llega mientras Durotan sigue hablando: se vuelve hacia él.
    expect(at(3.5, walk).r).toMatchObject({ anim: 'reposo', dx: -4, dy: 0 });
  });

  it('lo que pide la cinemática manda: no gesticula ni se vuelve quien está haciendo algo', () => {
    const work: Cinematic = {
      ...CHARLA,
      events: [
        ...CHARLA.events,
        { type: 'animate', at: 0.5, duration: 3, actor: 'a', anim: 'trabajar' },
        { type: 'animate', at: 1, duration: 1.5, actor: 'd', anim: 'atacar' },
      ],
    };
    expect(at(2, work).a).toMatchObject({ anim: 'trabajar', dx: 1, dy: 1 });
    expect(at(2, work).d!.anim).toBe('atacar');
    // Al acabar, sí.
    expect(at(3, work).d!.anim).toBe('hablar');
    expect(at(3.8, work).a).toMatchObject({ anim: 'reposo', dx: 0, dy: -3 });
  });

  it('el actor de un personaje: por su nombre, o el que se le parece, mejor si es de su color', () => {
    const frame = {
      visible: true,
      anim: 'reposo',
      dx: 1,
      dy: 1,
    };
    const actors = [
      { ...actor('elma-1', 'elma', 1, 1), ...frame },
      { ...actor('elma-2', 'elma', 2, 2, 'rojo'), ...frame },
      { ...actor('jefe', 'soldado', 3, 3), ...frame },
    ];
    expect(speakerActor(actors, 'elma', look)?.id).toBe('elma-2');
    expect(speakerActor(actors.slice(0, 1), 'elma', look)?.id).toBe('elma-1');
    expect(speakerActor(actors, 'jefe', look)?.id).toBe('jefe');
    expect(speakerActor(actors, 'narrador', look)).toBeNull();
    expect(speakerActor([{ ...actors[0]!, visible: false }], 'elma', look)).toBeNull();
  });
});
