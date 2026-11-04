import { describe, expect, it } from 'vitest';
import { buildProblem } from './construction';
import { researchProblem, trainProblem } from './production';
import type { Rules } from './rules';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import {
  armorBonus,
  attackMultiplier,
  carryCapacity,
  currentAge,
  equipmentOf,
  farmRate,
  gatherRate,
  missingRequirements,
  nextAge,
  unitSpeed,
} from './techs';
import { flatMap } from './terrain';
import { type Command, createWorld, type PlayerSetup, step, type World } from './world';

const RULES: Rules = {
  units: {
    aldeano: {
      id: 'aldeano',
      speed: 1,
      sight: 4,
      radius: 0.25,
      domain: 'land',
      cost: { comida: 50 },
      trainTime: 2,
      gatherer: { capacity: 10, rates: { madera: 1 } },
    },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: {
    startingResources: { comida: 200, madera: 200 },
    basePopulationCap: 0,
    maxPopulation: 200,
  },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 0,
      dropSite: ['madera'],
      trains: ['aldeano'],
    },
    almacen: { id: 'almacen', size: [2, 2], sight: 2, population: 0, dropSite: ['madera'] },
    granja: {
      id: 'granja',
      size: [2, 2],
      sight: 1,
      population: 0,
      dropSite: [],
      blocking: false,
      farm: { resource: 'comida', rate: 0.5 },
    },
  },
  nodes: { arbol: { id: 'arbol', resource: 'madera', amount: 500, size: [1, 1] } },
  techs: {
    hacha: {
      id: 'hacha',
      building: 'almacen',
      cost: { madera: 50 },
      researchTime: 2,
      effects: [{ type: 'gatherRate', resource: 'madera', multiply: 1.5 }],
    },
    sierra: {
      id: 'sierra',
      building: 'almacen',
      researchTime: 1,
      requires: ['hacha'],
      effects: [{ type: 'gatherRate', resource: 'madera', multiply: 2 }],
    },
    carretilla: {
      id: 'carretilla',
      building: 'centro-urbano',
      researchTime: 1,
      effects: [
        { type: 'speed', multiply: 2, units: ['aldeano'] },
        { type: 'carryCapacity', add: 5, units: ['aldeano'] },
      ],
    },
    arado: {
      id: 'arado',
      building: 'almacen',
      cost: { madera: 500 },
      researchTime: 1,
      effects: [{ type: 'farmRate', multiply: 2 }],
    },
    bronce: {
      id: 'bronce',
      building: 'almacen',
      researchTime: 1,
      effects: [
        { type: 'attack', multiply: 1.5, units: ['aldeano'] },
        { type: 'armor', add: 0.1 },
        { type: 'equipment', material: 'bronce', units: ['aldeano'] },
      ],
    },
    plata: {
      id: 'plata',
      building: 'almacen',
      researchTime: 1,
      requires: ['bronce'],
      effects: [
        { type: 'armor', add: 0.1 },
        { type: 'equipment', material: 'plata' },
      ],
    },
  },
};

/**
 * Jugador 1: centro urbano 1 (sin población: no puede entrenar), almacén 2 y
 * granja 3. Jugador 2: almacén 4. Aldeanos 6 (jugador 1) y 7 (jugador 2), árbol 5.
 */
