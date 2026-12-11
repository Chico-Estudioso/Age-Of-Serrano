import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import { addObject, blankMap } from './map-doc';
import { addVariable } from './trigger-doc';
import {
  addDefeat,
  addObjective,
  addPlayer,
  addRegion,
  forcesOf,
  freeSide,
  MAX_PLAYERS,
  newObjective,
  objectiveText,
  ownedBy,
  removeDefeat,
  removeObjective,
  removeForce,
  removePlayer,
  removeRegion,
  renameRegion,
  setStartingResource,
  updateDefeat,
  updateInfo,
  updateObjective,
  updatePlayer,
} from './mission-doc';

/** Un mapa con un centro urbano para cada jugador. */
function doc() {
  let map = blankMap({ name: 'Misión', width: 16, height: 16, terrain: 'h', level: 1 });
  map = addObject(map, { list: 'buildings', kind: 'centro-urbano', owner: 1, x: 1, y: 1 }).doc;
  map = addObject(map, { list: 'buildings', kind: 'centro-urbano', owner: 2, x: 12, y: 12 }).doc;
  return addObject(map, { list: 'units', kind: 'aldeano', owner: 2, x: 10.5, y: 10.5 }).doc;
}

describe('jugadores del editor', () => {
  it('añade con el primer número y color libres, hasta ocho', () => {
    let map = addPlayer(doc());
    expect(map.players[2]).toEqual({
      id: 3,
      name: 'Jugador 3',
      team: 'amarillo',
      ai: null,
      race: 'sergones',
      side: 3,
      age: null,
    });
    for (let k = 0; k < 10; k++) map = addPlayer(map);
    expect(map.players).toHaveLength(MAX_PLAYERS);
    expect(new Set(map.players.map((p) => p.team)).size).toBe(MAX_PLAYERS);
    expect(parseMap(map).players).toHaveLength(MAX_PLAYERS);
  });

  it('cambia nombre, color e IA, y los recursos con los que empieza', () => {
    let map = updatePlayer(doc(), 2, {
      name: 'Lobos',
      team: 'gris',
      ai: 'dificil',
      race: 'lohloboh',
    });
    expect(map.players[1]).toEqual({
      id: 2,
      name: 'Lobos',
      team: 'gris',
      ai: 'dificil',
      race: 'lohloboh',
      side: 2,
      age: null,
    });
    map = setStartingResource(map, 2, 'oro', 750.4);
    map = setStartingResource(map, 2, 'madera', 0);
    expect(map.players[1]?.resources).toEqual({ oro: 750, madera: 0 });
    map = setStartingResource(map, 2, 'oro', null);
    map = setStartingResource(map, 2, 'madera', null);
    // Sin ninguno propio, ni siquiera queda la clave: empieza con lo de siempre.
    expect(map.players[1]).not.toHaveProperty('resources');
    map = updatePlayer(map, 2, { age: 'etapa-serrana' });
    expect(map.players[1]?.age).toBe('etapa-serrana');
    expect(parseMap(map)).toEqual(map);
  });

  it('al quitar un jugador se va lo suyo, y siempre queda uno', () => {
    const map = doc();
    expect(ownedBy(map, 2)).toEqual({ units: 1, buildings: 1 });
    const one = removePlayer(map, 2);
    expect(one.players.map((p) => p.id)).toEqual([1]);
    expect(one.buildings).toHaveLength(1);
    expect(one.units).toHaveLength(0);
    expect(removePlayer(one, 1)).toBe(one);
    expect(removePlayer(map, 7)).toBe(map);
  });
});

