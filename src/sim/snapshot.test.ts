import { describe, expect, it } from 'vitest';
import { nextFloat } from './rng';
import type { Rules } from './rules';
import { flatMap } from './terrain';
import { hashWorld, restoreWorld, serializeWorld, type WorldSnapshot } from './snapshot';
import { type Command, createWorld, NEVER_HURT, step, type World } from './world';

const RULES: Rules = {
  units: { soldado: { id: 'soldado', speed: 1.5, sight: 5, radius: 0.3, domain: 'land' } },
  terrains: { h: { id: 'hierba', land: true, water: false } },
};

function newWorld(): World {
  return createWorld(
    {
      seed: 123,
      map: flatMap(20, 20),
      players: [{ id: 1, name: 'Jugador', team: 'azul' }],
      units: Array.from({ length: 10 }, (_, k) => ({
        owner: 1,
        kind: 'soldado',
        x: k + 0.5,
        y: 1.5,
      })),
    },
    RULES,
  );
}

function commandsFor(world: World): Command[] {
  if (world.tick % 7 !== 0) return [];
  return [
    {
      type: 'move',
      player: 1,
      units: [1 + (world.tick % 10)],
      x: nextFloat(world.rng) * 20,
      y: nextFloat(world.rng) * 20,
    },
  ];
}

