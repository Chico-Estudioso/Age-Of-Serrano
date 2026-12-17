import { describe, expect, it } from 'vitest';
import { buildCatalog, CATALOG, rulesFrom } from '../data/catalog';
import { Camera, mapBounds } from '../render/camera';
import { mapToWorld } from '../render/iso';
import { placeBuilding, placeNode } from '../sim/structures';
import { flatMap, heightAt } from '../sim/terrain';
import { createWorld, spawnUnit } from '../sim/world';
import { Controller, lineBetween, MARKER_LIFETIME_MS, MAX_LINE } from './controller';
import { GameSession } from './session';

const W = 800;
const H = 600;

/** Mapa llano con unidades bien separadas: 1, 2 y 3 son mías; 4 es del rival. */
function setup(catalog = CATALOG): {
  controller: Controller;
  session: GameSession;
  camera: Camera;
} {
  const rules = rulesFrom(catalog);
  const map = flatMap(20, 20);
  const world = createWorld(
    {
      seed: 1,
      map,
      players: [
        { id: 1, name: 'Jugador', team: 'azul' },
        { id: 2, name: 'Rival', team: 'rojo' },
      ],
      units: [
        { owner: 1, kind: 'soldado', x: 5.5, y: 5.5 },
        { owner: 1, kind: 'soldado', x: 7.5, y: 5.5 },
        { owner: 1, kind: 'soldado', x: 5.5, y: 7.5 },
        { owner: 2, kind: 'soldado', x: 9.5, y: 9.5 },
      ],
      fog: false,
    },
    rules,
  );
  const session = new GameSession(world, rules);
  const camera = new Camera(W, H, mapBounds(map), undefined, 1);
  return { controller: new Controller(session, camera, 1), session, camera };
}

/** Centra la cámara en una unidad y devuelve su posición en pantalla (el centro). */
function focus(camera: Camera, session: GameSession, id: number): { x: number; y: number } {
  const u = session.world.units.find((unit) => unit.id === id)!;
  const p = mapToWorld(u.x, u.y, heightAt(session.world.map, u.x, u.y));
  camera.centerOn(p.x, p.y);
  return camera.worldToScreen(p.x, p.y);
}

const tap = (x: number, y: number, contextual = false, additive = false) =>
  ({ type: 'tap', x, y, additive, contextual }) as const;