describe('regiones del editor', () => {
  it('añade, cambia de nombre y quita regiones', () => {
    const first = addRegion(doc(), { i0: 2, j0: 3, i1: 5, j1: 4 });
    expect(first.id).toBe('zona-1');
    expect(first.doc.regions).toEqual([
      { id: 'zona-1', name: 'Zona 1', x: 2, y: 3, width: 4, height: 2 },
    ]);
    const second = addRegion(first.doc, { i0: 0, j0: 0, i1: 0, j1: 0 });
    expect(second.id).toBe('zona-2');
    const renamed = renameRegion(second.doc, 'zona-1', 'El vado');
    expect(renamed.regions[0]?.name).toBe('El vado');
    expect(renamed.regions[0]?.id).toBe('zona-1');
    expect(parseMap(renamed).regions).toHaveLength(2);
    // Se reutiliza el número que quede libre.
    const gone = removeRegion(renamed, 'zona-1');
    expect(addRegion(gone, { i0: 1, j0: 1, i1: 1, j1: 1 }).id).toBe('zona-1');
  });
});

describe('objetivos del editor', () => {
  it('cada tipo sale con lo más probable y el mapa sigue valiendo', () => {
    let map = addVariable(addRegion(doc(), { i0: 6, j0: 6, i1: 8, j1: 8 }).doc, 'reloj');
    for (const type of [
      'conquer',
      'destroy',
      'build',
      'units',
      'gather',
      'reach',
      'survive',
      'variable',
    ] as const) {
      map = addObjective(map, type);
    }
    expect(map.objectives.map((o) => [o.id, o.text])).toEqual([
      ['objetivo-1', 'Derrota a Rival'],
      ['objetivo-2', 'Destruye: Centro urbano de Rival'],
      ['objetivo-3', 'Construye: Casa'],
      ['objetivo-4', 'Entrena: Soldado (5)'],
      ['objetivo-5', 'Reúne 500 de oro'],
      ['objetivo-6', 'Llega a Zona 1'],
      ['objetivo-7', 'Resiste 10 minutos'],
      ['objetivo-8', 'Lleva reloj a al menos 1'],
    ]);
    expect(parseMap(map).objectives).toHaveLength(8);
  });

  it('sin rival, regiones ni variables, no hay objetivos contra nadie, de llegar ni de variable', () => {
    const alone = removePlayer(doc(), 2);
    expect(newObjective(alone, 'conquer')).toBeNull();
    expect(newObjective(alone, 'destroy')).toBeNull();
    expect(newObjective(alone, 'reach')).toBeNull();
    expect(newObjective(alone, 'variable')).toBeNull();
    expect(addObjective(alone, 'reach')).toBe(alone);
  });

  it('el texto que sale solo se rehace al cambiar los datos; el escrito a mano, no', () => {
    let map = addObjective(doc(), 'build');
    const build = map.objectives[0];
    if (build?.type !== 'build') throw new Error('se esperaba construir');
    map = updateObjective(map, 0, { ...build, kind: 'cuartel', count: 2 });
    expect(map.objectives[0]?.text).toBe('Construye: Cuartel (2)');
    map = updateObjective(map, 0, { ...map.objectives[0]!, text: 'Levanta dos cuarteles' });
    const handWritten = map.objectives[0];
    if (handWritten?.type !== 'build') throw new Error('se esperaba construir');
    map = updateObjective(map, 0, { ...handWritten, count: 3 });
    expect(map.objectives[0]?.text).toBe('Levanta dos cuarteles');
  });

  it('al cambiar el nombre de un jugador o una región se rehacen los textos que los nombran', () => {
    let map = addRegion(doc(), { i0: 6, j0: 6, i1: 8, j1: 8 }).doc;
    map = addObjective(map, 'conquer');
    map = addObjective(map, 'reach');
    map = updatePlayer(map, 2, { name: 'Los lobos' });
    map = renameRegion(map, 'zona-1', 'el vado');
    expect(map.objectives.map((o) => o.text)).toEqual(['Derrota a Los lobos', 'Llega a el vado']);
  });

  it('textos de todos los casos', () => {
    const map = addRegion(doc(), { i0: 6, j0: 6, i1: 8, j1: 8 }).doc;
    const base = { id: 'x', text: '', optional: false, hidden: false };
    expect(objectiveText(map, { ...base, type: 'survive', minutes: 1 })).toBe('Resiste 1 minuto');
    expect(objectiveText(map, { ...base, type: 'reach', region: 'zona-1', kind: 'soldado' })).toBe(
      'Llega a Zona 1 con: Soldado',
    );
    expect(objectiveText(map, { ...base, type: 'conquer', player: 5 })).toBe('Derrota a Jugador 5');
    expect(
      objectiveText(map, { ...base, type: 'variable', name: 'reloj', op: '>=', value: 180 }),
    ).toBe('Lleva reloj a al menos 180');
    expect(
      objectiveText(map, { ...base, type: 'variable', name: 'bajas', op: '<', value: 3 }),
    ).toBe('Lleva bajas a menos de 3');
  });

  it('se quitan', () => {
    const map = addObjective(addObjective(doc(), 'gather'), 'survive');
    expect(removeObjective(map, 0).objectives.map((o) => o.type)).toEqual(['survive']);
  });
});

