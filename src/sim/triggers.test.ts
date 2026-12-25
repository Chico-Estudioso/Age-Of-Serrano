import { describe, expect, it } from 'vitest';
import type { Cinematic } from './cinematics';
import type { MissionState } from './mission';
import { missionResult, outcomeFor } from './outcome';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { spawnUnit } from './spawn';
import { flatMap } from './terrain';
import type { Trigger, TriggerAction, TriggerEvent } from './triggers';
import { type Command, createWorld, step, type World } from './world';

const RULES: Rules = {
  units: {
    aldeano: {
      id: 'aldeano',
      speed: 2,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      builds: ['casa'],
      hp: 25,
    },
    soldado: {
      id: 'soldado',
      speed: 2,
      sight: 4,
      radius: 0.3,
      domain: 'land',
      hp: 20,
      attack: { damage: { corte: 10 }, range: 0.25, reload: 0.5 },
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false, buildable: true } },
  economy: { startingResources: { oro: 0 }, basePopulationCap: 50, maxPopulation: 200 },
  buildings: {
    centro: { id: 'centro', size: [2, 2], sight: 2, population: 5, dropSite: [], hp: 100 },
    casa: {
      id: 'casa',
      size: [2, 2],
      sight: 2,
      population: 5,
      dropSite: [],
      buildTime: 1,
      hp: 50,
    },
  },
};

const SECOND = 20;

const REGIONS = [
  { id: 'vado', name: 'El vado', x: 10, y: 10, width: 3, height: 3 },
  { id: 'bosque', name: 'El bosque', x: 2, y: 14, width: 4, height: 4 },
];

const DIALOGS = [
  {
    id: 'intro',
    name: 'Al llegar',
    lines: [{ character: 'narrador', text: 'Llegáis al vado.', audio: null }],
  },
];

const CINEMATICS: Cinematic[] = [
  {
    id: 'llegada',
    name: 'Llegada',
    actors: [{ id: 'heroe', kind: 'soldado', team: 'azul', x: 5.5, y: 5.5, fromMap: false }],
    events: [
      { type: 'show', at: 0, actor: 'heroe' },
      { type: 'move', at: 0, duration: 2, actor: 'heroe', x: 8.5, y: 5.5 },
    ],
  },
];

/** Un trigger con lo que no se diga: activo, de una vez y sin condiciones. */
function trigger(
  id: string,
  event: TriggerEvent,
  actions: TriggerAction[],
  more: Partial<Trigger> = {},
): Trigger {
  return { id, name: id, enabled: true, once: true, event, conditions: [], actions, ...more };
}