describe('Controller', () => {
  it('clic en una unidad propia la selecciona; clic en el suelo deselecciona', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y - 10));
    expect(controller.selection.list()).toEqual([1]);
    controller.handle(tap(s.x + 300, s.y + 200));
    expect(controller.selection.size).toBe(0);
  });

  it('mayúsculas + clic añade y quita', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y));
    const other = session.world.units.find((u) => u.id === 2)!;
    const p = mapToWorld(other.x, other.y, heightAt(session.world.map, other.x, other.y));
    const s2 = camera.worldToScreen(p.x, p.y);
    controller.handle(tap(s2.x, s2.y, false, true));
    expect(controller.selection.list()).toEqual([1, 2]);
    controller.handle(tap(s2.x, s2.y, false, true));
    expect(controller.selection.list()).toEqual([1]);
  });

  it('la caja selecciona solo mis unidades', () => {
    const { controller } = setup();
    controller.handle({
      type: 'box',
      x0: -1e5,
      y0: -1e5,
      x1: 1e5,
      y1: 1e5,
      additive: false,
      final: true,
    });
    expect(controller.selection.list()).toEqual([1, 2, 3]);
    expect(controller.box).toBeNull();
  });

  it('la caja en curso se puede dibujar y cancelar', () => {
    const { controller } = setup();
    controller.handle({ type: 'box', x0: 1, y0: 2, x1: 3, y1: 4, additive: false, final: false });
    expect(controller.box).toEqual({ x0: 1, y0: 2, x1: 3, y1: 4 });
    controller.handle({ type: 'boxCancel' });
    expect(controller.box).toBeNull();
  });

  it('táctil: tocar el suelo con unidades seleccionadas las manda allí en formación', () => {
    const { controller, session, camera } = setup();
    focus(camera, session, 1);
    controller.handle({ type: 'box', x0: 0, y0: 0, x1: W, y1: H, additive: false, final: true });
    expect(controller.selection.size).toBeGreaterThan(1);
    controller.handle(tap(W / 2 + 120, H / 2 + 60, true));
    session.advance(50);
    const moving = session.world.units.filter((u) => u.owner === 1 && u.target);
    expect(moving.length).toBe(controller.selection.size);
    const targets = new Set(
      moving.map((u) => `${u.target!.x.toFixed(2)},${u.target!.y.toFixed(2)}`),
    );
    expect(targets.size).toBe(moving.length);
    expect(controller.markers).toHaveLength(1);
  });

  it('clic derecho ordena; parar cancela', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y));
    controller.handle({ type: 'command', x: s.x + 100, y: s.y });
    session.advance(50);
    expect(session.world.units[0]!.target).not.toBeNull();
    controller.stop();
    session.advance(50);
    expect(session.world.units[0]!.target).toBeNull();
  });

  it('doble toque: todas las de ese tipo en pantalla', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle({ type: 'doubleTap', x: s.x, y: s.y });
    expect(controller.selection.list()).toEqual([1, 2, 3]);
  });

  it('mantener pulsado añade o quita una unidad', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle({ type: 'longPress', x: s.x, y: s.y });
    expect(controller.selection.list()).toEqual([1]);
    controller.handle({ type: 'longPress', x: s.x, y: s.y });
    expect(controller.selection.size).toBe(0);
  });

  it('un enemigo se puede elegir para verlo, pero no se le manda nada', () => {
    const { controller, session, camera } = setup();
    const enemy = session.world.units.find((u) => u.owner === 2)!;
    const s = focus(camera, session, enemy.id);
    controller.handle(tap(s.x, s.y));
    expect(controller.selection.list()).toEqual([enemy.id]);
    controller.handle({ type: 'command', x: s.x + 100, y: s.y });
    session.advance(50);
    expect(enemy.target).toBeNull();
    // Con el dedo y sin nada elegido, tocarlo también lo elige.
    controller.selection.clear();
    controller.handle(tap(s.x, s.y, true));
    expect(controller.selection.list()).toEqual([enemy.id]);
  });

  it('clic derecho (o tocar) en un enemigo con soldados elegidos: atacarlo', () => {
    const { controller, session, camera } = setup();
    const s1 = focus(camera, session, 1);
    controller.handle(tap(s1.x, s1.y));
    const enemy = session.world.units.find((u) => u.owner === 2)!;
    const p = mapToWorld(enemy.x, enemy.y, heightAt(session.world.map, enemy.x, enemy.y));
    const s = camera.worldToScreen(p.x, p.y);
    controller.handle({ type: 'command', x: s.x, y: s.y - 10 });
    session.advance(50);
    expect(session.world.units[0]!.task).toMatchObject({ type: 'attack', target: enemy.id });
    expect(controller.markers.at(-1)).toMatchObject({ attack: true });
  });

  it('las marcas de destino caducan', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y));
    controller.handle({ type: 'command', x: s.x + 50, y: s.y });
    controller.update(MARKER_LIFETIME_MS + 1);
    expect(controller.markers).toHaveLength(0);
  });

  it('la botonera: parar', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y));
    controller.handle({ type: 'command', x: s.x + 100, y: s.y });
    session.advance(50);
    expect(controller.supports('parar')).toBe(true);
    controller.command('parar');
    session.advance(50);
    expect(session.world.units[0]!.target).toBeNull();
  });

  it('atacar y mover: el botón espera un toque y manda marchar atacando hasta allí', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y));
    expect(controller.supports('atacar-mover')).toBe(true);
    controller.command('atacar-mover');
    expect(controller.targetingState()).toEqual({ kind: 'attackMove', touch: false });
    controller.handle(tap(s.x - 100, s.y + 40));
    expect(controller.targeting).toBeNull();
    session.advance(50);
    expect(session.world.units[0]!.task).toMatchObject({ type: 'attack', phase: 'marching' });
    expect(session.world.units[0]!.target).not.toBeNull();
    expect(controller.markers.at(-1)).toMatchObject({ attack: true });
  });

  it('habilidades: las de alrededor se usan ya; las de un aliado esperan al toque', () => {
    const soldier = CATALOG.units.soldado!;
    const hero = {
      ...soldier,
      abilities: [
        {
          id: 'ladrido',
          name: 'Ladrido',
          help: 'Aturde a los de alrededor',
          cooldown: 10,
          target: 'around' as const,
          radius: 2,
          affects: 'enemies' as const,
          effects: [{ type: 'status' as const, status: 'stun' as const, seconds: 1 }],
        },
        {
          id: 'pizza',
          name: 'Pizza',
          help: 'Cura a uno de los tuyos',
          cooldown: 10,
          target: 'ally' as const,
          range: 3,
          effects: [{ type: 'heal' as const, amount: 20 }],
        },
      ],
    };
    const catalog = buildCatalog({ units: [hero, ...Object.values(CATALOG.units).slice(1)] });
    const { controller, session, camera } = setup(catalog);
    session.world.units[1]!.damage = 30;
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y - 10));
    expect(controller.supports('habilidad:ladrido')).toBe(true);
    controller.command('habilidad:ladrido');
    expect(controller.targeting).toBeNull();
    controller.command('habilidad:pizza');
    expect(controller.targetingState()).toEqual({
      kind: 'ability',
      touch: false,
      ability: 'pizza',
    });
    const ally = focus(camera, session, 2);
    controller.handle(tap(ally.x, ally.y - 10));
    expect(controller.targeting).toBeNull();
    session.advance(50);
    expect(Object.keys(session.world.units[0]!.cooldowns).sort()).toEqual(['ladrido', 'pizza']);
    expect(session.world.units[1]!.damage).toBe(10);
  });

  it('la página de los héroes se abre con su botón y se cierra al volver o al elegir otra cosa', () => {
    const { controller, session } = setup();
    const center = placeBuilding(session.world, session.rules, {
      owner: 1,
      kind: 'centro-urbano',
      x: 12,
      y: 2,
    });
    controller.selection.set([center.id]);
    expect(controller.supports('heroes')).toBe(true);
    controller.command('heroes');
    expect(controller.page).toBe('heroes');
    controller.command('volver');
    expect(controller.page).toBeNull();
    controller.command('heroes');
    controller.selection.set([1]);
    controller.update(16);
    expect(controller.page).toBeNull();
  });

  it('la página de los edificios militares se abre con los aldeanos y se cierra al volver o al elegir otra cosa', () => {
    const { controller, session } = setup();
    const villager = spawnUnit(session.world, session.rules, {
      owner: 1,
      kind: 'aldeano',
      x: 8.5,
      y: 5.5,
    });
    controller.selection.set([villager.id]);
    expect(controller.supports('militares')).toBe(true);
    controller.command('militares');
    expect(controller.page).toBe('military');
    controller.command('volver');
    expect(controller.page).toBeNull();
    controller.command('militares');
    controller.selection.set([1]);
    controller.update(16);
    expect(controller.page).toBeNull();
    // Sin aldeanos elegidos, no se abre.
    controller.command('militares');
    expect(controller.page).toBeNull();
  });

  it('filtrar por tipo deja o quita las unidades de ese tipo', () => {
    const { controller } = setup();
    controller.selection.set([1, 2, 3]);
    controller.filterKind('soldado');
    expect(controller.selection.list()).toEqual([1, 2, 3]);
    controller.filterKind('soldado', true);
    expect(controller.selection.size).toBe(0);
  });

  it('grupos de control: guardar, recuperar y centrar con dos pulsaciones', () => {
    const { controller, camera } = setup();
    controller.selection.set([1, 3]);
    controller.saveGroup(2);
    controller.selection.clear();
    expect(controller.groupSize(2)).toBe(2);

    camera.centerOn(5000, 5000);
    const far = { x: camera.x, y: camera.y };
    controller.recallGroup(2, 1000);
    expect(controller.selection.list()).toEqual([1, 3]);
    expect({ x: camera.x, y: camera.y }).toEqual(far);
    controller.recallGroup(2, 1200);
    expect({ x: camera.x, y: camera.y }).not.toEqual(far);
  });

  it('un grupo vacío no cambia la selección y las pulsaciones lentas no centran', () => {
    const { controller, camera } = setup();
    controller.selection.set([2]);
    controller.recallGroup(5, 0);
    expect(controller.selection.list()).toEqual([2]);
    controller.saveGroup(1);
    camera.centerOn(5000, 5000);
    const far = { x: camera.x, y: camera.y };
    controller.recallGroup(1, 0);
    controller.recallGroup(1, 1000);
    expect({ x: camera.x, y: camera.y }).toEqual(far);
  });

  it('todo el ejército selecciona solo las unidades propias', () => {
    const { controller } = setup();
    controller.selectArmy();
    expect(controller.selection.list()).toEqual([1, 2, 3]);
  });

  describe('edificios y recursos', () => {
    /** Árbol 5 en (12, 5), centro urbano 6 en (2, 9) y aldeano 7 en (8.5, 5.5). */
    function withStructures() {
      const { controller, session, camera } = setup();
      const { world, rules } = session;
      placeNode(world, rules, { kind: 'arbol', x: 12, y: 5 });
      placeBuilding(world, rules, { owner: 1, kind: 'centro-urbano', x: 2, y: 9 });
      spawnUnit(world, rules, { owner: 1, kind: 'aldeano', x: 8.5, y: 5.5 });
      return { controller, session, camera };
    }

    /** Centra la cámara en el centro de unas casillas y devuelve ese punto en pantalla. */
    function focusTiles(camera: Camera, session: GameSession, x: number, y: number) {
      const p = mapToWorld(x, y, heightAt(session.world.map, x, y));
      camera.centerOn(p.x, p.y);
      return camera.worldToScreen(p.x, p.y);
    }

    it('clic derecho en un recurso con un aldeano elegido: a recoger', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([7]);
      const s = focusTiles(camera, session, 12.5, 5.5);
      controller.handle({ type: 'command', x: s.x, y: s.y });
      session.advance(50);
      expect(session.world.units.find((u) => u.id === 7)?.task).toMatchObject({ node: 5 });
      expect(controller.markers).toHaveLength(1);
    });

    it('clic en un edificio propio lo selecciona; en un recurso, también', () => {
      const { controller, session, camera } = withStructures();
      const center = focusTiles(camera, session, 3.5, 10.5);
      controller.handle(tap(center.x, center.y));
      expect(controller.selection.list()).toEqual([6]);
      const tree = focusTiles(camera, session, 12.5, 5.5);
      controller.handle(tap(tree.x, tree.y));
      expect(controller.selection.list()).toEqual([5]);
    });

    it('Ejército no incluye a los aldeanos; el aldeano ocioso sí se elige aparte', () => {
      const { controller, session } = withStructures();
      spawnUnit(session.world, session.rules, { owner: 1, kind: 'aldeano', x: 9.5, y: 5.5 });
      controller.selectArmy();
      expect(controller.selection.list()).toEqual([1, 2, 3]);
      expect(controller.idleGatherers()).toEqual([7, 8]);
      controller.selectIdle();
      expect(controller.selection.list()).toEqual([7]);
      controller.selectIdle();
      expect(controller.selection.list()).toEqual([8]);
      controller.selectIdle();
      expect(controller.selection.list()).toEqual([7]);
      // Uno que recoge ya no está ocioso.
      controller.orderGather(5);
      session.advance(50);
      expect(controller.idleGatherers()).toEqual([8]);
    });

    it('el botón de entrenar pone un aldeano en la cola del centro urbano; cancelar lo quita', () => {
      const { controller, session } = withStructures();
      controller.selection.set([6]);
      expect(controller.supports('entrenar:aldeano')).toBe(true);
      controller.command('entrenar:aldeano');
      session.advance(50);
      const center = session.world.buildings.find((b) => b.id === 6)!;
      expect(center.queue).toEqual(['aldeano']);
      controller.cancelTrain(0);
      session.advance(50);
      expect(center.queue).toEqual([]);
    });

    it('el botón de investigar pone la tecnología en la cola del centro urbano y se cobra', () => {
      const { controller, session } = withStructures();
      session.world.players[0]!.techs.push('nueva-era');
      controller.selection.set([6]);
      expect(controller.supports('investigar:carretilla')).toBe(true);
      const food = session.world.players[0]!.resources.comida!;
      controller.command('investigar:carretilla');
      session.advance(50);
      const center = session.world.buildings.find((b) => b.id === 6)!;
      expect(center.queue).toEqual(['carretilla']);
      // 175 de comida, a mitad de precio por el Oficio de los Sergones.
      expect(session.world.players[0]!.resources.comida).toBe(food - 88);
      controller.cancelTrain(0);
      session.advance(50);
      expect(center.queue).toEqual([]);
      expect(session.world.players[0]!.resources.comida).toBe(food);
    });

    it('los botones del mercado compran y venden un lote en el mercado elegido', () => {
      const { controller, session } = withStructures();
      const { world, rules } = session;
      placeBuilding(world, rules, { owner: 1, kind: 'mercado', x: 14, y: 12 });
      const market = world.buildings.at(-1)!.id;
      world.players[0]!.resources = { oro: 200, comida: 0, madera: 300 };
      controller.selection.set([market]);
      expect(controller.supports('comprar:comida')).toBe(true);
      expect(controller.supports('vender:madera')).toBe(true);
      controller.command('comprar:comida');
      controller.command('vender:madera');
      session.advance(50);
      expect(world.players[0]!.resources).toEqual({ oro: 140, comida: 100, madera: 200 });
      // Sin el mercado elegido, nada.
      controller.selection.set([6]);
      controller.command('comprar:comida');
      session.advance(50);
      expect(world.players[0]!.resources.oro).toBe(140);
    });

    it('construir con el ratón: el fantasma sigue al ratón y el clic pone los cimientos', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([7]);
      expect(controller.supports('construir:casa')).toBe(true);
      controller.command('construir:casa');
      expect(controller.placing).toMatchObject({ kind: 'casa' });
      const s = focusTiles(camera, session, 10, 12);
      controller.hover(s.x, s.y);
      // La casa (2 x 2) queda centrada en el ratón.
      expect(controller.placing).toEqual({ kind: 'casa', x: 9, y: 11 });
      expect(controller.placingState()).toEqual({ kind: 'casa', problem: null, touch: false });
      controller.handle(tap(s.x, s.y));
      expect(controller.placing).toBeNull();
      session.advance(50);
      const site = session.world.buildings.at(-1)!;
      expect(site).toMatchObject({ kind: 'casa', x: 9, y: 11, built: false, owner: 1 });
      expect(session.world.units.find((u) => u.id === 7)?.task).toMatchObject({
        type: 'build',
        building: site.id,
      });
      expect(session.world.players[0]!.resources.madera).toBe(200 - 25);
    });

    it('un centro urbano se pega al asentamiento abandonado de al lado; lejos, dice por qué no', () => {
      const { controller, session, camera } = withStructures();
      const { world, rules } = session;
      placeNode(world, rules, { kind: 'asentamiento', x: 14, y: 12 });
      world.players[0]!.techs.push('nueva-era');
      world.players[0]!.resources = { oro: 500, madera: 500, comida: 500 };
      controller.selection.set([7]);
      controller.command('construir:centro-urbano');
      // Cerca, pero no justo encima: cae en el asentamiento.
      const near = focusTiles(camera, session, 16.6, 14.2);
      controller.hover(near.x, near.y);
      expect(controller.placing).toEqual({ kind: 'centro-urbano', x: 14, y: 12 });
      expect(controller.placingState()?.problem).toBeNull();
      const far = focusTiles(camera, session, 9, 15);
      controller.hover(far.x, far.y);
      expect(controller.placingState()?.problem).toBe('solo encima de un asentamiento abandonado');
    });

    it('una muralla: el primer clic marca dónde empieza y el segundo pone los tramos', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([7]);
      controller.command('construir:muralla');
      const from = focusTiles(camera, session, 10.5, 12.5);
      controller.hover(from.x, from.y);
      expect(controller.placingState()).toMatchObject({ line: { started: false } });
      controller.handle(tap(from.x, from.y));
      expect(controller.placing).toMatchObject({ kind: 'muralla', start: { x: 10, y: 12 } });
      expect(controller.placingState()).toMatchObject({ line: { started: true } });
      // Hasta el fantasma, en diagonal: tres tramos, uno por casilla.
      const to = camera.worldToScreen(mapToWorld(12.5, 14.5).x, mapToWorld(12.5, 14.5).y);
      controller.hover(to.x, to.y);
      expect(controller.lineTiles().map((t) => [t.x, t.y, t.problem])).toEqual([
        [10, 12, null],
        [11, 13, null],
        [12, 14, null],
      ]);
      controller.handle(tap(to.x, to.y));
      expect(controller.placing).toBeNull();
      session.advance(50);
      const sections = session.world.buildings.filter((b) => b.kind === 'muralla');
      expect(sections.map((b) => [b.x, b.y])).toEqual([
        [12, 14],
        [11, 13],
        [10, 12],
      ]);
      // El aldeano empieza por donde empieza la fila.
      expect(session.world.units.find((u) => u.id === 7)?.task).toMatchObject({
        type: 'build',
        building: sections[2]!.id,
      });
    });

    it('una muralla con el dedo: tocar lleva el fantasma y tocarlo encima confirma cada punto', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([7]);
      focusTiles(camera, session, 10.5, 12.5);
      controller.command('construir:muralla');
      const from = camera.worldToScreen(mapToWorld(10.5, 11.5).x, mapToWorld(10.5, 11.5).y);
      const to = camera.worldToScreen(mapToWorld(10.5, 14.5).x, mapToWorld(10.5, 14.5).y);
      controller.handle(tap(from.x, from.y, true));
      expect(controller.placing?.start).toBeUndefined();
      controller.handle(tap(from.x, from.y, true));
      expect(controller.placing?.start).toEqual({ x: 10, y: 11 });
      controller.handle(tap(to.x, to.y, true));
      expect(controller.placing).not.toBeNull();
      controller.handle(tap(to.x, to.y, true));
      expect(controller.placing).toBeNull();
      session.advance(50);
      expect(session.world.buildings.filter((b) => b.kind === 'muralla')).toHaveLength(4);
    });

    it('en una fila larga, como mucho MAX_LINE tramos', () => {
      expect(lineBetween({ x: 0, y: 0 }, { x: 3, y: 1 })).toEqual([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
      ]);
      expect(lineBetween({ x: 0, y: 0 }, { x: 100, y: 0 })).toHaveLength(MAX_LINE);
    });

    it('con mayúsculas se siguen poniendo; clic derecho deja de colocar', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([7]);
      controller.command('construir:casa');
      const s = focusTiles(camera, session, 10, 12);
      controller.handle(tap(s.x, s.y, false, true));
      expect(controller.placing).not.toBeNull();
      controller.handle({ type: 'command', x: s.x, y: s.y });
      expect(controller.placing).toBeNull();
      session.advance(50);
      // El clic derecho solo canceló: el aldeano sigue con la casa.
      expect(session.world.units.find((u) => u.id === 7)?.task).toMatchObject({ type: 'build' });
    });

    it('construir con el dedo: tocar mueve el fantasma y tocarlo otra vez construye', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([7]);
      focusTiles(camera, session, 10, 12);
      controller.command('construir:casa');
      // Sale en el centro de la pantalla.
      expect(controller.placing).toEqual({ kind: 'casa', x: 9, y: 11 });
      const far = camera.worldToScreen(mapToWorld(14.5, 14.5).x, mapToWorld(14.5, 14.5).y);
      controller.handle(tap(far.x, far.y, true));
      expect(controller.placing).toEqual({ kind: 'casa', x: 14, y: 14 });
      expect(controller.placingState()?.touch).toBe(true);
      // Arrastrar también lo mueve, sin hacer caja de selección.
      const near = camera.worldToScreen(mapToWorld(13, 15).x, mapToWorld(13, 15).y);
      controller.handle({
        type: 'box',
        x0: far.x,
        y0: far.y,
        x1: near.x,
        y1: near.y,
        additive: false,
        final: false,
      });
      expect(controller.box).toBeNull();
      expect(controller.placing).toEqual({ kind: 'casa', x: 12, y: 14 });
      controller.handle(tap(near.x, near.y, true));
      expect(controller.placing).toBeNull();
      session.advance(50);
      expect(session.world.buildings.at(-1)).toMatchObject({ kind: 'casa', x: 12, y: 14 });
    });

    it('encima del centro urbano no se puede: dice por qué y no pone nada', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([7]);
      controller.command('construir:casa');
      const s = focusTiles(camera, session, 3.5, 10.5);
      controller.hover(s.x, s.y);
      expect(controller.placementProblem()).toMatch(/pisa otro edificio/);
      controller.handle(tap(s.x, s.y));
      expect(controller.placing).not.toBeNull();
      session.advance(50);
      expect(session.world.buildings).toHaveLength(1);
    });

    it('sin aldeanos elegidos no se coloca nada', () => {
      const { controller } = withStructures();
      controller.selection.set([1]);
      controller.command('construir:casa');
      expect(controller.placing).toBeNull();
      controller.selection.set([7]);
      controller.command('construir:casa');
      controller.selection.clear();
      controller.update(16);
      expect(controller.placing).toBeNull();
    });

    it('clic derecho en unos cimientos propios con un aldeano: a construirlos', () => {
      const { controller, session, camera } = withStructures();
      session.queue({ type: 'build', player: 1, units: [7], kind: 'casa', x: 9, y: 11 });
      session.advance(50);
      const site = session.world.buildings.at(-1)!;
      const helper = spawnUnit(session.world, session.rules, {
        owner: 1,
        kind: 'aldeano',
        x: 6.5,
        y: 12.5,
      });
      controller.selection.set([helper.id]);
      const s = focusTiles(camera, session, 10, 12);
      controller.handle({ type: 'command', x: s.x, y: s.y });
      session.advance(50);
      expect(helper.task).toMatchObject({ type: 'build', building: site.id });
    });

    it('punto de reunión: el botón y un toque en un recurso lo ponen para recogerlo', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([6]);
      expect(controller.supports('reunion')).toBe(true);
      controller.command('reunion');
      expect(controller.targeting).toBe('rally');
      expect(controller.targetingState()).toEqual({ kind: 'rally', touch: false });
      const tree = focusTiles(camera, session, 12.5, 5.5);
      controller.handle(tap(tree.x, tree.y, true));
      expect(controller.targeting).toBeNull();
      // El toque no cambia la selección: sigue elegido el centro urbano.
      expect(controller.selection.list()).toEqual([6]);
      session.advance(50);
      expect(session.world.buildings.find((b) => b.id === 6)?.rally).toEqual({
        x: 12.5,
        y: 5.5,
        node: 5,
      });
    });

    it('con ratón, clic derecho con el centro urbano elegido pone el punto de reunión', () => {
      const { controller, session, camera } = withStructures();
      controller.selection.set([6]);
      const s = focusTiles(camera, session, 9.5, 14.5);
      controller.handle({ type: 'command', x: s.x, y: s.y });
      session.advance(50);
      const rally = session.world.buildings.find((b) => b.id === 6)!.rally!;
      expect(rally.node).toBe(0);
      expect(rally.x).toBeCloseTo(9.5, 1);
      expect(rally.y).toBeCloseTo(14.5, 1);
      expect(controller.markers).toHaveLength(1);
    });

    it('elegir el punto de reunión se cancela con clic derecho o sin el edificio elegido', () => {
      const { controller } = withStructures();
      controller.selection.set([6]);
      controller.command('reunion');
      controller.handle({ type: 'command', x: 10, y: 10 });
      expect(controller.targeting).toBeNull();
      controller.command('reunion');
      controller.cancelPlacing();
      expect(controller.targeting).toBeNull();
      controller.command('reunion');
      controller.selection.clear();
      controller.update(16);
      expect(controller.targeting).toBeNull();
      // Un soldado no tiene punto de reunión.
      controller.selection.set([1]);
      controller.command('reunion');
      expect(controller.targeting).toBeNull();
    });

    it('clic derecho en una granja propia con un aldeano: a cultivarla', () => {
      const { controller, session, camera } = withStructures();
      const farm = placeBuilding(session.world, session.rules, {
        owner: 1,
        kind: 'granja',
        x: 9,
        y: 11,
      });
      controller.selection.set([7]);
      const s = focusTiles(camera, session, 10, 12);
      controller.handle({ type: 'command', x: s.x, y: s.y });
      session.advance(50);
      expect(session.world.units.find((u) => u.id === 7)?.task).toMatchObject({
        type: 'gather',
        node: farm.id,
        resource: 'comida',
      });
      expect(controller.markers).toHaveLength(1);
    });

    it('con el dedo y sin unidades elegidas, tocar un recurso lo selecciona', () => {
      const { controller, session, camera } = withStructures();
      const tree = focusTiles(camera, session, 12.5, 5.5);
      controller.handle(tap(tree.x, tree.y, true));
      expect(controller.selection.list()).toEqual([5]);
      // Con un aldeano elegido, tocar el recurso es la orden de recoger.
      controller.selection.set([7]);
      controller.handle(tap(tree.x, tree.y, true));
      session.advance(50);
      expect(session.world.units.find((u) => u.id === 7)?.task).toMatchObject({
        type: 'gather',
        node: 5,
      });
    });
  });

  describe('animales', () => {
    /** Aldeano 5 en (8.5, 5.5), ciervo 6 en (12.5, 5.5) y cabra propia 7 en (6.5, 6.5). */
    function withAnimals() {
      const { controller, session, camera } = setup();
      const { world, rules } = session;
      spawnUnit(world, rules, { owner: 1, kind: 'aldeano', x: 8.5, y: 5.5 });
      spawnUnit(world, rules, { owner: 0, kind: 'ciervo', x: 12.5, y: 5.5 });
      spawnUnit(world, rules, { owner: 1, kind: 'cabra', x: 6.5, y: 6.5 });
      return { controller, session, camera };
    }

    it('clic derecho en un ciervo con un aldeano elegido: a cazarlo', () => {
      const { controller, session, camera } = withAnimals();
      controller.selection.set([5]);
      const s = focus(camera, session, 6);
      controller.handle({ type: 'command', x: s.x, y: s.y - 10 });
      session.advance(50);
      expect(session.world.units.find((u) => u.id === 5)?.task).toMatchObject({ animal: 6 });
    });

    it('con solo soldados elegidos, el ciervo es un sitio al que ir', () => {
      const { controller, session, camera } = withAnimals();
      controller.selection.set([1]);
      const s = focus(camera, session, 6);
      controller.handle({ type: 'command', x: s.x, y: s.y - 10 });
      session.advance(50);
      const soldier = session.world.units.find((u) => u.id === 1)!;
      expect(soldier.task).toBeNull();
      expect(soldier.target).not.toBeNull();
    });

    it('la caja y Ejército no eligen el ganado propio si hay más unidades', () => {
      const { controller, session, camera } = withAnimals();
      const s = focus(camera, session, 7);
      controller.handle({
        type: 'box',
        x0: s.x - 200,
        y0: s.y - 150,
        x1: s.x + 200,
        y1: s.y + 150,
        additive: false,
        final: true,
      });
      expect(controller.selection.has(7)).toBe(false);
      expect(controller.selection.size).toBeGreaterThan(0);
      controller.handle({
        type: 'box',
        x0: s.x - 15,
        y0: s.y - 30,
        x1: s.x + 15,
        y1: s.y + 10,
        additive: false,
        final: true,
      });
      expect(controller.selection.list()).toEqual([7]);
      controller.selectArmy();
      expect(controller.selection.list()).toEqual([1, 2, 3]);
    });
  });
});
