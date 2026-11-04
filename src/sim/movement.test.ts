import { describe, expect, it } from 'vitest';
import { SIM_TICKS_PER_SECOND } from './constants';
import { nextFloat, seedRng } from './rng';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld, type WorldSnapshot } from './snapshot';
import { isPassable, type MapState } from './terrain';
import {
  type Command,
  createWorld,
  PATH_BUDGET_PER_TICK,
  step,
  type UnitSpawn,
  type World,
} from './world';

const RULES: Rules = {
  units: {
    soldado: { id: 'soldado', speed: 1.5, sight: 5, radius: 0.3, domain: 'land' },
    lento: { id: 'lento', speed: 1.1, sight: 5, radius: 0.3, domain: 'land' },
    espada: {
      id: 'espada',
      speed: 1.2,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      attack: { damage: { corte: 5 }, range: 0.25, reload: 1 },
    },
    arco: {
      id: 'arco',
      speed: 1.2,
      sight: 7,
      radius: 0.3,
      domain: 'land',
      attack: { damage: { perforacion: 4 }, range: 5, reload: 1 },
    },
    barco: { id: 'barco', speed: 2, sight: 6, radius: 0.45, domain: 'water' },
  },
  terrains: {
    h: { id: 'hierba', land: true, water: false },
    s: { id: 'somera', land: true, water: true },
    p: { id: 'profunda', land: false, water: true },
    r: { id: 'roca', land: false, water: false },
  },
};

function mapOf(rows: string[]): MapState {
  const width = rows[0]!.length;
  return {
    width,
    height: rows.length,
    terrain: rows,
    heights: Array.from({ length: rows.length + 1 }, () => '0'.repeat(width + 1)),
  };
}

function worldOf(rows: string[], units: UnitSpawn[], seed = 1): World {
  return createWorld(
    {
      seed,
      map: mapOf(rows),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units,
      fog: false,
    },
    RULES,
  );
}

function move(units: number[], x: number, y: number, player = 1): Command {
  return { type: 'move', player, units, x, y };
}

