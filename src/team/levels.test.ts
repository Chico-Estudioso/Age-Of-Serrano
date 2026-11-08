import { describe, expect, it } from 'vitest';
import { MemoryFirestore } from '../cloud/firestore';
import {
  firestoreLevelStore,
  LEVEL_PART_CHARS,
  type LevelRequest,
  levelFields,
  levelFromDoc,
  levelProblem,
  localLevelMapId,
  MAX_LEVEL_PARTS,
  newLevelId,
  newLevelRequest,
  sortLevels,
  splitText,
} from './levels';

const level = (overrides: Partial<LevelRequest> = {}): LevelRequest => ({
  ...newLevelRequest({
    id: 'nivel-1',
    para: 'ana@x.com',
    name: '  El puerto  ',
    notes: ' Con barcos ',
    origin: 'mapa-7',
    now: 3,
  }),
  ...overrides,
});

describe('los niveles del equipo', () => {
  it('lo que se encarga: nombre y notas limpios, por hacer y sin mapa aún', () => {
    expect(level()).toEqual({
      id: 'nivel-1',
      para: 'ana@x.com',
      nombre: 'El puerto',
      notas: 'Con barcos',
      estado: 'asignado',
      comentario: '',
      respuesta: '',
      origen: 'mapa-7',
      partes: 0,
      actualizada: 3,
    });
    expect(levelFromDoc({ id: 'nivel-1', fields: levelFields(level()) })).toEqual(level());
    expect(levelFromDoc({ id: 'x', fields: { nombre: 'Sin para' } })).toBeNull();
    expect(newLevelId(36 ** 3, 0.5)).toMatch(/^nivel-1000-[0-9a-z]+$/);
    expect(localLevelMapId('nivel-1')).toBe('equipo-nivel-1');
  });

  it('el mapa en trozos; uno demasiado grande no cabe', () => {
    expect(splitText('abcdefg', 3)).toEqual(['abc', 'def', 'g']);
    expect(splitText('')).toEqual(['']);
    expect(levelProblem('')).toMatch(/vacío/);
    expect(levelProblem('x'.repeat(LEVEL_PART_CHARS * MAX_LEVEL_PARTS + 1))).toMatch(
      /demasiado grande/,
    );
    expect(levelProblem('{}')).toBeNull();
  });

  it('lo que hay que hacer, primero', () => {
    const states = ['aceptado', 'enviado', 'asignado', 'cambios'] as const;
    expect(sortLevels(states.map((estado) => level({ estado }))).map((l) => l.estado)).toEqual([
      'cambios',
      'asignado',
      'enviado',
      'aceptado',
    ]);
  });
});

describe('los niveles en Firestore', () => {
  it('encargar, guardar (con trozos que sobran), enviar, pedir cambios, aceptar y quitar', async () => {
    const db = new MemoryFirestore();
    const store = firestoreLevelStore(db);
    const big = JSON.stringify({ name: 'El puerto', terrain: 'h'.repeat(LEVEL_PART_CHARS * 2) });
    await store.assign(level(), big);
    let mine = await store.mine('ana@x.com');
    expect(mine).toHaveLength(1);
    expect(mine[0]!.partes).toBe(3);
    expect(await store.map(mine[0]!)).toBe(big);
    expect(await store.mine('otra@x.com')).toEqual([]);

    // Ana lo deja más pequeño: los trozos que sobran se van.
    const small = JSON.stringify({ name: 'El puerto', terrain: 'hh' });
    await store.save(mine[0]!, small, 5);
    mine = await store.mine('ana@x.com');
    expect(mine[0]).toMatchObject({ partes: 1, actualizada: 5, estado: 'asignado' });
    expect(db.docs.has('niveles/nivel-1/partes/1')).toBe(false);
    expect(await store.map(mine[0]!)).toBe(small);

    await store.send(mine[0]!, small, '  Listo  ', 6);
    expect((await store.all())[0]).toMatchObject({ estado: 'enviado', respuesta: 'Listo' });
    await store.changes('nivel-1', ' Más oro ', 7);
    expect((await store.all())[0]).toMatchObject({ estado: 'cambios', comentario: 'Más oro' });
    await store.accept('nivel-1', 8);
    expect((await store.all())[0]).toMatchObject({ estado: 'aceptado', comentario: '' });

    await store.remove((await store.all())[0]!);
    expect(db.docs.size).toBe(0);
  });

  it('sin mapa en la nube, lo dice', async () => {
    await expect(firestoreLevelStore(new MemoryFirestore()).map(level())).rejects.toThrow(
      'aún no hay mapa',
    );
  });
});
