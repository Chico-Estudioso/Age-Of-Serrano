import { describe, expect, it } from 'vitest';
import type { MissionState } from './mission';
import { missionResult, outcomeFor } from './outcome';
import type { Rules } from './rules';
import { restoreWorld, serializeWorld, SNAPSHOT_FORMAT } from './snapshot';
import { flatMap } from './terrain';
import { createWorld, spawnUnit, step, type World } from './world';

const RULES: Rules = {
  units: {
    soldado: { id: 'soldado', speed: 1, sight: 4, radius: 0.3, domain: 'land', hp: 50 },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  buildings: {
    centro: { id: 'centro', size: [2, 2], sight: 2, population: 5, dropSite: [], hp: 100 },
    cuartel: { id: 'cuartel', size: [2, 2], sight: 2, population: 0, dropSite: [], hp: 100 },
  },
};

const MINUTE = 20 * 60;

function newWorld(mission: Omit<MissionState, 'done'>): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(20, 20),
      players: [
        { id: 1, name: 'Jugador', team: 'azul', resources: { oro: 0 } },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [
        { owner: 1, kind: 'centro', x: 2, y: 2 },
        { owner: 2, kind: 'centro', x: 15, y: 15 },
      ],
      units: [{ owner: 1, kind: 'soldado', x: 5.5, y: 5.5 }],
      fog: false,
      mission,
    },
    RULES,
  );
}

function run(world: World, ticks: number): void {
  for (let t = 0; t < ticks; t++) step(world, RULES);
}

const base = { player: 1, defeat: [], regions: [] };

