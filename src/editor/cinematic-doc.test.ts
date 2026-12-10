import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import {
  addActor,
  addCinematic,
  addEvent,
  cinematicFromView,
  cinematicZoom,
  eventLabel,
  launchAtStart,
  launchersOf,
  moveEvent,
  newCinematicEvent,
  removeActor,
  removeCinematic,
  removeEvent,
  snapTime,
  suggestedImage,
  trackOf,
  TRACKS,
  updateActor,
} from './cinematic-doc';
import { blankMap } from './map-doc';

const doc = () => blankMap({ name: 'Cine', width: 16, height: 16, terrain: 'h', level: 1 });

describe('cinemáticas en el editor', () => {
  it('una nueva empieza desde negro con la cámara en el centro, y el mapa sigue valiendo', () => {
    const map = addCinematic(addCinematic(doc()));
    expect(map.cinematics.map((c) => c.id)).toEqual(['cinematica-1', 'cinematica-2']);
    expect(map.cinematics[0]!.events).toEqual([
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 8.5, y: 8.5, zoom: 1 },
    ]);
    expect(parseMap(map).cinematics).toHaveLength(2);
    expect(removeCinematic(map, 0).cinematics.map((c) => c.id)).toEqual(['cinematica-2']);
  });

  it('actores: el id sale del nombre, se mueven y al quitarlos se van sus eventos', () => {
    let map = addActor(addCinematic(doc()), 0, 'El Vigía', 'soldado');
    expect(map.cinematics[0]!.actors).toEqual([
      { id: 'el-vigia', kind: 'soldado', team: 'azul', x: 8.5, y: 8.5, fromMap: false },
    ]);
    expect(addActor(map, 0, 'el vigia', 'aldeano')).toBe(map);
    map = updateActor(map, 0, 'el-vigia', { x: 3.5, team: 'rojo' });
    map = addEvent(map, 0, newCinematicEvent(map, 0, 'show', 1)!);
    map = addEvent(map, 0, newCinematicEvent(map, 0, 'move', 1.5)!);
    expect(map.cinematics[0]!.events.at(-1)).toEqual({
      type: 'move',
      at: 1.5,
      duration: 2,
      actor: 'el-vigia',
      x: 5.5,
      y: 8.5,
    });
    expect(parseMap(map).cinematics[0]!.events).toHaveLength(5);
    const without = removeActor(map, 0, 'el-vigia');
    expect(without.cinematics[0]!.actors).toEqual([]);
    expect(without.cinematics[0]!.events.map((e) => e.type)).toEqual(['fade', 'fade', 'camera']);
  });

  it('cada tipo de evento sale con lo más probable; los de actores, solo si hay actores', () => {
    const empty = addCinematic(doc());
    expect(newCinematicEvent(empty, 0, 'show', 0)).toBeNull();
    let map = addActor(empty, 0, 'Abuela', 'aldeano');
    for (const track of TRACKS) {
      for (const type of track.types) {
        const event = newCinematicEvent(map, 0, type, 2.34)!;
        expect(event.type).toBe(type);
        expect(event.at).toBe(2.3);
        expect(trackOf(type)).toBe(track.id);
        map = addEvent(map, 0, event);
      }
    }
    expect(parseMap(map).cinematics[0]!.events).toHaveLength(3 + 12);
  });

  it('mover un evento en el tiempo va de décima en décima, sin salirse', () => {
    let map = addCinematic(doc());
    expect(snapTime(1.26)).toBe(1.3);
    expect(snapTime(-3)).toBe(0);
    expect(snapTime(1000)).toBe(300);
    map = moveEvent(map, 0, 2, 4.04);
    expect(map.cinematics[0]!.events[2]!.at).toBe(4);
    expect(moveEvent(map, 0, 2, 4.01)).toBe(map);
    expect(removeEvent(map, 0, 0).cinematics[0]!.events).toHaveLength(2);
  });

  it('cada bloque dice lo que hace', () => {
    const map = addActor(addCinematic(doc()), 0, 'Vigía', 'soldado');
    const label = (type: Parameters<typeof newCinematicEvent>[2]) =>
      eventLabel(map, newCinematicEvent(map, 0, type, 0)!);
    expect(label('camera')).toBe('Cámara a (8.5, 8.5)');
    expect(label('move')).toBe('vigia anda a (10.5, 8.5)');
    expect(label('line')).toBe('Narrador: Escribe aquí lo que dice');
    expect(label('fade')).toBe('A negro');
    expect(label('music')).toBe('Calla la música');
    expect(label('musicVolume')).toBe('Música al 30 %');
  });

  it('música: la pista nueva es la que ya pone la cinemática o la primera de la biblioteca', () => {
    let map = addCinematic(doc());
    expect(newCinematicEvent(map, 0, 'track', 1)).toEqual({
      type: 'track',
      at: 1,
      track: null,
      volume: 0.8,
      fade: 1,
      duck: 1,
    });
    const first = newCinematicEvent(map, 0, 'track', 1, ['calma', 'tension'])!;
    if (first.type !== 'track') throw new Error('no es una pista');
    expect(first).toMatchObject({ track: 'calma' });
    expect(eventLabel(map, first)).toBe('Música: calma al 80 %');
    map = addEvent(map, 0, { ...first, track: 'tension', duck: 0.3 });
    const second = newCinematicEvent(map, 0, 'track', 5, ['calma'])!;
    expect(second).toMatchObject({ track: 'tension' });
    expect(eventLabel(map, map.cinematics[0]!.events.at(-1)!)).toBe(
      'Música: tension al 80 %, con las voces al 30 %',
    );
    expect(eventLabel(map, { ...first, track: null })).toBe('Quita la música');
    expect(trackOf('track')).toBe('musica');
  });
});

