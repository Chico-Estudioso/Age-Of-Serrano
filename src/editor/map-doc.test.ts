import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import {
  addObject,
  blankMap,
  brushArea,
  cornerFor,
  cornerLevel,
  flattenCorners,
  mergeAreas,
  moveObject,
  objectOf,
  objectProblem,
  objectsNear,
  paintTerrain,
  raiseCorners,
  removeObject,
  unitSpot,
} from './map-doc';

const doc = () => blankMap({ name: 'Nuevo', width: 10, height: 8, terrain: 'h', level: 1 });

describe('documento del editor', () => {
  it('un mapa nuevo es válido, del tamaño pedido, con dos jugadores', () => {
    const map = doc();
    expect(parseMap(map)).toEqual(map);
    expect(map.terrain).toHaveLength(8);
    expect(map.terrain[0]).toBe('hhhhhhhhhh');
    expect(map.heights).toHaveLength(9);
    expect(map.heights[0]).toBe('11111111111');
    expect(map.players.map((p) => p.team)).toEqual(['azul', 'rojo']);
  });

  it('el pincel cubre un cuadrado centrado y no se sale del mapa', () => {
    const map = doc();
    expect(brushArea(map, 5, 4, 1)).toEqual({ i0: 5, j0: 4, i1: 5, j1: 4 });
    expect(brushArea(map, 5, 4, 3)).toEqual({ i0: 4, j0: 3, i1: 6, j1: 5 });
    expect(brushArea(map, 0, 0, 5)).toEqual({ i0: 0, j0: 0, i1: 2, j1: 2 });
    expect(brushArea(map, 9, 7, 3)).toEqual({ i0: 8, j0: 6, i1: 9, j1: 7 });
    expect(brushArea(map, 20, 20, 1)).toBeNull();
  });

  it('pintar terreno cambia solo la zona y no toca el original', () => {
    const map = doc();
    const painted = paintTerrain(map, { i0: 2, j0: 1, i1: 3, j1: 2 }, 'p');
    expect(painted.terrain[0]).toBe('hhhhhhhhhh');
    expect(painted.terrain[1]).toBe('hhpphhhhhh');
    expect(painted.terrain[2]).toBe('hhpphhhhhh');
    expect(map.terrain[1]).toBe('hhhhhhhhhh');
    // Pintar lo que ya está así devuelve el mismo mapa (nada que deshacer).
    expect(paintTerrain(painted, { i0: 2, j0: 1, i1: 2, j1: 1 }, 'p')).toBe(painted);
  });

  it('subir, bajar y allanar las esquinas de una zona, entre 0 y 9', () => {
    const map = doc();
    const up = raiseCorners(map, { i0: 1, j0: 1, i1: 1, j1: 1 }, 1);
    // Una casilla tiene cuatro esquinas.
    expect([
      cornerLevel(up, 1, 1),
      cornerLevel(up, 2, 1),
      cornerLevel(up, 1, 2),
      cornerLevel(up, 2, 2),
    ]).toEqual([2, 2, 2, 2]);
    expect(cornerLevel(up, 3, 1)).toBe(1);
    const down = raiseCorners(map, { i0: 0, j0: 0, i1: 9, j1: 7 }, -5);
    expect(down.heights.every((row) => /^0+$/.test(row))).toBe(true);
    const top = raiseCorners(map, { i0: 0, j0: 0, i1: 0, j1: 0 }, 20);
    expect(cornerLevel(top, 0, 0)).toBe(9);
    const flat = flattenCorners(up, { i0: 0, j0: 0, i1: 9, j1: 7 }, 4);
    expect(flat.heights.every((row) => /^4+$/.test(row))).toBe(true);
    expect(parseMap(flat).heights).toEqual(flat.heights);
  });

  it('las zonas se unen en la que las contiene', () => {
    expect(mergeAreas(null, { i0: 1, j0: 2, i1: 3, j1: 4 })).toEqual({
      i0: 1,
      j0: 2,
      i1: 3,
      j1: 4,
    });
    expect(mergeAreas({ i0: 1, j0: 2, i1: 3, j1: 4 }, { i0: 0, j0: 3, i1: 5, j1: 3 })).toEqual({
      i0: 0,
      j0: 2,
      i1: 5,
      j1: 4,
    });
  });

  it('pone, mueve y quita unidades, edificios y recursos sin tocar el original', () => {
    const map = doc();
    const town = addObject(map, { list: 'buildings', kind: 'casa', owner: 1, x: 2, y: 2 });
    expect(town.ref).toEqual({ list: 'buildings', index: 0 });
    const tree = addObject(town.doc, { list: 'nodes', kind: 'arbol', x: 6, y: 1 });
    const unit = addObject(tree.doc, { list: 'units', kind: 'aldeano', owner: 1, x: 5.5, y: 5.5 });
    const full = unit.doc;
    expect(map.buildings).toEqual([]);
    expect(full.buildings).toEqual([{ owner: 1, kind: 'casa', x: 2, y: 2 }]);
    expect(full.nodes).toEqual([{ kind: 'arbol', x: 6, y: 1 }]);
    expect(full.units).toEqual([{ owner: 1, kind: 'aldeano', x: 5.5, y: 5.5 }]);
    expect(parseMap(full)).toEqual(full);

    const moved = moveObject(full, unit.ref, 8.25, 7);
    expect(objectOf(moved, unit.ref)).toEqual({ kind: 'aldeano', owner: 1, x: 8.25, y: 7 });
    expect(objectOf(full, unit.ref)?.x).toBe(5.5);
    // Llevarlo a donde ya está no cambia nada.
    expect(moveObject(full, tree.ref, 6, 1)).toBe(full);
    expect(objectOf(full, tree.ref)).toEqual({ kind: 'arbol', owner: null, x: 6, y: 1 });

    const gone = removeObject(full, town.ref);
    expect(gone.buildings).toEqual([]);
    expect(gone.nodes).toHaveLength(1);
    expect(objectOf(gone, town.ref)).toBeNull();
  });

  it('dice por qué algo está mal puesto, con las mismas reglas que el juego', () => {
    // Agua profunda en la columna 9.
    const map = paintTerrain(doc(), { i0: 9, j0: 0, i1: 9, j1: 7 }, 'p');
    const house = addObject(map, { list: 'buildings', kind: 'casa', owner: 1, x: 2, y: 2 });
    expect(objectProblem(house.doc, house.ref)).toBeNull();
    const wet = addObject(map, { list: 'buildings', kind: 'casa', owner: 1, x: 8, y: 2 });
    expect(objectProblem(wet.doc, wet.ref)).toMatch(/está sobre agua profunda \(9, 2\)/);
    const wild = addObject(map, { list: 'buildings', kind: 'casa', owner: 0, x: 2, y: 2 });
    expect(objectProblem(wild.doc, wild.ref)).toBe('Los edificios tienen que ser de un jugador');
    // Lo que pisa a otro tiene el problema, y el otro también (para marcar los dos).
    const tree = addObject(house.doc, { list: 'nodes', kind: 'arbol', x: 3, y: 3 });
    expect(objectProblem(tree.doc, tree.ref)).toMatch(/pisa Edificio 0 \(casa\)/);
    expect(objectProblem(tree.doc, house.ref)).toMatch(/pisa Edificio 0 \(casa\)/);
    const villager = addObject(house.doc, {
      list: 'units',
      kind: 'aldeano',
      owner: 1,
      x: 2.5,
      y: 2.5,
    });
    expect(objectProblem(villager.doc, villager.ref)).toMatch(/encima de Edificio 0/);
    const boat = addObject(map, { list: 'units', kind: 'galera', owner: 1, x: 2.5, y: 2.5 });
    expect(objectProblem(boat.doc, boat.ref)).toMatch(/no transitable/);
    const goat = addObject(map, { list: 'units', kind: 'cabra', owner: 0, x: 4.5, y: 4.5 });
    expect(objectProblem(goat.doc, goat.ref)).toBeNull();
    const soldier = addObject(map, { list: 'units', kind: 'soldado', owner: 0, x: 4.5, y: 4.5 });
    expect(objectProblem(soldier.doc, soldier.ref)).toMatch(/solo los animales/);
  });

  it('lo grande se centra en el ratón como en el juego y las unidades van a cuartos de casilla', () => {
    expect(cornerFor(3, 3, 10.2, 10.9)).toEqual({ x: 9, y: 9 });
    expect(cornerFor(2, 2, 10.2, 10.9)).toEqual({ x: 9, y: 10 });
    expect(cornerFor(1, 1, 10.2, 10.9)).toEqual({ x: 10, y: 10 });
    const map = doc();
    expect(unitSpot(map, 3.13, 4.9)).toEqual({ x: 3.25, y: 5 });
    expect(unitSpot(map, 9.99, -1)).toEqual({ x: 9.75, y: 0 });
  });

  it('sabe si hay algo encima de una zona (para moverlo con las alturas)', () => {
    const map = addObject(doc(), { list: 'buildings', kind: 'casa', owner: 1, x: 2, y: 2 }).doc;
    // La casa ocupa de (2, 2) a (3, 3): sus esquinas van de (2, 2) a (4, 4).
    expect(objectsNear(map, { i0: 4, j0: 4, i1: 5, j1: 5 })).toBe(true);
    expect(objectsNear(map, { i0: 1, j0: 1, i1: 1, j1: 1 })).toBe(true);
    expect(objectsNear(map, { i0: 0, j0: 0, i1: 0, j1: 0 })).toBe(false);
    expect(objectsNear(map, { i0: 5, j0: 5, i1: 8, j1: 7 })).toBe(false);
  });
});
