import { describe, expect, it } from 'vitest';
import type { MapFile } from '../data/map-format';
import { addCinematic, addEvent, launchAtStart, newCinematicEvent } from './cinematic-doc';
import { addCharacter, addDialog, updateLine } from './dialog-doc';
import {
  applyTexts,
  cinematicRows,
  clock,
  copyName,
  type LibraryMap,
  mapStats,
  mediaUsage,
  lineTexts,
  readLibraryMap,
  setLineAudio,
  setLineText,
  sizeText,
  statsText,
  voiceLines,
} from './library';
import { blankMap } from './map-doc';

const info = (id: string, name: string) => ({ id, name, width: 16, height: 16, savedAt: 1 });

function mission(): MapFile {
  let map = blankMap({ name: 'La aldea', width: 16, height: 16, terrain: 'h', level: 1 });
  map = addCharacter(addDialog(map), 'Abuela');
  map = updateLine(map, 0, 0, { character: 'abuela', text: 'Hola', audio: 'la-aldea-01' });
  map = addCinematic(map);
  const id = map.cinematics[0]!.id;
  map = addEvent(map, 0, newCinematicEvent(map, 0, 'line', 3)!);
  return {
    ...launchAtStart(map, id),
    objectives: [
      {
        id: 'aguantar',
        type: 'survive',
        minutes: 2,
        text: 'Aguanta',
        hidden: false,
        optional: false,
      },
    ],
  };
}

function library(map: MapFile = mission()): LibraryMap[] {
  return [readLibraryMap(info('mapa-1', map.name), map)];
}

describe('lo que el panel sabe de los mapas guardados', () => {
  it('lee un mapa que se puede jugar, uno con problemas y uno que no se abre', () => {
    const ok = readLibraryMap(info('a', 'A'), mission());
    expect(ok.map?.name).toBe('La aldea');
    expect(ok.problems).toEqual([]);

    const bad = mission();
    bad.terrain = bad.terrain.map((row) => row.replace(/^./, 'ñ'));
    const broken = readLibraryMap(info('b', 'B'), bad);
    expect(broken.map).not.toBeNull();
    expect(broken.problems[0]).toMatch(/Terreno desconocido/);

    const unreadable = readLibraryMap(info('c', 'C'), { hola: 1 });
    expect(unreadable.map).toBeNull();
    expect(unreadable.problems.length).toBeGreaterThan(0);
  });

  it('cuenta lo que tiene un mapa y lo dice en palabras', () => {
    const stats = mapStats(mission());
    expect(stats).toMatchObject({
      mission: true,
      cinematics: 1,
      dialogs: 1,
      lines: 2,
      triggers: 1,
    });
    expect(statsText(stats)).toBe('Misión · 1 cinemática · 1 diálogo · 2 líneas · 1 trigger');
    const free = blankMap({ name: 'Libre', width: 16, height: 16, terrain: 'h', level: 1 });
    expect(statsText(mapStats(free))).toBe('Mapa libre');
  });

  it('pone "(copia)" al duplicar sin repetir nombre', () => {
    expect(copyName('Valle', [])).toBe('Valle (copia)');
    expect(copyName('Valle', ['Valle (copia)'])).toBe('Valle (copia 2)');
    expect(copyName('Valle (copia)', ['Valle (copia)'])).toBe('Valle (copia 2)');
  });

  it('lista las cinemáticas con su duración, sus voces y quién las lanza', () => {
    const [row] = cinematicRows(library());
    expect(row).toMatchObject({ mapId: 'mapa-1', mapName: 'La aldea', lines: 1, voices: [] });
    expect(row!.seconds).toBeGreaterThan(0);
    expect(row!.launchers).toHaveLength(1);
  });

  it('lista las líneas de diálogos y cinemáticas, con o sin nombre de audio', () => {
    const lines = voiceLines(library());
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({
      character: 'Abuela',
      text: 'Hola',
      audio: 'la-aldea-01',
      place: 'Diálogo «Diálogo 1», línea 1',
      ref: { kind: 'dialog', index: 0, line: 0 },
    });
    expect(lines[1]!.audio).toBeNull();
    expect(lines[1]!.place).toMatch(/^Cinemática «.+», línea 1 \(0:0\d\)$/);
    expect(lines[1]!.suggested).toMatch(/^la-aldea-/);
  });

  it('pone nombre de audio a una línea de diálogo o de cinemática', () => {
    const map = mission();
    const [dialog, cinematic] = voiceLines(library(map));
    const a = setLineAudio(map, dialog!.ref, 'otra');
    expect(a.dialogs[0]!.lines[0]!.audio).toBe('otra');
    const b = setLineAudio(map, cinematic!.ref, 'nueva');
    expect(voiceLines(library(b))[1]!.audio).toBe('nueva');
    // El mapa de antes no cambia.
    expect(map.dialogs[0]!.lines[0]!.audio).toBe('la-aldea-01');
  });

  it('cambia el texto de una línea y pone textos por nombre de audio', () => {
    const map = setLineAudio(mission(), voiceLines(library())[1]!.ref, 'la-aldea-cine-01');
    const [dialog, cinematic] = voiceLines(library(map));
    const a = setLineText(map, dialog!.ref, 'Buenos días');
    expect(a.dialogs[0]!.lines[0]).toMatchObject({ text: 'Buenos días', audio: 'la-aldea-01' });
    const b = setLineText(a, cinematic!.ref, 'Mirad allí');
    expect(voiceLines(library(b)).map((l) => l.text)).toEqual(['Buenos días', 'Mirad allí']);
    expect(map.dialogs[0]!.lines[0]!.text).toBe('Hola');
    expect([...lineTexts(b)]).toEqual([
      ['la-aldea-01', 'Buenos días'],
      ['la-aldea-cine-01', 'Mirad allí'],
    ]);
    // Solo cambian las líneas cuyo nombre de audio está en la lista.
    const c = applyTexts(map, { 'la-aldea-cine-01': 'Otra cosa', 'no-esta': 'Nada' });
    expect(voiceLines(library(c)).map((l) => l.text)).toEqual(['Hola', 'Otra cosa']);
  });

  it('dice qué mapas usan cada voz', () => {
    const usage = mediaUsage(library());
    expect(usage.get('voces/la-aldea-01.m4a')).toEqual(['La aldea']);
  });

  it('escribe tiempos y tamaños', () => {
    expect(clock(4.4)).toBe('0:04');
    expect(clock(90)).toBe('1:30');
    expect(sizeText(300)).toBe('1 KB');
    expect(sizeText(450 * 1024)).toBe('450 KB');
    expect(sizeText(1.4 * 1024 * 1024)).toBe('1,4 MB');
  });
});
