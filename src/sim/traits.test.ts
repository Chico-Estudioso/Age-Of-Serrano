import { describe, expect, it } from 'vitest';
import { abilityProblem } from './abilities';
import { buildingMaxHp, removeDestroyed } from './combat';
import { SIM_TICKS_PER_SECOND } from './constants';
import { workNeeded } from './construction';
import type { Rules } from './rules';
import { researchProblem } from './production';
import { hashWorld, restoreWorld, serializeWorld } from './snapshot';
import { placeBuilding } from './structures';
import { flatMap } from './terrain';
import {
  buildingCost,
  packFactor,
  researchCost,
  researchTime,
  shieldMax,
  takeDamage,
  traitEffects,
} from './traits';
import { type Command, createWorld, step, type UnitSpawn, type World } from './world';

/**
 * Una raza por característica: las de la segunda columna solo desde la edad
 * `segunda`. El jugador 1 es de la raza que toque; el 2, de `nada`.
 */
const RULES: Rules = {
  units: {
    soldado: {
      id: 'soldado',
      speed: 1,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      hp: 100,
      attack: { damage: { corte: 10 }, range: 0.25, reload: 1 },
    },
    aldeano: { id: 'aldeano', speed: 1, sight: 4, radius: 0.25, domain: 'land', hp: 40 },
  },
  terrains: { h: { id: 'hierba', land: true, water: false } },
  economy: { startingResources: { comida: 500 }, basePopulationCap: 50, maxPopulation: 200 },
  buildings: {
    'centro-urbano': {
      id: 'centro-urbano',
      size: [3, 3],
      sight: 6,
      population: 0,
      dropSite: [],
      hp: 1000,
    },
    casa: {
      id: 'casa',
      size: [2, 2],
      sight: 2,
      population: 5,
      dropSite: [],
      hp: 200,
      buildTime: 10,
      cost: { madera: 10 },
    },
  },
  techs: {
    mejora: {
      id: 'mejora',
      building: 'centro-urbano',
      cost: { comida: 100 },
      researchTime: 10,
      effects: [{ type: 'attack', multiply: 1.1 }],
    },
    segunda: {
      id: 'segunda',
      building: 'centro-urbano',
      cost: { comida: 100 },
      researchTime: 10,
      effects: [],
    },
    'gran-manada': {
      id: 'gran-manada',
      building: 'centro-urbano',
      race: 'manada',
      researchTime: 1,
      effects: [{ type: 'trait', trait: 'pack', multiply: { per: 2, max: 2 } }],
    },
    'gran-escudo': {
      id: 'gran-escudo',
      building: 'centro-urbano',
      race: 'escudos',
      researchTime: 1,
      effects: [{ type: 'trait', trait: 'shield', multiply: { fraction: 2 } }],
    },
    'mas-almas': {
      id: 'mas-almas',
      building: 'centro-urbano',
      race: 'almas',
      researchTime: 1,
      effects: [{ type: 'trait', trait: 'souls', multiply: { amount: 3 } }],
    },
    'almas-que-curan': {
      id: 'almas-que-curan',
      building: 'centro-urbano',
      race: 'almas',
      researchTime: 1,
      effects: [{ type: 'trait', trait: 'souls', multiply: { radius: 2 }, add: { heal: 5 } }],
    },
    'cura-doble': {
      id: 'cura-doble',
      building: 'centro-urbano',
      race: 'almas',
      researchTime: 1,
      effects: [{ type: 'trait', trait: 'souls', multiply: { heal: 2 } }],
    },
  },
  ages: [{ id: 'primera' }, { id: 'segunda' }],
  races: [
    { id: 'nada', traits: [] },
    { id: 'oficio', traits: [{ effects: [{ type: 'research', cost: 0.8, time: 0.8 }] }] },
    { id: 'manada', traits: [{ effects: [{ type: 'pack', per: 0.05, max: 0.25, radius: 3 }] }] },
    {
      id: 'almas',
      traits: [{ effects: [{ type: 'souls', resource: 'oro', amount: 5, radius: 5, heal: 0 }] }],
    },
    {
      id: 'escudos',
      traits: [{ effects: [{ type: 'shield', fraction: 0.25, delay: 5, recharge: 2 }] }],
    },
    {
      id: 'muros',
      traits: [
        {
          age: 'segunda',
          effects: [
            { type: 'buildingHp', multiply: 1.25 },
            { type: 'buildCost', buildings: ['casa'], multiply: 0.5 },
          ],
        },
      ],
    },
    {
      id: 'lobos',
      traits: [{ age: 'segunda', effects: [{ type: 'regen', amount: 1, delay: 5 }] }],
    },
    {
      id: 'culto',
      traits: [
        {
          age: 'segunda',
          effects: [
            {
              type: 'ability',
              units: ['aldeano'],
              ability: {
                id: 'sacrificio',
                cooldown: 1,
                target: 'around',
                radius: 4,
                affects: 'allies',
                effects: [{ type: 'heal', amount: 60 }, { type: 'sacrifice' }],
              },
            },
          ],
        },
      ],
    },
    { id: 'aliens', traits: [{ effects: [{ type: 'selfBuild', rate: 0.5 }] }] },
  ],
};

