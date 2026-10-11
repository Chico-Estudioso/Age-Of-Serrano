import { describe, expect, it } from 'vitest';
import { CATALOG, rulesFrom } from '../data/catalog';
import { Camera, mapBounds } from '../render/camera';
import { mapToWorld } from '../render/iso';
import { flatMap, heightAt } from '../sim/terrain';
import { createWorld } from '../sim/world';
import { Controller, MARKER_LIFETIME_MS } from './controller';
import { GameSession } from './session';

const W = 800;
const H = 600;

/** Mapa llano con unidades bien separadas: 1, 2 y 3 son mías; 4 es del rival. */
function setup(): { controller: Controller; session: GameSession; camera: Camera } {
  const rules = rulesFrom(CATALOG);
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

  it('no deja seleccionar unidades enemigas', () => {
    const { controller, session, camera } = setup();
    const enemy = session.world.units.find((u) => u.owner === 2)!;
    const s = focus(camera, session, enemy.id);
    controller.handle(tap(s.x, s.y));
    expect(controller.selection.size).toBe(0);
  });

  it('las marcas de destino caducan', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y));
    controller.handle({ type: 'command', x: s.x + 50, y: s.y });
    controller.update(MARKER_LIFETIME_MS + 1);
    expect(controller.markers).toHaveLength(0);
  });

  it('la botonera: parar funciona y atacar-mover aún no', () => {
    const { controller, session, camera } = setup();
    const s = focus(camera, session, 1);
    controller.handle(tap(s.x, s.y));
    controller.handle({ type: 'command', x: s.x + 100, y: s.y });
    session.advance(50);
    expect(controller.supports('parar')).toBe(true);
    expect(controller.supports('atacar-mover')).toBe(false);
    controller.command('parar');
    session.advance(50);
    expect(session.world.units[0]!.target).toBeNull();
  });

  it('filtrar por tipo deja o quita las unidades de ese tipo', () => {
    const { controller } = setup();
    controller.selection.set([1, 2, 3]);
    controller.filterKind('soldado');
    expect(controller.selection.list()).toEqual([1, 2, 3]);
    controller.filterKind('soldado', true);
    expect(controller.selection.size).toBe(0);
  });
});