describe('guardar y cargar el estado', () => {
  it('el estado sobrevive a JSON y la partida continúa idéntica', () => {
    const straight = newWorld();
    for (let i = 0; i < 600; i++) step(straight, RULES, commandsFor(straight));

    const saved = newWorld();
    for (let i = 0; i < 250; i++) step(saved, RULES, commandsFor(saved));
    const json = JSON.stringify(serializeWorld(saved));
    const loaded = restoreWorld(JSON.parse(json) as WorldSnapshot);
    for (let i = 250; i < 600; i++) step(loaded, RULES, commandsFor(loaded));

    expect(hashWorld(loaded)).toBe(hashWorld(straight));
    expect(serializeWorld(loaded)).toEqual(serializeWorld(straight));
  });

  it('serializar no comparte referencias con el mundo vivo', () => {
    const world = newWorld();
    const snapshot = serializeWorld(world);
    world.units[0]!.x = 99;
    world.rng[0] = 0;
    expect(snapshot.world.units[0]!.x).toBe(0.5);
    expect(snapshot.world.rng[0]).not.toBe(0);
  });

  it('rechaza archivos que no son partidas o de versiones futuras', () => {
    const snapshot = serializeWorld(newWorld());
    expect(() => restoreWorld({ ...snapshot, format: 'otra-cosa' } as never)).toThrow(
      /no es una partida/,
    );
    expect(() => restoreWorld({ ...snapshot, version: 999 })).toThrow(/más nueva/);
  });

  it('una partida de la versión 1 (la más vieja) se carga: quien iba a algún sitio pide su camino', () => {
    const world = newWorld();
    step(world, RULES, [{ type: 'move', player: 1, units: [1], x: 15.5, y: 15.5 }]);
    const now = serializeWorld(world).world as unknown as Record<string, unknown>;
    const v1 = {
      format: 'age-of-serrano/partida',
      version: 1,
      world: {
        ...now,
        pathQueue: undefined,
        players: world.players.map(({ id, name, team }) => ({ id, name, team })),
        units: (now.units as Record<string, unknown>[]).map((unit) => {
          const old: Record<string, unknown> = {
            ...unit,
            target: unit.id === 1 ? { x: 15.5, y: 15.5 } : null,
          };
          delete old.path;
          delete old.stall;
          delete old.retries;
          return old;
        }),
      },
    } as unknown as WorldSnapshot;
    const restored = restoreWorld(v1);
    expect(restored.units.every((u) => Array.isArray(u.path))).toBe(true);
    expect(restored.pathQueue).toEqual([{ units: [1], x: 15.5, y: 15.5, formed: true }]);
    // Y la partida sigue: llega a donde iba.
    for (let k = 0; k < 20 * 20; k++) step(restored, RULES, []);
    const walker = restored.units.find((u) => u.id === 1)!;
    expect(Math.abs(walker.x - 15.5) + Math.abs(walker.y - 15.5)).toBeLessThan(1);
  });

  it('una partida de la versión 2 se carga con los recursos a cero', () => {
    const world = newWorld();
    const v2 = {
      format: 'age-of-serrano/partida',
      version: 2,
      world: {
        ...serializeWorld(world).world,
        players: world.players.map((player) => {
          const old: Record<string, unknown> = { ...player };
          delete old.resources;
          delete old.techs;
          delete old.ai;
          delete old.aiPhase;
          return old;
        }),
      },
    } as unknown as WorldSnapshot;
    expect(restoreWorld(v2).players[0]).toEqual({
      id: 1,
      name: 'Jugador',
      team: 'azul',
      resources: {},
      techs: [],
      ai: null,
      race: 'sergones',
      side: 1,
    });
  });

  it('una partida de la versión 3 se carga sin edificios ni nodos', () => {
    const old: Record<string, unknown> = { ...serializeWorld(newWorld()).world };
    delete old.buildings;
    delete old.nodes;
    delete old.obstacleRevision;
    const v3 = {
      format: 'age-of-serrano/partida',
      version: 3,
      world: old,
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v3);
    expect(world.buildings).toEqual([]);
    expect(world.nodes).toEqual([]);
    expect(world.obstacleRevision).toBe(0);
    step(world, RULES);
  });

  it('una partida de la versión 4 se carga con las unidades sin trabajo ni carga', () => {
    const old = serializeWorld(newWorld()).world as unknown as Record<string, unknown>;
    const units = (old.units as Record<string, unknown>[]).map((unit) => {
      const copy = { ...unit };
      delete copy.task;
      delete copy.carry;
      return copy;
    });
    const v4 = {
      format: 'age-of-serrano/partida',
      version: 4,
      world: { ...old, units },
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v4);
    expect(world.units.every((u) => u.task === null && u.carry === null)).toBe(true);
    step(world, RULES);
  });

  it('una partida de la versión 19 se carga con los escudos llenos y sin golpes recientes', () => {
    const old = serializeWorld(newWorld()).world as unknown as Record<string, unknown>;
    const units = (old.units as Record<string, unknown>[]).map((unit) => {
      const copy = { ...unit };
      delete copy.shieldLost;
      delete copy.hurtAt;
      return copy;
    });
    const v19 = {
      format: 'age-of-serrano/partida',
      version: 19,
      world: { ...old, units },
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v19);
    expect(world.units.every((u) => u.shieldLost === 0 && u.hurtAt === NEVER_HURT)).toBe(true);
    step(world, RULES);
  });

  it('una partida de la versión 18 se carga con las habilidades listas', () => {
    const old = serializeWorld(newWorld()).world as unknown as Record<string, unknown>;
    const units = (old.units as Record<string, unknown>[]).map((unit) => {
      const copy = { ...unit };
      delete copy.cooldowns;
      return copy;
    });
    const v18 = {
      format: 'age-of-serrano/partida',
      version: 18,
      world: { ...old, units },
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v18);
    expect(world.units.every((u) => Object.keys(u.cooldowns).length === 0)).toBe(true);
    step(world, RULES);
  });

  it('una partida de la versión 17 se carga sin golpes contados ni estados', () => {
    const old = serializeWorld(newWorld()).world as unknown as Record<string, unknown>;
    const units = (old.units as Record<string, unknown>[]).map((unit) => {
      const copy = { ...unit };
      delete copy.hits;
      delete copy.effects;
      return copy;
    });
    const v17 = {
      format: 'age-of-serrano/partida',
      version: 17,
      world: { ...old, units },
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v17);
    expect(world.units.every((u) => u.hits === 0 && u.effects.length === 0)).toBe(true);
    step(world, RULES);
  });

  it('una partida de la versión 5 se carga sin animales ni caza', () => {
    const old = serializeWorld(newWorld()).world as unknown as Record<string, unknown>;
    const units = (old.units as Record<string, unknown>[]).map((unit) => {
      const copy = { ...unit };
      delete copy.food;
      return copy;
    });
    const v5 = {
      format: 'age-of-serrano/partida',
      version: 5,
      world: { ...old, units },
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v5);
    expect(world.units.every((u) => u.food === 0)).toBe(true);
    step(world, RULES);
  });

  it('una partida de la versión 7 se carga con los edificios acabados y los trabajos de recoger', () => {
    const old = serializeWorld(newWorld()).world as unknown as Record<string, unknown>;
    const units = (old.units as Record<string, unknown>[]).map((unit, k) =>
      k === 0 ? { ...unit, task: { node: 4, phase: 'gathering', spot: -1 } } : unit,
    );
    const buildings = [{ id: 50, owner: 1, kind: 'casa', x: 5, y: 5, queue: [], progress: 0 }];
    const v7 = {
      format: 'age-of-serrano/partida',
      version: 7,
      world: { ...old, units, buildings },
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v7);
    expect(world.buildings[0]).toMatchObject({ id: 50, built: true, work: 0, rally: null });
    expect(world.units[0]!.task).toEqual({ type: 'gather', node: 4, phase: 'gathering', spot: -1 });
    expect(world.units[1]!.task).toBeNull();
  });

  it('una partida de la versión 9 se carga sin nada investigado', () => {
    const old = serializeWorld(newWorld()).world as unknown as Record<string, unknown>;
    const players = (old.players as Record<string, unknown>[]).map((player) => {
      const copy = { ...player };
      delete copy.techs;
      return copy;
    });
    const v9 = {
      format: 'age-of-serrano/partida',
      version: 9,
      world: { ...old, players },
    } as unknown as WorldSnapshot;
    expect(restoreWorld(v9).players.map((p) => p.techs)).toEqual([[]]);
  });

  it('lo investigado se guarda sin compartir la lista con el mundo vivo', () => {
    const world = newWorld();
    world.players[0]!.techs.push('arado');
    const snapshot = serializeWorld(world);
    world.players[0]!.techs.push('carretilla');
    expect(snapshot.world.players[0]!.techs).toEqual(['arado']);
    expect(restoreWorld(snapshot).players[0]!.techs).toEqual(['arado']);
  });

  it('una partida de la versión 13 se carga sin triggers y con los objetivos a la vista', () => {
    const old: Record<string, unknown> = { ...serializeWorld(newWorld()).world };
    delete old.script;
    old.mission = {
      player: 1,
      objectives: [
        {
          id: 'oro',
          text: 'Reúne oro',
          optional: false,
          type: 'gather',
          resource: 'oro',
          amount: 10,
        },
      ],
      defeat: [],
      regions: [],
      done: [],
    };
    const v13 = {
      format: 'age-of-serrano/partida',
      version: 13,
      world: old,
    } as unknown as WorldSnapshot;
    const world = restoreWorld(v13);
    expect(world.script).toBeNull();
    expect(world.mission!.objectives[0]!.hidden).toBe(false);
  });

  it('una partida de la versión 14 se carga con los triggers sin diálogos', () => {
    const old: Record<string, unknown> = { ...serializeWorld(newWorld()).world };
    old.script = {
      player: 1,
      triggers: [],
      variables: {},
      regions: [],
      messages: [],
      result: null,
      commands: [],
      events: [],
    };
    const v14 = {
      format: 'age-of-serrano/partida',
      version: 14,
      world: old,
    } as unknown as WorldSnapshot;
    expect(restoreWorld(v14).script).toMatchObject({ characters: [], dialogs: [], said: [] });
  });

  it('una partida de la versión 21 se carga con los actores de las cinemáticas solo de la cinemática', () => {
    const old: Record<string, unknown> = { ...serializeWorld(newWorld()).world };
    old.script = {
      player: 1,
      triggers: [],
      variables: {},
      regions: [],
      messages: [],
      characters: [],
      dialogs: [],
      said: [],
      cinematics: [
        {
          id: 'c',
          name: '',
          actors: [{ id: 'a', kind: 'soldado', team: 'azul', x: 1, y: 1 }],
          events: [],
        },
      ],
      played: [],
      result: null,
      commands: [],
      events: [],
    };
    const v21 = {
      format: 'age-of-serrano/partida',
      version: 21,
      world: old,
    } as unknown as WorldSnapshot;
    expect(restoreWorld(v21).script!.cinematics[0]!.actors[0]!.fromMap).toBe(false);
    // Sin triggers, nada que cambiar.
    const plain = { ...v21, world: { ...old, script: null } } as unknown as WorldSnapshot;
    expect(restoreWorld(plain).script).toBeNull();
  });

  it('una partida de la versión 25 se carga con ningún edificio disparando', () => {
    const old: Record<string, unknown> = { ...serializeWorld(newWorld()).world };
    old.buildings = [
      {
        id: 50,
        owner: 1,
        kind: 'casa',
        x: 5,
        y: 5,
        queue: [],
        progress: 0,
        built: true,
        work: 0,
        rally: null,
        damage: 0,
      },
    ];
    const v25 = {
      format: 'age-of-serrano/partida',
      version: 25,
      world: old,
    } as unknown as WorldSnapshot;
    expect(restoreWorld(v25).buildings[0]!.shot).toBeNull();
  });

  it('una partida de la versión 15 se carga con los triggers sin cinemáticas', () => {
    const old: Record<string, unknown> = { ...serializeWorld(newWorld()).world };
    old.script = {
      player: 1,
      triggers: [],
      variables: {},
      regions: [],
      messages: [],
      characters: [],
      dialogs: [],
      said: [],
      result: null,
      commands: [],
      events: [],
    };
    const v15 = {
      format: 'age-of-serrano/partida',
      version: 15,
      world: old,
    } as unknown as WorldSnapshot;
    expect(restoreWorld(v15).script).toMatchObject({ cinematics: [], played: [] });
  });
});
