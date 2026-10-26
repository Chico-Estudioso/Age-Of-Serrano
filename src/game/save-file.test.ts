import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { mapToWorldOptions, parseMap } from '../data/map-format';
import prueba from '../data/maps/prueba.json';
import { hashWorld } from '../sim/snapshot';
import { createWorld, step } from '../sim/world';
import { exportSave, parseSaveFile, saveFileName } from './save-file';
import { loadSavedWorld, newSave } from './saves';

const rules = rulesFrom(CATALOG);

function game() {
  const world = createWorld(mapToWorldOptions(parseMap(prueba), 1), rules);
  for (let t = 0; t < 40; t++) step(world, rules);
  return {
    world,
    saved: newSave(world, { id: 'prueba', name: 'Misión del Río' }, 1_761_140_700_000, {
      x: 1,
      y: 2,
      zoom: 2,
    }),
  };
}

describe('partidas guardadas en un archivo', () => {
  it('se exportan y se importan con un id nuevo, y la partida sigue igual', () => {
    const { world, saved } = game();
    const back = parseSaveFile(exportSave(saved), 5_000);
    expect(back).toEqual({ ...saved, id: 'partida-5000' });
    expect(hashWorld(loadSavedWorld(back, rules))).toBe(hashWorld(world));
  });

  it('una misión de campaña sigue siéndolo; las de antes, sin campaña', () => {
    const { world } = game();
    const saved = newSave(world, { id: 'la-llegada', name: 'La llegada' }, 1, null, {
      campaign: 'ejemplo',
      index: 0,
    });
    expect(parseSaveFile(exportSave(saved), 2).campaign).toEqual({ campaign: 'ejemplo', index: 0 });
    const old: Partial<typeof saved> = { ...saved };
    delete old.campaign;
    expect(parseSaveFile(exportSave(old as typeof saved), 2).campaign).toBeNull();
  });

  it('el nombre del archivo dice el mapa y cuándo se guardó', () => {
    expect(saveFileName({ name: 'Misión del Río', savedAt: 1_761_140_700_000 })).toBe(
      'mision-del-rio-2025-10-22-1345.json',
    );
    expect(saveFileName({ name: '¡¿?!', savedAt: 0 })).toBe('partida-1970-01-01-0000.json');
  });

  it('dice por qué no vale un archivo', () => {
    const { saved } = game();
    const file = JSON.parse(exportSave(saved)) as Record<string, unknown>;
    expect(() => parseSaveFile('{roto', 1)).toThrow('no es un archivo de partida');
    expect(() => parseSaveFile('{"format":"otra"}', 1)).toThrow('no es una partida guardada');
    expect(() => parseSaveFile(JSON.stringify({ ...file, version: 99 }), 1)).toThrow(
      'versión del juego más nueva',
    );
    expect(() => parseSaveFile(JSON.stringify({ ...file, game: { name: 'x' } }), 1)).toThrow(
      'incompleta',
    );
    const newer = {
      ...file,
      game: { ...saved, snapshot: { ...saved.snapshot, version: saved.snapshot.version + 1 } },
    };
    expect(() => parseSaveFile(JSON.stringify(newer), 1)).toThrow('versión más nueva');
  });
});