describe('cinemática con lo que se ve', () => {
  it('la cámara donde está y las tropas de los jugadores en pantalla, a la vista y haciendo de las del mapa', () => {
    const map = cinematicFromView(doc(), {
      x: 10.04,
      y: 6.5,
      zoom: 1.8,
      units: [
        { kind: 'soldado', owner: 2, x: 13, y: 6.5 },
        { kind: 'soldado', owner: 1, x: 10, y: 6.5 },
        { kind: 'aldeano', owner: 1, x: 11, y: 7 },
        // Los animales de la naturaleza no son tropas.
        { kind: 'ciervo', owner: 0, x: 10, y: 7 },
      ],
    });
    expect(parseMap(map)).toEqual(map);
    const c = map.cinematics[0]!;
    expect(c.actors).toEqual([
      { id: 'soldado-1', kind: 'soldado', team: 'azul', x: 10, y: 6.5, fromMap: true },
      { id: 'aldeano-1', kind: 'aldeano', team: 'azul', x: 11, y: 7, fromMap: true },
      { id: 'soldado-2', kind: 'soldado', team: 'rojo', x: 13, y: 6.5, fromMap: true },
    ]);
    expect(c.events).toEqual([
      { type: 'fade', at: 0, duration: 0, to: 1 },
      { type: 'fade', at: 0, duration: 1, to: 0 },
      { type: 'camera', at: 0, duration: 0, x: 10, y: 6.5, zoom: 2 },
      { type: 'show', at: 0, actor: 'soldado-1' },
      { type: 'show', at: 0, actor: 'aldeano-1' },
      { type: 'show', at: 0, actor: 'soldado-2' },
    ]);
  });

  it('caben 20, las del centro primero; la cámara no sale del mapa', () => {
    const units = Array.from({ length: 30 }, (_, k) => ({
      kind: 'soldado',
      owner: 1,
      x: 0.5 + (k % 15),
      y: k < 15 ? 1.5 : 9.5,
    }));
    const c = cinematicFromView(doc(), { x: -3, y: 1.5, zoom: 1, units }).cinematics[0]!;
    expect(c.actors).toHaveLength(20);
    expect(c.actors[0]).toMatchObject({ x: 0.5, y: 1.5 });
    expect(c.events.find((e) => e.type === 'camera')).toMatchObject({ x: 0, y: 1.5 });
  });

  it('el zoom es el de cinemática más parecido', () => {
    expect(cinematicZoom(0.4)).toBe(0.5);
    expect(cinematicZoom(1)).toBe(1);
    expect(cinematicZoom(2.6)).toBe(3);
    expect(cinematicZoom(9)).toBe(4);
  });

  it('"Lanzarla al empezar" pone un trigger al empezar, si no la lanzaba ya otro', () => {
    const map = launchAtStart(addCinematic(doc()), 'cinematica-1');
    expect(parseMap(map)).toEqual(map);
    expect(map.triggers).toMatchObject([
      {
        name: 'Al empezar: Cinemática 1',
        event: { type: 'start' },
        actions: [{ type: 'cinematic', cinematic: 'cinematica-1' }],
      },
    ]);
    expect(launchersOf(map, 'cinematica-1')).toEqual(['Al empezar: Cinemática 1']);
    expect(launchAtStart(map, 'cinematica-1')).toBe(map);
    expect(launchAtStart(map, 'otra')).toBe(map);
  });

  it('una ilustración nueva: con un nombre sugerido que no se pisa y lo que dice su bloque', () => {
    let map = addCinematic(doc());
    const first = newCinematicEvent(map, 0, 'image', 1)!;
    expect(first).toEqual({
      type: 'image',
      at: 1,
      duration: 5,
      image: 'cine-cinematica-1-imagen-01',
      effect: 'acercar',
      fade: 1,
    });
    map = addEvent(map, 0, first);
    expect(newCinematicEvent(map, 0, 'image', 6)).toMatchObject({
      image: 'cine-cinematica-1-imagen-02',
    });
    expect(suggestedImage({ name: '' }, 'intro', 9)).toBe('mapa-intro-imagen-10');
    expect(eventLabel(map, first)).toBe('Ilustración: cine-cinematica-1-imagen-01 (se acerca)');
    if (first.type !== 'image') throw new Error('no es una ilustración');
    expect(eventLabel(map, { ...first, effect: 'quieta' })).toBe(
      'Ilustración: cine-cinematica-1-imagen-01',
    );
    expect(trackOf('image')).toBe('ilustraciones');
  });
});
