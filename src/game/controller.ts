import type { InputAction } from '../input/types';
import type { Camera } from '../render/camera';
import { depthOf, mapToWorld, pickMap } from '../render/iso';
import { isVisibleTo } from '../sim/fog';
import { heightAt } from '../sim/terrain';
import type { Point } from '../sim/world';
import { ControlGroups, DOUBLE_RECALL_MS } from './control-groups';
import { Selection, unitAt, type UnitPick, unitsInRect } from './selection';
import type { GameSession } from './session';

/** Marca de destino de una orden, en coordenadas de mapa; `age` en ms. */
export interface MoveMarker {
  x: number;
  y: number;
  age: number;
}

export const MARKER_LIFETIME_MS = 600;

/**
 * Traduce las acciones de entrada (docs/CONTROLS.md) a cámara, selección y
 * órdenes para la simulación. No dibuja nada: el render lee su estado.
 */
export class Controller {
  readonly selection = new Selection();
  /** Caja de selección en curso, en píxeles de pantalla. */
  box: { x0: number; y0: number; x1: number; y1: number } | null = null;
  readonly markers: MoveMarker[] = [];
  readonly groups = new ControlGroups();
  private lastRecall = { group: 0, at: -Infinity };

  constructor(
    private readonly session: GameSession,
    private readonly camera: Camera,
    readonly viewer: number,
  ) {}

  handle(action: InputAction): void {
    switch (action.type) {
      case 'pan':
        this.camera.pan(action.dx, action.dy);
        break;
      case 'zoom':
        this.camera.zoomBy(action.factor, action.x, action.y);
        break;
      case 'box':
        if (action.final) {
          this.box = null;
          this.selectBox(action.x0, action.y0, action.x1, action.y1, action.additive);
        } else {
          this.box = { x0: action.x0, y0: action.y0, x1: action.x1, y1: action.y1 };
        }
        break;
      case 'boxCancel':
        this.box = null;
        break;
      case 'tap':
        this.tap(action.x, action.y, action.additive, action.contextual);
        break;
      case 'doubleTap':
        this.selectSameKindOnScreen(action.x, action.y);
        break;
      case 'longPress': {
        const unit = this.ownUnitAt(action.x, action.y);
        if (unit) this.selection.toggle(unit.id);
        break;
      }
      case 'command':
        this.moveSelectionTo(action.x, action.y);
        break;
    }
  }

  /** Orden de parar a la selección. */
  stop(): void {
    const units = this.selection.list();
    if (units.length > 0) this.session.queue({ type: 'stop', player: this.viewer, units });
  }

  /** ¿Funciona ya esta orden de la botonera? (atacar-mover llega con el combate). */
  supports(commandId: string): boolean {
    return commandId === 'parar';
  }

  /** Ejecuta una orden de la botonera sobre la selección. */
  command(commandId: string): void {
    if (commandId === 'parar') this.stop();
  }

  /** Guarda la selección actual en el grupo `n`. */
  saveGroup(n: number): void {
    this.groups.save(n, this.selection.list());
  }

  /**
   * Selecciona el grupo `n`. Si se pide dos veces seguidas (en menos de
   * DOUBLE_RECALL_MS), además centra la cámara en él. `now` en ms.
   */
  recallGroup(n: number, now: number): void {
    const ids = this.groups.get(n, this.aliveIds());
    if (ids.length === 0) return;
    const again = this.lastRecall.group === n && now - this.lastRecall.at < DOUBLE_RECALL_MS;
    this.lastRecall = { group: n, at: again ? -Infinity : now };
    this.selection.set(ids);
    if (again) this.centerOnSelection();
  }

  /** Número de unidades vivas del grupo `n`. */
  groupSize(n: number): number {
    return this.groups.get(n, this.aliveIds()).length;
  }

  /** Selecciona todo el ejército propio. */
  selectArmy(): void {
    this.selection.set(
      this.session.world.units.filter((u) => u.owner === this.viewer).map((u) => u.id),
    );
  }

  /** Centra la cámara en el centro de la selección. */
  centerOnSelection(): void {
    const ids = new Set(this.selection.list());
    const units = this.session.world.units.filter((u) => ids.has(u.id));
    if (units.length === 0) return;
    const x = units.reduce((sum, u) => sum + u.x, 0) / units.length;
    const y = units.reduce((sum, u) => sum + u.y, 0) / units.length;
    const p = mapToWorld(x, y, heightAt(this.session.world.map, x, y));
    this.camera.centerOn(p.x, p.y);
  }

