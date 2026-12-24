import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { placeBuilding, removeBuilding } from '../sim/structures';
import { flatMap } from '../sim/terrain';
import { createWorld, spawnUnit, type World } from '../sim/world';
import { ALERT_SECONDS, BASE_RADIUS, BaseWatcher } from './bases';

const RULES = rulesFrom(CATALOG);

function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(80, 80),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      fog: false,
    },
    RULES,
  );
}

const town = (world: World, x: number, y: number, owner = 1) =>
  placeBuilding(world, RULES, { kind: 'centro-urbano', owner, x, y });

/** Pasan los segundos y se vuelve a mirar. */
function look(watcher: BaseWatcher, world: World, seconds = 1) {
  world.tick += seconds * 20;
  return watcher.update(world, RULES);
}

describe('bases del jugador', () => {
  it('son sus centros urbanos construidos, con su número y su centro', () => {
    const world = newWorld();
    town(world, 10, 10);
    town(world, 60, 10);
    town(world, 30, 30, 2);
    town(world, 60, 60).built = false;
    placeBuilding(world, RULES, { kind: 'casa', owner: 1, x: 20, y: 20 });
    const views = look(new BaseWatcher(1), world);
    expect(views.map((b) => [b.n, b.at, b.attacked])).toEqual([
      [1, { x: 11.5, y: 11.5 }, false],
      [2, { x: 61.5, y: 11.5 }, false],
    ]);
  });

  it('el número no cambia al caer otra, y la siguiente que se funda ocupa el hueco', () => {
    const world = newWorld();
    const first = town(world, 10, 10);
    town(world, 60, 10);
    town(world, 10, 60);
    const watcher = new BaseWatcher(1);
    look(watcher, world);
    removeBuilding(world, first.id);
    expect(look(watcher, world).map((b) => b.n)).toEqual([2, 3]);
    town(world, 60, 60);
    expect(look(watcher, world).map((b) => [b.n, b.at.x])).toEqual([
      [1, 61.5],
      [2, 61.5],
      [3, 11.5],
    ]);
  });

  it('avisa de la que atacan, y deja de avisar cuando paran', () => {
    const world = newWorld();
    town(world, 10, 10);
    town(world, 60, 10);
    const house = placeBuilding(world, RULES, { kind: 'casa', owner: 1, x: 66, y: 12 });
    const watcher = new BaseWatcher(1);
    const attacked = (seconds = 1) =>
      look(watcher, world, seconds)
        .filter((b) => b.attacked)
        .map((b) => b.n);
    expect(attacked()).toEqual([]);
    house.damage += 5;
    expect(attacked()).toEqual([2]);
    expect(attacked(ALERT_SECONDS - 2)).toEqual([2]);
    expect(attacked(3)).toEqual([]);
  });

  it('también si pegan a una unidad cerca, pero no a la de lejos, a la herida que llega ni a la que se cura', () => {
    const world = newWorld();
    town(world, 10, 10);
    town(world, 60, 10);
    const near = spawnUnit(world, RULES, { kind: 'aldeano', owner: 1, x: 14, y: 14 });
    const far = spawnUnit(world, RULES, {
      kind: 'soldado',
      owner: 1,
      x: 11.5 + BASE_RADIUS + 2,
      y: 11.5,
    });
    const watcher = new BaseWatcher(1);
    const attacked = () =>
      look(watcher, world)
        .filter((b) => b.attacked)
        .map((b) => b.n);
    attacked();
    far.damage += 5;
    expect(attacked()).toEqual([]);
    spawnUnit(world, RULES, { kind: 'soldado', owner: 1, x: 13, y: 13 }).damage = 20;
    expect(attacked()).toEqual([]);
    near.damage = 10;
    expect(attacked()).toEqual([1]);
    look(watcher, world, 10);
    near.damage = 3;
    expect(attacked()).toEqual([]);
  });

  it('saltar va a la que atacan y, si no, a la siguiente dando la vuelta', () => {
    const world = newWorld();
    town(world, 10, 10);
    town(world, 60, 10);
    const third = town(world, 10, 60);
    const watcher = new BaseWatcher(1);
    look(watcher, world);
    expect([watcher.next()!.n, watcher.next()!.n]).toEqual([1, 2]);
    expect(watcher.visit(1)!.n).toBe(1);
    third.damage += 5;
    look(watcher, world);
    expect([watcher.next()!.n, watcher.next()!.n]).toEqual([3, 3]);
    look(watcher, world, 10);
    expect(watcher.next()!.n).toBe(1);
    expect(watcher.visit(7)).toBeNull();
  });

  it('una base que cambia de dueño deja de salir, y no avisa por ella', () => {
    const world = newWorld();
    town(world, 10, 10);
    const lost = town(world, 60, 10);
    const watcher = new BaseWatcher(1);
    look(watcher, world);
    lost.owner = 2;
    lost.damage += 5;
    expect(look(watcher, world).map((b) => [b.n, b.attacked])).toEqual([[1, false]]);
    expect(watcher.next()!.n).toBe(1);
  });
});
