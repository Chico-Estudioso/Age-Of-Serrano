import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import {
  addObject,
  blankMap,
  brushArea,
  cornerFor,
  cornerLevel,
  flattenCorners,
  formationSpots,
  mergeAreas,
  moveObject,
  objectOf,
  objectProblem,
  objectsNear,
  paintTerrain,
  raiseCorners,
  removeObject,
  resizedSize,
  resizeMap,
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

describe('cambiar el tamaño del mapa', () => {
  const none = { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 };

  it('añade casillas por los lados elegidos y lo de antes sigue en su sitio', () => {
    let map = paintTerrain(doc(), { i0: 0, j0: 0, i1: 0, j1: 0 }, 't');
    map = raiseCorners(map, { i0: 9, j0: 7, i1: 9, j1: 7 }, 2);
    map = addObject(map, { list: 'units', kind: 'aldeano', owner: 1, x: 2.5, y: 3.25 }).doc;
    map = addObject(map, { list: 'buildings', kind: 'casa', owner: 1, x: 4, y: 4 }).doc;
    map = addObject(map, { list: 'nodes', kind: 'arbol', x: 9, y: 0 }).doc;
    const { doc: big, report } = resizeMap(
      map,
      { ...none, topLeft: 2, topRight: 3, bottomRight: 1 },
      'a',
    );
    expect(parseMap(big)).toEqual(big);
    expect(resizedSize(map, { ...none, topLeft: 2, topRight: 3, bottomRight: 1 })).toEqual({
      width: 13,
      height: 11,
    });
    expect([big.width, big.height]).toEqual([13, 11]);
    // Lo nuevo, del terreno elegido; lo de antes, corrido 2 y 3 casillas.
    expect(big.terrain[0]).toBe('aaaaaaaaaaaaa');
    expect(big.terrain[3]).toBe('aathhhhhhhhha');
    // Las esquinas nuevas siguen la altura del borde: sin escalones.
    expect(cornerLevel(big, 12, 11)).toBe(3);
    expect(cornerLevel(big, 13, 11)).toBe(3);
    expect(cornerLevel(big, 0, 0)).toBe(1);
    expect(big.units[0]).toMatchObject({ x: 4.5, y: 6.25 });
    expect(big.buildings[0]).toMatchObject({ x: 6, y: 7 });
    expect(big.nodes[0]).toMatchObject({ x: 11, y: 3 });
    expect(report).toEqual({
      removed: { units: 0, buildings: 0, nodes: 0 },
      regions: [],
      points: 0,
    });
  });

  it('sin terreno elegido, lo nuevo sigue el del borde', () => {
    const map = paintTerrain(doc(), { i0: 9, j0: 0, i1: 9, j1: 7 }, 'p');
    const { doc: big } = resizeMap(map, { ...none, bottomRight: 2 }, null);
    expect(big.terrain.every((row) => row.endsWith('ppp'))).toBe(true);
  });

  it('al quitar casillas, quita lo que se queda fuera y recorta regiones y puntos', () => {
    let map = blankMap({ name: 'Nuevo', width: 12, height: 10, terrain: 'h', level: 1 });
    map = addObject(map, { list: 'units', kind: 'aldeano', owner: 1, x: 0.5, y: 0.5 }).doc;
    map = addObject(map, { list: 'units', kind: 'aldeano', owner: 1, x: 5.5, y: 5.5 }).doc;
    map = addObject(map, { list: 'buildings', kind: 'casa', owner: 1, x: 1, y: 4 }).doc;
    map = addObject(map, { list: 'nodes', kind: 'arbol', x: 8, y: 9 }).doc;
    map = {
      ...map,
      regions: [
        { id: 'r1', name: 'Claro', x: 0, y: 0, width: 4, height: 2 },
        { id: 'r2', name: 'Esquina', x: 0, y: 9, width: 1, height: 1 },
        { id: 'r3', name: 'Centro', x: 4, y: 3, width: 2, height: 2 },
      ],
      cinematics: [
        {
          id: 'intro',
          name: '',
          actors: [{ id: 'a', kind: 'aldeano', team: 'azul', x: 0.5, y: 3, fromMap: false }],
          events: [
            { type: 'camera', at: 0, duration: 0, x: 11, y: 9, zoom: 1 },
            { type: 'show', at: 0, actor: 'a' },
          ],
        },
      ],
    };
    const { doc: small, report } = resizeMap(map, { ...none, topLeft: -2, bottomLeft: -2 }, 'h');
    expect(parseMap(small)).toEqual(small);
    expect([small.width, small.height]).toEqual([10, 8]);
    expect(small.units).toEqual([{ owner: 1, kind: 'aldeano', x: 3.5, y: 5.5 }]);
    expect(small.buildings).toEqual([]);
    expect(small.nodes).toEqual([]);
    expect(report.removed).toEqual({ units: 1, buildings: 1, nodes: 1 });
    // Recortada; pasada al borde (no se queda sin región ningún trigger); igual.
    expect(small.regions).toEqual([
      { id: 'r1', name: 'Claro', x: 0, y: 0, width: 2, height: 2 },
      { id: 'r2', name: 'Esquina', x: 0, y: 7, width: 1, height: 1 },
      { id: 'r3', name: 'Centro', x: 2, y: 3, width: 2, height: 2 },
    ]);
    expect(report.regions).toEqual(['Claro', 'Esquina']);
    // El actor y la cámara, que se quedaban fuera, pasan al borde.
    expect(small.cinematics[0]!.actors[0]).toMatchObject({ x: 0, y: 3 });
    expect(small.cinematics[0]!.events[0]).toMatchObject({ x: 9, y: 8 });
    expect(report.points).toBe(2);
  });

  it('no deja un mapa más pequeño de 8 ni más grande de 256', () => {
    expect(() => resizeMap(doc(), { ...none, topLeft: -3 }, 'h')).toThrow(/de 8 a 256/);
    expect(() => resizeMap(doc(), { ...none, bottomLeft: 249 }, 'h')).toThrow(/de 8 a 256/);
    const { doc: max } = resizeMap(
      doc(),
      { ...none, topLeft: 123, bottomRight: 123, bottomLeft: 248 },
      'h',
    );
    expect([max.width, max.height]).toEqual([256, 256]);
    expect(parseMap(max)).toEqual(max);
  });
});

describe('poner varias a la vez', () => {
  it('en formación: filas de √n a 0,75 casillas alrededor del punto, a cuartos de casilla', () => {
    const map = doc();
    expect(formationSpots(map, 5, 4, 1)).toEqual([{ x: 5, y: 4 }]);
    const four = formationSpots(map, 5, 4, 4);
    expect(four).toEqual([
      { x: 4.75, y: 3.75 },
      { x: 5.5, y: 3.75 },
      { x: 4.75, y: 4.5 },
      { x: 5.5, y: 4.5 },
    ]);
    expect(formationSpots(map, 5, 4, 10)).toHaveLength(10);
    // Junto al borde, dentro del mapa.
    for (const p of formationSpots(map, 0.2, 0.2, 9)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
    }
  });
});
