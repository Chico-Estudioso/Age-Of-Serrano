import { describe, expect, it } from 'vitest';
import { AUDIO } from '../data/audio';
import { CATALOG, rulesFrom } from '../data/catalog';
import { placeBuilding, removeBuilding } from '../sim/structures';
import { flatMap } from '../sim/terrain';
import { createWorld, spawnUnit, type Unit, type World } from '../sim/world';
import { SoundWatcher } from './sound-watcher';

const RULES = rulesFrom(CATALOG);
const T = AUDIO.triggers;

function newWorld(): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(40, 40),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      fog: false,
    },
    RULES,
  );
}

/** El vigilante ya ha visto el mundo una vez (la primera solo toma nota). */
function watching(world: World): SoundWatcher {
  const watcher = new SoundWatcher(T, 1);
  watcher.update(world, RULES);
  return watcher;
}

function sounds(watcher: SoundWatcher, world: World): string[] {
  return watcher.update(world, RULES).map((c) => c.sound);
}

/** Pone a la unidad atacando con la recarga que se diga. */
function attacking(unit: Unit, target: number, cooldown: number): void {
  unit.task = {
    type: 'attack',
    target,
    x: unit.x + 1,
    y: unit.y,
    phase: 'attacking',
    cooldown,
    spot: -1,
    retries: 0,
    resume: null,
  };
}