function newWorld(
  triggers: Trigger[],
  options: { variables?: Record<string, number>; mission?: Omit<MissionState, 'done'> } = {},
): World {
  return createWorld(
    {
      seed: 7,
      map: flatMap(20, 20),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      buildings: [
        { owner: 1, kind: 'centro', x: 1, y: 1 },
        { owner: 2, kind: 'centro', x: 17, y: 1 },
      ],
      units: [
        { owner: 1, kind: 'soldado', x: 5.5, y: 5.5 },
        { owner: 1, kind: 'soldado', x: 11.5, y: 11.5 },
      ],
      fog: false,
      mission: options.mission ?? null,
      script: {
        player: 1,
        triggers,
        variables: options.variables ?? {},
        regions: REGIONS,
        characters: [],
        dialogs: DIALOGS,
        cinematics: CINEMATICS,
      },
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  for (let t = 0; t < ticks; t++) step(world, RULES, t === 0 ? commands : []);
}

const texts = (world: World) => world.script!.messages.map((m) => m.text);

describe('triggers', () => {
  it('al empezar, a su segundo y cada tantos segundos', () => {
    const world = newWorld([
      trigger('hola', { type: 'start' }, [{ type: 'message', text: 'Empieza' }]),
      trigger('dos', { type: 'time', seconds: 2, repeat: false }, [
        { type: 'message', text: 'Dos' },
      ]),
      trigger(
        'oleada',
        { type: 'time', seconds: 1, repeat: true },
        [{ type: 'setVariable', name: 'oleadas', op: 'add', value: 1 }],
        { once: false },
      ),
    ]);
    run(world, 1);
    expect(texts(world)).toEqual(['Empieza']);
    run(world, 3 * SECOND);
    expect(texts(world)).toEqual(['Empieza', 'Dos']);
    expect(world.script!.messages[1]!.tick).toBe(2 * SECOND);
    expect(world.script!.variables['oleadas']).toBe(3);
  });

  it('entrar en una región salta al entrar, no por estar dentro al empezar', () => {
    const world = newWorld([
      trigger(
        'vado',
        { type: 'enterRegion', region: 'vado', player: 1, kind: null },
        [{ type: 'message', text: 'Alguien cruza el vado' }],
        { once: false },
      ),
    ]);
    // El segundo soldado empieza dentro del vado: no cuenta.
    run(world, SECOND);
    expect(texts(world)).toEqual([]);
    const [first, second] = world.units.filter((u) => u.kind === 'soldado').map((u) => u.id);
    // Sale del vado y vuelve a entrar: salta una vez.
    run(world, 3 * SECOND, [{ type: 'move', player: 1, units: [second!], x: 16.5, y: 16.5 }]);
    run(world, 4 * SECOND, [{ type: 'move', player: 1, units: [second!], x: 11.5, y: 11.5 }]);
    expect(texts(world)).toEqual(['Alguien cruza el vado']);
    // Con otro dentro, entrar uno más no es entrar "alguien": ya había.
    run(world, 6 * SECOND, [{ type: 'move', player: 1, units: [first!], x: 10.5, y: 10.5 }]);
    expect(texts(world)).toEqual(['Alguien cruza el vado']);
  });

  it('crea unidades en una región y las manda a otra atacando', () => {
    const world = newWorld([
      trigger('emboscada', { type: 'start' }, [
        { type: 'spawn', player: 2, kind: 'soldado', count: 3, region: 'bosque' },
        { type: 'order', player: 2, kind: 'soldado', from: 'bosque', to: 'vado', attack: true },
      ]),
    ]);
    run(world, 1);
    const enemies = world.units.filter((u) => u.owner === 2);
    expect(enemies).toHaveLength(3);
    // Del centro del bosque hacia fuera, una por casilla.
    expect(enemies.map((u) => [u.x, u.y])).toEqual([
      [3.5, 15.5],
      [4.5, 15.5],
      [3.5, 16.5],
    ]);
    // La orden se da en el tick siguiente, como las del jugador: van al vado atacando.
    run(world, 1);
    expect(enemies.every((u) => u.task?.type === 'attack' || u.target !== null)).toBe(true);
  });

  it('cambiar de bando: las unidades (de un tipo y de una región) dejan lo que hacían', () => {
    const world = newWorld([
      trigger('traicion', { type: 'time', seconds: 1, repeat: false }, [
        {
          type: 'changeOwner',
          player: 1,
          kind: 'soldado',
          region: 'vado',
          to: 2,
          buildings: false,
        },
      ]),
    ]);
    const [far, near] = world.units;
    run(world, 1, [{ type: 'move', player: 1, units: [near!.id], x: 18.5, y: 18.5 }]);
    expect(near!.target).not.toBeNull();
    run(world, SECOND);
    // El del vado se pasa y se para; el de fuera sigue siendo del jugador.
    expect(near!.owner).toBe(2);
    expect(near!.target).toBeNull();
    expect(far!.owner).toBe(1);
  });

  it('transformar: es la misma unidad, con otro tipo, entera y parada', () => {
    const rules: Rules = {
      ...RULES,
      units: { ...RULES.units, bestia: { ...RULES.units.soldado!, id: 'bestia', hp: 80 } },
    };
    const change = (region: string | null) =>
      newWorld([
        trigger('cambio', { type: 'time', seconds: 1, repeat: false }, [
          { type: 'transform', player: 1, kind: 'soldado', region, to: 'bestia' },
        ]),
      ]);
    const world = change('vado');
    const [far, near] = world.units;
    const { id, x, y } = near!;
    near!.damage = 15;
    near!.kills = 3;
    near!.cooldowns = { golpe: 40 };
    near!.effects = [{ type: 'stun', ticks: 100, amount: 0 }];
    for (let k = 0; k <= SECOND; k++) step(world, rules);
    // El del vado cambia sin moverse del sitio; el de fuera, no.
    expect(near).toMatchObject({ id, x, y, owner: 1, kind: 'bestia', damage: 0, kills: 3 });
    expect(near).toMatchObject({ effects: [], cooldowns: {}, task: null, target: null });
    expect(far!.kind).toBe('soldado');
    // Sin región, todos los de ese tipo.
    const all = change(null);
    for (let k = 0; k <= SECOND; k++) step(all, rules);
    expect(all.units.filter((u) => u.kind === 'soldado')).toHaveLength(0);
  });

  it('cambiar de bando con los edificios: la cola vuelve a su dueño de antes, y las mascotas van con su héroe', () => {
    const rules: Rules = {
      ...RULES,
      units: {
        ...RULES.units,
        aldeano: { ...RULES.units.aldeano!, cost: { oro: 50 }, trainTime: 10 },
        heroe: { ...RULES.units.soldado!, id: 'heroe', hero: true, companion: 'perro' },
        perro: { id: 'perro', speed: 2, sight: 3, radius: 0.25, domain: 'land', follows: 'heroe' },
      },
      buildings: {
        ...RULES.buildings,
        centro: { ...RULES.buildings!.centro!, trains: ['aldeano'] },
      },
    };
    const world = newWorld([
      trigger('traicion', { type: 'time', seconds: 1, repeat: false }, [
        { type: 'changeOwner', player: 1, kind: null, region: null, to: 2, buildings: true },
      ]),
    ]);
    world.players[0]!.resources.oro = 100;
    world.players[0]!.race = 'sergones';
    world.players[1]!.race = 'querberos';
    spawnUnit(world, rules, { owner: 1, kind: 'heroe', x: 8.5, y: 8.5 });
    const center = world.buildings[0]!;
    for (let t = 0; t < SECOND + 1; t++) {
      step(
        world,
        rules,
        t === 0 ? [{ type: 'train', player: 1, building: center.id, unit: 'aldeano' }] : [],
      );
    }
    expect(world.units.every((u) => u.owner === 2)).toBe(true);
    expect(world.units.some((u) => u.kind === 'perro')).toBe(true);
    expect(center.owner).toBe(2);
    expect(center.queue).toEqual([]);
    // Es de los Querberos, pero sigue siendo como lo levantaron los Sergones.
    expect(center.look).toBe('sergones');
    expect(world.players[0]!.resources.oro).toBe(100);
    // Quien juega se ha quedado sin nada: ha perdido.
    expect(outcomeFor(world, rules, 1)).toBe('derrota');
  });

  it('cambiar el terreno: el puente cae y quien estaba encima, también', () => {
    const rules: Rules = {
      ...RULES,
      terrains: {
        ...RULES.terrains,
        b: { id: 'puente', land: true, water: false, buildable: false },
        p: { id: 'profunda', land: false, water: true, buildable: false },
      },
    };
    const world = newWorld([
      trigger('cae', { type: 'time', seconds: 1, repeat: false }, [
        { type: 'terrain', region: 'vado', terrain: 'p', from: 'b' },
      ]),
      trigger('baja', { type: 'unitDies', player: 1, kind: 'soldado' }, [
        { type: 'message', text: 'Se ha caído' },
      ]),
    ]);
    // Un puente de dos filas por el vado (10-12, 11-12), con una casilla de hierba dentro.
    const rows = world.map.terrain;
    rows[11] = 'hhhhhhhhhhbbbhhhhhhh';
    rows[12] = 'hhhhhhhhhhbhbhhhhhhh';
    const [far, near] = world.units;
    for (let t = 0; t < SECOND + 2; t++) step(world, rules);
    expect(rows[11]).toBe('hhhhhhhhhhppphhhhhhh');
    expect(rows[12]).toBe('hhhhhhhhhhphphhhhhhh');
    // El del puente se ha caído; el de fuera sigue.
    expect(world.units).not.toContain(near);
    expect(world.units).toContain(far);
    // Y cuenta como una baja.
    expect(texts(world)).toEqual(['Se ha caído']);
  });

  it('poner un edificio: en la región, sin pisar a nadie; si no cabe, nada', () => {
    const world = newWorld([
      trigger('puertas', { type: 'time', seconds: 1, repeat: false }, [
        { type: 'building', player: 2, kind: 'casa', region: 'bosque' },
        { type: 'building', player: 2, kind: 'casa', region: 'bosque' },
        { type: 'building', player: 2, kind: 'casa', region: 'bosque' },
      ]),
    ]);
    // Alguien en el centro del bosque (2-5, 14-17): la primera casa va al lado.
    spawnUnit(world, RULES, { owner: 1, kind: 'aldeano', x: 4.5, y: 15.5 });
    run(world, SECOND + 1);
    const houses = world.buildings.filter((b) => b.kind === 'casa');
    // En 4 x 4 con alguien en medio caben dos de 2 x 2; la tercera no cabe.
    expect(houses).toHaveLength(2);
    for (const h of houses) {
      expect(h.owner).toBe(2);
      expect(h.built).toBe(true);
      expect(h.x).toBeGreaterThanOrEqual(2);
      expect(h.y).toBeGreaterThanOrEqual(14);
      expect(h.x + 2).toBeLessThanOrEqual(6);
      expect(h.y + 2).toBeLessThanOrEqual(18);
      const covers = h.x <= 4 && 4 < h.x + 2 && h.y <= 15 && 15 < h.y + 2;
      expect(covers).toBe(false);
    }
  });

  it('quemar el bosque: se van los árboles de la región, y lo demás se queda', () => {
    const rules: Rules = {
      ...RULES,
      nodes: {
        arbol: { id: 'arbol', resource: 'madera', amount: 100, size: [1, 1] },
        mina: { id: 'mina', resource: 'oro', amount: 800, size: [2, 2] },
      },
    };
    const world = newWorld([
      trigger('arde', { type: 'time', seconds: 1, repeat: false }, [
        { type: 'burn', region: 'bosque' },
      ]),
    ]);
    // El bosque es 2-5, 14-17: dos árboles y una mina dentro, y un árbol fuera.
    world.nodes.push(
      { id: world.nextId++, kind: 'arbol', x: 2, y: 14, amount: 100 },
      { id: world.nextId++, kind: 'arbol', x: 5, y: 17, amount: 40 },
      { id: world.nextId++, kind: 'mina', x: 3, y: 15, amount: 800 },
      { id: world.nextId++, kind: 'arbol', x: 6, y: 14, amount: 100 },
    );
    const revision = world.obstacleRevision;
    for (let t = 0; t < SECOND + 1; t++) step(world, rules);
    expect(world.nodes.map((n) => [n.kind, n.x, n.y])).toEqual([
      ['mina', 3, 15],
      ['arbol', 6, 14],
    ]);
    // Los caminos se rehacen: donde estaban los árboles ya se pasa.
    expect(world.obstacleRevision).toBeGreaterThan(revision);
  });

  it('dar y quitar recursos, sin bajar de 0', () => {
    const world = newWorld([
      trigger('premio', { type: 'time', seconds: 1, repeat: false }, [
        { type: 'resources', player: 1, resource: 'oro', amount: 300 },
        { type: 'resources', player: 2, resource: 'madera', amount: 50 },
      ]),
      trigger('pago', { type: 'time', seconds: 2, repeat: false }, [
        { type: 'resources', player: 1, resource: 'oro', amount: -120 },
        { type: 'resources', player: 2, resource: 'madera', amount: -500 },
      ]),
    ]);
    const gold = (id: number) => world.players.find((p) => p.id === id)!.resources;
    run(world, SECOND + 1);
    expect(gold(1).oro).toBe(300);
    expect(gold(2).madera).toBe(50);
    run(world, SECOND);
    expect(gold(1).oro).toBe(180);
    expect(gold(2).madera).toBe(0);
  });

  it('al morir una unidad y con condiciones', () => {
    const world = newWorld(
      [
        trigger(
          'baja',
          { type: 'unitDies', player: 2, kind: 'aldeano' },
          [{ type: 'setVariable', name: 'bajas', op: 'add', value: 1 }],
          { once: false },
        ),
        trigger(
          'victoria',
          { type: 'variable', name: 'bajas', op: '>=', value: 1 },
          [{ type: 'victory' }],
          {
            conditions: [
              { type: 'count', player: 1, kind: 'soldado', region: null, op: '>=', value: 1 },
            ],
          },
        ),
      ],
      { variables: { bajas: 0 } },
    );
    expect(outcomeFor(world, RULES, 1)).toBeNull();
    // Un aldeano rival junto a un soldado nuestro: lo ve, lo ataca y no se puede defender.
    spawnUnit(world, RULES, { owner: 2, kind: 'aldeano', x: 6.5, y: 5.5 });
    run(world, 10 * SECOND);
    expect(world.units.some((u) => u.owner === 2)).toBe(false);
    expect(world.script!.variables['bajas']).toBe(1);
    expect(outcomeFor(world, RULES, 1)).toBe('victoria');
  });

  it('al acabar un edificio y al llegar a un recurso', () => {
    const world = newWorld([
      trigger('casa', { type: 'buildingBuilt', player: 1, kind: 'casa' }, [
        { type: 'message', text: 'Casa hecha' },
      ]),
      trigger('oro', { type: 'resource', player: 1, resource: 'oro', amount: 100 }, [
        { type: 'message', text: 'Rico' },
      ]),
    ]);
    const builder = spawnUnit(world, RULES, { owner: 1, kind: 'aldeano', x: 8.5, y: 8.5 });
    run(world, 1, [{ type: 'build', player: 1, units: [builder.id], kind: 'casa', x: 8, y: 6 }]);
    run(world, 10 * SECOND);
    expect(texts(world)).toEqual(['Casa hecha']);
    world.players[0]!.resources['oro'] = 150;
    run(world, 1);
    expect(texts(world)).toEqual(['Casa hecha', 'Rico']);
  });

  it('activa y desactiva triggers; desactivado no hace nada', () => {
    const world = newWorld([
      trigger('a', { type: 'time', seconds: 1, repeat: false }, [{ type: 'message', text: 'A' }], {
        enabled: false,
      }),
      trigger('b', { type: 'start' }, [{ type: 'enableTrigger', trigger: 'c', enabled: true }]),
      trigger('c', { type: 'time', seconds: 1, repeat: false }, [{ type: 'message', text: 'C' }], {
        enabled: false,
      }),
    ]);
    run(world, 2 * SECOND);
    expect(texts(world)).toEqual(['C']);
    expect(world.script!.triggers.map((t) => t.enabled)).toEqual([false, false, false]);
  });

  it('enseña un objetivo escondido, que desde entonces cuenta, y la derrota la decide un trigger', () => {
    const mission: Omit<MissionState, 'done'> = {
      player: 1,
      objectives: [
        {
          id: 'secreto',
          text: 'Resiste',
          optional: false,
          hidden: true,
          type: 'survive',
          minutes: 1 / 60,
        },
      ],
      defeat: [],
      regions: REGIONS,
    };
    const world = newWorld(
      [
        trigger('ensena', { type: 'time', seconds: 3, repeat: false }, [
          { type: 'showObjective', objective: 'secreto' },
        ]),
      ],
      { mission },
    );
    // Escondido: aunque se cumpla, ni se apunta ni hace ganar.
    run(world, 2 * SECOND + 1);
    expect(world.mission!.done).toEqual([]);
    expect(missionResult(world, RULES)).toBeNull();
    run(world, 2 * SECOND);
    expect(world.mission!.objectives[0]!.hidden).toBe(false);
    expect(missionResult(world, RULES)).toEqual({ outcome: 'victoria', end: 'objectives' });

    const lost = newWorld(
      [trigger('fin', { type: 'start' }, [{ type: 'defeat' }, { type: 'victory' }])],
      {
        mission,
      },
    );
    run(lost, 1);
    // La primera que llega manda.
    expect(missionResult(lost, RULES)).toEqual({ outcome: 'derrota', end: 'script' });
    expect(outcomeFor(lost, RULES, 1)).toBe('derrota');
  });

  it('es determinista y sigue igual al guardar y cargar a medias', () => {
    const make = () =>
      newWorld(
        [
          trigger(
            'oleada',
            { type: 'time', seconds: 2, repeat: true },
            [
              { type: 'spawn', player: 2, kind: 'soldado', count: 2, region: 'bosque' },
              { type: 'order', player: 2, kind: null, from: 'bosque', to: 'vado', attack: true },
              { type: 'setVariable', name: 'oleadas', op: 'add', value: 1 },
            ],
            { once: false },
          ),
          trigger(
            'baja',
            { type: 'unitDies', player: 2, kind: null },
            [{ type: 'message', text: 'Cae uno' }],
            { once: false },
          ),
        ],
        { variables: { oleadas: 0 } },
      );
    const straight = make();
    run(straight, 30 * SECOND);
    const halves = make();
    run(halves, 13 * SECOND);
    const reloaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(halves))));
    run(reloaded, 17 * SECOND);
    expect(hashWorld(reloaded)).toBe(hashWorld(straight));
    // Cada 2 s en 30 s: en los segundos 2, 4… 28 (el 30 es el primer tick que ya no se juega).
    expect(straight.script!.variables['oleadas']).toBe(14);
  });

  it('lanza un diálogo (y no uno que no existe)', () => {
    const world = newWorld([
      trigger('hablar', { type: 'start' }, [
        { type: 'dialog', dialog: 'intro' },
        { type: 'dialog', dialog: 'nada' },
      ]),
    ]);
    run(world, 1);
    expect(world.script!.said).toEqual([{ tick: 0, dialog: 'intro' }]);
    expect(world.script!.dialogs[0]!.lines[0]!.text).toBe('Llegáis al vado.');
  });

  it('lanza una cinemática (y no una que no existe), sin tocar el mundo', () => {
    const world = newWorld([
      trigger('ver', { type: 'start' }, [
        { type: 'cinematic', cinematic: 'llegada' },
        { type: 'cinematic', cinematic: 'nada' },
      ]),
    ]);
    const before = world.units.map((u) => [u.x, u.y]);
    run(world, 3 * SECOND);
    expect(world.script!.played).toEqual([{ tick: 0, cinematic: 'llegada' }]);
    // El actor de la cinemática no es una unidad: el mundo sigue con las suyas.
    expect(world.units.map((u) => [u.x, u.y])).toEqual(before);
  });

  it('cambia la música (la partida la pone al ver el cambio) y sigue igual al guardar y cargar', () => {
    const world = newWorld([
      trigger('batalla', { type: 'time', seconds: 2, repeat: false }, [
        { type: 'music', music: { kind: 'track', track: 'batalla', volume: 0.9 }, fade: 3 },
      ]),
    ]);
    expect(world.music).toEqual({ choice: { kind: 'synth' }, fade: 0, tick: 0 });
    run(world, 3 * SECOND);
    expect(world.music).toEqual({
      choice: { kind: 'track', track: 'batalla', volume: 0.9 },
      fade: 3,
      tick: 2 * SECOND,
    });
    // La de la acción no se toca al cambiar la del mundo.
    world.music.choice = { kind: 'silence' };
    expect(world.script!.triggers[0]!.actions[0]).toMatchObject({
      music: { kind: 'track', track: 'batalla' },
    });
    const back = restoreWorld(serializeWorld(world));
    expect(back.music).toEqual(world.music);
    expect(hashWorld(back)).toBe(hashWorld(world));
  });

  it('una partida guardada antes de la música sigue con la del juego', () => {
    const world = newWorld([]);
    const saved = serializeWorld(world);
    const old = { ...saved, version: 24, world: { ...saved.world } as Partial<World> };
    delete old.world.music;
    expect(restoreWorld(old as typeof saved).music).toEqual({
      choice: { kind: 'synth' },
      fade: 0,
      tick: 0,
    });
  });

  it('al acabar la partida, también si la acaba otro trigger que va después en la lista', () => {
    const world = newWorld([
      trigger('fin', { type: 'missionEnd', result: 'victoria' }, [
        { type: 'cinematic', cinematic: 'llegada' },
      ]),
      trigger('perder-no', { type: 'missionEnd', result: 'derrota' }, [
        { type: 'message', text: 'Nunca' },
      ]),
      trigger('ganar', { type: 'time', seconds: 1, repeat: false }, [{ type: 'victory' }]),
    ]);
    run(world, 2 * SECOND);
    expect(world.script!.result).toBe('victoria');
    // En el mismo tick en que se gana, para que la interfaz la vea antes del final.
    expect(world.script!.played).toEqual([{ tick: SECOND, cinematic: 'llegada' }]);
    expect(texts(world)).toEqual([]);
  });
});