/** Avanza hasta que nadie se mueve (o se agota el tiempo) y comprueba el terreno en cada tick. */
function settle(world: World, maxSeconds = 60): number {
  for (let t = 0; t < maxSeconds * SIM_TICKS_PER_SECOND; t++) {
    if (world.units.every((u) => !u.target) && world.pathQueue.length === 0) return t;
    step(world, RULES);
    for (const unit of world.units) {
      const domain = RULES.units[unit.kind]!.domain;
      expect(isPassable(world.map, RULES, domain, unit.x, unit.y), `unidad ${unit.id}`).toBe(true);
    }
  }
  throw new Error('Las unidades no se han detenido');
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Laberinto en zigzag de 41 x 41: cada camino de arriba abajo expande cientos de casillas. */
const ZIGZAG = Array.from({ length: 41 }, (_, j) => {
  if (j % 4 === 1) return 'r'.repeat(38) + 'hhh';
  if (j % 4 === 3) return 'hhh' + 'r'.repeat(38);
  return 'h'.repeat(41);
});

function zigzagUnits(): UnitSpawn[] {
  return Array.from({ length: 60 }, (_, k) => ({
    owner: 1,
    kind: 'soldado',
    x: 0.5 + (k % 30) * 1.2,
    y: 0.25 + Math.floor(k / 30) * 0.5,
  }));
}

const WALL = [
  'hhhhhrhhhhhh',
  'hhhhhrhhhhhh',
  'hhhhhrhhhhhh',
  'hhhhhrhhhhhh',
  'hhhhhrhhhhhh',
  'hhhhhhhhhhhh',
  'hhhhhhhhhhhh',
];

describe('caminos en la partida', () => {
  it('rodea un muro y llega al destino exacto', () => {
    const world = worldOf(WALL, [{ owner: 1, kind: 'soldado', x: 1.5, y: 1.5 }]);
    step(world, RULES, [move([1], 10.5, 1.5)]);
    const unit = world.units[0]!;
    expect(unit.path.length).toBeGreaterThan(1);
    settle(world);
    expect(unit).toMatchObject({ x: 10.5, y: 1.5, target: null, path: [] });
  });

  it('va a su velocidad aunque el camino tenga curvas', () => {
    const world = worldOf(WALL, [{ owner: 1, kind: 'soldado', x: 1.5, y: 1.5 }]);
    step(world, RULES, [move([1], 10.5, 1.5)]);
    const unit = world.units[0]!;
    for (let t = 0; t < 40; t++) {
      step(world, RULES);
      const stride = distance(unit, { x: unit.px, y: unit.py });
      expect(stride).toBeCloseTo(1.5 / SIM_TICKS_PER_SECOND, 6);
    }
  });

  it('un barco navega rodeando la isla sin tocar tierra', () => {
    const rows = ['pppppppp', 'pphhhhpp', 'pphhhhpp', 'pppppppp'];
    const world = worldOf(rows, [{ owner: 1, kind: 'barco', x: 0.5, y: 1.5 }]);
    step(world, RULES, [move([1], 7.5, 2.5)]);
    settle(world);
    expect(world.units[0]).toMatchObject({ x: 7.5, y: 2.5, target: null });
  });

  it('una orden a otra isla deja a la unidad en su orilla', () => {
    const rows = ['hhhpppphhh', 'hhhpppphhh', 'hhhpppphhh'];
    const world = worldOf(rows, [{ owner: 1, kind: 'soldado', x: 0.5, y: 1.5 }]);
    step(world, RULES, [move([1], 8.5, 1.5)]);
    settle(world);
    const unit = world.units[0]!;
    expect(unit.x).toBeCloseTo(2.95);
    expect(unit.y).toBe(1.5);
  });

  it('parar vacía el camino y la cola', () => {
    const world = worldOf(WALL, [{ owner: 1, kind: 'soldado', x: 1.5, y: 1.5 }]);
    step(world, RULES, [move([1], 10.5, 1.5)]);
    step(world, RULES, [{ type: 'stop', player: 1, units: [1] }]);
    expect(world.units[0]).toMatchObject({ target: null, path: [] });
    const { x, y } = world.units[0]!;
    step(world, RULES);
    expect(world.units[0]).toMatchObject({ x, y });
  });

  it('reparte las búsquedas caras entre varios ticks', () => {
    const world = worldOf(ZIGZAG, zigzagUnits());
    // Órdenes sueltas: cada unidad necesita su propia búsqueda larga.
    step(
      world,
      RULES,
      world.units.map((u) => move([u.id], 20.5, 40.5)),
    );
    expect(world.pathQueue.length).toBeGreaterThan(0);
    expect(world.pathQueue.length).toBeLessThan(world.units.length);
    let ticks = 1;
    while (world.pathQueue.length > 0) {
      step(world, RULES);
      ticks++;
    }
    expect(ticks).toBeGreaterThan(1);
    expect(ticks).toBeLessThan(60);
    expect(world.units.every((u) => u.path.length > 0)).toBe(true);
  });

  it('un grupo comparte una sola búsqueda y todos tienen camino en el primer tick', () => {
    const world = worldOf(ZIGZAG, zigzagUnits());
    step(world, RULES, [
      move(
        world.units.map((u) => u.id),
        20.5,
        40.5,
      ),
    ]);
    expect(world.pathQueue).toEqual([]);
    expect(world.units.every((u) => u.path.length > 0)).toBe(true);
    expect(PATH_BUDGET_PER_TICK).toBeGreaterThan(0);
  });

  it('el grupo llega en formación, cada unidad a un hueco distinto', () => {
    const units: UnitSpawn[] = Array.from({ length: 9 }, (_, k) => ({
      owner: 1,
      kind: 'soldado',
      x: 1.5 + (k % 3),
      y: 1.5 + Math.floor(k / 3),
    }));
    const world = worldOf(WALL, units);
    step(world, RULES, [
      move(
        world.units.map((u) => u.id),
        9.5,
        2.5,
      ),
    ]);
    const slots = world.units.map((u) => `${u.target!.x},${u.target!.y}`);
    expect(new Set(slots).size).toBe(9);
    settle(world);
    // Al pararse aún pueden rozarse: la evitación las separa enseguida.
    for (let t = 0; t < SIM_TICKS_PER_SECOND; t++) step(world, RULES);
    for (const a of world.units) {
      expect(distance(a, { x: 9.5, y: 2.5 })).toBeLessThan(1.5);
      for (const b of world.units) if (a.id < b.id) expect(distance(a, b)).toBeGreaterThan(0.55);
    }
  });

  it('en la formación, los de cuerpo a cuerpo van delante y los de a distancia detrás', () => {
    // Mezclados y con los arcos más cerca del destino: aun así, los arcos detrás.
    const units: UnitSpawn[] = Array.from({ length: 8 }, (_, k) => ({
      owner: 1,
      kind: k % 2 === 0 ? 'arco' : 'espada',
      x: 1.5 + (k % 2) * 0.1,
      y: 0.5 + k * 0.7,
    }));
    const world = worldOf(
      Array.from({ length: 7 }, () => 'h'.repeat(14)),
      units,
    );
    step(world, RULES, [
      move(
        world.units.map((u) => u.id),
        11.5,
        3,
      ),
    ]);
    // Van hacia la derecha (+x), sin obstáculos: delante es más x.
    const ahead = (kind: string) =>
      world.units.filter((u) => u.kind === kind).map((u) => u.target!.x);
    expect(Math.min(...ahead('espada'))).toBeGreaterThan(Math.max(...ahead('arco')));
  });

  it('un grupo va a la velocidad del más lento; sola, cada una a la suya', () => {
    const world = worldOf(WALL, [
      { owner: 1, kind: 'soldado', x: 1.5, y: 5.5 },
      { owner: 1, kind: 'lento', x: 1.5, y: 6.5 },
    ]);
    const [fast, slow] = world.units as [World['units'][number], World['units'][number]];
    step(world, RULES, [move([fast.id, slow.id], 10.5, 6)]);
    expect(fast.pace).toBeCloseTo(1.1);
    expect(slow.pace).toBeCloseTo(1.1);
    for (let t = 0; t < 3 * SIM_TICKS_PER_SECOND; t++) step(world, RULES);
    // Tres segundos a 1,1: los dos han avanzado lo mismo.
    expect(Math.abs(fast.x - slow.x)).toBeLessThan(0.3);
    settle(world);
    expect(fast.pace).toBe(0);
    // Mandada sola, va a la suya.
    step(world, RULES, [move([fast.id], 1.5, 5.5)]);
    expect(fast.pace).toBe(0);
  });

  it('los huecos que caen en el agua o tras un muro se cambian por el centro', () => {
    const units: UnitSpawn[] = Array.from({ length: 9 }, (_, k) => ({
      owner: 1,
      kind: 'soldado',
      x: 1.5 + (k % 3),
      y: 1.5 + Math.floor(k / 3),
    }));
    const world = worldOf(WALL, units);
    // Pegado al muro: la columna de la derecha de la formación quedaría en la roca.
    step(world, RULES, [
      move(
        world.units.map((u) => u.id),
        4.5,
        2.5,
      ),
    ]);
    for (const u of world.units) {
      expect(u.target!.x).toBeLessThan(5);
    }
  });
});

describe('evitación', () => {
  it('dos unidades en el mismo punto se separan', () => {
    const world = worldOf(
      ['hhhhh', 'hhhhh', 'hhhhh'],
      [
        { owner: 1, kind: 'soldado', x: 2.5, y: 1.5 },
        { owner: 2, kind: 'soldado', x: 2.5, y: 1.5 },
      ],
    );
    for (let t = 0; t < SIM_TICKS_PER_SECOND * 3; t++) step(world, RULES);
    const [a, b] = world.units;
    expect(distance(a!, b!)).toBeGreaterThan(0.55);
  });

  it('una unidad en marcha aparta a una parada y sigue su camino', () => {
    const world = worldOf(
      ['hhhhhhhhhh', 'hhhhhhhhhh', 'hhhhhhhhhh'],
      [
        { owner: 1, kind: 'soldado', x: 0.5, y: 1.5 },
        { owner: 2, kind: 'soldado', x: 5, y: 1.5 },
      ],
    );
    step(world, RULES, [move([1], 9.5, 1.5)]);
    settle(world);
    const [mover, idle] = world.units;
    expect(mover).toMatchObject({ x: 9.5, y: 1.5, target: null });
    expect(distance(idle!, { x: 5, y: 1.5 })).toBeGreaterThan(0.1);
  });

  it('dos unidades que van de frente se cruzan y llegan', () => {
    const world = worldOf(
      ['hhhhhhhhhh', 'hhhhhhhhhh', 'hhhhhhhhhh'],
      [
        { owner: 1, kind: 'soldado', x: 0.5, y: 1.5 },
        { owner: 1, kind: 'soldado', x: 9.5, y: 1.5 },
      ],
    );
    step(world, RULES, [move([1], 9.5, 1.5), move([2], 0.5, 1.5)]);
    settle(world);
    const [a, b] = world.units;
    expect(distance(a!, { x: 9.5, y: 1.5 })).toBeLessThan(0.05);
    expect(distance(b!, { x: 0.5, y: 1.5 })).toBeLessThan(0.05);
  });

  it('muchas unidades al mismo punto acaban paradas y sin amontonarse', () => {
    const units: UnitSpawn[] = Array.from({ length: 12 }, (_, k) => ({
      owner: 1,
      kind: 'soldado',
      x: 1.5 + (k % 4),
      y: 1.5 + Math.floor(k / 4),
    }));
    const world = worldOf(
      Array.from({ length: 16 }, () => 'h'.repeat(16)),
      units,
    );
    step(world, RULES, [
      move(
        world.units.map((u) => u.id),
        11.5,
        11.5,
      ),
    ]);
    const ticks = settle(world, 30);
    expect(ticks).toBeLessThan(SIM_TICKS_PER_SECOND * 20);
    for (const a of world.units) {
      for (const b of world.units) {
        if (a.id < b.id) expect(distance(a, b)).toBeGreaterThan(0.4);
      }
    }
  });

  it('los empujones nunca meten a una unidad en el agua', () => {
    const world = worldOf(
      ['hhhhhhhh', 'hhhhhhhh', 'pppppppp'],
      [
        { owner: 1, kind: 'soldado', x: 0.5, y: 1.8 },
        { owner: 2, kind: 'soldado', x: 4, y: 1.9 },
      ],
    );
    step(world, RULES, [move([1], 7.5, 1.9)]);
    settle(world);
    expect(world.units[1]!.y).toBeLessThan(2);
  });

  it('un barco y un soldado no chocan entre sí', () => {
    const world = worldOf(
      ['sss', 'sss'],
      [
        { owner: 1, kind: 'soldado', x: 1.5, y: 0.5 },
        { owner: 1, kind: 'barco', x: 1.5, y: 0.5 },
      ],
    );
    step(world, RULES);
    expect(world.units[0]).toMatchObject({ x: 1.5, y: 0.5 });
    expect(world.units[1]).toMatchObject({ x: 1.5, y: 0.5 });
  });
});

describe('caminos y partidas guardadas', () => {
  function busyWorld(seed: number): World {
    const rng = seedRng(seed);
    const rows = Array.from({ length: 30 }, (_, j) =>
      Array.from({ length: 30 }, (_, i) => ((i * 5 + j * 3) % 13 === 4 ? 'r' : 'h')).join(''),
    );
    const units: UnitSpawn[] = [];
    while (units.length < 40) {
      const x = nextFloat(rng) * 30;
      const y = nextFloat(rng) * 30;
      if (rows[Math.floor(y)]![Math.floor(x)] === 'h') {
        units.push({ owner: 1 + (units.length % 2), kind: 'soldado', x, y });
      }
    }
    return worldOf(rows, units, seed);
  }

  function orders(world: World): Command[] {
    if (world.tick % 5 !== 0) return [];
    const unit = world.units[Math.floor(nextFloat(world.rng) * world.units.length)]!;
    return [move([unit.id], nextFloat(world.rng) * 30, nextFloat(world.rng) * 30, unit.owner)];
  }

  it('es determinista con obstáculos y empujones', () => {
    const run = (seed: number): string => {
      const world = busyWorld(seed);
      for (let t = 0; t < 1500; t++) step(world, RULES, orders(world));
      return hashWorld(world);
    };
    expect(run(4)).toBe(run(4));
  });

  it('guardar con caminos a medias y cargar sigue igual', () => {
    const straight = busyWorld(9);
    for (let t = 0; t < 900; t++) step(straight, RULES, orders(straight));

    const saved = busyWorld(9);
    for (let t = 0; t < 333; t++) step(saved, RULES, orders(saved));
    const json = JSON.stringify(serializeWorld(saved));
    const loaded = restoreWorld(JSON.parse(json) as WorldSnapshot);
    for (let t = 333; t < 900; t++) step(loaded, RULES, orders(loaded));
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });

  it('una partida de la versión 1 se carga y las unidades en marcha piden camino', () => {
    const world = worldOf(WALL, [
      { owner: 1, kind: 'soldado', x: 1.5, y: 1.5 },
      { owner: 1, kind: 'soldado', x: 2.5, y: 2.5 },
    ]);
    const v1 = {
      format: 'age-of-serrano/partida',
      version: 1,
      world: {
        ...serializeWorld(world).world,
        pathQueue: undefined,
        units: world.units.map((unit, k) => {
          const u: Record<string, unknown> = {
            ...unit,
            target: k === 0 ? { x: 10.5, y: 1.5 } : null,
          };
          delete u.path;
          delete u.stall;
          delete u.retries;
          return u;
        }),
      },
    } as unknown as WorldSnapshot;
    const loaded = restoreWorld(v1);
    expect(loaded.pathQueue).toEqual([{ units: [1], x: 10.5, y: 1.5, formed: true }]);
    expect(loaded.units[1]).toMatchObject({ path: [], stall: 0, retries: 0 });
    settle(loaded);
    expect(loaded.units[0]).toMatchObject({ x: 10.5, y: 1.5 });
  });

  it('varias lentas mandadas una a una al mismo punto se paran en vez de empujarse sin fin', () => {
    const rows = Array.from({ length: 12 }, () => 'h'.repeat(12));
    const world = worldOf(
      rows,
      Array.from({ length: 8 }, (_, k) => ({
        owner: 1,
        kind: 'lento',
        x: 1.5 + (k % 4),
        y: 1.5 + Math.floor(k / 4),
      })),
    );
    // Ocho órdenes sueltas (sin formación): todas al mismo punto exacto.
    step(
      world,
      RULES,
      world.units.map((u) => move([u.id], 8.5, 8.5)),
    );
    for (let t = 0; t < 30 * SIM_TICKS_PER_SECOND; t++) step(world, RULES);
    expect(world.units.every((u) => u.target === null)).toBe(true);
    for (const u of world.units) expect((u.x - 8.5) ** 2 + (u.y - 8.5) ** 2).toBeLessThan(4);
  });
});
