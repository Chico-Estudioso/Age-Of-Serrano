import { describe, expect, it } from 'vitest';
import type { MapFile } from '../data/map-format';
import { addCinematic, addEvent, launchAtStart, newCinematicEvent } from './cinematic-doc';
import type { CampaignDraft } from './campaign-doc';
import {
  addableMaps,
  audioText,
  campaignSteps,
  removeStep,
  stepsReady,
  stepsText,
} from './campaign-steps';
import { addCharacter, addDialog, updateLine } from './dialog-doc';
import { type LibraryMap, readLibraryMap } from './library';
import { blankMap } from './map-doc';

const info = (id: string, name: string) => ({ id, name, width: 16, height: 16, savedAt: 1 });

function blank(name: string): MapFile {
  return blankMap({ name, width: 16, height: 16, terrain: 'h', level: 1 });
}

/** Una misión con un diálogo de dos líneas (una con voz) y música. */
function mission(name: string): MapFile {
  let map = addCharacter(addDialog(blank(name)), 'Abuela');
  map = updateLine(map, 0, 0, { character: 'abuela', text: 'Hola', audio: 'abuela-01' });
  return {
    ...map,
    dialogs: [
      {
        ...map.dialogs[0]!,
        lines: [...map.dialogs[0]!.lines, { character: 'abuela', text: 'Adiós', audio: null }],
      },
    ],
    music: { kind: 'track', track: 'calma', volume: 0.8 },
  };
}

/** Una escena: una cinemática al empezar, con una ilustración. */
function scene(name: string): MapFile {
  let map = addCinematic(blank(name));
  const id = map.cinematics[0]!.id;
  map = addEvent(map, 0, newCinematicEvent(map, 0, 'line', 1)!);
  map = launchAtStart(map, id);
  const c = map.cinematics[0]!;
  return {
    ...map,
    cinematics: [
      {
        ...c,
        events: [
          ...c.events,
          { type: 'image', at: 0, duration: 3, image: 'mapa-viejo', effect: 'quieta', fade: 1 },
        ],
      },
    ],
  };
}

function library(): LibraryMap[] {
  return [
    readLibraryMap(info('a', 'La granja'), mission('La granja')),
    readLibraryMap(info('b', 'Años después'), scene('Años después')),
    readLibraryMap(info('c', 'El puente'), mission('El puente')),
    readLibraryMap(info('d', 'Vacía'), blank('Vacía')),
  ];
}

function draft(patch: Partial<CampaignDraft> = {}): CampaignDraft {
  return {
    id: 'durotan',
    name: 'Durotan',
    description: '',
    author: '',
    missions: ['a', 'b', 'c'],
    village: ['c'],
    scenes: ['b'],
    ...patch,
  };
}

describe('los pasos de una campaña en el panel', () => {
  it('numera solo las misiones y dice qué es cada paso', () => {
    const steps = campaignSteps(draft(), library(), () => false);
    expect(steps.map((s) => [s.name, s.label, s.scene, s.village])).toEqual([
      ['La granja', 'Misión 1', false, false],
      ['Años después', 'Escena', true, false],
      ['El puente', 'Misión 2', false, true],
    ]);
    expect(stepsText(steps)).toBe('2 misiones y 1 escena');
    expect(stepsText([])).toBe('Sin misiones');
    expect(stepsReady(steps)).toBe(true);
  });

  it('cuenta las voces que faltan en este navegador, la música y las ilustraciones', () => {
    const none = campaignSteps(draft(), library(), () => false);
    expect(none[0]).toMatchObject({ lines: 2, linesWithoutVoice: 2 });
    expect(none[0]!.music).toEqual(['musica/calma.m4a']);
    expect(none[1]!.illustrations).toEqual(['ilustraciones/mapa-viejo.jpg']);
    // Con la voz de la abuela guardada (la dicen las dos misiones), falta la línea sin audio.
    const stored = new Set(['voces/abuela-01.m4a']);
    const some = campaignSteps(draft(), library(), (p) => stored.has(p));
    expect(some[0]!.linesWithoutVoice).toBe(1);
    expect(audioText(some)).toBe('Voces: 2 de 5 líneas · 1 música · 1 ilustración');
    expect(audioText(campaignSteps(draft({ missions: ['d'] }), library(), () => true))).toBe(
      'Sin líneas con voz',
    );
  });

  it('no se puede jugar con un mapa que ya no está o una escena sin cinemática', () => {
    const gone = campaignSteps(draft({ missions: ['a', 'x'] }), library(), () => false);
    expect(gone[1]).toMatchObject({ name: null, label: 'Misión 2' });
    expect(stepsReady(gone)).toBe(false);
    const empty = campaignSteps(draft({ missions: ['d'], scenes: ['d'] }), library(), () => false);
    expect(empty[0]!.sceneWithoutCinematic).toBe(true);
    expect(stepsReady(empty)).toBe(false);
    expect(stepsReady([])).toBe(false);
  });

  it('se pueden añadir los mapas guardados que no están ya', () => {
    expect(addableMaps(draft(), library()).map((m) => m.id)).toEqual(['d']);
    const unreadable = readLibraryMap(info('e', 'Rota'), { hola: 1 });
    expect(addableMaps(draft({ missions: [] }), [unreadable])).toEqual([]);
  });

  it('al quitar un paso se olvidan sus marcas de escena y aldea', () => {
    const d = draft();
    expect(removeStep(d, 2)).toMatchObject({ missions: ['a', 'b'], village: [], scenes: ['b'] });
    expect(removeStep(d, 1)).toMatchObject({ missions: ['a', 'c'], village: ['c'], scenes: [] });
    expect(removeStep(d, 9)).toBe(d);
  });
});