/** El centro urbano del jugador 1 es el 1; luego, las unidades en el orden de `units`. */
function newWorld(race: string, units: UnitSpawn[] = []): World {
  return createWorld(
    {
      seed: 1,
      map: flatMap(30, 30),
      players: [
        { id: 1, name: 'Jugador', team: 'azul', race },
        { id: 2, name: 'Rival', team: 'rojo', race: 'nada' },
      ],
      buildings: [{ owner: 1, kind: 'centro-urbano', x: 1, y: 1 }],
      units,
      fog: false,
    },
    RULES,
  );
}

function run(world: World, ticks: number, commands: Command[] = []): void {
  step(world, RULES, commands);
  for (let t = 1; t < ticks; t++) step(world, RULES);
}

const unit = (world: World, id: number) => world.units.find((u) => u.id === id);
const research = (tech: string): Command => ({ type: 'research', player: 1, building: 1, tech });

describe('características de raza', () => {
  it('oficio: las tecnologías y los avances de edad cuestan y tardan un 20 % menos', () => {
    const world = newWorld('oficio');
    expect(researchCost(world, RULES, 1, 'mejora')).toEqual({ comida: 80 });
    expect(researchTime(world, RULES, 1, 'mejora')).toBe(8);
    expect(researchCost(world, RULES, 1, 'segunda')).toEqual({ comida: 80 });
    expect(researchTime(world, RULES, 1, 'segunda')).toBe(8);
    // Los demás pagan lo de siempre.
    expect(researchCost(world, RULES, 2, 'mejora')).toEqual({ comida: 100 });
    run(world, 1, [research('mejora')]);
    expect(world.players[0]!.resources.comida).toBe(420);
    run(world, 8 * SIM_TICKS_PER_SECOND - 1);
    expect(world.players[0]!.techs).toContain('mejora');
    // Al cancelar, se devuelve lo que se pagó.
    run(world, 1, [research('segunda')]);
    expect(world.players[0]!.resources.comida).toBe(340);
    run(world, 1, [{ type: 'cancelTrain', player: 1, building: 1, index: 0 }]);
    expect(world.players[0]!.resources.comida).toBe(420);
  });

  it('manada: pega un 5 % más por cada una suya cerca, hasta un 25 %', () => {
    const soldiers = (n: number): UnitSpawn[] =>
      Array.from({ length: n }, (_, k) => ({
        owner: 1,
        kind: 'soldado',
        x: 10.5 + (k % 3),
        y: 10.5 + Math.floor(k / 3),
      }));
    const three = newWorld('manada', [
      ...soldiers(4),
      // Las del rival y las lejanas no cuentan.
      { owner: 2, kind: 'soldado', x: 11.5, y: 12.5 },
      { owner: 1, kind: 'soldado', x: 25.5, y: 25.5 },
    ]);
    expect(packFactor(three, RULES, unit(three, 2)!)).toBeCloseTo(1.15);
    const many = newWorld('manada', soldiers(9));
    expect(packFactor(many, RULES, unit(many, 2)!)).toBeCloseTo(1.25);
    const alone = newWorld('nada', soldiers(4));
    expect(packFactor(alone, RULES, unit(alone, 2)!)).toBe(1);
    // En combate: 10 × 1,05 (una al lado).
    const fight = newWorld('manada', [
      { owner: 1, kind: 'soldado', x: 10.5, y: 10.5 },
      { owner: 1, kind: 'soldado', x: 10.5, y: 12.5 },
      { owner: 2, kind: 'soldado', x: 11, y: 10.5 },
    ]);
    run(fight, 1, [{ type: 'attack', player: 1, units: [2], target: 4 }]);
    run(fight, 10);
    expect(unit(fight, 4)!.damage).toBeCloseTo(10.5);
  });

  it('cosecha de almas: cada enemigo que muere cerca de una suya da oro', () => {
    const world = newWorld('almas', [
      { owner: 1, kind: 'soldado', x: 10.5, y: 10.5 },
      { owner: 2, kind: 'soldado', x: 12.5, y: 10.5 },
      { owner: 2, kind: 'soldado', x: 25.5, y: 25.5 },
      { owner: 1, kind: 'soldado', x: 10.5, y: 12.5 },
    ]);
    // Uno cerca, uno lejos y uno suyo: solo cuenta el primero.
    for (const id of [3, 4, 5]) unit(world, id)!.damage = 100;
    removeDestroyed(world, RULES);
    expect(world.units.map((u) => u.id)).toEqual([2]);
    expect(world.players[0]!.resources.oro).toBe(5);
    expect(world.players[1]!.resources.oro ?? 0).toBe(0);
  });

  it('almas que curan: cada enemigo que muere cerca cura a los suyos de alrededor', () => {
    const spawn = (): World => {
      const world = newWorld('almas', [
        { owner: 1, kind: 'soldado', x: 10.5, y: 10.5 },
        { owner: 1, kind: 'soldado', x: 10.5, y: 11.5 },
        { owner: 1, kind: 'soldado', x: 25.5, y: 25.5 },
        { owner: 1, kind: 'soldado', x: 11.5, y: 11.5 },
        { owner: 2, kind: 'soldado', x: 12.5, y: 10.5 },
        { owner: 2, kind: 'soldado', x: 12.5, y: 11.5 },
        { owner: 2, kind: 'soldado', x: 12.5, y: 12.5 },
      ]);
      // Herida, casi entera y lejos; la cuarta muere a la vez que dos enemigos; el otro sigue.
      for (const [id, damage] of [
        [2, 40],
        [3, 6],
        [4, 40],
        [5, 100],
        [6, 100],
        [7, 100],
        [8, 40],
      ]) {
        unit(world, id!)!.damage = damage!;
      }
      return world;
    };
    const damages = (world: World) => {
      removeDestroyed(world, RULES);
      return world.units.map((u) => [u.id, u.damage]);
    };
    // Sin la tecnología, solo dan oro.
    expect(damages(spawn())).toEqual([
      [2, 40],
      [3, 6],
      [4, 40],
      [8, 40],
    ]);
    // Con ella, 5 por alma (dos almas), sin pasar de la vida entera ni revivir a nadie.
    const healed = spawn();
    healed.players[0]!.techs.push('almas-que-curan');
    expect(damages(healed)).toEqual([
      [2, 30],
      [3, 0],
      [4, 40],
      [8, 40],
    ]);
    expect(healed.players[0]!.resources.oro).toBe(10);
    // Las sumas, después de las multiplicaciones, se investiguen en el orden que se investiguen.
    for (const techs of [
      ['almas-que-curan', 'cura-doble'],
      ['cura-doble', 'almas-que-curan'],
    ]) {
      const world = spawn();
      world.players[0]!.techs.push(...techs);
      expect(traitEffects(world, RULES, 1)).toEqual([
        { type: 'souls', resource: 'oro', amount: 5, radius: 10, heal: 5 },
      ]);
    }
  });

  it('las tecnologías de raza multiplican los números de su característica; solo las investiga esa raza', () => {
    // Manada: el doble por cada una y el doble de tope (8 cerca: +80 %, hasta +50 %).
    const nine: UnitSpawn[] = Array.from({ length: 9 }, (_, k) => ({
      owner: 1,
      kind: 'soldado',
      x: 10.5 + (k % 3),
      y: 10.5 + Math.floor(k / 3),
    }));
    const pack = newWorld('manada', nine);
    expect(packFactor(pack, RULES, unit(pack, 2)!)).toBeCloseTo(1.25);
    pack.players[0]!.techs.push('gran-manada');
    expect(packFactor(pack, RULES, unit(pack, 2)!)).toBeCloseTo(1.5);
    expect(traitEffects(pack, RULES, 1)).toEqual([{ type: 'pack', per: 0.1, max: 0.5, radius: 3 }]);
    // Las reglas no cambian: los demás de esa raza siguen igual.
    expect(RULES.races?.find((r) => r.id === 'manada')?.traits[0]?.effects[0]).toMatchObject({
      per: 0.05,
    });
    // Escudos: el doble de escudo.
    const shields = newWorld('escudos', [{ owner: 1, kind: 'soldado', x: 10.5, y: 10.5 }]);
    shields.players[0]!.techs.push('gran-escudo');
    expect(shieldMax(shields, RULES, unit(shields, 2)!)).toBe(50);
    // Almas: el triple de oro por alma.
    const souls = newWorld('almas', [
      { owner: 1, kind: 'soldado', x: 10.5, y: 10.5 },
      { owner: 2, kind: 'soldado', x: 12.5, y: 10.5 },
    ]);
    souls.players[0]!.techs.push('mas-almas');
    unit(souls, 3)!.damage = 100;
    removeDestroyed(souls, RULES);
    expect(souls.players[0]!.resources.oro).toBe(15);
    // Solo la investiga su raza: el rival (de otra) no.
    const center = pack.buildings[0]!;
    expect(researchProblem(pack, RULES, 1, center, 'gran-escudo')).toBe('es de otra raza');
    expect(researchProblem(shields, RULES, 1, shields.buildings[0]!, 'gran-manada')).toBe(
      'es de otra raza',
    );
  });

  it('escudos: se llevan el daño antes que la vida y se recargan si no les pegan', () => {
    const world = newWorld('escudos', [{ owner: 1, kind: 'soldado', x: 10.5, y: 10.5 }]);
    const shielded = unit(world, 2)!;
    expect(shieldMax(world, RULES, shielded)).toBe(25);
    takeDamage(world, RULES, shielded, 30);
    expect(shielded.shieldLost).toBe(25);
    expect(shielded.damage).toBe(5);
    // Durante 5 s no se recarga; luego, entero en 2 s. La vida no se cura.
    run(world, 5 * SIM_TICKS_PER_SECOND);
    expect(shielded.shieldLost).toBe(25);
    run(world, SIM_TICKS_PER_SECOND);
    expect(shielded.shieldLost).toBeCloseTo(12.5);
    run(world, SIM_TICKS_PER_SECOND);
    expect(shielded.shieldLost).toBe(0);
    expect(shielded.damage).toBe(5);
    // Sin la característica, todo va a la vida.
    const other = newWorld('nada', [{ owner: 1, kind: 'soldado', x: 10.5, y: 10.5 }]);
    takeDamage(other, RULES, unit(other, 2)!, 30);
    expect(unit(other, 2)!.damage).toBe(30);
  });

  it('constructores: desde la segunda edad, edificios con un 25 % más de vida y casas a mitad de precio', () => {
    const world = newWorld('muros');
    const center = world.buildings[0]!;
    expect(buildingMaxHp(RULES, center, world)).toBe(1000);
    expect(buildingCost(world, RULES, 1, 'casa')).toEqual({ madera: 10 });
    world.players[0]!.techs.push('segunda');
    expect(buildingMaxHp(RULES, center, world)).toBe(1250);
    expect(buildingCost(world, RULES, 1, 'casa')).toEqual({ madera: 5 });
    expect(buildingCost(world, RULES, 2, 'casa')).toEqual({ madera: 10 });
    // El daño que no llega a la vida de antes ya no lo tira.
    center.damage = 1100;
    run(world, 1);
    expect(world.buildings).toHaveLength(1);
  });

  it('regeneración: desde la segunda edad, se curan si no les pegan en 5 s', () => {
    const world = newWorld('lobos', [{ owner: 1, kind: 'soldado', x: 10.5, y: 10.5 }]);
    const wolf = unit(world, 2)!;
    wolf.damage = 50;
    run(world, 10 * SIM_TICKS_PER_SECOND);
    expect(wolf.damage).toBe(50);
    world.players[0]!.techs.push('segunda');
    takeDamage(world, RULES, wolf, 10);
    run(world, 5 * SIM_TICKS_PER_SECOND - 1);
    expect(wolf.damage).toBe(60);
    run(world, 10 * SIM_TICKS_PER_SECOND + 1);
    expect(wolf.damage).toBeCloseTo(50);
  });

  it('sacrificio: desde la segunda edad, el aldeano muere y cura a los suyos de alrededor', () => {
    const world = newWorld('culto', [
      { owner: 1, kind: 'aldeano', x: 10.5, y: 10.5 },
      { owner: 1, kind: 'soldado', x: 12.5, y: 10.5 },
      { owner: 2, kind: 'soldado', x: 10.5, y: 12.5 },
      { owner: 1, kind: 'soldado', x: 20.5, y: 20.5 },
    ]);
    for (const id of [3, 4, 5]) unit(world, id)!.damage = 80;
    const sacrifice: Command = { type: 'ability', player: 1, unit: 2, ability: 'sacrificio' };
    expect(abilityProblem(world, RULES, sacrifice)).toBe('no tiene esa habilidad');
    world.players[0]!.techs.push('segunda');
    expect(abilityProblem(world, RULES, sacrifice)).toBeNull();
    run(world, 1, [sacrifice]);
    expect(unit(world, 2)).toBeUndefined();
    expect(unit(world, 3)!.damage).toBe(20);
    // Ni al enemigo ni a la lejana.
    expect(unit(world, 4)!.damage).toBe(80);
    expect(unit(world, 5)!.damage).toBe(80);
  });

  it('teletransporte: los cimientos se construyen solos, a medio aldeano', () => {
    const make = (race: string) => {
      const world = newWorld(race);
      const site = placeBuilding(world, RULES, { owner: 1, kind: 'casa', x: 10, y: 10 });
      site.built = false;
      return { world, site };
    };
    const { world, site } = make('aliens');
    const needed = workNeeded(RULES, 'casa');
    run(world, needed * 2 - 1);
    expect(site.built).toBe(false);
    run(world, 1);
    expect(site.built).toBe(true);
    const other = make('nada');
    run(other.world, needed * 2);
    expect(other.site.built).toBe(false);
  });

  it('con el escudo a medio recargar, sigue igual tras guardar y cargar', () => {
    const make = () => {
      const world = newWorld('escudos', [
        { owner: 1, kind: 'soldado', x: 10.5, y: 10.5 },
        { owner: 2, kind: 'soldado', x: 11, y: 10.5 },
      ]);
      run(world, 1, [{ type: 'attack', player: 2, units: [3], target: 2 }]);
      return world;
    };
    const straight = make();
    const saved = make();
    run(straight, 60);
    run(saved, 60);
    expect(unit(saved, 2)!.shieldLost).toBeGreaterThan(0);
    const loaded = restoreWorld(JSON.parse(JSON.stringify(serializeWorld(saved))));
    run(straight, 300);
    run(loaded, 300);
    expect(hashWorld(loaded)).toBe(hashWorld(straight));
  });
});
