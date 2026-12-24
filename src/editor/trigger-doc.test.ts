import { describe, expect, it } from 'vitest';
import { parseMap } from '../data/map-format';
import { addObject, blankMap } from './map-doc';
import { addObjective, addRegion } from './mission-doc';
import {
  addTrigger,
  addVariable,
  type MapTrigger,
  moveTrigger,
  newAction,
  newCondition,
  newEvent,
  removeTrigger,
  removeVariable,
  setVariableValue,
  triggerSummary,
  musicWords,
  updateTrigger,
  variableName,
} from './trigger-doc';

/** Un mapa con un centro urbano por jugador y una región. */
function doc() {
  let map = blankMap({ name: 'Triggers', width: 16, height: 16, terrain: 'h', level: 1 });
  map = addObject(map, { list: 'buildings', kind: 'centro-urbano', owner: 1, x: 1, y: 1 }).doc;
  map = addObject(map, { list: 'buildings', kind: 'centro-urbano', owner: 2, x: 12, y: 12 }).doc;
  return addRegion(map, { i0: 6, j0: 6, i1: 8, j1: 8 }).doc;
}

describe('variables del editor', () => {
  it('los nombres pasan a minúsculas sin tildes ni signos, y no se repiten', () => {
    expect(variableName('Oleadas Vencidas!')).toBe('oleadas-vencidas');
    let map = addVariable(doc(), 'Oleadas');
    expect(map.variables).toEqual({ oleadas: 0 });
    expect(addVariable(map, 'oleadas')).toBe(map);
    expect(addVariable(map, '¿?')).toBe(map);
    map = setVariableValue(map, 'oleadas', 3);
    expect(map.variables).toEqual({ oleadas: 3 });
    expect(setVariableValue(map, 'otra', 1)).toBe(map);
    expect(removeVariable(map, 'oleadas').variables).toEqual({});
  });
});

