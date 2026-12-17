import { describe, expect, it } from 'vitest';
import { type MapFile, readMap } from '../data/map-format';
import { blankMap } from './map-doc';
import {
  changedFields,
  mapPieces,
  mergeMaps,
  pieceDetail,
  pieceHashes,
  pieceSummary,
  planMerge,
  resolvedChoices,
} from './map-merge';

const trigger = (id: string, name: string, actions = 1) => ({
  id,
  name,
  enabled: true,
  once: true,
  event: { type: 'start' as const },
  conditions: [],
  actions: Array.from({ length: actions }, () => ({ type: 'victory' as const })),
});

function base(): MapFile {
  return readMap({
    ...blankMap({ name: 'El cruce', width: 16, height: 16, terrain: 'h', level: 1 }),
    regions: [{ id: 'puente', name: 'Puente', x: 2, y: 2, width: 3, height: 3 }],
    triggers: [trigger('a', 'Primero'), trigger('b', 'Segundo'), trigger('c', 'Tercero')],
  });
}

describe('juntar dos versiones de un mapa', () => {
  it('parte el mapa en piezas: las enteras y una por cada región, trigger…', () => {
    const keys = [...mapPieces(base()).keys()];
    expect(keys).toEqual(
      expect.arrayContaining(['datos', 'terreno', 'tropas', 'region:puente', 'trigger:b']),
    );
    expect(mapPieces(base()).get('trigger:b')!.label).toBe('Trigger «Segundo»');
  });

  it('las huellas no dependen del orden de las claves', () => {
    const map = base();
    const shuffled = { ...map, triggers: map.triggers.map((t) => ({ ...t, name: t.name })) };
    const reordered = Object.fromEntries(Object.entries(shuffled).reverse()) as MapFile;
    expect(pieceHashes(reordered)).toEqual(pieceHashes(map));
  });

  it('sin base, toda parte distinta se elige; lo igual no sale', () => {
    const mine = { ...base(), description: 'La mía' };
    const theirs = { ...base(), triggers: [...base().triggers, trigger('d', 'Cuarto')] };
    const plan = planMerge(mine, theirs);
    expect(plan.conflicts.map((c) => c.key)).toEqual(['datos', 'trigger:d']);
    expect(plan.conflicts[1]).toMatchObject({ label: 'Trigger «Cuarto»', mine: undefined });
    expect(plan.auto).toEqual({});
  });

  it('con base, lo que solo cambió uno se junta solo y lo que cambiasteis los dos se elige', () => {
    const start = base();
    const hashes = pieceHashes(start);
    const mine: MapFile = {
      ...start,
      description: 'Mía',
      triggers: start.triggers.map((t) => (t.id === 'b' ? { ...t, name: 'Segundo mío' } : t)),
    };
    const theirs: MapFile = {
      ...start,
      units: [{ owner: 1, kind: 'soldado', x: 4, y: 4 }],
      triggers: start.triggers.map((t) => (t.id === 'b' ? { ...t, once: false } : t)),
    };
    const plan = planMerge(mine, theirs, hashes);
    expect(plan.auto).toEqual({ datos: 'mine', tropas: 'theirs' });
    expect(plan).toMatchObject({ mineKept: 1, theirsTaken: 1 });
    expect(plan.conflicts.map((c) => c.key)).toEqual(['trigger:b']);

    // Te quedas con tu trigger: tu descripción, sus tropas y tu nombre del trigger.
    const merged = mergeMaps(mine, theirs, resolvedChoices(plan, { 'trigger:b': 'mine' }));
    expect(merged.description).toBe('Mía');
    expect(merged.units).toHaveLength(1);
    expect(merged.triggers.find((t) => t.id === 'b')).toMatchObject({
      name: 'Segundo mío',
      once: true,
    });
    expect(() => readMap(merged)).not.toThrow();

    // Y con el suyo.
    const other = mergeMaps(mine, theirs, resolvedChoices(plan, { 'trigger:b': 'theirs' }));
    expect(other.triggers.find((t) => t.id === 'b')).toMatchObject({
      name: 'Segundo',
      once: false,
    });
  });

  it('lo añadido o quitado por uno se junta solo; lo tuyo nuevo va detrás de lo que tenía delante', () => {
    const start = base();
    const hashes = pieceHashes(start);
    const mine: MapFile = {
      ...start,
      triggers: [start.triggers[0]!, trigger('mio', 'Mío'), ...start.triggers.slice(1)],
    };
    // La otra quita el primero y añade uno al final.
    const theirs: MapFile = {
      ...start,
      triggers: [...start.triggers.slice(1), trigger('nuevo', 'Nuevo')],
    };
    const plan = planMerge(mine, theirs, hashes);
    expect(plan.conflicts).toEqual([]);
    expect(plan.auto).toEqual({
      'trigger:a': 'theirs',
      'trigger:mio': 'mine',
      'trigger:nuevo': 'theirs',
    });
    const merged = mergeMaps(mine, theirs, plan.auto);
    // El "a" se va (lo quitó la otra), el tuyo se queda donde estaba y el nuevo entra.
    expect(merged.triggers.map((t) => t.id)).toEqual(['mio', 'b', 'c', 'nuevo']);
  });

  it('elegir "no está" quita la parte o no la añade', () => {
    const mine = base();
    const theirs: MapFile = {
      ...base(),
      regions: [],
      triggers: [...base().triggers, trigger('d', 'D')],
    };
    const plan = planMerge(mine, theirs);
    expect(plan.conflicts.map((c) => c.key)).toEqual(['trigger:d', 'region:puente']);
    const merged = mergeMaps(mine, theirs, { 'trigger:d': 'mine', 'region:puente': 'theirs' });
    expect(merged.triggers.map((t) => t.id)).toEqual(['a', 'b', 'c']);
    expect(merged.regions).toEqual([]);
  });

  it('cuenta cada parte en pocas palabras para elegir', () => {
    const map = base();
    const pieces = mapPieces(map);
    expect(pieceSummary('terreno', pieces.get('terreno')!.value)).toBe('16 × 16 casillas');
    expect(pieceSummary('trigger:a', pieces.get('trigger:a')!.value)).toBe(
      '«Primero»: 0 condiciones y 1 acción',
    );
    expect(pieceSummary('region:puente', pieces.get('region:puente')!.value)).toBe(
      '«Puente», en 2, 2 (3 × 3)',
    );
    expect(pieceSummary('trigger:x', undefined)).toBe('No está');
    expect(changedFields(trigger('a', 'Uno'), { ...trigger('a', 'Dos', 2) })).toBe(
      'nombre, acciones',
    );
    expect(changedFields(undefined, trigger('a', 'Uno'))).toBeNull();
    const other = mapPieces({
      ...map,
      terrain: map.terrain.map((r, j) => (j === 0 ? 'a' + r.slice(1) : r)),
    });
    expect(pieceDetail('terreno', pieces.get('terreno')!.value, other.get('terreno')!.value)).toBe(
      '1 casilla distinta y 0 alturas distintas',
    );
  });
});
