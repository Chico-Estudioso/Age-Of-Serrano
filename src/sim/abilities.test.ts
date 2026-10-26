import { describe, expect, it } from 'vitest';
import { abilityProblem, abilityWait } from './abilities';
import { damageAgainst } from './combat';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { flatMap } from './terrain';
import { armorBonus, attackMultiplier, unitSpeed } from './techs';
import { type Command, createWorld, step, type UnitSpawn, type World } from './world';

/** Un héroe con una habilidad de cada clase, tropas normales y una torre para esconderse. */
const RULES: Rules = {
  units: {
    heroe: {
      id: 'heroe',
      speed: 1,
      sight: 6,
      radius: 0.3,
      domain: 'land',
      hp: 100,
      attack: { damage: { corte: 10 }, range: 0.25, reload: 1 },
      abilities: [
        {
          id: 'pizza',
          cooldown: 10,
          target: 'ally',
          range: 3,
          effects: [{ type: 'heal', amount: 30 }],
        },
        {
          id: 'dar',
          cooldown: 5,
          target: 'ally',
          range: 3,
          effects: [{ type: 'transfer', amount: 40 }],
        },
        {
          id: 'mordisco',
          cooldown: 8,
          target: 'enemy',
          range: 1,
          effects: [{ type: 'damage', amount: 25, lifesteal: 1 }],
        },
        {
          id: 'ladrido',
          cooldown: 12,
          target: 'around',
          radius: 3,
          affects: 'enemies',
          effects: [{ type: 'status', status: 'stun', seconds: 2 }],
        },
        {
          id: 'canto',
          cooldown: 12,
          target: 'around',
          radius: 3,
          affects: 'allies',
          effects: [{ type: 'status', status: 'rage', seconds: 5, amount: 1.5 }],
        },
        {
          id: 'aceite',
          cooldown: 12,
          target: 'point',
          range: 6,
          radius: 1.5,
          affects: 'enemies',
          effects: [{ type: 'status', status: 'slow', seconds: 3, amount: 0.5 }],
        },
        {
          id: 'vinagre',
          cooldown: 12,
          target: 'enemy',
          range: 5,
          effects: [{ type: 'status', status: 'armorDown', seconds: 4, amount: 0.3 }],
        },
        {
          id: 'silbido',
          cooldown: 12,
          target: 'around',
          radius: 3,
          affects: 'enemies',
          effects: [{ type: 'status', status: 'flee', seconds: 3 }],
        },
        {
          id: 'escondite',
          cooldown: 20,
          target: 'enemyBuilding',
          range: 2,
          effects: [{ type: 'status', status: 'hidden', seconds: 3 }],
        },
      ],
    },
    soldado: {
      id: 'soldado',
      speed: 1,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      hp: 50,
      armor: { corte: 0.4 },
      attack: { damage: { corte: 5 }, range: 0.25, reload: 1 },
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  buildings: {
    torre: { id: 'torre', size: [2, 2], sight: 4, population: 0, dropSite: [], hp: 100 },
  },
};

/** El héroe es la unidad 1; los demás, en el orden de `others`. Torre enemiga en (20, 20) si se pide. */
function newWorld(others: UnitSpawn[], tower = false): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [{ owner: 1, kind: 'heroe', x: 5.5, y: 5.5 }, ...others],
      buildings: tower ? [{ owner: 2, kind: 'torre', x: 7, y: 5 }] : [],
      fog: false,
    },
    RULES,
  );
}

type AbilityCommand = Extract<Command, { type: 'ability' }>;

const use = (
  ability: string,
  aim: { target?: number; x?: number; y?: number } = {},
): AbilityCommand => ({
  type: 'ability',
  player: 1,
  unit: 1,
  ability,
  ...aim,
});

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const unit = (world: World, id: number) => world.units.find((u) => u.id === id);

