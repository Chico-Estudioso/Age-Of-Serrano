import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { aiCommands } from './ai';
import { visibilityAt, VISIBLE } from './fog';
import { navGrid, passableTile } from './nav';
import { outcomeFor } from './outcome';
import { friendly, hostile, sideOf } from './sides';
import { placeBuilding } from './structures';
import { flatMap } from './terrain';
import { type Command, createWorld, step, type World, type WorldOptions } from './world';

const rules = rulesFrom(CATALOG);

/** Tres jugadores: 1 y 3 en el bando 1, y 2 solo (en el bando 2). */
function newWorld(extra: Partial<WorldOptions> = {}): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(24, 24),
      players: [
        { id: 1, name: 'Jugador', team: 'azul', side: 1 },
        { id: 2, name: 'Rival', team: 'rojo', side: 2 },
        { id: 3, name: 'Aliado', team: 'verde', side: 1 },
      ],
      fog: false,
      ...extra,
    },
    rules,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, rules, commands);
  for (let t = 1; t < ticks; t++) step(world, rules);
}

describe('bandos', () => {
  it('los del mismo bando son aliados; los de otro, enemigos; la naturaleza, ni lo uno ni lo otro', () => {
    const world = newWorld();
    expect(sideOf(world, 3)).toBe(1);
    expect(hostile(world, 1, 3)).toBe(false);
    expect(friendly(world, 1, 3)).toBe(true);
    expect(hostile(world, 1, 2)).toBe(true);
    expect(hostile(world, 3, 2)).toBe(true);
    expect(hostile(world, 1, 0)).toBe(false);
    expect(friendly(world, 1, 0)).toBe(false);
    // Sin bando, cada uno va solo.
    const alone = createWorld(
      {
        seed: 1,
        map: flatMap(8, 8),
        players: [
          { id: 1, name: 'A', team: 'azul' },
          { id: 2, name: 'B', team: 'rojo' },
        ],
      },
      rules,
    );
    expect(alone.players.map((p) => p.side)).toEqual([1, 2]);
    expect(hostile(alone, 1, 2)).toBe(true);
  });

  it('los aliados no se pegan, ni solos ni mandados; al enemigo, sí', () => {
    const world = newWorld({
      units: [
        { owner: 1, kind: 'soldado', x: 5.5, y: 5.5 },
        { owner: 3, kind: 'soldado', x: 6.2, y: 5.5 },
        { owner: 2, kind: 'soldado', x: 18.5, y: 18.5 },
      ],
    });
    const [mine, ally, enemy] = world.units;
    run(world, 200, [{ type: 'attack', player: 1, units: [mine!.id], target: ally!.id }]);
    expect(ally!.damage).toBe(0);
    expect(mine!.damage).toBe(0);
    run(world, 400, [{ type: 'attack', player: 1, units: [mine!.id], target: enemy!.id }]);
    expect(enemy!.damage).toBeGreaterThan(0);
  });

  it('los del mismo bando ven lo que ve cualquiera de ellos', () => {
    const world = newWorld({
      fog: true,
      units: [
        { owner: 1, kind: 'soldado', x: 2.5, y: 2.5 },
        { owner: 3, kind: 'soldado', x: 20.5, y: 20.5 },
      ],
    });
    expect(visibilityAt(world, 1, 20, 20)).toBe(VISIBLE);
    expect(visibilityAt(world, 3, 2, 2)).toBe(VISIBLE);
    // El enemigo no.
    expect(visibilityAt(world, 2, 20, 20)).not.toBe(VISIBLE);
  });

  it('por la puerta de un aliado pasan las unidades de todo su bando, y no las del enemigo', () => {
    const world = newWorld();
    placeBuilding(world, rules, { owner: 3, kind: 'puerta', x: 10, y: 10 });
    expect(passableTile(navGrid(world, rules, 'land', 3), 10, 10)).toBe(true);
    expect(passableTile(navGrid(world, rules, 'land', 1), 10, 10)).toBe(true);
    expect(passableTile(navGrid(world, rules, 'land', 2), 10, 10)).toBe(false);
  });

  it('se gana al acabar con todos los enemigos, aunque el aliado siga vivo', () => {
    const world = newWorld({
      buildings: [
        { owner: 1, kind: 'casa', x: 2, y: 2 },
        { owner: 2, kind: 'casa', x: 18, y: 18 },
        { owner: 3, kind: 'casa', x: 2, y: 18 },
      ],
    });
    expect(outcomeFor(world, rules, 1)).toBeNull();
    world.buildings = world.buildings.filter((b) => b.owner !== 2);
    expect(outcomeFor(world, rules, 1)).toBe('victoria');
    expect(outcomeFor(world, rules, 3)).toBe('victoria');
    expect(outcomeFor(world, rules, 2)).toBe('derrota');
  });

  it('la IA no defiende su casa de sus aliados', () => {
    // Un soldado del jugador junto al centro urbano de la IA (lejos de los soldados
    // de ella, que no lo ven): a un enemigo así la IA manda a su ejército a por él.
    const world = newWorld({
      players: [
        { id: 1, name: 'Jugador', team: 'azul', side: 1 },
        { id: 2, name: 'Aliado IA', team: 'rojo', side: 1, ai: 'dificil' },
      ],
      buildings: [{ owner: 2, kind: 'centro-urbano', x: 16, y: 16 }],
      units: [
        { owner: 1, kind: 'soldado', x: 21.5, y: 21.5 },
        ...Array.from({ length: 4 }, (_, k) => ({
          owner: 2,
          kind: 'soldado',
          x: 10.5 + k,
          y: 10.5,
        })),
      ],
    });
    const mine = world.units[0]!;
    let sent = 0;
    for (let t = 0; t < 200; t++) {
      for (const c of aiCommands(world, rules)) {
        if (c.type === 'attackMove' && c.x === mine.x && c.y === mine.y) sent++;
      }
      step(world, rules);
    }
    expect(sent).toBe(0);
    expect(mine.damage).toBe(0);
  });
});