function newWorld(techs: string[] = []): World {
  const players: PlayerSetup[] = [
    { id: 1, name: 'Jugador', team: 'azul', techs },
    { id: 2, name: 'Rival', team: 'rojo' },
  ];
  return createWorld(
    {
      seed: 1,
      map: flatMap(20, 20),
      players,
      buildings: [
        { owner: 1, kind: 'centro-urbano', x: 2, y: 2 },
        { owner: 1, kind: 'almacen', x: 8, y: 2 },
        { owner: 1, kind: 'granja', x: 8, y: 8 },
        { owner: 2, kind: 'almacen', x: 16, y: 16 },
      ],
      nodes: [{ kind: 'arbol', x: 10, y: 5 }],
      units: [
        { owner: 1, kind: 'aldeano', x: 10.5, y: 6.5 },
        { owner: 2, kind: 'aldeano', x: 14.5, y: 14.5 },
      ],
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const research = (tech: string, building = 2, player = 1): Command => ({
  type: 'research',
  player,
  building,
  tech,
});
const player = (world: World) => world.players[0]!;
const building = (world: World, id: number) => world.buildings.find((b) => b.id === id)!;

describe('tecnologías', () => {
  it('se investigan en la cola del edificio: se cobran, tardan y pasan a ser del jugador', () => {
    const world = newWorld();
    run(world, 1, [research('hacha')]);
    expect(player(world).resources.madera).toBe(150);
    expect(building(world, 2).queue).toEqual(['hacha']);
    // 2 segundos son 40 ticks: el primero ya contó.
    run(world, 38);
    expect(player(world).techs).toEqual([]);
    run(world, 1);
    expect(player(world).techs).toEqual(['hacha']);
    expect(building(world, 2).queue).toEqual([]);
    expect(world.units).toHaveLength(2);
  });

  it('no necesitan población: el centro urbano sin plazas investiga igual', () => {
    const world = newWorld();
    run(world, 21, [research('carretilla', 1)]);
    expect(player(world).techs).toEqual(['carretilla']);
  });

  it('dicen por qué no se pueden investigar', () => {
    const world = newWorld();
    const almacen = building(world, 2);
    expect(researchProblem(world, RULES, 1, almacen, 'sierra')).toBe('antes hace falta otra');
    expect(researchProblem(world, RULES, 1, almacen, 'carretilla')).toBe('aquí no se investiga');
    expect(researchProblem(world, RULES, 2, almacen, 'hacha')).toBe('el edificio no es tuyo');
    expect(researchProblem(world, RULES, 1, almacen, 'arado')).toBe('faltan recursos');
    expect(missingRequirements(world, RULES, 1, 'sierra')).toEqual(['hacha']);
    run(world, 1, [research('hacha')]);
    expect(researchProblem(world, RULES, 1, almacen, 'hacha')).toBe('ya se está investigando');
    run(world, 40);
    expect(researchProblem(world, RULES, 1, almacen, 'hacha')).toBe('ya está investigada');
    expect(researchProblem(world, RULES, 1, almacen, 'sierra')).toBeNull();
    almacen.built = false;
    expect(researchProblem(world, RULES, 1, almacen, 'sierra')).toBe('aún está en construcción');
  });

  it('la misma tecnología no entra dos veces en la cola, aunque se pida dos veces', () => {
    const world = newWorld();
    run(world, 1, [research('hacha'), research('hacha')]);
    expect(building(world, 2).queue).toEqual(['hacha']);
    expect(player(world).resources.madera).toBe(150);
  });

  it('quitarla de la cola devuelve lo que costó', () => {
    const world = newWorld();
    run(world, 5, [research('hacha')]);
    run(world, 1, [{ type: 'cancelTrain', player: 1, building: 2, index: 0 }]);
    expect(building(world, 2).queue).toEqual([]);
    expect(building(world, 2).progress).toBe(0);
    expect(player(world).resources.madera).toBe(200);
  });

  it('cambian los números de su jugador y no los del rival', () => {
    const world = newWorld(['hacha', 'sierra', 'carretilla', 'arado']);
    const mine = world.units.find((u) => u.owner === 1)!;
    const theirs = world.units.find((u) => u.owner === 2)!;
    expect(gatherRate(world, RULES, mine, 'madera')).toBeCloseTo(3);
    expect(gatherRate(world, RULES, theirs, 'madera')).toBe(1);
    expect(gatherRate(world, RULES, mine, 'oro')).toBe(0);
    expect(carryCapacity(world, RULES, mine)).toBe(15);
    expect(carryCapacity(world, RULES, theirs)).toBe(10);
    expect(unitSpeed(world, RULES, mine)).toBe(2);
    expect(unitSpeed(world, RULES, theirs)).toBe(1);
    expect(farmRate(world, RULES, building(world, 3))).toBe(1);
  });

  it('el equipo: ataque y armadura se suman; el material es el de la última investigada', () => {
    const world = newWorld(['bronce']);
    const mine = world.units.find((u) => u.owner === 1)!;
    const theirs = world.units.find((u) => u.owner === 2)!;
    expect(attackMultiplier(world, RULES, mine)).toBe(1.5);
    expect(armorBonus(world, RULES, mine)).toBeCloseTo(0.1);
    expect(equipmentOf(world, RULES, 1, 'aldeano')).toBe('bronce');
    // Solo para las unidades que dice, y solo para su jugador.
    expect(equipmentOf(world, RULES, 1, 'soldado')).toBeNull();
    expect(equipmentOf(world, RULES, 2, 'aldeano')).toBeNull();
    expect(attackMultiplier(world, RULES, theirs)).toBe(1);
    expect(armorBonus(world, RULES, theirs)).toBe(0);
    player(world).techs.push('plata');
    expect(equipmentOf(world, RULES, 1, 'aldeano')).toBe('plata');
    expect(equipmentOf(world, RULES, 1, 'soldado')).toBe('plata');
    expect(armorBonus(world, RULES, mine)).toBeCloseTo(0.2);
  });

  it('las mejoras de la aldea valen como tecnologías; su material va por encima', () => {
    const world = newWorld();
    const mine = world.units.find((u) => u.owner === 1)!;
    player(world).bonuses = [
      { type: 'attack', multiply: 1.1, units: ['aldeano'] },
      { type: 'armor', add: 0.05, units: ['aldeano'] },
      { type: 'equipment', material: 'diamante', units: ['aldeano'] },
    ];
    expect(attackMultiplier(world, RULES, mine)).toBeCloseTo(1.1);
    expect(armorBonus(world, RULES, mine)).toBeCloseTo(0.05);
    player(world).techs.push('bronce', 'plata');
    expect(attackMultiplier(world, RULES, mine)).toBeCloseTo(1.65);
    expect(equipmentOf(world, RULES, 1, 'aldeano')).toBe('diamante');
    expect(equipmentOf(world, RULES, 2, 'aldeano')).toBeNull();
    // Se guardan con la partida.
    const copy = restoreWorld(serializeWorld(world));
    expect(copy.players[0]!.bonuses).toEqual(player(world).bonuses);
    expect(hashWorld(copy)).toBe(hashWorld(world));
  });

  it('un aldeano con la tecnología recoge más madera en el mismo tiempo', () => {
    const cut = (techs: string[]): number => {
      const world = newWorld(techs);
      run(world, 1, [{ type: 'gather', player: 1, units: [6], node: 5 }]);
      run(world, 100);
      return world.nodes[0]!.amount;
    };
    const without = 500 - cut([]);
    const withAxe = 500 - cut(['hacha']);
    expect(without).toBeGreaterThan(0);
    expect(withAxe).toBeGreaterThan(without);
  });

  it('la partida sigue igual tras guardar y cargar a mitad de una investigación', () => {
    const straight = newWorld();
    run(straight, 1, [research('hacha')]);
    run(straight, 60);
    const saved = newWorld();
    run(saved, 1, [research('hacha')]);
    run(saved, 20);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(loaded, 40);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
    expect(loaded.players[0]!.techs).toEqual(['hacha']);
  });
});

describe('edades', () => {
  const AGES: Rules = {
    ...RULES,
    units: { ...RULES.units, soldado: { ...RULES.units.aldeano!, id: 'soldado', age: 'segunda' } },
    buildings: {
      ...RULES.buildings,
      'centro-urbano': { ...RULES.buildings!['centro-urbano']!, trains: ['aldeano', 'soldado'] },
      torre: {
        id: 'torre',
        size: [1, 1],
        sight: 1,
        population: 0,
        dropSite: [],
        buildTime: 5,
        age: 'segunda',
      },
    },
    techs: {
      ...RULES.techs,
      hacha: { ...RULES.techs!.hacha!, age: 'segunda' },
      segunda: {
        id: 'segunda',
        building: 'centro-urbano',
        researchTime: 1,
        cost: { comida: 100 },
        effects: [],
      },
      tercera: {
        id: 'tercera',
        building: 'centro-urbano',
        researchTime: 1,
        requires: ['segunda'],
        effects: [],
      },
    },
    ages: [{ id: 'primera' }, { id: 'segunda' }, { id: 'tercera' }],
  };

  it('lo de otra edad no se puede hasta llegar; avanzar se investiga en el centro urbano', () => {
    const world = newWorld();
    const center = building(world, 1);
    expect(currentAge(world, AGES, 1)).toBe('primera');
    expect(nextAge(world, AGES, 1)).toBe('segunda');
    expect(trainProblem(world, AGES, 1, center, 'soldado')).toBe('hace falta otra edad');
    expect(researchProblem(world, AGES, 1, building(world, 2), 'hacha')).toBe(
      'hace falta otra edad',
    );
    expect(buildProblem(world, AGES, 1, 'torre', 14, 2)).toBe('hace falta otra edad');
    expect(researchProblem(world, AGES, 1, center, 'tercera')).toBe('antes hace falta otra');

    step(world, AGES, [research('segunda', 1)]);
    expect(player(world).resources.comida).toBe(100);
    for (let t = 0; t < 20; t++) step(world, AGES);
    expect(currentAge(world, AGES, 1)).toBe('segunda');
    expect(currentAge(world, AGES, 2)).toBe('primera');
    expect(nextAge(world, AGES, 1)).toBe('tercera');
    expect(trainProblem(world, AGES, 1, center, 'soldado')).toBeNull();
    expect(researchProblem(world, AGES, 1, building(world, 2), 'hacha')).toBeNull();
    expect(buildProblem(world, AGES, 1, 'torre', 14, 2)).toBeNull();
    player(world).techs.push('tercera');
    expect(nextAge(world, AGES, 1)).toBeUndefined();
  });
});
