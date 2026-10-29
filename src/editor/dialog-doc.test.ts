import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import {
  addCharacter,
  addDialog,
  addLine,
  fillAudioNames,
  lineNumberIn,
  recordingScript,
  removeCharacter,
  removeDialog,
  removeLine,
  suggestedAudio,
  updateCharacter,
  updateLine,
} from './dialog-doc';
import { addCinematic, addEvent } from './cinematic-doc';
import { blankMap } from './map-doc';

const doc = () => blankMap({ name: 'La Misión 1', width: 16, height: 16, terrain: 'h', level: 1 });

describe('personajes del editor', () => {
  it('el id sale del nombre, sin repetir ni pisar los del juego', () => {
    let map = addCharacter(doc(), 'La Abuela');
    expect(map.characters).toEqual([{ id: 'la-abuela', name: 'La Abuela', portrait: null }]);
    expect(addCharacter(map, 'la abuela')).toBe(map);
    expect(addCharacter(map, 'Narrador')).toBe(map);
    expect(addCharacter(map, '¡¿?!')).toBe(map);
    map = updateCharacter(map, 'la-abuela', {
      name: 'Abuela Rosa',
      portrait: { unit: 'aldeano', team: 'verde' },
    });
    expect(map.characters[0]).toEqual({
      id: 'la-abuela',
      name: 'Abuela Rosa',
      portrait: { unit: 'aldeano', team: 'verde' },
    });
    expect(parseMap(map).characters).toHaveLength(1);
    expect(removeCharacter(map, 'la-abuela').characters).toEqual([]);
  });
});

describe('diálogos del editor', () => {
  it('añade diálogos y líneas, las cambia y las quita (la última no)', () => {
    let map = addCharacter(addDialog(doc()), 'Vigía');
    expect(map.dialogs[0]).toEqual({
      id: 'dialogo-1',
      name: 'Diálogo 1',
      lines: [{ character: 'narrador', text: 'Escribe aquí lo que dice', audio: null }],
    });
    map = updateLine(map, 0, 0, {
      character: 'vigia',
      text: '¡Enemigos!',
      audio: 'la-mision-1-dialogo-1-01',
    });
    map = addLine(map, 0);
    // La nueva, del mismo que la anterior.
    expect(map.dialogs[0]!.lines[1]).toEqual({ character: 'vigia', text: '…', audio: null });
    expect(parseMap(map).dialogs[0]!.lines).toHaveLength(2);
    map = removeLine(map, 0, 0);
    expect(map.dialogs[0]!.lines).toHaveLength(1);
    expect(removeLine(map, 0, 0)).toBe(map);
    expect(addDialog(map).dialogs.map((d) => d.id)).toEqual(['dialogo-1', 'dialogo-2']);
    expect(removeDialog(map, 0).dialogs).toEqual([]);
  });

  it('sugiere un nombre estable para el audio de cada línea', () => {
    expect(suggestedAudio(doc(), 'intro', 0)).toBe('la-mision-1-intro-01');
    expect(suggestedAudio(doc(), 'intro', 11)).toBe('la-mision-1-intro-12');
  });
});

describe('voces del editor', () => {
  it('pone los nombres sugeridos solo a las líneas sin audio', () => {
    let map = addLine(addDialog(doc()), 0);
    map = updateLine(map, 0, 1, { character: 'narrador', text: 'Dos', audio: 'mi-voz' });
    expect(fillAudioNames(map).dialogs[0]!.lines.map((l) => l.audio)).toEqual([
      'la-mision-1-dialogo-1-01',
      'mi-voz',
    ]);
  });

  it('también a las líneas de las cinemáticas, numeradas entre ellas', () => {
    let map = addCinematic(doc());
    const line = (at: number, audio: string | null) =>
      ({ type: 'line', at, duration: 2, character: 'narrador', text: `En ${at}`, audio }) as const;
    map = addEvent(map, 0, line(4, null));
    map = addEvent(map, 0, line(1, 'propia'));
    map = addEvent(map, 0, line(2, null));
    const audios = fillAudioNames(map).cinematics[0]!.events.flatMap((e) =>
      e.type === 'line' ? [e.audio] : [],
    );
    expect(audios).toEqual([
      'la-mision-1-cinematica-1-01',
      'propia',
      'la-mision-1-cinematica-1-03',
    ]);
    expect(lineNumberIn(map.cinematics[0]!, 5)).toBe(2);
    // En el guion, en el orden en que suenan.
    expect(recordingScript(map)).toContain(
      [
        '== Cinemática: Cinemática 1 ==',
        'propia.m4a  Narrador: En 1',
        '(solo subtítulo)  Narrador: En 2',
        '(solo subtítulo)  Narrador: En 4',
      ].join('\n'),
    );
  });

  it('el guion dice el archivo, quién y qué de cada línea', () => {
    let map = addCharacter(addLine(addDialog(doc()), 0), 'Vigía');
    map = updateLine(map, 0, 1, { character: 'vigia', text: '¡Humo!', audio: 'humo' });
    expect(recordingScript(map)).toBe(
      [
        'Guion de voces: La Misión 1',
        '',
        '== Diálogo 1 ==',
        '(solo subtítulo)  Narrador: Escribe aquí lo que dice',
        'humo.m4a  Vigía: ¡Humo!',
        '',
      ].join('\n'),
    );
  });
});
