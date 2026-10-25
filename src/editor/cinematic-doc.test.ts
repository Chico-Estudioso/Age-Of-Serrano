import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import {
  addActor,
  addCinematic,
  addEvent,
  eventLabel,
  moveEvent,
  newCinematicEvent,
  removeActor,
  removeCinematic,
  removeEvent,
  snapTime,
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
      { id: 'el-vigia', kind: 'soldado', team: 'azul', x: 8.5, y: 8.5 },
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
    expect(parseMap(map).cinematics[0]!.events).toHaveLength(3 + 9);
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
  });
});