describe('sonidos de lo que pasa en la partida', () => {
  it('la primera vez no suena nada, aunque haya de todo', () => {
    const world = newWorld();
    spawnUnit(world, RULES, { owner: 1, kind: 'soldado', x: 5.5, y: 5.5 });
    placeBuilding(world, RULES, { owner: 1, kind: 'casa', x: 10, y: 10 });
    world.players[0]!.techs.push('nueva-era');
    expect(new SoundWatcher(T, 1).update(world, RULES)).toEqual([]);
  });

  it('una unidad nueva propia avisa; la del rival, no', () => {
    const world = newWorld();
    const watcher = watching(world);
    spawnUnit(world, RULES, { owner: 2, kind: 'soldado', x: 5.5, y: 5.5 });
    expect(sounds(watcher, world)).toEqual([]);
    spawnUnit(world, RULES, { owner: 1, kind: 'aldeano', x: 6.5, y: 5.5 });
    expect(sounds(watcher, world)).toEqual([T.trained]);
  });

  it('unos cimientos propios suenan al ponerlos y al acabarlos', () => {
    const world = newWorld();
    const watcher = watching(world);
    const house = placeBuilding(world, RULES, { owner: 1, kind: 'casa', x: 10, y: 10 });
    house.built = false;
    expect(sounds(watcher, world)).toEqual([T.placed]);
    expect(sounds(watcher, world)).toEqual([]);
    house.built = true;
    expect(sounds(watcher, world)).toEqual([T.built]);
  });

  it('cada golpe suena según quién da y a qué', () => {
    const world = newWorld();
    const soldier = spawnUnit(world, RULES, { owner: 1, kind: 'soldado', x: 5.5, y: 5.5 });
    const spear = spawnUnit(world, RULES, { owner: 1, kind: 'lancero', x: 7.5, y: 5.5 });
    const archer = spawnUnit(world, RULES, { owner: 1, kind: 'arquero', x: 9.5, y: 5.5 });
    const enemy = spawnUnit(world, RULES, { owner: 2, kind: 'soldado', x: 6.5, y: 5.5 });
    const house = placeBuilding(world, RULES, { owner: 2, kind: 'casa', x: 20, y: 20 });
    attacking(soldier, enemy.id, 0.2);
    attacking(spear, house.id, 0.2);
    attacking(archer, enemy.id, 0.2);
    const watcher = watching(world);

    // Bajando la recarga no hay golpe.
    for (const u of [soldier, spear, archer]) if (u.task?.type === 'attack') u.task.cooldown = 0.1;
    expect(sounds(watcher, world)).toEqual([]);

    // Vuelve a empezar: acaba de golpear.
    for (const u of [soldier, spear, archer]) if (u.task?.type === 'attack') u.task.cooldown = 1.5;
    const cues = watcher.update(world, RULES);
    expect(cues.map((c) => c.sound)).toEqual([
      T.attack.melee,
      // Cuerpo a cuerpo contra un edificio, aunque el lancero tenga el suyo.
      T.attack.building,
      T.attack.ranged,
    ]);
    expect(cues[0]?.at).toEqual({ x: 5.5, y: 5.5 });

    // Contra una unidad, el lancero suena con el suyo.
    attacking(spear, enemy.id, 0);
    sounds(watcher, world);
    if (spear.task?.type === 'attack') spear.task.cooldown = 1.5;
    expect(sounds(watcher, world)).toEqual([T.attack.kinds.lancero]);
  });

  it('recoger madera u oro suena con cada unidad recogida; la comida, no', () => {
    const world = newWorld();
    const wood = spawnUnit(world, RULES, { owner: 1, kind: 'aldeano', x: 5.5, y: 5.5 });
    const food = spawnUnit(world, RULES, { owner: 1, kind: 'aldeano', x: 8.5, y: 5.5 });
    const gather = (resource: string) => ({
      type: 'gather' as const,
      node: 0,
      animal: 0,
      kind: 'arbol',
      resource,
      x: 0,
      y: 0,
      phase: 'gathering' as const,
      spot: -1,
      dropSite: 0,
      progress: 0,
      retries: 0,
    });
    wood.task = gather('madera');
    food.task = gather('comida');
    const watcher = watching(world);
    wood.carry = { resource: 'madera', amount: 1 };
    food.carry = { resource: 'comida', amount: 1 };
    expect(sounds(watcher, world)).toEqual([T.gather.madera]);
    expect(sounds(watcher, world)).toEqual([]);
  });

  it('suenan los muertos con vida (no los animales cazados) y los edificios destruidos', () => {
    const world = newWorld();
    const soldier = spawnUnit(world, RULES, { owner: 2, kind: 'soldado', x: 5.5, y: 6.5 });
    const deer = spawnUnit(world, RULES, { owner: 0, kind: 'ciervo', x: 15.5, y: 15.5 });
    const house = placeBuilding(world, RULES, { owner: 2, kind: 'casa', x: 20, y: 20 });
    const watcher = watching(world);
    world.units = world.units.filter((u) => u !== soldier && u !== deer);
    removeBuilding(world, house.id);
    const cues = watcher.update(world, RULES);
    expect(cues).toEqual([
      { sound: T.death, at: { x: 5.5, y: 6.5 } },
      { sound: T.destroyed, at: { x: 21, y: 21 } },
    ]);
  });

  it('si atacan lo propio avisa una vez, para oírlo solo fuera de la pantalla', () => {
    const world = newWorld();
    const a = spawnUnit(world, RULES, { owner: 1, kind: 'soldado', x: 5.5, y: 5.5 });
    const b = spawnUnit(world, RULES, { owner: 1, kind: 'soldado', x: 6.5, y: 5.5 });
    const enemy = spawnUnit(world, RULES, { owner: 2, kind: 'soldado', x: 9.5, y: 5.5 });
    const watcher = watching(world);
    a.damage = 5;
    b.damage = 5;
    enemy.damage = 5;
    expect(watcher.update(world, RULES)).toEqual([
      { sound: T.underAttack, at: { x: 5.5, y: 5.5 }, offscreen: true },
    ]);
  });

  it('una investigación acabada suena, y una edad, con la suya', () => {
    const world = newWorld();
    const watcher = watching(world);
    world.players[0]!.techs.push('hacha-doble');
    world.players[1]!.techs.push('nueva-era');
    expect(sounds(watcher, world)).toEqual([T.researched]);
    world.players[0]!.techs.push('nueva-era');
    expect(sounds(watcher, world)).toEqual([T.age]);
  });
});