describe('derrota y datos del mapa', () => {
  it('añade, cambia y quita condiciones de derrota', () => {
    let map = addObjective(doc(), 'survive');
    map = addDefeat(map, 'lose');
    map = addDefeat(map, 'timeLimit');
    expect(map.defeat).toEqual([
      { type: 'lose', kind: 'centro-urbano' },
      { type: 'timeLimit', minutes: 30 },
    ]);
    map = updateDefeat(map, 1, { type: 'timeLimit', minutes: 45 });
    expect(map.defeat[1]).toEqual({ type: 'timeLimit', minutes: 45 });
    expect(parseMap(map).defeat).toHaveLength(2);
    expect(removeDefeat(map, 0).defeat).toEqual([{ type: 'timeLimit', minutes: 45 }]);
  });

  it('cambia la descripción, el autor y la niebla', () => {
    const map = updateInfo(doc(), {
      description: 'Una aldea junto al río',
      author: 'M.',
      fog: false,
    });
    expect(map).toMatchObject({ description: 'Una aldea junto al río', author: 'M.', fog: false });
    expect(parseMap(map).fog).toBe(false);
  });
});

describe('bandos y tropas de inicio', () => {
  it('un jugador nuevo va en un bando nuevo o en el que se pida', () => {
    let map = doc();
    expect(freeSide(map)).toBe(3);
    map = addPlayer(map, 1);
    expect(map.players[2]).toMatchObject({ id: 3, side: 1 });
    map = addPlayer(map);
    expect(map.players[3]).toMatchObject({ id: 4, side: 3 });
    map = updatePlayer(map, 4, { side: 2 });
    expect(map.players.map((p) => p.side)).toEqual([1, 2, 1, 2]);
    expect(parseMap(map)).toEqual(map);
  });

  it('con qué empieza cada jugador, agrupado por tipo y con el centro del grupo', () => {
    let map = doc();
    map = addObject(map, { list: 'units', kind: 'aldeano', owner: 2, x: 12.5, y: 10.5 }).doc;
    map = addObject(map, { list: 'units', kind: 'soldado', owner: 2, x: 8.5, y: 8.5 }).doc;
    expect(forcesOf(map, 2)).toEqual([
      { list: 'units', kind: 'aldeano', count: 2, x: 11.5, y: 10.5 },
      { list: 'units', kind: 'soldado', count: 1, x: 8.5, y: 8.5 },
      { list: 'buildings', kind: 'centro-urbano', count: 1, x: 13.5, y: 13.5 },
    ]);
    expect(forcesOf(map, 1)).toEqual([
      { list: 'buildings', kind: 'centro-urbano', count: 1, x: 2.5, y: 2.5 },
    ]);
    // Quitar todas las de un tipo de un jugador (las de los demás se quedan).
    map = addObject(map, { list: 'units', kind: 'aldeano', owner: 1, x: 4.5, y: 4.5 }).doc;
    map = removeForce(map, 2, 'units', 'aldeano');
    expect(forcesOf(map, 2).map((f) => f.kind)).toEqual(['soldado', 'centro-urbano']);
    expect(map.units.filter((u) => u.kind === 'aldeano')).toHaveLength(1);
    map = removeForce(map, 2, 'buildings', 'centro-urbano');
    expect(forcesOf(map, 2).map((f) => f.kind)).toEqual(['soldado']);
  });
});
