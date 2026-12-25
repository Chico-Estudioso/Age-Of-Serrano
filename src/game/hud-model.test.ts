import { describe, expect, it } from 'vitest';
import { buildCatalog, CATALOG } from '../data/catalog';
import { restoreWorld, serializeWorld } from '../sim/snapshot';
import { placeBuilding, placeNode } from '../sim/structures';
import { createWorld, spawnUnit, type World } from '../sim/world';
import { flatMap } from '../sim/terrain';
import { rulesFrom } from '../data/catalog';
import { hudModel } from './hud-model';

const rules = rulesFrom(CATALOG);

/** Unidades 1 a 4; después, el centro urbano del jugador 1 (5) y un árbol (6). */
function world(): World {
  const w = createWorld(
    {
      seed: 1,
      map: flatMap(10, 10),
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: 'soldado', x: 1.5, y: 1.5 },
        { owner: 1, kind: 'soldado', x: 2.5, y: 1.5 },
        { owner: 1, kind: 'soldado', x: 3.5, y: 1.5 },
        { owner: 2, kind: 'soldado', x: 8.5, y: 8.5 },
      ],
      fog: false,
    },
    rules,
  );
  placeBuilding(w, rules, { owner: 1, kind: 'centro-urbano', x: 5, y: 3 });
  placeNode(w, rules, { kind: 'arbol', x: 0, y: 6, amount: 70 });
  return w;
}

const onlyStop = (id: string): boolean => id === 'parar';

