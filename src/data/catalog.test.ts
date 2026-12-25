import { describe, expect, it } from 'vitest';
import {
  buildCatalog,
  buildingSprite,
  CATALOG,
  rulesFrom,
  techLines,
  TechTypeSchema,
  trainedBy,
} from './catalog';
import CATALOG_UNITS from './units.json';
import { SIM_TICKS_PER_SECOND } from '../sim/constants';
import { flatMap } from '../sim/terrain';
import { createWorld, step } from '../sim/world';

describe('catálogo', () => {
  it('carga las unidades del juego', () => {
    expect(CATALOG.units.soldado?.name).toBe('Soldado');
  });

  it('genera las reglas de la simulación', () => {
    expect(rulesFrom(CATALOG).units.soldado).toEqual({
      id: 'soldado',
      speed: 1.2,
      sight: 5,
      radius: 0.3,
      domain: 'land',
      population: 1,
      cost: { comida: 60, oro: 20 },
      trainTime: 18,
      race: 'sergones',
      hp: 60,
      armor: { corte: 0.25, perforacion: 0.15, aplastamiento: 0.1 },
      classes: ['infanteria'],
      attack: {
        damage: { corte: 7 },
        range: 0.25,
        reload: 1.5,
        bonus: { edificio: 1.5, lanceros: 1.5 },
      },
    });
    expect(rulesFrom(CATALOG).economy?.basePopulationCap).toBe(0);
  });

  it('comprueba los tipos de daño, las clases y que lo que ataca tenga vida', () => {
    const soldier = CATALOG.units.soldado!;
    const others = Object.values(CATALOG.units).filter((u) => u.id !== 'soldado');
    const withSoldier = (changes: object) => ({ units: [...others, { ...soldier, ...changes }] });
    expect(() => buildCatalog(withSoldier({ armor: { fuego: 0.5 } }))).toThrow(
      'La unidad soldado usa tipos de daño que no existen: fuego',
    );
    expect(() =>
      buildCatalog(withSoldier({ attack: { ...soldier.attack, bonus: { dragon: 2 } } })),
    ).toThrow('La unidad soldado usa clases que no existen: dragon');
    expect(() => buildCatalog(withSoldier({ hp: undefined }))).toThrow(
      'La unidad soldado ataca pero no tiene vida (hp)',
    );
    expect(() => buildCatalog(withSoldier({ armor: { corte: 1 } }))).toThrow();
    expect(CATALOG.combat.damageTypes.map((t) => t.name)).toEqual([
      'Corte',
      'Perforación',
      'Aplastamiento',
    ]);
  });

  it('rechaza datos inválidos', () => {
    const bad = { id: 'x', name: 'X', domain: 'aire', speed: 1, sight: 1, sprite: 'x' };
    expect(() => buildCatalog({ units: [bad] })).toThrow();
  });

  it('rechaza ids repetidos', () => {
    const unit = {
      id: 'x',
      name: 'X',
      domain: 'land',
      speed: 1,
      sight: 1,
      radius: 0.3,
      sprite: 'x',
    };
    expect(() => buildCatalog({ units: [unit, unit] })).toThrow(/repetidos/);
  });

  it('carga recursos y órdenes', () => {
    expect(CATALOG.resources.map((r) => r.id)).toEqual(['oro', 'madera', 'comida']);
    expect(CATALOG.commands.parar?.key).toBe('S');
    expect(CATALOG.units.soldado?.commands).toEqual(['atacar-mover', 'parar']);
  });

  it('rechaza unidades con órdenes desconocidas o en la misma tecla', () => {
    const unit = (commands: string[]) => ({
      id: 'x',
      name: 'X',
      domain: 'land',
      speed: 1,
      sight: 1,
      radius: 0.3,
      sprite: 'x',
      commands,
    });
    expect(() => buildCatalog({ units: [unit(['volar'])] })).toThrow(/no existen/);
    const commands = [
      { id: 'a', name: 'A', key: 'Q' },
      { id: 'b', name: 'B', key: 'Q' },
    ];
    expect(() => buildCatalog({ units: [unit(['a', 'b'])], commands })).toThrow(/misma tecla/);
  });

  it('rechaza órdenes en teclas fuera de la botonera', () => {
    expect(() =>
      buildCatalog({ units: CATALOG_UNITS, commands: [{ id: 'a', name: 'A', key: 'P' }] }),
    ).toThrow();
  });

  it('valida la economía y sus recursos', () => {
    expect(CATALOG.economy.startingResources).toEqual({ oro: 100, madera: 200, comida: 200 });
    const economy = { startingResources: { plata: 5 }, basePopulationCap: 10, maxPopulation: 200 };
    expect(() => buildCatalog({ economy })).toThrow(/recursos que no existen: plata/);
  });

  it('carga edificios y nodos de recursos', () => {
    expect(CATALOG.buildings['centro-urbano']?.dropSite).toEqual(['oro', 'madera', 'comida']);
    expect(CATALOG.buildings.casa?.population).toBe(10);
    expect(CATALOG.nodes.arbol?.resource).toBe('madera');
    const rules = rulesFrom(CATALOG);
    expect(rules.buildings?.almacen).toEqual({
      id: 'almacen',
      size: [2, 2],
      sight: 4,
      population: 0,
      dropSite: ['madera', 'oro'],
      trains: [],
      cost: { madera: 100 },
      buildTime: 35,
      hp: 500,
      armor: { corte: 0.5, perforacion: 0.7 },
      classes: ['edificio'],
    });
    expect(rules.nodes?.['mina-oro']?.size).toEqual([2, 2]);
    // La granja se pisa y da comida sin fin.
    expect(rules.buildings?.granja).toMatchObject({
      blocking: false,
      farm: { resource: 'comida', rate: 0.4 },
    });
    expect(rules.buildings?.casa?.blocking).toBeUndefined();
    const farm = {
      id: 'g',
      name: 'G',
      size: [2, 2],
      sight: 1,
      sprite: 'g',
      farm: { resource: 'plata', rate: 1 },
    };
    expect(() => buildCatalog({ buildings: [...Object.values(CATALOG.buildings), farm] })).toThrow(
      /granja g da un recurso que no existe: plata/,
    );
  });

  it('el aldeano construye casas, almacenes, graneros, granjas, muelles, mercados, cuarteles, campos de tiro, establos, herrerías, talleres de asedio, templos, fortalezas, torres, murallas y centros urbanos; lo que se construye necesita tiempo', () => {
    expect(rulesFrom(CATALOG).units.aldeano?.builds).toEqual([
      'casa',
      'almacen',
      'granero',
      'granja',
      'muelle',
      'mercado',
      'cuartel',
      'campo-de-tiro',
      'establo',
      'herreria',
      'taller-de-asedio',
      'templo',
      'fortaleza',
      'torre',
      'muralla',
      'puerta',
      'centro-urbano',
    ]);
    // La muralla va tramo a tramo; la puerta, también, y deja pasar a los suyos.
    expect(rulesFrom(CATALOG).buildings?.muralla).toMatchObject({ size: [1, 1], line: true });
    expect(rulesFrom(CATALOG).buildings?.puerta).toMatchObject({ line: true, gate: true });
    expect(rulesFrom(CATALOG).units.soldado?.builds).toBeUndefined();
    // El centro urbano, desde la Nueva Era y solo encima de un asentamiento abandonado.
    expect(rulesFrom(CATALOG).buildings?.['centro-urbano']).toMatchObject({
      buildTime: 90,
      cost: { madera: 300, oro: 200 },
      age: 'nueva-era',
      settlement: true,
    });
    expect(rulesFrom(CATALOG).nodes?.asentamiento).toMatchObject({
      resource: '',
      blocking: false,
      settlement: true,
    });
    const builder = {
      id: 'x',
      name: 'X',
      domain: 'land',
      speed: 1,
      sight: 1,
      radius: 0.3,
      sprite: 'x',
    };
    expect(() =>
      buildCatalog({ units: [{ ...builder, builds: ['catedral'] }], buildings: [] }),
    ).toThrow(/construye un edificio que no existe: catedral/);
    expect(() =>
      buildCatalog({
        units: [{ ...builder, builds: ['y'] }],
        buildings: [{ id: 'y', name: 'Y', size: [1, 1], sight: 1, sprite: 'y' }],
      }),
    ).toThrow(/no tiene tiempo de construcción/);
    const building = {
      id: 'y',
      name: 'Y',
      size: [1, 1],
      sight: 1,
      sprite: 'y',
      cost: { plata: 5 },
    };
    expect(() =>
      buildCatalog({ buildings: [...Object.values(CATALOG.buildings), building] }),
    ).toThrow(/cuesta recursos que no existen: plata/);
  });

  it('rechaza edificios y nodos con recursos desconocidos', () => {
    const building = {
      id: 'x',
      name: 'X',
      size: [1, 1],
      sight: 1,
      dropSite: ['plata'],
      sprite: 'x',
    };
    expect(() => buildCatalog({ buildings: [building] })).toThrow(/no existen: plata/);
    const node = {
      id: 'x',
      name: 'X',
      resource: 'plata',
      amount: 1,
      size: [1, 1],
      sprite: 'x',
      color: '#000000',
    };
    expect(() => buildCatalog({ nodes: [node] })).toThrow(/no existe: plata/);
    expect(() => buildCatalog({ nodes: [{ ...node, decor: true }] })).toThrow(
      /El adorno x no da recursos/,
    );
    expect(() =>
      buildCatalog({
        nodes: [{ ...node, resource: undefined, decor: true, settlement: true, blocking: false }],
      }),
    ).toThrow(/asentamiento y adorno a la vez/);
  });

  it('los cristales del Yacimiento son un adorno: no dan nada y no dejan pasar', () => {
    expect(CATALOG.nodes.cristales).toMatchObject({ decor: true, size: [1, 1], blocking: true });
    expect(CATALOG.nodes.cristales?.resource).toBeUndefined();
    expect(rulesFrom(CATALOG).nodes?.cristales).toMatchObject({ resource: '', blocking: true });
  });

  it('el tótem del culto (M12) tiene vida y se rompe, pero no se construye', () => {
    const totem = CATALOG.buildings['totem-del-culto']!;
    expect(totem).toMatchObject({ size: [2, 2], hp: 700, classes: ['edificio'] });
    expect(totem.cost).toBeUndefined();
    expect(totem.key).toBeUndefined();
    // Las flechas casi no le hacen nada: hay que ir a romperlo cuerpo a cuerpo.
    expect(totem.armor?.perforacion).toBeGreaterThan(totem.armor?.corte ?? 1);
    expect(Object.values(CATALOG.units).some((u) => u.builds?.includes('totem-del-culto'))).toBe(
      false,
    );
  });

  /** Cuántos segundos tardan `n` tropas de un tipo en romper un edificio (Infinity si no pueden en 3 minutos). */
  const breakBuilding = (kind: string, building: string, n = 6) => {
    const rules = rulesFrom(CATALOG);
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(24, 24),
        players: [
          { id: 1, name: 'Jugador', team: 'azul' },
          { id: 2, name: 'Enemigo', team: 'rojo' },
        ],
        units: Array.from({ length: n }, (_, k) => ({
          owner: 1,
          kind,
          x: 6.5 + (k % 6),
          y: 6.5 + Math.floor(k / 6),
        })),
        buildings: [{ owner: 2, kind: building, x: 8, y: 13 }],
        fog: false,
      },
      rules,
    );
    const target = world.buildings[0]!.id;
    const units = world.units.map((u) => u.id);
    step(world, rules, [{ type: 'attack', player: 1, units, target }]);
    for (let t = 1; t < 180 * SIM_TICKS_PER_SECOND; t++) {
      step(world, rules);
      if (world.buildings.length === 0) return t / SIM_TICKS_PER_SECOND;
    }
    return Infinity;
  };

  it('seis soldados rompen un tótem del culto en menos de un minuto; seis arqueros tardan mucho más', () => {
    const swords = breakBuilding('soldado', 'totem-del-culto');
    expect(swords).toBeLessThan(60);
    expect(breakBuilding('arquero', 'totem-del-culto')).toBeGreaterThan(2 * swords);
  });

  it('el teletransportador sevix (M18) tiene vida y se rompe, pero no se construye', () => {
    const gate = CATALOG.buildings.teletransportador!;
    expect(gate).toMatchObject({ size: [3, 3], hp: 1500, classes: ['edificio'] });
    expect(gate.cost).toBeUndefined();
    expect(gate.key).toBeUndefined();
    expect(gate.armor?.perforacion).toBeGreaterThan(gate.armor?.corte ?? 1);
    expect(Object.values(CATALOG.units).some((u) => u.builds?.includes('teletransportador'))).toBe(
      false,
    );
  });

  it('doce soldados rompen un teletransportador en menos de un minuto; seis tardan casi el doble y doce arqueros, mucho más', () => {
    const twelve = breakBuilding('soldado', 'teletransportador', 12);
    expect(twelve).toBeLessThan(60);
    expect(breakBuilding('soldado', 'teletransportador')).toBeGreaterThan(1.6 * twelve);
    expect(breakBuilding('arquero', 'teletransportador', 12)).toBeGreaterThan(2 * twelve);
  });

  it('el observatorio (M20) no se construye ni se puede atacar, y ve lejos', () => {
    const tower = CATALOG.buildings.observatorio!;
    expect(tower).toMatchObject({ size: [3, 3], classes: ['edificio'], sprite: 'observatorio' });
    expect(tower.hp).toBeUndefined();
    expect(tower.cost).toBeUndefined();
    expect(tower.key).toBeUndefined();
    expect(tower.sight).toBeGreaterThan(CATALOG.buildings.teletransportador!.sight);
    expect(Object.values(CATALOG.units).some((u) => u.builds?.includes('observatorio'))).toBe(
      false,
    );
    expect(breakBuilding('soldado', 'observatorio', 12)).toBe(Infinity);
  });

  /** `n` tropas atacan una torre de vigilancia: cuánto tardan en tirarla (Infinity si no pueden) y cuántas quedan. */
  const assaultTower = (kind: string, n: number) => {
    const rules = rulesFrom(CATALOG);
    const world = createWorld(
      {
        seed: 1,
        map: flatMap(30, 30),
        players: [
          { id: 1, name: 'Jugador', team: 'azul' },
          { id: 2, name: 'Enemigo', team: 'rojo' },
        ],
        units: Array.from({ length: n }, (_, k) => ({
          owner: 1,
          kind,
          x: 4.5 + (k % 6),
          y: 4.5 + Math.floor(k / 6),
        })),
        buildings: [{ owner: 2, kind: 'torre', x: 14, y: 18 }],
        fog: false,
      },
      rules,
    );
    const target = world.buildings[0]!.id;
    step(world, rules, [
      { type: 'attack', player: 1, units: world.units.map((u) => u.id), target },
    ]);
    for (let t = 1; t < 180 * SIM_TICKS_PER_SECOND; t++) {
      step(world, rules);
      if (world.buildings.length === 0)
        return { seconds: t / SIM_TICKS_PER_SECOND, left: world.units.length };
      if (world.units.length === 0) break;
    }
    return { seconds: Infinity, left: world.units.length };
  };

  it('la torre de vigilancia la construye el aldeano desde la Nueva Era y alcanza más que los arqueros', () => {
    const tower = CATALOG.buildings.torre!;
    expect(tower).toMatchObject({ size: [2, 2], age: 'nueva-era', classes: ['edificio'] });
    expect(CATALOG.units.aldeano!.builds).toContain('torre');
    expect(tower.attack!.range).toBeGreaterThan(CATALOG.units.arquero!.attack!.range);
    expect(tower.sight).toBeGreaterThan(tower.attack!.range);
    expect(rulesFrom(CATALOG).buildings?.torre?.attack).toEqual(tower.attack);
  });

  it('seis soldados tiran una torre perdiendo alguno; seis arqueros no pueden con ella', () => {
    const swords = assaultTower('soldado', 6);
    expect(swords.seconds).toBeLessThan(90);
    expect(swords.left).toBeLessThan(6);
    expect(swords.left).toBeGreaterThan(1);
    expect(assaultTower('arquero', 6)).toMatchObject({ seconds: Infinity, left: 0 });
  });

  it('un edificio que dispara tiene vida y alcance, y no tiene golpe especial, área ni robo de vida', () => {
    const tower = CATALOG.buildings.torre!;
    const others = Object.values(CATALOG.buildings).filter((b) => b.id !== 'torre');
    const withTower = (changes: object) => ({ buildings: [...others, { ...tower, ...changes }] });
    expect(() => buildCatalog(withTower({ hp: undefined }))).toThrow(
      'El edificio torre ataca pero no tiene vida (hp)',
    );
    const attack = tower.attack!;
    expect(() =>
      buildCatalog(withTower({ attack: { ...attack, splash: { radius: 1, fraction: 0.5 } } })),
    ).toThrow('El edificio torre dispara, pero solo flechas: sin golpes especiales');
    expect(() => buildCatalog(withTower({ attack: { ...attack, range: 1 } }))).toThrow(
      'El edificio torre dispara: su alcance es de 2 casillas o más',
    );
    for (const change of [{ buildingsOnly: true }, { minRange: 2 }]) {
      expect(() => buildCatalog(withTower({ attack: { ...attack, ...change } }))).toThrow(
        'El edificio torre dispara a la tropa a su alcance: sin alcance mínimo ni solo a edificios',
      );
    }
  });

  it('la fortaleza, del Futuro Arcano, tira cuatro flechas por andanada, mejora con Saeteras y Muros de sillería y da las tropas de élite', () => {
    const fort = CATALOG.buildings.fortaleza!;
    expect(fort).toMatchObject({ key: 'D', military: true, age: 'futuro-arcano', size: [4, 4] });
    expect(fort.attack).toMatchObject({ arrows: 4, range: 7 });
    expect(fort.hp).toBeGreaterThan(CATALOG.buildings.torre!.hp! * 4);
    const techs = Object.values(CATALOG.techs).filter((t) => t.building === 'fortaleza');
    expect(techs.map((t) => t.id)).toEqual([
      'saeteras',
      'muros-de-silleria',
      'infanteria-de-elite',
      'lanceros-de-elite',
      'tiradores-de-elite',
      'caballeria-de-elite',
    ]);
    expect(CATALOG.techs.saeteras!.effects).toEqual([
      { type: 'arrows', add: 1, buildings: ['fortaleza'] },
    ]);
    // Varias flechas, solo los edificios; y las mejoras, a edificios que existen y disparan.
    const soldier = CATALOG.units.soldado!;
    const units = Object.values(CATALOG.units).filter((u) => u.id !== 'soldado');
    expect(() =>
      buildCatalog({
        units: [...units, { ...soldier, attack: { ...soldier.attack!, arrows: 2 } }],
      }),
    ).toThrow('La unidad soldado tira varias flechas: eso es solo de los edificios');
    const withEffect = (effect: object) => () =>
      buildCatalog({
        techs: [
          ...Object.values(CATALOG.techs).filter((t) => t.id !== 'saeteras'),
          { ...CATALOG.techs.saeteras!, effects: [effect] },
        ],
      } as never);
    expect(withEffect({ type: 'arrows', add: 1, buildings: ['castillo'] })).toThrow(
      'La tecnología saeteras cambia edificios que no existen: castillo',
    );
    expect(withEffect({ type: 'arrows', add: 1, buildings: ['casa'] })).toThrow(
      'La tecnología saeteras mejora las flechas de edificios que no disparan: casa',
    );
    expect(withEffect({ type: 'buildingAttack', multiply: 1.2, buildings: ['casa'] })).toThrow(
      'La tecnología saeteras mejora las flechas de edificios que no disparan: casa',
    );
  });

  it('las tecnologías de economía siguen a las de antes, en edades más altas', () => {
    const techs = CATALOG.techs;
    const ageIndex = (id: string | undefined) => CATALOG.ages.findIndex((a) => a.id === id);
    const chains: [string, string, string][] = [
      ['sierra-arco', 'sierra-dos-hombres', 'almacen'],
      ['pico-minero', 'mineria-de-vetas', 'almacen'],
      ['mineria-de-vetas', 'pozo-profundo', 'almacen'],
      ['arado', 'rotacion-de-cultivos', 'granero'],
      ['rotacion-de-cultivos', 'regadio', 'granero'],
      ['carretilla', 'carro-de-mano', 'centro-urbano'],
    ];
    for (const [before, after, building] of chains) {
      expect(techs[after]?.requires, after).toContain(before);
      expect(techs[after]?.building, after).toBe(building);
      expect(ageIndex(techs[after]?.age), after).toBeGreaterThan(ageIndex(techs[before]?.age));
    }
    expect(techs['rotacion-de-cultivos']!.effects).toEqual([{ type: 'farmRate', multiply: 1.15 }]);
    expect(techs['cestos-y-lazos']).toMatchObject({ building: 'granero', age: 'nueva-era' });
  });

  it('las tecnologías de edificios: mampostería a todos, y murallas y torres por su lado', () => {
    const techs = CATALOG.techs;
    expect(techs.mamposteria!.effects).toEqual([{ type: 'buildingHp', multiply: 1.15 }]);
    expect(techs['murallas-de-piedra']!.effects).toEqual([
      { type: 'buildingHp', multiply: 1.8, buildings: ['muralla', 'puerta'] },
    ]);
    expect(techs['torres-reforzadas']).toMatchObject({ building: 'torre', age: 'etapa-serrana' });
    expect(techs['torres-reforzadas']!.effects).toEqual([
      { type: 'buildingAttack', multiply: 1.25, buildings: ['torre'] },
      { type: 'buildingHp', multiply: 1.25, buildings: ['torre'] },
    ]);
  });

  it('cada raza tiene dos tecnologías propias en el centro urbano que mejoran su característica', () => {
    const ofRace = (race: string) =>
      Object.values(CATALOG.techs)
        .filter((t) => t.race === race)
        .map((t) => t.id);
    expect(ofRace('sergones')).toEqual(['escuela-de-oficios', 'canteria-serrana']);
    expect(ofRace('lohloboh')).toEqual(['aullido-de-la-manada', 'sangre-de-lobo']);
    expect(ofRace('querberos')).toEqual(['cosecha-mayor', 'hambre-de-almas']);
    expect(ofRace('sevix')).toEqual(['escudos-mayores', 'forja-autonoma']);
    for (const tech of Object.values(CATALOG.techs).filter((t) => t.race)) {
      expect(tech.building, tech.id).toBe('centro-urbano');
      expect(tech.effects.map((e) => e.type)).toEqual(['trait']);
    }
    // Y en las reglas de la simulación, con su raza.
    expect(rulesFrom(CATALOG).techs?.['sangre-de-lobo']?.race).toBe('lohloboh');
    // Su raza tiene que existir y tener esa característica con esos números.
    const withTech = (change: object) => () =>
      buildCatalog({
        techs: [
          ...Object.values(CATALOG.techs).filter((t) => t.id !== 'cosecha-mayor'),
          { ...CATALOG.techs['cosecha-mayor']!, ...change },
        ],
      } as never);
    const boost = (multiply: object, trait = 'souls') => ({
      effects: [{ type: 'trait', trait, multiply }],
    });
    expect(withTech({})).not.toThrow();
    expect(withTech({ race: undefined })).toThrow(
      'La tecnología cosecha-mayor mejora una característica de raza: dile de qué raza es (race)',
    );
    expect(withTech({ race: 'elfos' })).toThrow(
      'La tecnología cosecha-mayor es de una raza que no existe: elfos',
    );
    expect(withTech(boost({ fraction: 2 }, 'shield'))).toThrow(
      'La tecnología cosecha-mayor mejora shield, que la raza querberos no tiene',
    );
    expect(withTech(boost({ resource: 2, plata: 2 }))).toThrow(
      'La tecnología cosecha-mayor multiplica lo que souls no tiene: resource, plata',
    );
    expect(withTech(boost({}))).toThrow();
    // También puede sumar (Hambre de almas: las almas curan más); algo tiene que hacer.
    const plus = (add?: object) => ({ effects: [{ type: 'trait', trait: 'souls', add }] });
    expect(withTech(plus({ heal: 5 }))).not.toThrow();
    expect(withTech(plus({ plata: 5 }))).toThrow(
      'La tecnología cosecha-mayor suma a lo que souls no tiene: plata',
    );
    expect(withTech(plus({}))).toThrow('nada que sumar');
    expect(withTech(plus())).toThrow('no multiplica ni suma nada');
    // Las almas curan desde el principio; con Hambre de almas, más y más lejos.
    const souls = CATALOG.races
      .find((r) => r.id === 'querberos')!
      .traits.flatMap((t) => t.effects)
      .find((e) => e.type === 'souls');
    expect(souls).toMatchObject({ amount: 6, radius: 7, heal: 8 });
    expect(CATALOG.techs['hambre-de-almas']!.effects).toEqual([
      { type: 'trait', trait: 'souls', multiply: { radius: 1.5 }, add: { heal: 5 } },
    ]);
  });

  it('cada tropa de élite mejora las cuatro de su papel, una de cada raza', () => {
    const roles: Record<string, string> = {
      'infanteria-de-elite': 'soldado',
      'lanceros-de-elite': 'lancero',
      'tiradores-de-elite': 'pistolero',
      'caballeria-de-elite': 'jinete',
    };
    const races = new Set<string>();
    for (const [id, base] of Object.entries(roles)) {
      const effects = CATALOG.techs[id]!.effects;
      expect(effects.map((e) => e.type)).toEqual(['attack', 'armor']);
      const units = (effects[0] as { units: string[] }).units;
      expect(units, id).toHaveLength(4);
      expect(units, id).toContain(base);
      expect((effects[1] as { units: string[] }).units).toEqual(units);
      for (const u of units) races.add(`${id}:${CATALOG.units[u]?.race ?? 'todas'}`);
    }
    expect(races.size).toBe(16);
  });

  it('el taller de asedio entrena, desde la Etapa Serrana, el ariete (solo edificios) y la catapulta (alcance mínimo y área)', () => {
    const workshop = CATALOG.buildings['taller-de-asedio']!;
    expect(workshop).toMatchObject({ key: 'S', military: true, age: 'etapa-serrana' });
    expect(workshop.trains).toEqual(['ariete', 'catapulta']);
    const ram = CATALOG.units.ariete!;
    const catapult = CATALOG.units.catapulta!;
    expect(ram).toMatchObject({ age: 'etapa-serrana', classes: ['asedio'] });
    expect(ram.attack).toMatchObject({ buildingsOnly: true, bonus: { edificio: 4 } });
    expect(catapult.attack).toMatchObject({ range: 7, minRange: 2.5, splash: { radius: 1.2 } });
    // La caballería es la que les gana.
    for (const id of ['jinete', 'jinete-de-caos', 'portaplagas', 'ocno']) {
      expect(CATALOG.units[id]!.attack?.bonus?.asedio).toBe(2);
    }
    const units = Object.values(CATALOG.units).filter((u) => u.id !== 'catapulta');
    expect(() =>
      buildCatalog({
        units: [...units, { ...catapult, attack: { ...catapult.attack!, minRange: 7 } }],
      }),
    ).toThrow('La unidad catapulta tiene el alcance mínimo igual o mayor que el alcance');
  });

  it('el carro del tótem (M15) se rompe como un edificio, no ataca y no se entrena', () => {
    const cart = CATALOG.units['carro-del-totem']!;
    expect(cart).toMatchObject({ race: 'querberos', hp: 1000, classes: ['edificio'] });
    expect(cart.attack).toBeUndefined();
    expect(cart.cost).toBeUndefined();
    expect(cart.armor?.perforacion).toBeGreaterThan(cart.armor?.corte ?? 1);
    // Más lento que los héroes y la infantería: se le alcanza a pie.
    for (const kind of ['durotan', 'rolca', 'elma', 'soldado', 'arquero'])
      expect(CATALOG.units[kind]!.speed, kind).toBeGreaterThan(cart.speed);
    expect(
      Object.values(CATALOG.buildings).some((b) => b.trains?.includes('carro-del-totem')),
    ).toBe(false);
  });

  it('rechaza el mismo id en una unidad y un edificio', () => {
    const building = { id: 'soldado', name: 'X', size: [1, 1], sight: 1, sprite: 'x' };
    expect(() =>
      buildCatalog({ buildings: [...Object.values(CATALOG.buildings), building] }),
    ).toThrow(/repetidos.*soldado/);
  });

  it('el aldeano recoge y una unidad no puede recoger recursos que no existen', () => {
    expect(rulesFrom(CATALOG).units.aldeano?.gatherer).toEqual({
      capacity: 10,
      rates: { madera: 0.5, oro: 0.45, comida: 0.6 },
    });
    expect(rulesFrom(CATALOG).units.soldado?.gatherer).toBeUndefined();
    const unit = {
      id: 'x',
      name: 'X',
      domain: 'land',
      speed: 1,
      sight: 1,
      radius: 0.3,
      sprite: 'x',
      gatherer: { capacity: 5, rates: { plata: 1 } },
    };
    expect(() => buildCatalog({ units: [unit] })).toThrow(/recoge recursos que no existen: plata/);
  });

  it('carga las tecnologías y las pasa a la simulación', () => {
    expect(CATALOG.techs.arado?.name).toBe('Arado');
    expect(rulesFrom(CATALOG).techs?.['sierra-arco']).toEqual({
      id: 'sierra-arco',
      building: 'almacen',
      researchTime: 35,
      cost: { comida: 150, madera: 100 },
      requires: ['hacha-doble'],
      age: 'etapa-serrana',
      effects: [{ type: 'gatherRate', resource: 'madera', multiply: 1.15 }],
    });
  });

  it('rechaza tecnologías que apuntan a cosas que no existen', () => {
    const tech = {
      id: 't',
      name: 'T',
      building: 'almacen',
      researchTime: 10,
      effects: [{ type: 'farmRate', multiply: 1.2 }],
    };
    const bad = (change: object) => () => buildCatalog({ techs: [{ ...tech, ...change }] });
    expect(bad({})).not.toThrow();
    expect(bad({ building: 'catedral' })).toThrow(/edificio que no existe: catedral/);
    expect(bad({ cost: { piedra: 5 } })).toThrow(/recursos que no existen: piedra/);
    expect(bad({ requires: ['nada'] })).toThrow(/tecnologías que no existen: nada/);
    expect(bad({ effects: [{ type: 'gatherRate', resource: 'piedra', multiply: 2 }] })).toThrow(
      /recurso que no existe: piedra/,
    );
    expect(bad({ effects: [{ type: 'speed', multiply: 2, units: ['dragon'] }] })).toThrow(
      /unidades que no existen: dragon/,
    );
    expect(bad({ effects: [{ type: 'equipment', material: 'cobre' }] })).toThrow(
      /material que no existe: cobre/,
    );
    expect(bad({ effects: [{ type: 'armor', add: 2 }] })).toThrow();
    expect(bad({ effects: [{ type: 'volar', multiply: 2 }] })).toThrow();
    expect(bad({ effects: [{ type: 'farmRate', multipy: 2 }] })).toThrow();
    expect(bad({ id: 'aldeano' })).toThrow(/Ids repetidos.*aldeano/);
  });

  it('las pasivas de los héroes van en los datos y pasan a la simulación', () => {
    const soldier = CATALOG.units.soldado!;
    const hero = {
      ...soldier,
      regen: 2,
      attack: {
        ...soldier.attack!,
        strike: { every: 3, push: 1, stun: 2 },
        splash: { radius: 1.5, fraction: 0.5 },
        lifesteal: 0.2,
      },
    };
    const catalog = buildCatalog({ units: [hero, ...Object.values(CATALOG.units).slice(1)] });
    expect(rulesFrom(catalog).units.soldado).toMatchObject({
      regen: 2,
      attack: { strike: { every: 3, push: 1, stun: 2 }, lifesteal: 0.2 },
    });
    const bad = { ...hero, attack: { ...hero.attack, strike: { every: 1 } } };
    expect(() =>
      buildCatalog({ units: [bad, ...Object.values(CATALOG.units).slice(1)] }),
    ).toThrow();
  });

  it('las habilidades van en los datos, con su objetivo, alcance y área', () => {
    const soldier = CATALOG.units.soldado!;
    const ability = {
      id: 'ladrido',
      name: 'Ladrido',
      help: 'Aturde a los de alrededor',
      cooldown: 10,
      target: 'around',
      radius: 2,
      affects: 'enemies',
      effects: [{ type: 'status', status: 'stun', seconds: 1 }],
    };
    const withAbility = (a: object) => () =>
      buildCatalog({
        units: [{ ...soldier, abilities: [a] }, ...Object.values(CATALOG.units).slice(1)],
      });
    expect(rulesFrom(withAbility(ability)()).units.soldado?.abilities).toEqual([
      {
        id: 'ladrido',
        cooldown: 10,
        target: 'around',
        radius: 2,
        affects: 'enemies',
        effects: [{ type: 'status', status: 'stun', seconds: 1 }],
      },
    ]);
    expect(withAbility({ ...ability, radius: undefined })).toThrow(/radius/);
    expect(withAbility({ ...ability, target: 'enemy' })).toThrow(/range/);
    expect(withAbility({ ...ability, effects: [{ type: 'volar' }] })).toThrow();
  });

  it('cuatro héroes por raza en el centro urbano, con Milo siguiendo a Durotan', () => {
    // El Carterista transformado solo sale en la campaña: no se entrena.
    const all = Object.values(CATALOG.units).filter((u) => u.hero);
    const heroes = all.filter((u) => u.id !== 'carterista-transformado');
    expect(all).toHaveLength(17);
    expect(heroes).toHaveLength(16);
    for (const race of CATALOG.races) {
      expect(heroes.filter((h) => h.race === race.id)).toHaveLength(4);
    }
    expect(CATALOG.buildings['centro-urbano']!.trains).toEqual([
      'aldeano',
      ...heroes.map((h) => h.id),
    ]);
    expect(CATALOG.units.durotan?.companion).toBe('milo');
    expect(CATALOG.units.milo?.follows).toBe('durotan');
    // Los que tienen habilidad, y los que no (solo pasivas o solo números).
    const withAbility = heroes.filter((h) => h.abilities.length > 0).map((h) => h.name);
    expect(withAbility).toEqual([
      'Trofollo',
      'Titoh',
      'RolCa',
      'Elma',
      'VINAGRE',
      'LaYahYah',
      'Optimus Teeth',
      'Silvidos del Campanario',
      'Perla',
      'TheHitano',
    ]);
  });

  it('cuatro razas, cada una con su infantería en el cuartel, su tropa a distancia en el campo de tiro, su jinete en el establo y sus barcos en el muelle', () => {
    expect(CATALOG.races.map((r) => r.name)).toEqual([
      'Sergones',
      'Lohloboh',
      'Querberos',
      'Sevix',
    ]);
    const names = (building: string, race: string) =>
      trainedBy(CATALOG.buildings[building]!, Object.values(CATALOG.units), race).map(
        (id) => CATALOG.units[id]!.name,
      );
    expect(names('cuartel', 'sergones')).toEqual(['Soldado', 'Lancero', 'Escudero']);
    expect(names('cuartel', 'lohloboh')).toEqual(['Can', 'Colmillo Alto', 'Aullador']);
    expect(names('cuartel', 'querberos')).toEqual([
      'Acólito Despertado',
      'Sangriento',
      'Flagelante',
    ]);
    expect(names('cuartel', 'sevix')).toEqual(['SixSeven', 'Punta Asteroidal', 'Dron de escudo']);
    const each = (building: string) => CATALOG.races.flatMap((r) => names(building, r.id));
    expect(each('establo')).toEqual(['Jinete', 'Jinete de Caos', 'PortaPlagas', 'OCNO']);
    expect(each('campo-de-tiro')).toEqual(['Pistolero', 'Colmillar', 'BlodPum', 'Orbital']);
    // Las dos, desde la Nueva Era, como sus tropas.
    for (const id of ['campo-de-tiro', 'establo']) {
      expect(CATALOG.buildings[id]).toMatchObject({ military: true, age: 'nueva-era' });
    }
    expect(names('muelle', 'sevix')).toEqual(['Barco pesquero', 'Barco Sevix']);
    expect(names('centro-urbano', 'querberos')).toEqual([
      'Aldeano',
      'VINAGRE',
      'LaYahYah',
      'Optimus Teeth',
      'Silvidos del Campanario',
    ]);
    // El arquero ya no se entrena: el Pistolero es su mejora.
    expect(Object.values(CATALOG.buildings).some((b) => b.trains.includes('arquero'))).toBe(false);
    const units = (data: object) => () =>
      buildCatalog({ units: [{ ...CATALOG.units.soldado!, ...data }] });
    expect(units({ race: 'elfos' })).toThrow(/raza que no existe: elfos/);
  });

  it('dos tropas más por raza: en la Etapa Serrana, del cuartel; en el Futuro Arcano, de la fortaleza', () => {
    const fresh = (building: string, race: string) =>
      trainedBy(CATALOG.buildings[building]!, Object.values(CATALOG.units), race)
        .map((id) => CATALOG.units[id]!)
        .filter((u) => u.skirmishOnly);
    const all = CATALOG.races.map((r) => [fresh('cuartel', r.id), fresh('fortaleza', r.id)]);
    expect(all.map((pair) => pair.map((units) => units.map((u) => u.id)))).toEqual([
      [['escudero'], ['bombardero']],
      [['aullador'], ['rompehuesos']],
      [['flagelante'], ['portador-de-brasas']],
      [['dron-de-escudo'], ['tripode']],
    ]);
    for (const [barracks, fort] of all) {
      expect(barracks![0]!.age).toBe('etapa-serrana');
      expect(fort![0]!.age).toBe('futuro-arcano');
    }
    // No hay ninguna otra que no salga en la campaña.
    expect(Object.values(CATALOG.units).filter((u) => u.skirmishOnly)).toHaveLength(8);
    // Lo que las distingue.
    const { units } = CATALOG;
    expect(units.escudero!.armor.perforacion).toBeGreaterThan(0.7);
    expect(units.bombardero!.attack!.splash).toBeDefined();
    expect(units.aullador!.aura).toMatchObject({ attack: 1.15, speed: 1.1 });
    expect(units.rompehuesos!.attack!.strike!.push).toBeGreaterThan(1);
    expect(units.flagelante!.attack!.desperation).toBe(1);
    expect(units.flagelante!.lastBreath).toBeDefined();
    expect(units['portador-de-brasas']!.attack!.fire).toBeDefined();
    expect(units['dron-de-escudo']!.attack).toBeUndefined();
    expect(units['dron-de-escudo']!.aura!.shield).toBeGreaterThan(0);
    expect(units.tripode!.attack!.pierce).toBeDefined();
  });

  it('cada botón de la botonera tiene su tecla fija: edificios, órdenes y habilidades no chocan', () => {
    const keys = Object.fromEntries(
      CATALOG.units.aldeano!.builds.map((id) => [id, CATALOG.buildings[id]!.key]),
    );
    expect(keys).toEqual({
      casa: 'Q',
      almacen: 'W',
      granero: 'E',
      granja: 'R',
      muelle: 'D',
      mercado: 'Z',
      cuartel: 'Q',
      'campo-de-tiro': 'W',
      establo: 'E',
      herreria: 'R',
      'taller-de-asedio': 'S',
      templo: 'C',
      fortaleza: 'D',
      torre: 'A',
      muralla: 'Z',
      puerta: 'X',
      'centro-urbano': 'V',
    });
    // Los militares van en su página, que se abre en la F; allí la V es volver.
    const military = CATALOG.units.aldeano!.builds.filter((id) => CATALOG.buildings[id]!.military);
    expect(military).toEqual([
      'cuartel',
      'campo-de-tiro',
      'establo',
      'herreria',
      'taller-de-asedio',
      'templo',
      'fortaleza',
      'torre',
      'muralla',
      'puerta',
    ]);
    const changed = (id: string, change: object) =>
      Object.values(CATALOG.buildings).map((b) => (b.id === id ? { ...b, ...change } : b));
    expect(() => buildCatalog({ buildings: changed('torre', { key: 'V' }) })).toThrow(
      /torre va en la tecla V, que en la página Militares es la de volver/,
    );
    expect(() => buildCatalog({ buildings: changed('torre', { key: 'Q' }) })).toThrow(
      /construir cuartel y construir torre en la misma tecla de la página Militares \(Q\)/,
    );
    expect(() => buildCatalog({ buildings: changed('casa', { key: 'F' }) })).toThrow(
      /construir casa y la página Militares en la misma tecla \(F\)/,
    );
    const buildings = (change: object) =>
      Object.values(CATALOG.buildings).map((b) => (b.id === 'casa' ? { ...b, ...change } : b));
    // Un edificio que se construye necesita tecla, y no la de una orden (A, atacar y mover).
    expect(() => buildCatalog({ buildings: buildings({ key: undefined }) })).toThrow(
      /casa se construye pero no tiene tecla/,
    );
    expect(() => buildCatalog({ buildings: buildings({ key: 'A' }) })).toThrow(
      /casa va en la tecla A, que es la de una orden/,
    );
    // Dos edificios del aldeano en la misma tecla.
    expect(() => buildCatalog({ buildings: buildings({ key: 'W' }) })).toThrow(
      /aldeano tiene construir casa y construir almacen en la misma tecla \(W\)/,
    );
    // El Sacrificio de los Querberos va en la C: en la Q chocaría con la casa.
    const races = CATALOG.races.map((r) =>
      r.id !== 'querberos'
        ? r
        : {
            ...r,
            traits: r.traits.map((t) => ({
              ...t,
              effects: t.effects.map((e) =>
                e.type === 'ability' ? { ...e, ability: { ...e.ability, key: undefined } } : e,
              ),
            })),
          },
    );
    expect(() => buildCatalog({ races })).toThrow(
      /aldeano tiene la habilidad sacrificio y construir casa en la misma tecla \(Q\)/,
    );
  });

  it('cada terreno dice qué detalles se dibujan en sus casillas', () => {
    expect(Object.values(CATALOG.terrains).map((t) => [t.id, t.detail])).toEqual([
      ['hierba', 'matas'],
      ['tierra', 'piedras'],
      ['arena', 'piedras'],
      ['roca', 'grietas'],
      ['somera', 'olas'],
      ['profunda', 'olas'],
      ['ceniza', 'brasas'],
      ['lava', 'costra'],
      ['hirviendo', 'burbujas'],
      ['puente', 'tablas'],
    ]);
    const terrains = [
      {
        id: 'nieve',
        char: 'n',
        name: 'Nieve',
        color: '#ffffff',
        land: true,
        water: false,
        buildable: true,
        detail: 'copos',
      },
    ];
    expect(() => buildCatalog({ terrains })).toThrow();
  });

  it('Surtur: en la ceniza se anda y se construye; la lava y el agua hirviendo no se cruzan', () => {
    const terrains = rulesFrom(CATALOG).terrains;
    expect(terrains.c).toEqual({ id: 'ceniza', land: true, water: false, buildable: true });
    // Ni a pie ni en barco: el agua hirviendo deshace los barcos.
    expect(terrains.l).toEqual({ id: 'lava', land: false, water: false, buildable: false });
    expect(terrains.v).toEqual({ id: 'hirviendo', land: false, water: false, buildable: false });
    // Solo se ven como líquidos.
    expect([CATALOG.terrains.l?.liquid, CATALOG.terrains.v?.liquid]).toEqual(['lava', 'hirviendo']);
  });

  it('el retrato de cada raza en los menús es el dibujo de una de sus tropas', () => {
    expect(CATALOG.races.map((r) => [r.id, r.portrait])).toEqual([
      ['sergones', 'soldado'],
      ['lohloboh', 'can'],
      ['querberos', 'acolito-despertado'],
      ['sevix', 'sixseven'],
    ]);
    for (const race of CATALOG.races) expect(CATALOG.units[race.portrait!]?.race).toBe(race.id);
    const races = CATALOG.races.map((r, k) => (k === 0 ? { ...r, portrait: 'grifo' } : r));
    expect(() => buildCatalog({ races })).toThrow(/retrato de la raza sergones .*: grifo/);
  });

  it('cada raza tiene su dibujo de cada edificio que levantan sus aldeanos; los Sergones, el de siempre', () => {
    const built = Object.values(CATALOG.units).flatMap((u) => u.builds);
    for (const race of CATALOG.races) {
      const own = race.id === 'sergones' ? [] : [...new Set(built)].sort();
      expect(Object.keys(race.buildings).sort(), race.id).toEqual(own);
      for (const [kind, sprite] of Object.entries(race.buildings)) {
        expect(sprite).toBe(`${kind}-${race.id}`);
        expect(buildingSprite(CATALOG, kind, race.id)).toBe(sprite);
      }
    }
    expect(buildingSprite(CATALOG, 'casa', 'sergones')).toBe('casa');
    expect(buildingSprite(CATALOG, 'casa', undefined)).toBe('casa');
    // Los especiales y los recursos son iguales para todas.
    expect(buildingSprite(CATALOG, 'totem-del-culto', 'querberos')).toBe('totem-del-culto');
    expect(buildingSprite(CATALOG, 'arbol', 'sevix')).toBe('arbol');
    const races = CATALOG.races.map((r, k) => (k === 1 ? { ...r, buildings: { iglu: 'x' } } : r));
    expect(() => buildCatalog({ races })).toThrow(
      'Lohloboh tiene dibujos de edificios que no existen: iglu',
    );
  });

  it('cada raza tiene dos características: una desde el principio y otra desde la Etapa Serrana', () => {
    expect(CATALOG.races.map((r) => r.traits.map((t) => [t.name, t.age ?? '']))).toEqual([
      [
        ['Oficio', ''],
        ['Constructores', 'etapa-serrana'],
      ],
      [
        ['Manada', ''],
        ['Regeneración', 'etapa-serrana'],
      ],
      [
        ['Cosecha de almas', ''],
        ['Sacrificio', 'etapa-serrana'],
      ],
      [
        ['Escudos', ''],
        ['Teletransporte', 'etapa-serrana'],
      ],
    ]);
    // A la simulación le llegan sin nombre ni ayuda (también la habilidad).
    const querberos = rulesFrom(CATALOG).races?.find((r) => r.id === 'querberos');
    expect(querberos?.traits[1]).toEqual({
      age: 'etapa-serrana',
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
    });
    // Rechaza edades, recursos y unidades que no existen (sin las mejoras de esa raza,
    // que piden sus características de verdad).
    const first = CATALOG.races[0]!.id;
    const withTrait = (trait: object) => () =>
      buildCatalog({
        races: CATALOG.races.map((r, k) => (k === 0 ? { ...r, traits: [trait] } : r)),
        techs: Object.values(CATALOG.techs).filter((t) => t.race !== first),
      } as never);
    const shield = { type: 'shield', fraction: 0.25, delay: 5, recharge: 2 };
    expect(withTrait({ name: 'X', help: 'x', effects: [shield] })).not.toThrow();
    expect(withTrait({ name: 'X', help: 'x', age: 'futuro', effects: [shield] })).toThrow(
      /pide una edad que no existe: futuro/,
    );
    expect(
      withTrait({
        name: 'X',
        help: 'x',
        effects: [{ type: 'souls', resource: 'diamantes', amount: 5, radius: 5 }],
      }),
    ).toThrow(/da un recurso que no existe: diamantes/);
    const ability = CATALOG.races[2]!.traits[1]!.effects[0]!;
    expect(
      withTrait({ name: 'X', help: 'x', effects: [{ ...ability, units: ['dragon'] }] }),
    ).toThrow(/es para unidades que no existen: dragon/);
    expect(
      withTrait({
        name: 'X',
        help: 'x',
        effects: [{ type: 'buildCost', buildings: ['torre-magica'], multiply: 0.5 }],
      }),
    ).toThrow(/es para edificios que no existen: torre-magica/);
    expect(withTrait({ name: 'X', help: 'x', effects: [] })).toThrow();
  });

  it('los materiales del equipo tienen color y el cuartel mejora el equipo con ellos', () => {
    expect(CATALOG.materials.bronce).toEqual({ id: 'bronce', name: 'Bronce', color: '#e8a35a' });
    const equipment = Object.values(CATALOG.techs).flatMap((t) =>
      t.effects.flatMap((e) => (e.type === 'equipment' ? [e.material] : [])),
    );
    expect(equipment).toEqual(['bronce', 'plata', 'oro']);
    expect(() =>
      buildCatalog({ materials: [{ id: 'oro', name: 'Oro', color: 'amarillo' }] }),
    ).toThrow();
  });

  it('rechaza requisitos en círculo y más líneas de tecnologías de las que caben en la botonera', () => {
    const tech = (id: string, requires: string[] = []) => ({
      id,
      name: id,
      building: 'almacen',
      researchTime: 10,
      requires,
      effects: [{ type: 'farmRate', multiply: 1.2 }],
    });
    expect(() => buildCatalog({ techs: [tech('a', ['b']), tech('b', ['a'])] })).toThrow(
      /en círculo: a → b → a/,
    );
    const many = Array.from({ length: 8 }, (_, k) => tech(`t${k}`));
    expect(() => buildCatalog({ techs: many })).toThrow(/tiene 8 líneas de tecnologías; caben 7/);
    // Las que se piden una a otra van en la misma línea (un solo hueco): caben.
    const chain = Array.from({ length: 8 }, (_, k) => tech(`t${k}`, k > 0 ? [`t${k - 1}`] : []));
    expect(() => buildCatalog({ techs: chain })).not.toThrow();
    expect(
      techLines(
        chain.map((t) => TechTypeSchema.parse(t)),
        'almacen',
      ),
    ).toHaveLength(1);
  });

  it('las edades: se empieza en la primera y avanzar a las demás es una tecnología', () => {
    expect(CATALOG.ages.map((a) => a.name)).toEqual([
      'Pasado Profundo',
      'Nueva Era',
      'Etapa Serrana',
      'Futuro Arcano',
    ]);
    const rules = rulesFrom(CATALOG);
    expect(rules.ages?.map((a) => a.id)).toEqual([
      'pasado-profundo',
      'nueva-era',
      'etapa-serrana',
      'futuro-arcano',
    ]);
    expect(rules.techs?.['nueva-era']).toEqual({
      id: 'nueva-era',
      building: 'centro-urbano',
      researchTime: 60,
      effects: [],
      cost: { comida: 400 },
    });
    expect(rules.techs?.['futuro-arcano']?.requires).toEqual(['etapa-serrana']);
    expect(rules.techs?.['pasado-profundo']).toBeUndefined();
  });

  it('rechaza edades mal hechas', () => {
    const first = { id: 'a', name: 'A' };
    const second = { id: 'b', name: 'B', building: 'centro-urbano', researchTime: 10 };
    // Las unidades y los edificios del juego sin edad: las de prueba no tienen las del juego.
    const units = Object.values(CATALOG.units).map((unit) => {
      const copy: Partial<typeof unit> = { ...unit };
      delete copy.age;
      return copy;
    });
    const buildings = Object.values(CATALOG.buildings).map((building) => {
      const copy: Partial<typeof building> = { ...building };
      delete copy.age;
      return copy;
    });
    // Y las razas sin características: las del juego piden edades del juego.
    const races = CATALOG.races.map((r) => ({ ...r, traits: [] }));
    const ages =
      (...list: object[]) =>
      () =>
        buildCatalog({ ages: list, techs: [], units, buildings, races });
    expect(ages(first, second)).not.toThrow();
    expect(ages({ ...first, researchTime: 5 }, second)).toThrow(/es la de partida/);
    expect(ages(first, { ...second, building: undefined })).toThrow(/necesita el edificio/);
    expect(ages(first, { ...second, building: 'catedral' })).toThrow(/edificio que no existe/);
    expect(ages(first, { ...second, cost: { piedra: 1 } })).toThrow(/recursos que no existen/);
    expect(ages(first, { ...second, id: 'aldeano' })).toThrow(/Ids repetidos.*aldeano/);
    expect(() =>
      buildCatalog({
        techs: [
          {
            id: 't',
            name: 'T',
            building: 'almacen',
            researchTime: 1,
            age: 'edad-media',
            effects: [{ type: 'farmRate', multiply: 1.1 }],
          },
        ],
      }),
    ).toThrow(/La tecnología t pide una edad que no existe: edad-media/);
  });
});