describe('misiones', () => {
  it('sin misión, se gana conquistando como siempre', () => {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(10, 10),
        players: [
          { id: 1, name: 'Jugador', team: 'azul' },
          { id: 2, name: 'Rival', team: 'rojo' },
        ],
        units: [{ owner: 1, kind: 'soldado', x: 2.5, y: 2.5 }],
        fog: false,
      },
      RULES,
    );
    expect(world.mission).toBeNull();
    expect(outcomeFor(world, RULES, 1)).toBe('victoria');
  });

  it('cada objetivo se apunta al cumplirse y queda cumplido', () => {
    const world = newWorld({
      ...base,
      regions: [{ id: 'colina', name: 'Colina', x: 10, y: 2, width: 3, height: 3 }],
      objectives: [
        {
          id: 'oro',
          text: 'Oro',
          optional: false,
          hidden: false,
          type: 'gather',
          resource: 'oro',
          amount: 100,
        },
        {
          id: 'cuartel',
          text: 'Cuartel',
          optional: false,
          hidden: false,
          type: 'build',
          kind: 'cuartel',
          count: 1,
        },
        {
          id: 'colina',
          text: 'Colina',
          optional: false,
          hidden: false,
          type: 'reach',
          region: 'colina',
          kind: null,
        },
        {
          id: 'aguanta',
          text: 'Aguanta',
          optional: false,
          hidden: false,
          type: 'survive',
          minutes: 1,
        },
      ],
    });
    run(world, 20);
    expect(world.mission?.done).toEqual([]);

    world.players[0]!.resources.oro = 150;
    run(world, 20);
    expect(world.mission?.done).toEqual(['oro']);
    // Gastarlo después no lo deshace.
    world.players[0]!.resources.oro = 0;
    run(world, 20);
    expect(world.mission?.done).toEqual(['oro']);

    // Unos cimientos no cuentan; el edificio acabado, sí.
    world.buildings.push({
      ...world.buildings[0]!,
      id: 99,
      kind: 'cuartel',
      x: 6,
      y: 9,
      built: false,
    });
    run(world, 20);
    expect(world.mission?.done).not.toContain('cuartel');
    world.buildings.find((b) => b.id === 99)!.built = true;
    run(world, 20);
    expect(world.mission?.done).toContain('cuartel');

    const soldier = world.units[0]!;
    soldier.x = 11.5;
    soldier.y = 3.5;
    run(world, 20);
    expect(world.mission?.done).toContain('colina');

    run(world, MINUTE);
    expect(world.mission?.done).toEqual(['oro', 'cuartel', 'colina', 'aguanta']);
    expect(missionResult(world, RULES)).toEqual({ outcome: 'victoria', end: 'objectives' });
    expect(outcomeFor(world, RULES, 1)).toBe('victoria');
  });

  it('tener tropas: cuenta las unidades de ese tipo que tiene ahora', () => {
    const world = newWorld({
      ...base,
      objectives: [
        {
          id: 'ejercito',
          text: 'Entrena 3 soldados',
          optional: false,
          hidden: false,
          type: 'units',
          kind: 'soldado',
          count: 3,
        },
      ],
    });
    run(world, 20);
    expect(world.mission?.done).toEqual([]);
    // Las del rival no cuentan.
    spawnUnit(world, RULES, { owner: 2, kind: 'soldado', x: 12.5, y: 12.5 });
    spawnUnit(world, RULES, { owner: 1, kind: 'soldado', x: 6.5, y: 5.5 });
    run(world, 20);
    expect(world.mission?.done).toEqual([]);
    spawnUnit(world, RULES, { owner: 1, kind: 'soldado', x: 7.5, y: 5.5 });
    run(world, 20);
    expect(world.mission?.done).toEqual(['ejercito']);
    // Perderlas después no lo deshace.
    world.units = world.units.filter((u) => u.owner !== 1);
    run(world, 20);
    expect(missionResult(world, RULES)?.outcome).toBe('victoria');
  });

  it('destruir y conquistar: cuando al rival no le queda eso, o nada', () => {
    const world = newWorld({
      ...base,
      objectives: [
        {
          id: 'centro',
          text: 'Centro',
          optional: false,
          hidden: false,
          type: 'destroy',
          player: 2,
          kind: 'centro',
        },
        { id: 'todo', text: 'Todo', optional: false, hidden: false, type: 'conquer', player: 2 },
      ],
    });
    spawnUnit(world, RULES, { owner: 2, kind: 'soldado', x: 12.5, y: 12.5 });
    run(world, 20);
    expect(world.mission?.done).toEqual([]);
    world.buildings = world.buildings.filter((b) => b.owner !== 2);
    run(world, 20);
    expect(world.mission?.done).toEqual(['centro']);
    expect(missionResult(world, RULES)).toBeNull();
    world.units = world.units.filter((u) => u.owner !== 2);
    run(world, 20);
    expect(missionResult(world, RULES)?.outcome).toBe('victoria');
  });

  it('que una variable llegue a un valor: lo mira cada segundo y queda cumplido', () => {
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(10, 10),
        players: [
          { id: 1, name: 'Jugador', team: 'azul' },
          { id: 2, name: 'Rival', team: 'rojo' },
        ],
        units: [
          { owner: 1, kind: 'soldado', x: 2.5, y: 2.5 },
          { owner: 2, kind: 'soldado', x: 8.5, y: 8.5 },
        ],
        fog: false,
        mission: {
          ...base,
          objectives: [
            {
              id: 'reloj',
              text: 'Aguanta tres minutos en los miradores',
              optional: false,
              hidden: false,
              type: 'variable',
              name: 'reloj',
              op: '>=',
              value: 180,
            },
          ],
        },
        script: {
          player: 1,
          triggers: [],
          variables: { reloj: 0 },
          regions: [],
          characters: [],
          dialogs: [],
          cinematics: [],
        },
      },
      RULES,
    );
    world.script!.variables['reloj'] = 179;
    run(world, 20);
    expect(world.mission?.done).toEqual([]);
    world.script!.variables['reloj'] = 180;
    run(world, 20);
    expect(world.mission?.done).toEqual(['reloj']);
    expect(outcomeFor(world, RULES, 1)).toBe('victoria');
    // Si el reloj vuelve a cero, sigue cumplido.
    world.script!.variables['reloj'] = 0;
    run(world, 20);
    expect(world.mission?.done).toEqual(['reloj']);
  });

  it('sin triggers, una variable vale cero', () => {
    const world = newWorld({
      ...base,
      objectives: [
        {
          id: 'cero',
          text: 'Cero',
          optional: false,
          hidden: false,
          type: 'variable',
          name: 'nada',
          op: '=',
          value: 0,
        },
      ],
    });
    run(world, 20);
    expect(world.mission?.done).toEqual(['cero']);
  });

  it('los objetivos secundarios no hacen falta para ganar', () => {
    const world = newWorld({
      ...base,
      objectives: [
        {
          id: 'aguanta',
          text: 'Aguanta',
          optional: false,
          hidden: false,
          type: 'survive',
          minutes: 0.05,
        },
        {
          id: 'oro',
          text: 'Oro',
          optional: true,
          hidden: false,
          type: 'gather',
          resource: 'oro',
          amount: 9999,
        },
      ],
    });
    run(world, 80);
    expect(missionResult(world, RULES)?.outcome).toBe('victoria');
  });

  it('se pierde al quedarse sin nada, al acabarse el tiempo o al perder lo que no se puede perder', () => {
    const objectives = [
      {
        id: 'oro',
        text: 'Oro',
        optional: false,
        hidden: false,
        type: 'gather' as const,
        resource: 'oro',
        amount: 9999,
      },
    ];
    const timed = newWorld({ ...base, objectives, defeat: [{ type: 'timeLimit', minutes: 1 }] });
    run(timed, MINUTE - 1);
    expect(missionResult(timed, RULES)).toBeNull();
    run(timed, 1);
    expect(missionResult(timed, RULES)).toEqual({ outcome: 'derrota', end: 'timeLimit' });

    const fragile = newWorld({ ...base, objectives, defeat: [{ type: 'lose', kind: 'centro' }] });
    fragile.buildings = fragile.buildings.filter((b) => b.owner !== 1);
    expect(missionResult(fragile, RULES)).toEqual({
      outcome: 'derrota',
      end: 'lose',
      kind: 'centro',
    });
    expect(outcomeFor(fragile, RULES, 1)).toBe('derrota');

    const empty = newWorld({ ...base, objectives });
    empty.buildings = empty.buildings.filter((b) => b.owner !== 1);
    empty.units = [];
    expect(missionResult(empty, RULES)).toEqual({ outcome: 'derrota', end: 'defeated' });
  });

  it('la misión se guarda con la partida, con lo cumplido; las partidas antiguas no tienen', () => {
    const world = newWorld({
      ...base,
      objectives: [
        {
          id: 'oro',
          text: 'Oro',
          optional: false,
          hidden: false,
          type: 'gather',
          resource: 'oro',
          amount: 10,
        },
      ],
    });
    world.players[0]!.resources.oro = 20;
    run(world, 20);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(world))));
    expect(loaded.mission).toEqual(world.mission);
    expect(loaded.mission?.done).toEqual(['oro']);

    const rest: Partial<World> = { ...serializeWorld(world).world };
    delete rest.mission;
    const v12 = restoreWorld({ format: SNAPSHOT_FORMAT, version: 12, world: rest as World });
    expect(v12.mission).toBeNull();
  });
});