describe('modelo del HUD', () => {
  it('muestra los recursos del jugador y su población ocupada y máxima', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [], onlyStop);
    expect(model.resources.map((r) => [r.name, r.amount])).toEqual([
      ['Oro', 100],
      ['Madera', 200],
      ['Comida', 200],
    ]);
    expect(model.population).toEqual({ used: 3, cap: 15 });
    expect(model.resources[1]?.icon).toBe('art/iconos/madera.png');
  });

  it('sin selección no hay panel ni órdenes', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [], onlyStop);
    expect(model.selection).toEqual({ type: 'none' });
    expect(model.commands).toHaveLength(12);
    expect(model.commands.every((c) => c === null)).toBe(true);
  });

  it('una unidad: nombre y características con coma decimal', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [1], onlyStop);
    expect(model.selection).toMatchObject({
      type: 'single',
      id: 1,
      name: 'Soldado',
      stats: [
        { label: 'Vida', value: '60/60' },
        { label: 'Ataque', value: '7 de corte' },
        { label: 'Fuerte contra', value: 'edificio (×1,5) y lanceros (×1,5)' },
        { label: 'Armadura', value: 'corte 25 %, perforación 15 %, aplastamiento 10 %' },
        { label: 'Débil contra', value: 'a distancia' },
        { label: 'Velocidad', value: '1,2' },
        { label: 'Visión', value: '5' },
      ],
    });
  });

  it('con equipo mejorado, el ataque y la armadura que se ven ya llevan la mejora', () => {
    const w = world();
    w.players[0]!.techs.push('equipo-bronce', 'equipo-plata');
    const model = hudModel(w, CATALOG, rules, 1, [1], onlyStop);
    // 7 × 1,1 × 1,1 de ataque; +10 % de armadura de cada tipo.
    expect(model.selection).toMatchObject({
      stats: [
        { label: 'Vida', value: '60/60' },
        { label: 'Ataque', value: '8,5 de corte' },
        { label: 'Fuerte contra', value: 'edificio (×1,5) y lanceros (×1,5)' },
        { label: 'Armadura', value: 'corte 35 %, perforación 25 %, aplastamiento 20 %' },
        { label: 'Débil contra', value: 'a distancia' },
        { label: 'Velocidad', value: '1,2' },
        { label: 'Visión', value: '5' },
      ],
    });
    // Las del rival, sin mejorar.
    const rival = hudModel(w, CATALOG, rules, 1, [4], onlyStop).selection;
    expect(rival?.type === 'single' && rival.stats[1]).toEqual({
      label: 'Ataque',
      value: '7 de corte',
    });
  });

  it('la herrería investiga una línea por hueco: equipo, munición, peto y barda', () => {
    const w = world();
    placeBuilding(w, rules, { owner: 1, kind: 'herreria', x: 0, y: 0 });
    const smithy = w.buildings.at(-1)!.id;
    w.players[0]!.techs.push('nueva-era');
    const model = hudModel(w, CATALOG, rules, 1, [smithy], onlyStop);
    expect(model.commands.map((c) => c?.id ?? '·').join(',')).toBe(
      '·,·,·,·,investigar:equipo-bronce,investigar:municion-bronce,investigar:peto-cuero,investigar:barda-cuero,·,·,·,·',
    );
    // Un 7 % más barata y rápida, por el Oficio de los Sergones.
    expect(model.commands[4]).toMatchObject({
      key: 'A',
      name: 'Equipo de bronce',
      help: 'ataque +10 %, armadura +5 % y equipo de bronce (soldado, lancero y jinete)',
    });
    expect(model.commands[5]).toMatchObject({
      key: 'S',
      name: 'Munición de bronce',
      help: 'ataque de pistolero +10 %',
    });
    expect(model.commands[6]).toMatchObject({
      key: 'D',
      name: 'Peto de cuero',
      help: 'armadura de pistolero +5 %',
    });
    // La barda de la caballería, desde la Etapa Serrana.
    expect(model.commands[7]).toMatchObject({ key: 'F', name: 'Barda de cuero', enabled: false });
    // Investigado el de bronce, en su hueco sale el de plata (con oro para pagarlos).
    w.players[0]!.techs.push('equipo-bronce', 'etapa-serrana');
    w.players[0]!.resources.oro = 200;
    const after = hudModel(w, CATALOG, rules, 1, [smithy], onlyStop).commands;
    expect(after[4]).toMatchObject({ id: 'investigar:equipo-plata', enabled: true });
    expect(after[7]).toMatchObject({ id: 'investigar:barda-cuero', enabled: true });
  });

  it('la fortaleza: sus flechas en el panel (una más con Saeteras), sus dos mejoras y las tropas de élite', () => {
    const w = world();
    placeBuilding(w, rules, { owner: 1, kind: 'fortaleza', x: 0, y: 0 });
    const fort = w.buildings.at(-1)!.id;
    w.players[0]!.techs.push('nueva-era', 'etapa-serrana', 'futuro-arcano');
    const stat = (label: string) => {
      const selection = hudModel(w, CATALOG, rules, 1, [fort], onlyStop).selection;
      return selection.type === 'single'
        ? selection.stats.find((s) => s.label === label)?.value
        : undefined;
    };
    expect(stat('Flechas')).toBe('4 por andanada');
    const commands = hudModel(w, CATALOG, rules, 1, [fort], onlyStop).commands;
    expect(commands[4]).toMatchObject({ key: 'A', name: 'Saeteras' });
    expect(commands[4]?.help).toContain('+1 flecha por andanada de fortaleza');
    expect(commands[4]?.help).not.toContain('torre');
    expect(commands[5]).toMatchObject({ key: 'S', name: 'Muros de sillería' });
    expect(commands[5]?.help).toContain('vida de fortaleza +40 %');
    expect(commands.slice(6, 10).map((c) => c?.name)).toEqual([
      'Infantería de élite',
      'Lanceros de élite',
      'Tiradores de élite',
      'Caballería de élite',
    ]);
    expect(commands[6]?.help).toContain('ataque +15 % y armadura +10 % (soldado)');
    w.players[0]!.techs.push('saeteras');
    expect(stat('Flechas')).toBe('5 por andanada');
  });

  it('la torre de vigilancia: Torres reforzadas sube el daño de sus flechas en el panel', () => {
    const w = world();
    placeBuilding(w, rules, { owner: 1, kind: 'torre', x: 0, y: 0 });
    const tower = w.buildings.at(-1)!.id;
    w.players[0]!.techs.push('nueva-era', 'etapa-serrana');
    const view = () => hudModel(w, CATALOG, rules, 1, [tower], onlyStop);
    const shoots = () => {
      const selection = view().selection;
      return selection.type === 'single'
        ? selection.stats.find((s) => s.label === 'Dispara')?.value
        : undefined;
    };
    expect(shoots()).toBe('8 de perforación cada 2 s');
    expect(view().commands[4]).toMatchObject({ key: 'A', name: 'Torres reforzadas' });
    expect(view().commands[4]?.help).toContain('ataque de torre de vigilancia +25 %');
    expect(view().commands[4]?.help).toContain('vida de torre de vigilancia +25 %');
    w.players[0]!.techs.push('torres-reforzadas');
    expect(shoots()).toBe('10 de perforación cada 2 s');
  });

  it('el mercado compra y vende comida y madera, con sus precios en el panel', () => {
    const w = world();
    placeBuilding(w, rules, { owner: 1, kind: 'mercado', x: 0, y: 0 });
    const market = w.buildings.at(-1)!.id;
    w.players[0]!.resources = { oro: 200, comida: 50, madera: 300 };
    const model = hudModel(w, CATALOG, rules, 1, [market], onlyStop);
    expect(model.commands.map((c) => c?.id ?? '·').join(',')).toBe(
      'comprar:comida,comprar:madera,vender:comida,vender:madera,·,·,·,·,·,·,·,·',
    );
    expect(model.commands[0]).toMatchObject({
      key: 'Q',
      name: 'Comprar comida',
      help: 'comprar 100 de comida por 130 de oro (cada compra la encarece)',
      detail: '130 oro',
      enabled: true,
    });
    // Sin 100 de comida no se vende.
    expect(model.commands[2]).toMatchObject({
      key: 'E',
      name: 'Vender comida',
      help: 'vender 100 de comida por 70 de oro (cada venta la abarata)',
      detail: '100 comida',
      enabled: false,
    });
    expect(model.commands[3]).toMatchObject({ key: 'R', name: 'Vender madera', enabled: true });
    expect(model.selection).toMatchObject({
      type: 'single',
      name: 'Mercado',
      stats: expect.arrayContaining([
        { label: '100 de comida', value: 'compra 130, venta 70 oro' },
        { label: '100 de madera', value: 'compra 130, venta 70 oro' },
      ]) as unknown,
    });
    // Con la comida más cara, el botón y el panel lo dicen.
    w.market.comida = 120;
    const after = hudModel(w, CATALOG, rules, 1, [market], onlyStop);
    expect(after.commands[0]).toMatchObject({ detail: '156 oro' });
    expect(after.selection).toMatchObject({
      stats: expect.arrayContaining([
        { label: '100 de comida', value: 'compra 156, venta 84 oro' },
      ]) as unknown,
    });
  });

  it('un héroe enseña sus pasivas y, si lo está, que está aturdido', () => {
    const soldier = CATALOG.units.soldado!;
    const hero = {
      ...soldier,
      regen: 2,
      attack: {
        ...soldier.attack!,
        strike: { every: 3, push: 1.5, stun: 2 },
        splash: { radius: 1.5, fraction: 0.5 },
        lifesteal: 0.2,
      },
    };
    const catalog = buildCatalog({ units: [hero, ...Object.values(CATALOG.units).slice(1)] });
    const w = world();
    w.units[0]!.effects.push({ type: 'stun', ticks: 20, amount: 0 });
    const model = hudModel(w, catalog, rulesFrom(catalog), 1, [1], onlyStop);
    const stats = model.selection?.type === 'single' ? model.selection.stats : [];
    expect(
      stats.filter(
        (s) =>
          ![
            'Vida',
            'Ataque',
            'Fuerte contra',
            'Armadura',
            'Débil contra',
            'Velocidad',
            'Visión',
          ].includes(s.label),
      ),
    ).toEqual([
      { label: 'Especial', value: 'cada 3 golpes: empuja 1,5 casillas y aturde 2 s' },
      { label: 'En área', value: '50 % a 1,5 casillas' },
      { label: 'Roba vida', value: '20 %' },
      { label: 'Se cura', value: '2 por segundo' },
      { label: 'Estado', value: 'Aturdido' },
    ]);
  });

  it('un sanador enseña cuánto cura, cada cuánto y a qué distancia', () => {
    const soldier = CATALOG.units.soldado!;
    const healer = { ...soldier, attack: undefined, heal: { amount: 3, reload: 1.5, range: 3 } };
    const catalog = buildCatalog({ units: [healer, ...Object.values(CATALOG.units).slice(1)] });
    const model = hudModel(world(), catalog, rulesFrom(catalog), 1, [1], onlyStop);
    const stats = model.selection?.type === 'single' ? model.selection.stats : [];
    expect(stats.find((s) => s.label === 'Cura')?.value).toBe('3 de vida cada 1,5 s, a 3 casillas');
    expect(stats.find((s) => s.label === 'Ataque')).toBeUndefined();
  });

  it('las habilidades van de la Q a la R, con su recarga', () => {
    const soldier = CATALOG.units.soldado!;
    const hero = {
      ...soldier,
      abilities: [
        {
          id: 'pizza',
          name: 'Pizza',
          help: 'Cura a uno de los tuyos',
          cooldown: 12,
          target: 'ally' as const,
          range: 3,
          effects: [{ type: 'heal' as const, amount: 20 }],
        },
      ],
    };
    const catalog = buildCatalog({ units: [hero, ...Object.values(CATALOG.units).slice(1)] });
    const rules2 = rulesFrom(catalog);
    const w = world();
    const ready = hudModel(w, catalog, rules2, 1, [1], onlyStop);
    expect(ready.commands[0]).toMatchObject({
      key: 'Q',
      id: 'habilidad:pizza',
      name: 'Pizza',
      help: 'Cura a uno de los tuyos (se recarga en 12 s)',
      enabled: true,
    });
    // Las órdenes de siempre siguen en su sitio.
    expect(ready.commands[5]).toMatchObject({ key: 'S', id: 'parar' });
    w.units[0]!.cooldowns.pizza = 70;
    const waiting = hudModel(w, catalog, rules2, 1, [1], onlyStop);
    expect(waiting.commands[0]).toMatchObject({
      help: 'Cura a uno de los tuyos (se recarga en 12 s)',
      needs: ['Lista en 4 s'],
      detail: '4 s',
      enabled: false,
    });
    // Mientras se apunta, la ayuda dice a quién.
    const aiming = hudModel(w, catalog, rules2, 1, [1], onlyStop, null, {
      kind: 'ability',
      touch: true,
      ability: 'pizza',
    });
    expect(aiming.placement?.text).toBe('Pizza: toca a uno de los tuyos (a 3 casillas o menos)');
  });

  it('los héroes, en su página: un botón en el centro urbano la abre; uno de cada a la vez', () => {
    const w = world();
    const normal = hudModel(w, CATALOG, rules, 1, [5], onlyStop);
    expect(normal.commands[1]).toMatchObject({
      key: 'W',
      id: 'heroes',
      name: 'Héroes',
      help: 'entrenar a tus héroes (Durotan, Carterista, Gominolo y Trofollo): uno de cada a la vez',
    });
    const page = hudModel(w, CATALOG, rules, 1, [5], onlyStop, null, null, 'heroes');
    expect(page.commands.map((c) => c?.name ?? '·').join(',')).toBe(
      'Durotan,Carterista,Gominolo,Trofollo,·,·,·,·,·,·,·,Volver',
    );
    expect(page.commands[3]).toMatchObject({
      id: 'entrenar:trofollo',
      help: 'entrenar al héroe; habilidad: Dar vida',
      detail: '150 oro y 200 comida',
      time: 40,
    });
    // Con Durotan en el mapa, no se puede otro.
    spawnUnit(w, rules, { owner: 1, kind: 'durotan', x: 8.5, y: 1.5 });
    const after = hudModel(w, CATALOG, rules, 1, [5], onlyStop, null, null, 'heroes');
    expect(after.commands[0]).toMatchObject({ enabled: false });
    expect(after.commands[0]?.needs).toEqual(['Ya lo tienes']);
    // Durotan sale con Milo.
    expect(w.units.some((u) => u.kind === 'milo' && u.owner === 1)).toBe(true);
    // Los de otra raza.
    w.players[0]!.race = 'sevix';
    const sevix = hudModel(w, CATALOG, rules, 1, [5], onlyStop, null, null, 'heroes');
    expect(sevix.commands.slice(0, 4).map((c) => c?.name)).toEqual([
      'Yeti',
      'Perla',
      'TheHitano',
      'Habitación',
    ]);
  });

  it('el cuartel enseña las tropas de la raza de quien mira', () => {
    const w = world();
    w.players[0]!.race = 'lohloboh';
    w.players[0]!.techs.push('nueva-era');
    placeBuilding(w, rules, { owner: 1, kind: 'cuartel', x: 0, y: 0 });
    const barracks = w.buildings.at(-1)!.id;
    const model = hudModel(w, CATALOG, rules, 1, [barracks], onlyStop);
    expect(model.commands.slice(0, 2).map((c) => c?.name)).toEqual(['Can', 'Colmillo Alto']);
    // El equipo de la herrería dice sus tropas, no las de las demás razas.
    placeBuilding(w, rules, { owner: 1, kind: 'herreria', x: 6, y: 0 });
    const smithy = hudModel(w, CATALOG, rules, 1, [w.buildings.at(-1)!.id], onlyStop);
    expect(smithy.commands[4]?.help).toContain('(can, colmillo alto y jinete de caos)');
  });

  it('herido: la vida que le queda, redondeada hacia arriba; atacando, a quién', () => {
    const w = world();
    const unit = w.units[0]!;
    unit.damage = 12.5;
    unit.task = {
      type: 'attack',
      target: 5,
      x: 0,
      y: 0,
      phase: 'attacking',
      cooldown: 3,
      spot: -1,
      retries: 0,
      resume: null,
    };
    const stats = hudModel(w, CATALOG, rules, 1, [1], onlyStop).selection;
    expect(stats).toMatchObject({
      stats: expect.arrayContaining([
        { label: 'Vida', value: '48/60' },
        { label: 'Ataca a', value: 'Centro urbano' },
      ]),
    });
  });

  it('un enemigo elegido se mira, pero no tiene botonera', () => {
    const w = world();
    const enemy = { ...w.units[0]!, id: 70, owner: 2 };
    w.units.push(enemy);
    const model = hudModel(w, CATALOG, rules, 1, [70], onlyStop);
    expect(model.selection).toMatchObject({ type: 'single', owner: 2, name: 'Soldado' });
    expect(model.commands.every((c) => c === null)).toBe(true);
  });

  it('varias unidades: un grupo por tipo con su número', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [1, 2, 3], onlyStop);
    expect(model.selection).toEqual({
      type: 'group',
      total: 3,
      onlyUnits: true,
      groups: [{ kind: 'soldado', name: 'Soldado', owner: 1, count: 3 }],
    });
  });

  it('un edificio: la población que da, lo que se deja en él, lo que entrena y su cola', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [5], onlyStop);
    expect(model.selection).toEqual({
      type: 'single',
      id: 5,
      kind: 'centro-urbano',
      name: 'Centro urbano',
      owner: 1,
      look: 'sergones',
      role: 'Edificio',
      stats: [
        { label: 'Vida', value: '1500/1500' },
        { label: 'Población', value: '+15' },
        { label: 'Se deja', value: 'Oro, madera, comida' },
        // Los héroes no: van en su página.
        { label: 'Entrena', value: 'Aldeano' },
      ],
      queue: [],
    });
  });

  it('un edificio de otra raza: la dice, y entrena lo suyo (menos lo vetado)', () => {
    const w = world();
    const pack = placeBuilding(w, rules, {
      owner: 1,
      kind: 'cuartel',
      x: 0,
      y: 0,
      race: 'lohloboh',
    });
    const stats = () => {
      const { selection } = hudModel(w, CATALOG, rules, 1, [pack.id], onlyStop);
      return selection && 'stats' in selection ? selection.stats : [];
    };
    expect(stats()).toEqual(
      expect.arrayContaining([
        { label: 'Raza', value: 'Lohloboh' },
        { label: 'Entrena', value: 'Can y Colmillo Alto' },
      ]),
    );
    w.players[0]!.bans = ['colmillo-alto'];
    expect(stats()).toContainEqual({ label: 'Entrena', value: 'Can' });
    expect(restoreWorld(serializeWorld(w)).buildings.at(-1)!.race).toBe('lohloboh');
  });

  it('una unidad o un recurso: qué es y qué hace, de su ficha', () => {
    const w = world();
    const soldier = w.units.find((u) => u.kind === 'soldado')!;
    expect(hudModel(w, CATALOG, rules, 1, [soldier.id], onlyStop).selection).toMatchObject({
      role: 'Infantería de los Sergones',
      summary:
        'Pelea cuerpo a cuerpo; fuerte contra edificio y lanceros; débil contra a distancia.',
    });
  });

  it('la botonera del centro urbano entrena aldeanos y dice lo que cuestan', () => {
    const w = world();
    expect(hudModel(w, CATALOG, rules, 1, [5], onlyStop).commands[0]).toMatchObject({
      key: 'Q',
      id: 'entrenar:aldeano',
      name: 'Aldeano',
      detail: '50 comida',
      costs: [{ id: 'comida', name: 'Comida', amount: 50, icon: 'art/iconos/comida.png' }],
      enabled: true,
    });
    w.players[0]!.resources.comida = 20;
    expect(hudModel(w, CATALOG, rules, 1, [5], onlyStop).commands[0]?.enabled).toBe(false);
  });

  it('las tecnologías van en la fila de abajo, con lo que hacen, lo que cuestan y lo que falta', () => {
    const w = world();
    placeBuilding(w, rules, { owner: 1, kind: 'almacen', x: 0, y: 0 });
    const store = w.buildings.at(-1)!.id;
    // En el Pasado Profundo, aún no se puede: el botón dice desde qué edad.
    const early = hudModel(w, CATALOG, rules, 1, [store], onlyStop);
    expect(early.commands.map((c) => c?.id ?? '·').join(',')).toBe(
      '·,·,·,·,investigar:hacha-doble,investigar:pico-minero,·,·,·,·,·,·',
    );
    expect(early.commands[4]).toMatchObject({
      enabled: false,
      help: 'recoger madera +15 %',
      needs: ['Disponible desde la edad Nueva Era'],
    });
    w.players[0]!.techs.push('nueva-era');
    const model = hudModel(w, CATALOG, rules, 1, [store], onlyStop);
    expect(model.commands[4]).toMatchObject({
      key: 'A',
      name: 'Hacha de doble filo',
      help: 'recoger madera +15 %',
      detail: '47 madera y 93 comida',
      enabled: true,
    });
    // La Sierra de arco pide el Hacha: va en su mismo hueco, detrás (una línea por hueco).
    expect(model.commands[5]).toMatchObject({ key: 'S', id: 'investigar:pico-minero' });
    w.players[0]!.techs.push('hacha-doble');
    expect(hudModel(w, CATALOG, rules, 1, [store], onlyStop).commands[4]).toMatchObject({
      key: 'A',
      id: 'investigar:sierra-arco',
      enabled: false,
      help: 'recoger madera +15 %',
      needs: ['Disponible desde la edad Etapa Serrana'],
    });
    // Con la edad, ya se puede; las demás líneas no se mueven, y acabada la línea, su hueco queda vacío.
    w.players[0]!.techs.push('etapa-serrana');
    const after = hudModel(w, CATALOG, rules, 1, [store], onlyStop);
    expect(after.commands[4]).toMatchObject({ id: 'investigar:sierra-arco', enabled: true });
    expect(after.commands[5]).toMatchObject({ id: 'investigar:pico-minero' });
    // Detrás de la Sierra de arco, la Sierra de dos hombres, del Futuro Arcano.
    w.players[0]!.techs.push('sierra-arco');
    expect(hudModel(w, CATALOG, rules, 1, [store], onlyStop).commands[4]).toMatchObject({
      id: 'investigar:sierra-dos-hombres',
      enabled: false,
    });
    w.players[0]!.techs.push('futuro-arcano', 'sierra-dos-hombres');
    expect(hudModel(w, CATALOG, rules, 1, [store], onlyStop).commands[4]).toBeNull();
  });

  it('el centro urbano entrena arriba e investiga abajo; la cola enseña el icono de la tecnología', () => {
    const w = world();
    w.players[0]!.techs.push('nueva-era');
    const model = hudModel(w, CATALOG, rules, 1, [5], onlyStop);
    expect(model.commands[0]).toMatchObject({ id: 'entrenar:aldeano' });
    expect(model.commands[4]).toMatchObject({
      key: 'A',
      id: 'investigar:carretilla',
      help: 'velocidad +10 % y carga +3 (aldeano)',
    });
    const center = w.buildings[0]!;
    center.queue = ['carretilla', 'aldeano'];
    center.progress = 17;
    const view = hudModel(w, CATALOG, rules, 1, [5], onlyStop).selection;
    expect(view.type === 'single' ? view.queue : undefined).toEqual([
      {
        kind: 'carretilla',
        name: 'Carretilla',
        icon: 'art/iconos/carretilla.png',
        progress: 0.4,
        waiting: false,
      },
      { kind: 'aldeano', name: 'Aldeano', progress: 0, waiting: false },
    ]);
    // Ya en la cola: el botón sigue, pero no se puede pedir otra vez.
    expect(hudModel(w, CATALOG, rules, 1, [5], onlyStop).commands[4]?.enabled).toBe(false);
  });

  it('el centro urbano tiene las dos tecnologías de la raza de quien mira (y no las de las otras)', () => {
    const w = world();
    w.players[0]!.techs.push('nueva-era');
    const names = () =>
      hudModel(w, CATALOG, rules, 1, [5], onlyStop)
        .commands.slice(4)
        .flatMap((c) => (c?.id.startsWith('investigar:') ? [c.name] : []));
    // Sergones (la primera raza).
    expect(names()).toEqual([
      'Carretilla',
      'Mampostería',
      'Murallas de piedra',
      'Escuela de oficios',
      'Cantería serrana',
    ]);
    w.players[0]!.race = 'lohloboh';
    expect(names()).toEqual([
      'Carretilla',
      'Mampostería',
      'Murallas de piedra',
      'Aullido de la manada',
      'Sangre de lobo',
    ]);
    const howl = hudModel(w, CATALOG, rules, 1, [5], onlyStop).commands[7];
    expect(howl?.help).toBe('Manada: golpe por cada una cerca +50 % y tope +50 %');
    w.players[0]!.race = 'sevix';
    expect(hudModel(w, CATALOG, rules, 1, [5], onlyStop).commands[8]).toMatchObject({
      help: 'Teletransporte: ritmo +60 %',
      needs: ['Disponible desde la edad Etapa Serrana'],
    });
    // Lo que se multiplica y lo que se suma (Hambre de almas).
    w.players[0]!.race = 'querberos';
    expect(hudModel(w, CATALOG, rules, 1, [5], onlyStop).commands[8]).toMatchObject({
      help: 'Cosecha de almas: alcance +50 % y vida a los suyos de alrededor por alma +5',
      needs: ['Disponible desde la edad Etapa Serrana'],
    });
  });

  it('la edad se ve arriba y el centro urbano avanza a la siguiente en la R', () => {
    const w = world();
    w.players[0]!.resources.comida = 1000;
    const model = hudModel(w, CATALOG, rules, 1, [5], onlyStop);
    expect(model.age).toBe('Pasado Profundo');
    expect(model.commands[3]).toMatchObject({
      key: 'R',
      id: 'investigar:nueva-era',
      name: 'Nueva Era',
      help: 'avanzar de edad; llegan Pistolero, Jinete, Sanitas, Galera, Centro urbano, Mercado, Campo de tiro, Establo, Herrería, Templo, Torre de vigilancia, Hacha de doble filo, Pico de minero, Arado, Cestos y lazos, Carretilla, Equipo de bronce, Munición de bronce, Peto de cuero y Escuela de oficios',
      enabled: true,
    });
    // Avanzando: el botón sigue, desactivado; al llegar, la R ofrece la siguiente edad.
    w.buildings[0]!.queue = ['nueva-era'];
    expect(hudModel(w, CATALOG, rules, 1, [5], onlyStop).commands[3]?.enabled).toBe(false);
    // La cola va según los 55,8 s del avance (antes se llenaba en un segundo).
    w.buildings[0]!.progress = 28;
    const advancing = hudModel(w, CATALOG, rules, 1, [5], onlyStop).selection;
    expect(advancing.type === 'single' && advancing.queue?.[0]?.progress).toBe(0.5);
    w.buildings[0]!.progress = 0;
    w.buildings[0]!.queue = [];
    w.players[0]!.techs.push('nueva-era');
    // Sin el oro que pide, la R sale desactivada.
    w.players[0]!.resources.oro = 50;
    const later = hudModel(w, CATALOG, rules, 1, [5], onlyStop);
    expect(later.age).toBe('Nueva Era');
    expect(later.commands[3]).toMatchObject({
      id: 'investigar:etapa-serrana',
      help: 'avanzar de edad; llegan Ariete, Catapulta, Quejo, Taller de asedio, Sierra de arco, Minería de vetas, Rotación de cultivos, Carro de mano, Mampostería, Murallas de piedra, Torres reforzadas, Equipo de plata, Munición de plata, Peto de malla, Barda de cuero y Cantería serrana',
      enabled: false,
    });
    w.players[0]!.techs.push('etapa-serrana', 'futuro-arcano');
    const last = hudModel(w, CATALOG, rules, 1, [5], onlyStop);
    expect(last.age).toBe('Futuro Arcano');
    expect(last.commands[3]).toBeNull();
  });

  it('una granja: comida sin fin y si alguien la trabaja', () => {
    const w = world();
    const farm = placeBuilding(w, rules, { owner: 1, kind: 'granja', x: 1, y: 6 });
    const stats = () => {
      const m = hudModel(w, CATALOG, rules, 1, [farm.id], onlyStop);
      return m.selection.type === 'single' ? m.selection.stats : [];
    };
    expect(stats()).toEqual([
      { label: 'Vida', value: '200/200' },
      { label: 'Comida', value: 'Sin fin' },
      { label: 'Granjero', value: 'Nadie' },
    ]);
    w.units[0]!.task = {
      type: 'gather',
      node: farm.id,
      animal: 0,
      kind: 'granja',
      resource: 'comida',
      x: 2,
      y: 7,
      phase: 'gathering',
      spot: -1,
      dropSite: 0,
      progress: 0,
      retries: 0,
    };
    expect(stats()[2]).toEqual({ label: 'Granjero', value: 'Trabajando' });
  });

  it('un edificio que entrena tiene el botón de punto de reunión en la V', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [5], onlyStop);
    expect(model.commands[11]).toMatchObject({ key: 'V', id: 'reunion', enabled: true });
    const targeting = hudModel(world(), CATALOG, rules, 1, [5], onlyStop, null, {
      kind: 'rally',
      touch: true,
    });
    expect(targeting.commands.map((c) => c?.id ?? '·').join(',')).toBe(
      '·,·,·,·,·,·,·,·,·,·,·,cancelar',
    );
    expect(targeting.placement).toEqual({
      text: 'Punto de reunión: toca dónde deben ir las unidades nuevas (sobre un recurso, se ponen a recogerlo)',
      problem: null,
    });
  });

  it('la cola: la primera con su progreso y aviso si falta población', () => {
    const w = world();
    const center = w.buildings[0]!;
    center.queue = ['aldeano', 'aldeano'];
    center.progress = 6;
    const queue = (m: ReturnType<typeof hudModel>) =>
      m.selection.type === 'single' ? m.selection.queue : undefined;
    expect(queue(hudModel(w, CATALOG, rules, 1, [5], onlyStop))).toEqual([
      { kind: 'aldeano', name: 'Aldeano', progress: 0.5, waiting: false },
      { kind: 'aldeano', name: 'Aldeano', progress: 0, waiting: false },
    ]);
    // Sin plazas: 15 de población y 15 ocupadas.
    for (let k = 0; k < 12; k++) w.units.push({ ...w.units[0]!, id: 100 + k });
    expect(queue(hudModel(w, CATALOG, rules, 1, [5], onlyStop))?.[0]?.waiting).toBe(true);
  });

  it('un aldeano: qué hace y lo que lleva', () => {
    const w = world();
    const unit = w.units[0]!;
    unit.carry = { resource: 'madera', amount: 7 };
    unit.task = {
      type: 'gather',
      node: 6,
      animal: 0,
      kind: 'arbol',
      resource: 'madera',
      x: 0.5,
      y: 6.5,
      phase: 'gathering',
      spot: -1,
      dropSite: 0,
      progress: 0,
      retries: 0,
    };
    const model = hudModel(w, CATALOG, rules, 1, [1], onlyStop);
    const stats = model.selection.type === 'single' ? model.selection.stats : [];
    expect(stats.slice(-4)).toEqual([
      { label: 'Velocidad', value: '1,2' },
      { label: 'Visión', value: '5' },
      { label: 'Trabajo', value: 'Recoge madera' },
      { label: 'Lleva', value: '7 de madera' },
    ]);
  });

  it('un animal propio: la comida que daría', () => {
    const w = world();
    w.units.push({ ...w.units[0]!, id: 50, kind: 'cabra', food: 73.6 });
    const model = hudModel(w, CATALOG, rules, 1, [50], onlyStop);
    expect(model.selection).toMatchObject({
      name: 'Cabra',
      stats: [{ label: 'Velocidad' }, { label: 'Visión' }, { label: 'Comida', value: '73' }],
    });
  });

  it('un recurso: lo que le queda', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [6], onlyStop);
    expect(model.selection).toMatchObject({
      type: 'single',
      name: 'Árbol',
      owner: 0,
      stats: [{ label: 'Madera', value: '70' }],
    });
  });

  it('unidades y edificios a la vez: un grupo por tipo', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [1, 5], onlyStop);
    expect(model.selection).toMatchObject({
      type: 'group',
      total: 2,
      onlyUnits: false,
      groups: [
        { kind: 'soldado', count: 1 },
        { kind: 'centro-urbano', count: 1 },
      ],
    });
  });

  it('un aldeano: un botón por edificio que construye, con lo que cuesta, cada uno en su tecla', () => {
    const w = world();
    spawnUnit(w, rules, { owner: 1, kind: 'aldeano', x: 1.5, y: 3.5 });
    const commands = hudModel(w, CATALOG, rules, 1, [7], onlyStop).commands;
    expect(commands.map((c) => c?.id ?? '·')).toEqual([
      'construir:casa',
      'construir:almacen',
      'construir:granero',
      'construir:granja',
      '·',
      'parar',
      'construir:muelle',
      // Los militares, en su página.
      'militares',
      'construir:mercado',
      '·',
      '·',
      // El centro urbano, en la V (pide la Nueva Era y un asentamiento).
      'construir:centro-urbano',
    ]);
    expect(commands[0]).toMatchObject({
      key: 'Q',
      name: 'Casa',
      help: 'construir; Aloja 10 de población',
      detail: '25 madera',
      time: 25,
      enabled: true,
    });
    expect(commands[7]).toMatchObject({
      key: 'F',
      name: 'Militares',
      help: 'construir edificios militares: cuartel, campo de tiro, establo, herrería, taller de asedio, templo, fortaleza, torre de vigilancia, muralla y puerta de muralla',
      enabled: true,
    });
    w.players[0]!.resources.madera = 50;
    const poor = hudModel(w, CATALOG, rules, 1, [7], onlyStop).commands;
    expect(poor[0]?.enabled).toBe(true);
    expect(poor[1]?.enabled).toBe(false);
  });

  it('la página «Militares» de los aldeanos: cuartel, campo de tiro, establo, herrería, torre, taller de asedio, fortaleza, murallas y templo en su tecla, y volver', () => {
    const w = world();
    spawnUnit(w, rules, { owner: 1, kind: 'aldeano', x: 1.5, y: 3.5 });
    const page = (techs: string[] = []) => {
      w.players[0]!.techs = techs;
      return hudModel(w, CATALOG, rules, 1, [7], onlyStop, null, null, 'military').commands;
    };
    const commands = page();
    expect(commands.map((c) => c?.id ?? '·')).toEqual([
      'construir:cuartel',
      'construir:campo-de-tiro',
      'construir:establo',
      'construir:herreria',
      'construir:torre',
      'construir:taller-de-asedio',
      'construir:fortaleza',
      '·',
      'construir:muralla',
      'construir:puerta',
      'construir:templo',
      'volver',
    ]);
    // El templo, en la C, desde la Nueva Era.
    expect(commands[10]).toMatchObject({ key: 'C', name: 'Templo', detail: '75 oro y 150 madera' });
    expect(commands[10]?.enabled).toBe(false);
    expect(page(['nueva-era'])[10]?.enabled).toBe(true);
    // El campo de tiro, el establo, la herrería y la torre piden la Nueva Era.
    expect(commands[1]).toMatchObject({ key: 'W', name: 'Campo de tiro', detail: '175 madera' });
    expect(commands[2]).toMatchObject({ key: 'E', name: 'Establo', detail: '175 madera' });
    expect(commands[3]).toMatchObject({ key: 'R', name: 'Herrería', detail: '150 madera' });
    expect(commands[4]).toMatchObject({ key: 'A', name: 'Torre de vigilancia', enabled: false });
    for (const k of [1, 2, 3, 4]) {
      expect(commands[k]?.enabled).toBe(false);
      expect(commands[k]?.needs).toEqual(['Disponible desde la edad Nueva Era']);
      expect(page(['nueva-era'])[k]?.enabled).toBe(true);
    }
    // El taller de asedio, la Etapa Serrana.
    expect(commands[5]).toMatchObject({ key: 'S', name: 'Taller de asedio', detail: '200 madera' });
    expect(commands[5]?.needs).toEqual(['Disponible desde la edad Etapa Serrana']);
    expect(page(['nueva-era'])[5]?.enabled).toBe(false);
    expect(page(['nueva-era', 'etapa-serrana'])[5]?.enabled).toBe(true);
    // La fortaleza, el Futuro Arcano.
    expect(commands[6]).toMatchObject({
      key: 'D',
      name: 'Fortaleza',
      detail: '400 oro y 600 madera',
    });
    expect(page(['nueva-era', 'etapa-serrana'])[6]?.needs).toEqual([
      'Disponible desde la edad Futuro Arcano',
    ]);
    // Con la edad, el motivo es otro: no hay con qué pagarla, y el coste marca de qué falta.
    const last = page(['nueva-era', 'etapa-serrana', 'futuro-arcano'])[6];
    expect(last?.needs).toEqual(['Faltan recursos']);
    expect(last?.costs?.map((c) => c.short)).toEqual([true, true]);
    // Los Sergones, desde la Etapa Serrana (Constructores), pagan la mitad por las murallas.
    expect(commands[8]).toMatchObject({ id: 'construir:muralla', detail: '4 madera' });
    expect(page(['nueva-era', 'etapa-serrana'])[8]).toMatchObject({ detail: '2 madera' });
    // Con solo soldados elegidos no hay página militar: la botonera es la normal.
    const soldiers = hudModel(w, CATALOG, rules, 1, [1], onlyStop, null, null, 'military');
    expect(soldiers.commands.some((c) => c?.id === 'atacar-mover')).toBe(true);
  });

  it('con soldados y aldeanos a la vez, los edificios siguen en su tecla de siempre', () => {
    const w = world();
    const villager = spawnUnit(w, rules, { owner: 1, kind: 'aldeano', x: 1.5, y: 3.5 });
    const alone = hudModel(w, CATALOG, rules, 1, [villager.id], onlyStop).commands;
    const mixed = hudModel(w, CATALOG, rules, 1, [1, villager.id], onlyStop).commands;
    const keyOf = (commands: typeof alone, id: string) => commands.find((c) => c?.id === id)?.key;
    for (const kind of ['casa', 'almacen', 'muelle', 'centro-urbano']) {
      expect(keyOf(mixed, `construir:${kind}`)).toBe(keyOf(alone, `construir:${kind}`));
    }
    expect(keyOf(mixed, 'militares')).toBe('F');
    // Y las órdenes de las tropas, en las suyas.
    expect(keyOf(mixed, 'atacar-mover')).toBe('A');
    expect(keyOf(mixed, 'parar')).toBe('S');
  });

  it('colocando un edificio: construir aquí, cancelar y el aviso con el motivo', () => {
    const placing = { kind: 'casa', problem: 'hay unidades en medio', touch: true };
    const model = hudModel(world(), CATALOG, rules, 1, [1], onlyStop, placing);
    expect(model.commands[0]).toMatchObject({ key: 'Q', id: 'colocar', enabled: false });
    expect(model.commands[11]).toMatchObject({ key: 'V', id: 'cancelar', enabled: true });
    expect(model.commands.slice(1, 11).every((c) => c === null)).toBe(true);
    expect(model.placement).toEqual({
      text: 'Casa: toca donde la quieras y otra vez encima para construir',
      problem: 'hay unidades en medio',
    });
    const mouse = hudModel(world(), CATALOG, rules, 1, [1], onlyStop, {
      ...placing,
      problem: null,
      touch: false,
    });
    expect(mouse.commands[0]?.enabled).toBe(true);
    expect(mouse.placement?.text).toMatch(/^Casa: clic para construir/);
    expect(hudModel(world(), CATALOG, rules, 1, [1], onlyStop).placement).toBeNull();
  });

  it('unos cimientos: lo que lleva construido, sin cola ni botones', () => {
    const w = world();
    const site = placeBuilding(w, rules, { owner: 1, kind: 'casa', x: 1, y: 6 });
    site.built = false;
    // La casa son 25 s de un aldeano: 500 ticks.
    site.work = 250;
    const model = hudModel(w, CATALOG, rules, 1, [site.id], onlyStop);
    expect(model.selection).toEqual({
      type: 'single',
      id: site.id,
      kind: 'casa',
      name: 'Casa',
      owner: 1,
      look: 'sergones',
      // Unos cimientos empiezan con el 10 % de la vida y les crece al construirlos.
      stats: [
        { label: 'Vida', value: '220/220' },
        { label: 'Construcción', value: '50 %' },
      ],
    });
    expect(model.commands.every((c) => c === null)).toBe(true);
  });

  it('cada orden va en el hueco de su tecla y sale desactivada si aún no funciona', () => {
    const model = hudModel(world(), CATALOG, rules, 1, [1, 2], onlyStop);
    const keys = model.commands.map((c) => c?.key ?? '·').join('');
    expect(keys).toBe('····AS······');
    expect(model.commands[4]).toMatchObject({ id: 'atacar-mover', enabled: false });
    // `onlyStop` solo deja parar; en el juego, atacar y mover también funciona.
    expect(model.commands[5]).toMatchObject({ id: 'parar', name: 'Parar', enabled: true });
  });

  it('las características de la raza: escudo, edificios con más vida y el sacrificio', () => {
    const w = createWorld(
      {
        seed: 1,
        map: flatMap(10, 10),
        players: [
          { id: 1, name: 'Jugador', team: 'azul', race: 'querberos' },
          { id: 2, name: 'Rival', team: 'rojo', race: 'sevix' },
          { id: 3, name: 'Otro', team: 'verde', race: 'sergones' },
        ],
        units: [
          { owner: 1, kind: 'aldeano', x: 1.5, y: 1.5 },
          { owner: 2, kind: 'sixseven', x: 8.5, y: 8.5 },
        ],
        fog: false,
      },
      rules,
    );
    placeBuilding(w, rules, { owner: 3, kind: 'casa', x: 5, y: 5 });
    // Los Sevix llevan un escudo del 20 % de su vida (60): 12.
    const alien = w.units[1]!;
    alien.shieldLost = 5;
    const stats = (id: number) => {
      const view = hudModel(w, CATALOG, rules, 1, [id], onlyStop).selection;
      return view.type === 'single' ? view.stats : [];
    };
    expect(stats(alien.id)[1]).toEqual({ label: 'Escudo', value: '7/12' });
    expect(stats(1).some((s) => s.label === 'Escudo')).toBe(false);
    // Los Sergones, desde la Etapa Serrana, tienen los edificios con un 25 % más de vida.
    const house = w.buildings[0]!;
    const hp = rules.buildings!.casa!.hp!;
    expect(stats(house.id)[0]).toEqual({ label: 'Vida', value: `${hp}/${hp}` });
    w.players[2]!.techs.push('nueva-era', 'etapa-serrana');
    expect(stats(house.id)[0]).toEqual({ label: 'Vida', value: `${hp * 1.25}/${hp * 1.25}` });
    // El aldeano de los Querberos puede sacrificarse desde la Etapa Serrana, en la C.
    const before = hudModel(w, CATALOG, rules, 1, [1], onlyStop).commands;
    expect(before.some((c) => c?.id === 'habilidad:sacrificio')).toBe(false);
    w.players[0]!.techs.push('nueva-era', 'etapa-serrana');
    const after = hudModel(w, CATALOG, rules, 1, [1], onlyStop).commands;
    expect(after[10]).toMatchObject({ key: 'C', id: 'habilidad:sacrificio', enabled: true });
    // Sus botones de construir siguen ahí, en su sitio.
    const builds = (commands: typeof after) =>
      commands.filter((c) => c?.id.startsWith('construir:')).map((c) => c!.id);
    expect(builds(after)).toEqual(builds(before));
    const ids = (commands: typeof after) => commands.slice(0, 10).map((c) => c?.id);
    expect(ids(after)).toEqual(ids(before));
  });

  it('con tipos distintos junta sus órdenes', () => {
    const units = [
      {
        id: 'a',
        name: 'A',
        domain: 'land',
        speed: 1,
        sight: 1,
        radius: 0.3,
        sprite: 'a',
        commands: ['x'],
      },
      {
        id: 'b',
        name: 'B',
        domain: 'land',
        speed: 1,
        sight: 1,
        radius: 0.3,
        sprite: 'b',
        commands: ['y'],
      },
    ];
    const commands = [
      { id: 'x', name: 'X', key: 'Q' },
      { id: 'y', name: 'Y', key: 'V' },
    ];
    const catalog = buildCatalog({
      units,
      commands,
      buildings: [],
      techs: [],
      ages: [{ id: 'unica', name: 'Única' }],
      races: [{ id: 'unica', name: 'Única', description: 'Sin más' }],
    });
    const w = createWorld(
      {
        seed: 1,
        map: flatMap(5, 5),
        players: [{ id: 1, name: 'J', team: 'azul' }],
        units: [
          { owner: 1, kind: 'b', x: 1.5, y: 1.5 },
          { owner: 1, kind: 'a', x: 2.5, y: 1.5 },
        ],
        fog: false,
      },
      rulesFrom(catalog),
    );
    const model = hudModel(w, catalog, rulesFrom(catalog), 1, [1, 2], () => true);
    expect(model.commands[0]?.id).toBe('x');
    expect(model.commands[11]?.id).toBe('y');
    expect(model.selection).toMatchObject({ groups: [{ kind: 'a' }, { kind: 'b' }] });
  });
});