  /** Deja seleccionadas solo las unidades de ese tipo o, con `remove`, quita ese tipo. */
  filterKind(kind: string, remove = false): void {
    const byId = new Map(this.session.world.units.map((u) => [u.id, u]));
    const keep = this.selection.list().filter((id) => (byId.get(id)?.kind === kind) !== remove);
    this.selection.set(keep);
  }

  private aliveIds(): Set<number> {
    return new Set(this.session.world.units.map((u) => u.id));
  }

  update(deltaMs: number): void {
    for (const marker of this.markers) marker.age += deltaMs;
    while (this.markers.length > 0 && this.markers[0]!.age >= MARKER_LIFETIME_MS) {
      this.markers.shift();
    }
    this.selection.prune(new Set(this.session.world.units.map((u) => u.id)));
  }

  /** Cómo se ven ahora las unidades: pies en píxeles de mundo y si el jugador las ve. */
  picks(): UnitPick[] {
    const world = this.session.world;
    return world.units.map((u) => {
      const p = mapToWorld(u.x, u.y, heightAt(world.map, u.x, u.y));
      return {
        id: u.id,
        owner: u.owner,
        kind: u.kind,
        wx: p.x,
        wy: p.y,
        depth: depthOf(u.x, u.y),
        visible: u.owner === this.viewer || isVisibleTo(world, this.viewer, u.x, u.y),
      };
    });
  }

  private tap(sx: number, sy: number, additive: boolean, contextual: boolean): void {
    const unit = this.ownUnitAt(sx, sy);
    if (contextual) {
      // Táctil: tocar una unidad propia la selecciona; tocar otra cosa es una orden.
      if (unit) this.selection.set([unit.id]);
      else if (this.selection.size > 0) this.moveSelectionTo(sx, sy);
      return;
    }
    if (unit) {
      if (additive) this.selection.toggle(unit.id);
      else this.selection.set([unit.id]);
    } else if (!additive) {
      this.selection.clear();
    }
  }

  private selectBox(x0: number, y0: number, x1: number, y1: number, additive: boolean): void {
    const a = this.camera.screenToWorld(x0, y0);
    const b = this.camera.screenToWorld(x1, y1);
    const ids = unitsInRect(this.ownPicks(), a.x, a.y, b.x, b.y).map((u) => u.id);
    if (additive) this.selection.add(ids);
    else this.selection.set(ids);
  }

  private selectSameKindOnScreen(sx: number, sy: number): void {
    const unit = this.ownUnitAt(sx, sy);
    if (!unit) return;
    const a = this.camera.screenToWorld(0, 0);
    const b = this.camera.screenToWorld(this.camera.viewWidth, this.camera.viewHeight);
    const same = unitsInRect(this.ownPicks(), a.x, a.y, b.x, b.y).filter(
      (u) => u.kind === unit.kind,
    );
    this.selection.set(same.map((u) => u.id));
  }

  private moveSelectionTo(sx: number, sy: number): void {
    this.orderMoveTo(this.mapPointAt(sx, sy));
  }

  /** Manda la selección propia a un punto del mapa (casillas), con su marca de destino. */
  orderMoveTo(target: Point): void {
    const world = this.session.world;
    const ids = new Set(this.selection.list());
    const units = world.units.filter((u) => ids.has(u.id) && u.owner === this.viewer);
    if (units.length === 0) return;
    // Una sola orden para todo el grupo: la simulación lo coloca en formación.
    this.session.queue({
      type: 'move',
      player: this.viewer,
      units: units.map((u) => u.id),
      x: target.x,
      y: target.y,
    });
    this.markers.push({ x: target.x, y: target.y, age: 0 });
  }

  /** Punto del mapa bajo un punto de pantalla, teniendo en cuenta el relieve. */
  mapPointAt(sx: number, sy: number): Point {
    const map = this.session.world.map;
    const w = this.camera.screenToWorld(sx, sy);
    const p = pickMap(w.x, w.y, (x, y) => heightAt(map, x, y));
    return {
      x: Math.min(Math.max(p.x, 0), map.width - 1e-3),
      y: Math.min(Math.max(p.y, 0), map.height - 1e-3),
    };
  }

  private ownPicks(): UnitPick[] {
    return this.picks().filter((u) => u.owner === this.viewer);
  }

  private ownUnitAt(sx: number, sy: number): UnitPick | null {
    const w = this.camera.screenToWorld(sx, sy);
    return unitAt(this.ownPicks(), w.x, w.y);
  }
}