describe('habilidades activas', () => {
  it('curar a un aliado cerca; luego tarda en estar lista', () => {
    const world = newWorld([{ owner: 1, kind: 'soldado', x: 7.5, y: 5.5 }]);
    unit(world, 2)!.damage = 40;
    run(world, 1, [use('pizza', { target: 2 })]);
    expect(unit(world, 2)!.damage).toBe(10);
    // 10 s de recarga, menos el tick que ya ha pasado.
    expect(abilityWait(unit(world, 1)!, 'pizza')).toBeCloseTo(9.95);
    expect(abilityProblem(world, RULES, use('pizza', { target: 2 }))).toBe('aún no está lista');
    run(world, 199);
    expect(abilityWait(unit(world, 1)!, 'pizza')).toBe(0);
    expect(unit(world, 1)!.cooldowns).toEqual({});
  });

  it('dice por qué no se puede: de quién es, el objetivo y el alcance', () => {
    const world = newWorld([
      { owner: 1, kind: 'soldado', x: 15.5, y: 5.5 },
      { owner: 2, kind: 'soldado', x: 6.5, y: 5.5 },
    ]);
    expect(abilityProblem(world, RULES, use('pizza', { target: 2 }))).toBe('está demasiado lejos');
    expect(abilityProblem(world, RULES, use('pizza', { target: 3 }))).toBe(
      'tiene que ser de los tuyos',
    );
    expect(abilityProblem(world, RULES, use('mordisco', { target: 2 }))).toBe(
      'tiene que ser un enemigo',
    );
    expect(abilityProblem(world, RULES, use('pizza'))).toBe('hay que elegir a quién');
    expect(abilityProblem(world, RULES, use('aceite'))).toBe('hay que elegir dónde');
    expect(abilityProblem(world, RULES, use('volar'))).toBe('no tiene esa habilidad');
    expect(abilityProblem(world, RULES, { ...use('ladrido'), player: 2 })).toBe('no es tuya');
    expect(abilityProblem(world, RULES, use('escondite'))).toBe(
      'no hay ningún edificio enemigo cerca',
    );
  });

  it('pasar vida: el otro se cura y él la pierde, sin bajar de 1', () => {
    const world = newWorld([{ owner: 1, kind: 'soldado', x: 6.5, y: 5.5 }]);
    unit(world, 2)!.damage = 45;
    unit(world, 1)!.damage = 70;
    run(world, 1, [use('dar', { target: 2 })]);
    // Le quedaban 30: da 29 y se queda con 1.
    expect(unit(world, 1)!.damage).toBe(99);
    expect(unit(world, 2)!.damage).toBe(16);
  });

  it('un mordisco hace daño sin contar la armadura, roba esa vida y, si mata, se quita', () => {
    const world = newWorld([{ owner: 2, kind: 'soldado', x: 6.2, y: 5.5 }]);
    unit(world, 1)!.damage = 30;
    run(world, 1, [use('mordisco', { target: 2 })]);
    expect(unit(world, 2)!.damage).toBeGreaterThanOrEqual(25);
    expect(unit(world, 1)!.damage).toBeLessThanOrEqual(5);
    unit(world, 2)!.damage = 40;
    unit(world, 1)!.cooldowns = {};
    run(world, 1, [use('mordisco', { target: 2 })]);
    expect(unit(world, 2)).toBeUndefined();
  });

  it('alrededor: aturde a los enemigos cerca y da furia a los suyos', () => {
    const world = newWorld([
      { owner: 2, kind: 'soldado', x: 7.5, y: 5.5 },
      { owner: 2, kind: 'soldado', x: 12.5, y: 5.5 },
      { owner: 1, kind: 'soldado', x: 5.5, y: 7.5 },
    ]);
    run(world, 1, [use('ladrido'), use('canto')]);
    expect(unit(world, 2)!.effects.map((e) => e.type)).toEqual(['stun']);
    expect(unit(world, 3)!.effects).toEqual([]);
    expect(unit(world, 4)!.effects.map((e) => e.type)).toEqual(['rage']);
    expect(attackMultiplier(world, RULES, unit(world, 4)!)).toBe(1.5);
    expect(attackMultiplier(world, RULES, unit(world, 1)!)).toBe(1.5);
  });

  it('en un punto: el aceite frena a los enemigos de allí', () => {
    const world = newWorld([
      { owner: 2, kind: 'soldado', x: 10.5, y: 5.5 },
      { owner: 2, kind: 'soldado', x: 10.5, y: 9.5 },
    ]);
    run(world, 1, [use('aceite', { x: 10.5, y: 6 })]);
    expect(unitSpeed(world, RULES, unit(world, 2)!)).toBe(0.5);
    expect(unitSpeed(world, RULES, unit(world, 3)!)).toBe(1);
  });

  it('sin armadura, le entra más daño (la armadura no baja de 0)', () => {
    const world = newWorld([{ owner: 2, kind: 'soldado', x: 9.5, y: 5.5 }]);
    run(world, 1, [use('vinagre', { target: 2 })]);
    const target = unit(world, 2)!;
    expect(armorBonus(world, RULES, target)).toBeCloseTo(-0.3);
    const hit = RULES.units.heroe!.attack!;
    // 40 % menos 30 %: para el 10 %.
    expect(damageAgainst(hit, { corte: 0.4 }, [], 1, armorBonus(world, RULES, target))).toBeCloseTo(
      9,
    );
    expect(damageAgainst(hit, {}, [], 1, -0.3)).toBe(10);
  });

  it('el silbido hace huir a los enemigos de alrededor, que no atacan mientras', () => {
    const world = newWorld([{ owner: 2, kind: 'soldado', x: 6.1, y: 5.5 }]);
    run(world, 1, [{ type: 'attack', player: 2, units: [2], target: 1 }, use('silbido')]);
    run(world, 40);
    expect(unit(world, 1)!.damage).toBe(0);
    // Se ha alejado hacia el este.
    expect(unit(world, 2)!.x).toBeGreaterThan(8);
  });

  it('escondido junto a un edificio enemigo: ni anda, ni ataca, ni se le puede atacar', () => {
    const world = newWorld([{ owner: 2, kind: 'soldado', x: 4.9, y: 5.5 }], true);
    // La torre se pone antes: el héroe y el soldado van después.
    const hero = world.units.find((u) => u.kind === 'heroe')!;
    const enemy = world.units.find((u) => u.kind === 'soldado')!;
    run(world, 1, [
      { type: 'attack', player: 2, units: [enemy.id], target: hero.id },
      { ...use('escondite'), unit: hero.id },
      { type: 'move', player: 1, units: [hero.id], x: 1.5, y: 1.5 },
    ]);
    expect(hero.effects.map((e) => e.type)).toEqual(['hidden']);
    run(world, 40);
    expect(hero.damage).toBe(0);
    expect(hero.x).toBeCloseTo(5.5);
    expect(abilityProblem(world, RULES, { ...use('ladrido'), unit: hero.id })).toBe(
      'ahora no puede',
    );
    // Al salir, ya puede volver a actuar.
    run(world, 200);
    expect(hero.effects).toEqual([]);
  });

  it('con habilidades a medio recargar, sigue igual tras guardar y cargar', () => {
    const make = () =>
      newWorld([
        { owner: 2, kind: 'soldado', x: 7.5, y: 5.5 },
        { owner: 1, kind: 'soldado', x: 5.5, y: 7.5 },
      ]);
    const straight = make();
    const saved = make();
    const commands = [use('ladrido'), use('canto')];
    run(straight, 30, commands);
    run(saved, 30, commands);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(straight, 300);
    run(loaded, 300);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});