describe('triggers del editor', () => {
  it('añade, cambia, ordena y quita triggers, y el mapa sigue valiendo', () => {
    let map = addTrigger(addTrigger(doc()));
    expect(map.triggers.map((t) => [t.id, t.name])).toEqual([
      ['trigger-1', 'Trigger 1'],
      ['trigger-2', 'Trigger 2'],
    ]);
    const first = map.triggers[0]!;
    map = updateTrigger(map, 0, {
      ...first,
      name: 'Bienvenida',
      actions: [newAction(map, 'message')!],
    });
    expect(map.triggers[0]!.name).toBe('Bienvenida');
    map = moveTrigger(map, 0, 1);
    expect(map.triggers.map((t) => t.id)).toEqual(['trigger-2', 'trigger-1']);
    expect(moveTrigger(map, 0, -1)).toBe(map);
    expect(parseMap(map).triggers).toHaveLength(2);
    expect(removeTrigger(map, 0).triggers.map((t) => t.id)).toEqual(['trigger-1']);
  });

  it('cada evento, condición y acción sale con lo más probable y el mapa sigue valiendo', () => {
    let map = addObjective(addVariable(doc(), 'oleadas'), 'survive');
    map = { ...map, objectives: map.objectives.map((o) => ({ ...o, hidden: true })) };
    map = addTrigger(map);
    const events = [
      'start',
      'time',
      'enterRegion',
      'unitDies',
      'buildingBuilt',
      'resource',
      'variable',
      'missionEnd',
    ] as const;
    const conditions = ['variable', 'count', 'resource'] as const;
    const actions = [
      'spawn',
      'order',
      'showObjective',
      'message',
      'setVariable',
      'enableTrigger',
      'changeOwner',
      'transform',
      'terrain',
      'building',
      'burn',
      'resources',
      'victory',
      'defeat',
    ] as const;
    const triggers: MapTrigger[] = events.map((type, k) => ({
      ...map.triggers[0]!,
      id: `t-${k}`,
      event: newEvent(map, type)!,
      conditions: conditions.map((c) => newCondition(map, c)!),
      actions: actions.map((a) => newAction(map, a)!),
    }));
    map = { ...map, triggers };
    // enableTrigger apunta al primer trigger que había: "trigger-1" ya no está; se cambia por uno que sí.
    map = {
      ...map,
      triggers: map.triggers.map((t) => ({
        ...t,
        actions: t.actions.map((a) => (a.type === 'enableTrigger' ? { ...a, trigger: 't-0' } : a)),
      })),
    };
    expect(parseMap(map).triggers).toHaveLength(events.length);
  });

  it('sin regiones, variables ni objetivos, lo que los necesita no se puede añadir', () => {
    const map = blankMap({ name: 'Vacío', width: 16, height: 16, terrain: 'h', level: 1 });
    expect(newEvent(map, 'enterRegion')).toBeNull();
    expect(newEvent(map, 'variable')).toBeNull();
    expect(newCondition(map, 'variable')).toBeNull();
    expect(newAction(map, 'spawn')).toBeNull();
    expect(newAction(map, 'showObjective')).toBeNull();
    expect(newAction(map, 'enableTrigger')).toBeNull();
    expect(newAction(map, 'cinematic')).toBeNull();
    expect(newEvent(map, 'start')).toEqual({ type: 'start' });
  });

  it('cinemáticas: la acción y el evento del final, también en palabras', () => {
    const map = {
      ...doc(),
      cinematics: [{ id: 'final', name: 'El final', actors: [], events: [] }],
    };
    const action = newAction(map, 'cinematic');
    expect(action).toEqual({ type: 'cinematic', cinematic: 'final' });
    const trigger: MapTrigger = {
      id: 'fin',
      name: 'Fin',
      enabled: true,
      once: true,
      event: newEvent(map, 'missionEnd')!,
      conditions: [],
      actions: [action!],
    };
    expect(triggerSummary(map, trigger)).toBe(
      'Cuando gane quien juega: pon la cinemática "El final".',
    );
    expect(parseMap({ ...map, triggers: [trigger] }).triggers[0]!.event).toEqual({
      type: 'missionEnd',
      result: 'victoria',
    });
  });

  it('cambiar la música: la del juego por defecto, con fundido, también en palabras', () => {
    const map = doc();
    const action = newAction(map, 'music');
    expect(action).toEqual({ type: 'music', music: { kind: 'synth' }, fade: 2 });
    const trigger: MapTrigger = {
      id: 'batalla',
      name: 'Batalla',
      enabled: true,
      once: true,
      event: newEvent(map, 'start')!,
      conditions: [],
      actions: [
        { type: 'music', music: { kind: 'track', track: 'batalla', volume: 0.5 }, fade: 4 },
      ],
    };
    expect(triggerSummary(map, trigger)).toBe(
      'Cuando empiece la partida: pon la música «batalla» al 50 % (fundido de 4 s).',
    );
    expect(musicWords({ kind: 'silence' })).toBe('quita la música');
    expect(musicWords({ kind: 'synth' })).toBe('pon la música del juego');
    expect(parseMap({ ...map, triggers: [trigger] }).triggers[0]!.actions).toEqual(trigger.actions);
  });

  it('cambiar de bando: del rival a quien juega por defecto, también en palabras', () => {
    const map = doc();
    const action = newAction(map, 'changeOwner');
    expect(action).toEqual({
      type: 'changeOwner',
      player: 2,
      kind: null,
      region: null,
      to: 1,
      buildings: false,
    });
    const trigger: MapTrigger = {
      id: 'traicion',
      name: 'Traición',
      enabled: true,
      once: true,
      event: { type: 'start' },
      conditions: [],
      actions: [
        action!,
        {
          type: 'changeOwner',
          player: 1,
          kind: 'soldado',
          region: 'zona-1',
          to: 2,
          buildings: true,
        },
      ],
    };
    expect(triggerSummary(map, trigger)).toBe(
      'Cuando empiece la partida: pasa las unidades de Rival al bando de Jugador; ' +
        'pasa soldado (y los edificios) de Jugador de Zona 1 al bando de Rival.',
    );
    expect(parseMap({ ...map, triggers: [trigger] }).triggers[0]!.actions).toHaveLength(2);
    // Con un solo jugador no hay a quién pasarse.
    expect(newAction({ ...map, players: map.players.slice(0, 1) }, 'changeOwner')).toBeNull();
  });

  it('transformar unidades, también en palabras', () => {
    const map = doc();
    const action = newAction(map, 'transform')!;
    expect(action).toMatchObject({ type: 'transform', player: 1, region: null });
    const trigger: MapTrigger = {
      id: 'traidor',
      name: 'Traidor',
      enabled: true,
      once: true,
      event: { type: 'start' },
      conditions: [],
      actions: [action],
    };
    expect(triggerSummary(map, trigger)).toBe(
      'Cuando empiece la partida: transforma carterista de Jugador en carterista transformado.',
    );
    expect(parseMap({ ...map, triggers: [trigger] }).triggers[0]!.actions).toEqual([action]);
  });

  it('cambiar el terreno y poner un edificio, también en palabras', () => {
    const map = doc();
    expect(newAction(map, 'terrain')).toEqual({
      type: 'terrain',
      region: 'zona-1',
      terrain: 'p',
      from: null,
    });
    expect(newAction(map, 'building')).toEqual({
      type: 'building',
      player: 2,
      kind: 'casa',
      region: 'zona-1',
    });
    const trigger: MapTrigger = {
      id: 'giro',
      name: 'Giro',
      enabled: true,
      once: true,
      event: { type: 'start' },
      conditions: [],
      actions: [
        { type: 'terrain', region: 'zona-1', terrain: 'p', from: 'b' },
        { type: 'terrain', region: 'zona-1', terrain: 'c', from: null },
        { type: 'building', player: 2, kind: 'puertas-malditas', region: 'zona-1' },
      ],
    };
    expect(triggerSummary(map, trigger)).toBe(
      'Cuando empiece la partida: en Zona 1, puente pasa a agua profunda; ' +
        'en Zona 1, todo pasa a ceniza; pon puertas malditas de Rival en Zona 1.',
    );
    expect(parseMap({ ...map, triggers: [trigger] }).triggers[0]!.actions).toEqual(trigger.actions);
    // Sin regiones no hay dónde.
    expect(newAction({ ...map, regions: [] }, 'terrain')).toBeNull();
    expect(newAction({ ...map, regions: [] }, 'building')).toBeNull();
  });

  it('quemar el bosque y dar o quitar recursos, también en palabras', () => {
    const map = doc();
    expect(newAction(map, 'burn')).toEqual({ type: 'burn', region: 'zona-1' });
    expect(newAction(map, 'resources')).toEqual({
      type: 'resources',
      player: 1,
      resource: 'oro',
      amount: 100,
    });
    const trigger: MapTrigger = {
      id: 'lanzallamas',
      name: 'El lanzallamas',
      enabled: true,
      once: true,
      event: { type: 'start' },
      conditions: [],
      actions: [
        { type: 'resources', player: 1, resource: 'oro', amount: -600 },
        { type: 'resources', player: 1, resource: 'madera', amount: 50 },
        { type: 'burn', region: 'zona-1' },
      ],
    };
    expect(triggerSummary(map, trigger)).toBe(
      'Cuando empiece la partida: quita 600 de oro a Jugador; da 50 de madera a Jugador; ' +
        'quema el bosque de Zona 1.',
    );
    expect(parseMap({ ...map, triggers: [trigger] }).triggers[0]!.actions).toEqual(trigger.actions);
    // Sin regiones no hay dónde quemar.
    expect(newAction({ ...map, regions: [] }, 'burn')).toBeNull();
  });

  it('un trigger en palabras', () => {
    const map = addVariable(doc(), 'oleadas');
    const trigger: MapTrigger = {
      id: 'emboscada',
      name: 'Emboscada',
      enabled: true,
      once: true,
      event: { type: 'enterRegion', region: 'zona-1', player: 1, kind: 'soldado' },
      conditions: [{ type: 'variable', name: 'oleadas', op: '=', value: 0 }],
      actions: [
        { type: 'spawn', player: 2, kind: 'soldado', count: 3, region: 'zona-1' },
        { type: 'order', player: 2, kind: null, from: null, to: 'zona-1', attack: true },
        { type: 'setVariable', name: 'oleadas', op: 'add', value: 1 },
        { type: 'message', text: '¡Emboscada!' },
      ],
    };
    expect(triggerSummary(map, trigger)).toBe(
      'Cuando entre en Zona 1 soldado de Jugador, si oleadas = 0: crea 3 de soldado de Rival en Zona 1; ' +
        'manda las unidades de Rival a Zona 1 atacando; suma 1 a oleadas; avisa "¡Emboscada!".',
    );
    expect(triggerSummary(map, { ...trigger, conditions: [], actions: [] })).toBe(
      'Cuando entre en Zona 1 soldado de Jugador: no hace nada (falta alguna acción).',
    );
  });
});
