import type { InputAction } from '../input/types';
import type { Camera } from '../render/camera';
import { depthOf, mapToWorld, pickMap, TILE_HEIGHT, TILE_WIDTH } from '../render/iso';
import { buildProblem, canBuild } from '../sim/construction';
import { HIDDEN, isVisibleTo, visibilityAt } from '../sim/fog';
import {
  buildingFootprint,
  buildingLook,
  type Footprint,
  footprintCenter,
  nodeFootprint,
} from '../sim/structures';
import { hostile } from '../sim/sides';
import { heightAt } from '../sim/terrain';
import type { Point } from '../sim/world';
import { ControlGroups, DOUBLE_RECALL_MS } from './control-groups';
import { abilityOf, abilityProblem } from '../sim/abilities';
import type { AbilityRules } from '../sim/rules';
import { isHidden } from '../sim/status';
import {
  ABILITY_PREFIX,
  BACK_COMMAND,
  BUILD_PREFIX,
  BUY_PREFIX,
  CANCEL_COMMAND,
  type CommandPage,
  HEROES_COMMAND,
  MILITARY_COMMAND,
  PLACE_COMMAND,
  type PlacingState,
  RALLY_COMMAND,
  type TargetingState,
  RESEARCH_PREFIX,
  SELL_PREFIX,
  TRAIN_PREFIX,
} from './hud-model';
import {
  Selection,
  type SpriteBounds,
  structureAt,
  type StructurePick,
  unitAt,
  type UnitPick,
  unitsInRect,
} from './selection';
import type { GameSession } from './session';

/** Marca de destino de una orden, en coordenadas de mapa; `age` en ms. */
export interface MoveMarker {
  x: number;
  y: number;
  age: number;
  /** Orden de atacar (o de atacar y mover): la marca sale roja. */
  attack?: boolean;
}

/** Botón de las unidades militares: ir a un punto atacando por el camino. */
export const ATTACK_MOVE_COMMAND = 'atacar-mover';

export const MARKER_LIFETIME_MS = 600;

/** Edificio que se está colocando: tipo y casilla de su esquina superior. */
export interface Placement {
  kind: string;
  x: number;
  y: number;
  /** Casilla donde empieza la fila, en los que se ponen tramo a tramo (la muralla). */
  start?: { x: number; y: number };
}

/** Tramos que se ponen de una vez, como mucho, al colocar una muralla. */
export const MAX_LINE = 30;

/** Hasta qué distancia (casillas) el fantasma de un centro urbano se pega a un asentamiento. */
const SETTLEMENT_SNAP = 4;

/** Las casillas de una fila de `from` a `to` (en línea recta o diagonal), hasta MAX_LINE. */
export function lineBetween(
  from: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number }[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.min(MAX_LINE - 1, Math.max(Math.abs(dx), Math.abs(dy)));
  const total = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
  const tiles: { x: number; y: number }[] = [];
  for (let k = 0; k <= steps; k++) {
    const x = from.x + Math.round((dx * k) / total);
    const y = from.y + Math.round((dy * k) / total);
    tiles.push({ x, y });
  }
  return tiles;
}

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
  private lastIdle = 0;
  /** Edificio que se está colocando (el fantasma), o null. */
  placing: Placement | null = null;
  /**
   * Se está eligiendo un sitio del mapa: el punto de reunión de los edificios
   * elegidos, adónde atacar y mover, o a quién o dónde usar una habilidad.
   */
  targeting: TargetingState['kind'] | null = null;
  /** La habilidad que se está apuntando (con `targeting` 'ability'). */
  private targetAbility = '';
  /** Página de la botonera del edificio elegido (la de los héroes), o null. */
  page: CommandPage = null;
  /** Edificio cuya página de héroes está abierta. */
  private pageOf = 0;
  /** La última acción fue con el dedo: cambia las instrucciones de colocar. */
  private touch = false;

  constructor(
    private readonly session: GameSession,
    private readonly camera: Camera,
    readonly viewer: number,
    /** Lo que se ve del sprite de cada tipo de edificio o nodo, para saber qué se toca. */
    private readonly boundsOf: (kind: string, race?: string) => SpriteBounds | null = () => null,
  ) {}

  handle(action: InputAction): void {
    if (action.type === 'tap') this.touch = action.contextual;
    else if (action.type === 'command') this.touch = false;
    if (this.targeting && this.handleTargeting(action)) return;
    if (this.placing && this.handlePlacing(action)) return;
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

  /** ¿Funciona ya esta orden de la botonera? */
  supports(commandId: string): boolean {
    return (
      commandId === 'parar' ||
      commandId === ATTACK_MOVE_COMMAND ||
      commandId === PLACE_COMMAND ||
      commandId === CANCEL_COMMAND ||
      commandId === RALLY_COMMAND ||
      commandId.startsWith(ABILITY_PREFIX) ||
      commandId === HEROES_COMMAND ||
      commandId === MILITARY_COMMAND ||
      commandId === BACK_COMMAND ||
      commandId.startsWith(TRAIN_PREFIX) ||
      commandId.startsWith(RESEARCH_PREFIX) ||
      commandId.startsWith(BUY_PREFIX) ||
      commandId.startsWith(SELL_PREFIX) ||
      commandId.startsWith(BUILD_PREFIX)
    );
  }

  /** Ejecuta una orden de la botonera sobre la selección. */
  command(commandId: string): void {
    if (commandId === 'parar') this.stop();
    else if (commandId === PLACE_COMMAND) this.confirmPlacing(false);
    else if (commandId === CANCEL_COMMAND) this.cancelPlacing();
    else if (commandId === RALLY_COMMAND) this.startRally();
    else if (commandId === ATTACK_MOVE_COMMAND) this.startAttackMove();
    else if (commandId.startsWith(ABILITY_PREFIX)) {
      this.startAbility(commandId.slice(ABILITY_PREFIX.length));
    } else if (commandId === HEROES_COMMAND) {
      // El edificio propio elegido, el mismo que enseña la botonera.
      const building = this.session.world.buildings.find(
        (b) => b.owner === this.viewer && b.built && this.selection.has(b.id),
      );
      this.page = 'heroes';
      this.pageOf = building?.id ?? 0;
    } else if (commandId === MILITARY_COMMAND) {
      // Mientras siga elegido el primer aldeano propio de los elegidos.
      const builder = this.selectedBuilders()[0] ?? 0;
      this.page = builder ? 'military' : null;
      this.pageOf = builder;
    } else if (commandId === BACK_COMMAND) this.page = null;
    else if (commandId.startsWith(TRAIN_PREFIX)) this.train(commandId.slice(TRAIN_PREFIX.length));
    else if (commandId.startsWith(RESEARCH_PREFIX)) {
      this.research(commandId.slice(RESEARCH_PREFIX.length));
    } else if (commandId.startsWith(BUY_PREFIX)) {
      this.trade(commandId.slice(BUY_PREFIX.length), false);
    } else if (commandId.startsWith(SELL_PREFIX)) {
      this.trade(commandId.slice(SELL_PREFIX.length), true);
    } else if (commandId.startsWith(BUILD_PREFIX)) {
      this.startPlacing(commandId.slice(BUILD_PREFIX.length));
    }
  }

  /** Aldeanos propios elegidos que saben construir ese edificio (o cualquiera). */
  private selectedBuilders(kind?: string): number[] {
    const { world, rules } = this.session;
    return world.units
      .filter(
        (u) => u.owner === this.viewer && this.selection.has(u.id) && canBuild(rules, u.kind, kind),
      )
      .map((u) => u.id);
  }

  /** Empieza a colocar un edificio: el fantasma sale en el centro de la pantalla. */
  startPlacing(kind: string): void {
    if (this.selectedBuilders(kind).length === 0) return;
    this.placing = { kind, x: 0, y: 0 };
    this.movePlacing(this.camera.viewWidth / 2, this.camera.viewHeight / 2);
  }

  /** Mueve el fantasma para que quede centrado en ese punto de pantalla. */
  movePlacing(sx: number, sy: number): void {
    if (!this.placing) return;
    const f = this.footprintAt(this.placing.kind, sx, sy);
    this.placing.x = f.x;
    this.placing.y = f.y;
  }

  /** El ratón se mueve sobre el mapa sin pulsar: el fantasma lo sigue. */
  hover(sx: number, sy: number): void {
    if (!this.placing) return;
    this.touch = false;
    this.movePlacing(sx, sy);
  }

  /** Casillas del edificio centrado en un punto de pantalla. */
  private footprintAt(kind: string, sx: number, sy: number): Footprint {
    const p = this.mapPointAt(sx, sy);
    const f = buildingFootprint(this.session.rules, { kind, x: 0, y: 0 });
    return (
      this.settlementNear(kind, p, f) ?? {
        ...f,
        x: Math.floor(p.x - f.w / 2 + 0.5),
        y: Math.floor(p.y - f.h / 2 + 0.5),
      }
    );
  }

  /**
   * Un centro urbano se pega al asentamiento abandonado (ya explorado) más cercano
   * al punto, si queda cerca: así cae justo encima, también con el dedo.
   */
  private settlementNear(kind: string, p: Point, f: Footprint): Footprint | null {
    const { world, rules } = this.session;
    if (!rules.buildings?.[kind]?.settlement) return null;
    let best: Footprint | null = null;
    let bestD = SETTLEMENT_SNAP;
    for (const n of world.nodes) {
      if (!rules.nodes?.[n.kind]?.settlement) continue;
      const g = nodeFootprint(rules, n);
      if (g.w !== f.w || g.h !== f.h) continue;
      if (visibilityAt(world, this.viewer, g.x, g.y) === HIDDEN) continue;
      const c = footprintCenter(g);
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    return best;
  }

  /** Por qué no se puede construir donde está el fantasma (o null). En una fila, si no cabe ningún tramo. */
  placementProblem(): string | null {
    const p = this.placing;
    if (!p) return null;
    const tiles = this.lineTiles();
    if (tiles.length > 0) {
      return tiles.some((t) => t.problem === null) ? null : (tiles[0]?.problem ?? null);
    }
    const { world, rules } = this.session;
    return buildProblem(world, rules, this.viewer, p.kind, p.x, p.y);
  }

  /**
   * Los tramos de la fila que se está poniendo (desde donde empieza hasta el
   * fantasma), con lo que impide cada uno; vacío si no es una fila o aún no empieza.
   */
  lineTiles(): { x: number; y: number; problem: string | null }[] {
    const p = this.placing;
    if (!p?.start) return [];
    const { world, rules } = this.session;
    return lineBetween(p.start, p).map((t) => ({
      ...t,
      problem: buildProblem(world, rules, this.viewer, p.kind, t.x, t.y),
    }));
  }

  /** ¿Se pone tramo a tramo (la muralla)? */
  private isLine(kind: string): boolean {
    return this.session.rules.buildings?.[kind]?.line === true;
  }

  /** Lo que el HUD necesita saber del fantasma, o null si no se está colocando nada. */
  placingState(): PlacingState | null {
    if (!this.placing) return null;
    const line = this.isLine(this.placing.kind);
    return {
      kind: this.placing.kind,
      problem: this.placementProblem(),
      touch: this.touch,
      ...(line ? { line: { started: this.placing.start !== undefined } } : {}),
    };
  }

  /**
   * Pone los cimientos donde está el fantasma y manda a construirlos a los
   * aldeanos elegidos. Con `keep` sigue colocando otro igual. Devuelve si se pudo.
   * En una fila (la muralla), la primera vez marca dónde empieza y la segunda
   * pone todos los tramos que caben hasta el fantasma.
   */
  confirmPlacing(keep: boolean): boolean {
    const p = this.placing;
    if (!p || this.placementProblem()) return false;
    const units = this.selectedBuilders(p.kind);
    if (units.length === 0) {
      this.placing = null;
      return false;
    }
    if (this.isLine(p.kind)) return this.confirmLine(p, units, keep);
    this.session.queue({ type: 'build', player: this.viewer, units, kind: p.kind, x: p.x, y: p.y });
    const c = footprintCenter(buildingFootprint(this.session.rules, p));
    this.markers.push({ x: c.x, y: c.y, age: 0 });
    if (!keep) this.placing = null;
    return true;
  }

  /**
   * Una fila: sin empezar, marca el principio; empezada, pone los tramos que
   * caben, del último al primero, para que los aldeanos acaben por donde empieza
   * y desde ahí sigan tramo a tramo.
   */
  private confirmLine(p: Placement, units: number[], keep: boolean): boolean {
    if (!p.start) {
      p.start = { x: p.x, y: p.y };
      return true;
    }
    const tiles = this.lineTiles().filter((t) => t.problem === null);
    for (const t of [...tiles].reverse()) {
      this.session.queue({
        type: 'build',
        player: this.viewer,
        units,
        kind: p.kind,
        x: t.x,
        y: t.y,
      });
    }
    const first = tiles[0];
    if (first) this.markers.push({ x: first.x + 0.5, y: first.y + 0.5, age: 0 });
    if (keep) delete p.start;
    else this.placing = null;
    return true;
  }

  /** Deja de colocar un edificio o de elegir un sitio. */
  cancelPlacing(): void {
    this.placing = null;
    this.targeting = null;
  }

  /** Edificios propios elegidos que entrenan (los que tienen punto de reunión). */
  private selectedTrainers(): number[] {
    const { world, rules } = this.session;
    return world.buildings
      .filter(
        (b) =>
          b.owner === this.viewer &&
          b.built &&
          this.selection.has(b.id) &&
          (rules.buildings?.[b.kind]?.trains?.length ?? 0) > 0,
      )
      .map((b) => b.id);
  }

  /** Empieza a elegir el punto de reunión: el siguiente toque o clic lo pone. */
  startRally(): void {
    if (this.selectedTrainers().length > 0) this.targeting = 'rally';
  }

  /** Unidades propias elegidas que saben atacar. */
  private selectedAttackers(): number[] {
    const { world, rules } = this.session;
    return world.units
      .filter(
        (u) => u.owner === this.viewer && this.selection.has(u.id) && rules.units[u.kind]?.attack,
      )
      .map((u) => u.id);
  }

  /** Empieza a elegir adónde atacar y mover: el siguiente toque o clic lo pone. */
  startAttackMove(): void {
    if (this.selectedAttackers().length > 0) this.targeting = 'attackMove';
  }

  /**
   * Atacar y mover a un punto de pantalla: las que saben atacar van atacando por
   * el camino; las demás, solo van.
   */
  attackMoveAt(sx: number, sy: number): void {
    const units = this.ownSelected();
    if (units.length === 0) return;
    const point = this.mapPointAt(sx, sy);
    this.session.queue({
      type: 'attackMove',
      player: this.viewer,
      units,
      x: point.x,
      y: point.y,
    });
    this.markers.push({ x: point.x, y: point.y, age: 0, attack: true });
  }

  /** Manda la selección propia a atacar a una unidad o un edificio enemigo. */
  orderAttack(targetId: number): void {
    const { world, rules } = this.session;
    const units = this.ownSelected();
    const unit = world.units.find((u) => u.id === targetId);
    const building = unit ? undefined : world.buildings.find((b) => b.id === targetId);
    if ((!unit && !building) || units.length === 0) return;
    this.session.queue({ type: 'attack', player: this.viewer, units, target: targetId });
    const at = unit ?? footprintCenter(buildingFootprint(rules, building!));
    this.markers.push({ x: at.x, y: at.y, age: 0, attack: true });
  }

  /** Ids de las unidades propias elegidas. */
  private ownSelected(): number[] {
    return this.session.world.units
      .filter((u) => u.owner === this.viewer && this.selection.has(u.id))
      .map((u) => u.id);
  }

  /** Lo que el HUD necesita saber mientras se elige un sitio, o null. */
  targetingState(): TargetingState | null {
    if (!this.targeting) return null;
    return this.targeting === 'ability'
      ? { kind: 'ability', touch: this.touch, ability: this.targetAbility }
      : { kind: this.targeting, touch: this.touch };
  }

  /**
   * Una habilidad de la selección: las que no piden objetivo se usan ya; las
   * demás esperan al siguiente toque o clic (en una unidad o en el mapa).
   */
  startAbility(id: string): void {
    const ability = this.abilityRules(id);
    if (!ability) return;
    if (['self', 'around', 'enemyBuilding'].includes(ability.target)) {
      this.useAbility(id, {});
      return;
    }
    this.targeting = 'ability';
    this.targetAbility = id;
  }

  /** Usa la habilidad sobre lo tocado: una unidad propia, una enemiga o el sitio del mapa. */
  abilityAt(sx: number, sy: number): void {
    const ability = this.abilityRules(this.targetAbility);
    if (!ability) return;
    if (ability.target === 'point') {
      const point = this.mapPointAt(sx, sy);
      this.useAbility(this.targetAbility, point);
      return;
    }
    const pick = ability.target === 'ally' ? this.ownUnitAt(sx, sy) : this.otherUnitAt(sx, sy);
    if (pick) this.useAbility(this.targetAbility, { target: pick.id });
  }

  /**
   * La manda con la primera elegida que pueda usarla así (lista y a su alcance);
   * si ninguna puede, no pasa nada.
   */
  private useAbility(id: string, aim: { target?: number; x?: number; y?: number }): void {
    const { world, rules } = this.session;
    for (const unitId of this.ownSelected()) {
      const command = {
        type: 'ability' as const,
        player: this.viewer,
        unit: unitId,
        ability: id,
        ...aim,
      };
      if (abilityProblem(world, rules, command)) continue;
      this.session.queue(command);
      const at = aim.target ? world.units.find((u) => u.id === aim.target) : aim;
      if (at?.x !== undefined && at.y !== undefined) {
        this.markers.push({ x: at.x, y: at.y, age: 0 });
      }
      return;
    }
  }

  /** Las reglas de la habilidad `id` de alguna unidad elegida. */
  private abilityRules(id: string): AbilityRules | undefined {
    const { world, rules } = this.session;
    for (const unitId of this.ownSelected()) {
      const unit = world.units.find((u) => u.id === unitId);
      const ability = unit && abilityOf(world, rules, unit, id);
      if (ability) return ability;
    }
    return undefined;
  }

  /**
   * Pone el punto de reunión de los edificios elegidos en un punto de pantalla:
   * sobre un recurso que se ve, en su centro y para recogerlo.
   */
  rallyAt(sx: number, sy: number): void {
    const buildings = this.selectedTrainers();
    if (buildings.length === 0) return;
    const { world, rules } = this.session;
    const structure = this.structureAt(sx, sy);
    const node = structure ? world.nodes.find((n) => n.id === structure.id) : undefined;
    const point = node ? footprintCenter(nodeFootprint(rules, node)) : this.mapPointAt(sx, sy);
    for (const building of buildings) {
      this.session.queue({
        type: 'rally',
        player: this.viewer,
        building,
        x: point.x,
        y: point.y,
        node: node?.id ?? 0,
      });
    }
    this.markers.push({ x: point.x, y: point.y, age: 0 });
  }

  /** Entrada mientras se elige un sitio: tocar o clic lo pone; clic derecho cancela. */
  private handleTargeting(action: InputAction): boolean {
    switch (action.type) {
      case 'tap':
        if (this.targeting === 'attackMove') this.attackMoveAt(action.x, action.y);
        else if (this.targeting === 'ability') this.abilityAt(action.x, action.y);
        else this.rallyAt(action.x, action.y);
        this.targeting = null;
        return true;
      case 'command':
        this.targeting = null;
        return true;
      case 'box':
      case 'boxCancel':
      case 'doubleTap':
      case 'longPress':
        return true;
      default:
        return false;
    }
  }

  /**
   * Entrada mientras se coloca un edificio. Ratón: el fantasma sigue al ratón,
   * clic construye y clic derecho cancela. Dedo: tocar o arrastrar mueve el
   * fantasma y tocarlo otra vez construye. Devuelve si la acción era suya.
   */
  private handlePlacing(action: InputAction): boolean {
    const p = this.placing!;
    switch (action.type) {
      case 'tap': {
        if (!action.contextual) {
          this.movePlacing(action.x, action.y);
          this.confirmPlacing(action.additive);
          return true;
        }
        const point = this.mapPointAt(action.x, action.y);
        const f = buildingFootprint(this.session.rules, p);
        const inside =
          point.x >= f.x && point.x < f.x + f.w && point.y >= f.y && point.y < f.y + f.h;
        if (inside) this.confirmPlacing(false);
        else this.movePlacing(action.x, action.y);
        return true;
      }
      case 'box':
        this.movePlacing(action.x1, action.y1);
        return true;
      case 'command':
        this.cancelPlacing();
        return true;
      case 'boxCancel':
      case 'doubleTap':
      case 'longPress':
        return true;
      default:
        return false;
    }
  }

  /** Entrena una unidad en el edificio elegido que la entrena y tiene menos cola. */
  train(kind: string): void {
    const { world, rules } = this.session;
    const candidates = world.buildings.filter(
      (b) =>
        b.owner === this.viewer &&
        this.selection.has(b.id) &&
        rules.buildings?.[b.kind]?.trains?.includes(kind),
    );
    if (candidates.length === 0) return;
    const building = candidates.reduce((a, b) => (b.queue.length < a.queue.length ? b : a));
    this.session.queue({ type: 'train', player: this.viewer, building: building.id, unit: kind });
  }

  /** Investiga una tecnología en el edificio elegido que la investiga y tiene menos cola. */
  research(tech: string): void {
    const { world, rules } = this.session;
    const kind = rules.techs?.[tech]?.building;
    const candidates = world.buildings.filter(
      (b) => b.owner === this.viewer && this.selection.has(b.id) && b.built && b.kind === kind,
    );
    if (candidates.length === 0) return;
    const building = candidates.reduce((a, b) => (b.queue.length < a.queue.length ? b : a));
    this.session.queue({ type: 'research', player: this.viewer, building: building.id, tech });
  }

  /** Compra (o vende) un lote de un recurso en el mercado propio elegido. */
  trade(resource: string, sell: boolean): void {
    const { world, rules } = this.session;
    const market = world.buildings.find(
      (b) =>
        b.owner === this.viewer &&
        this.selection.has(b.id) &&
        b.built &&
        rules.buildings?.[b.kind]?.market,
    );
    if (!market) return;
    this.session.queue({
      type: 'trade',
      player: this.viewer,
      building: market.id,
      resource,
      sell,
    });
  }

  /** Quita una unidad o una tecnología de la cola del edificio elegido (el primero, si hay varios). */
  cancelTrain(index: number): void {
    const building = this.session.world.buildings.find(
      (b) => b.owner === this.viewer && this.selection.has(b.id),
    );
    if (!building) return;
    this.session.queue({ type: 'cancelTrain', player: this.viewer, building: building.id, index });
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

  /** Selecciona todo el ejército propio (sin los aldeanos ni los que recogen). */
  selectArmy(): void {
    const { world, rules } = this.session;
    this.selection.set(
      world.units
        .filter((u) => {
          const type = rules.units[u.kind];
          return u.owner === this.viewer && !type?.gatherer && !type?.animal;
        })
        .map((u) => u.id),
    );
  }

  /** Aldeanos propios sin trabajo: saben recoger, no recogen y no van a ningún sitio. */
  idleGatherers(): number[] {
    const { world, rules } = this.session;
    return world.units
      .filter(
        (u) => u.owner === this.viewer && rules.units[u.kind]?.gatherer && !u.task && !u.target,
      )
      .map((u) => u.id);
  }

  /** Selecciona el siguiente aldeano sin trabajo (por orden, dando la vuelta) y centra la cámara. */
  selectIdle(): void {
    const idle = this.idleGatherers();
    if (idle.length === 0) return;
    const next = idle.find((id) => id > this.lastIdle) ?? idle[0]!;
    this.lastIdle = next;
    this.selection.set([next]);
    this.centerOnSelection();
  }

  /** Centra la cámara en el centro de la selección (unidades, edificios o nodos). */
  centerOnSelection(): void {
    const ids = new Set(this.selection.list());
    const points: Point[] = this.session.world.units.filter((u) => ids.has(u.id));
    for (const s of this.structures()) if (ids.has(s.id)) points.push(footprintCenter(s.f));
    if (points.length === 0) return;
    const x = points.reduce((sum, p) => sum + p.x, 0) / points.length;
    const y = points.reduce((sum, p) => sum + p.y, 0) / points.length;
    const p = mapToWorld(x, y, heightAt(this.session.world.map, x, y));
    this.camera.centerOn(p.x, p.y);
  }

  /** Deja seleccionado solo lo de ese tipo o, con `remove`, quita ese tipo. */
  filterKind(kind: string, remove = false): void {
    const kinds = new Map<number, string>();
    for (const u of this.session.world.units) kinds.set(u.id, u.kind);
    for (const s of this.structures()) kinds.set(s.id, s.kind);
    const keep = this.selection.list().filter((id) => (kinds.get(id) === kind) !== remove);
    this.selection.set(keep);
  }

  /** Ids de todo lo que existe: unidades, edificios y nodos. */
  private aliveIds(): Set<number> {
    const world = this.session.world;
    return new Set([
      ...world.units.map((u) => u.id),
      ...world.buildings.map((b) => b.id),
      ...world.nodes.map((n) => n.id),
    ]);
  }

  /** Edificios y nodos con sus casillas; `owner` 0 es la naturaleza. */
  private structures(): {
    id: number;
    kind: string;
    owner: number;
    f: Footprint;
    look?: string;
  }[] {
    const { world, rules } = this.session;
    return [
      ...world.buildings.map((b) => ({
        ...b,
        f: buildingFootprint(rules, b),
        look: buildingLook(world, b),
      })),
      ...world.nodes.map((n) => ({ id: n.id, kind: n.kind, owner: 0, f: nodeFootprint(rules, n) })),
    ];
  }

  update(deltaMs: number): void {
    for (const marker of this.markers) marker.age += deltaMs;
    while (this.markers.length > 0 && this.markers[0]!.age >= MARKER_LIFETIME_MS) {
      this.markers.shift();
    }
    this.selection.prune(this.aliveIds());
    // Sin aldeanos elegidos que sepan construirlo, no hay nada que colocar.
    if (this.placing && this.selectedBuilders(this.placing.kind).length === 0) this.placing = null;
    if (this.targeting === 'rally' && this.selectedTrainers().length === 0) this.targeting = null;
    if (this.targeting === 'attackMove' && this.selectedAttackers().length === 0) {
      this.targeting = null;
    }
    if (this.targeting === 'ability' && !this.abilityRules(this.targetAbility)) {
      this.targeting = null;
    }
    // Al elegir otra cosa, la botonera vuelve a su página normal.
    if (this.page && !this.selection.has(this.pageOf)) this.page = null;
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
        // Una enemiga escondida (en un edificio) no se ve ni se puede tocar.
        visible:
          u.owner === this.viewer || (isVisibleTo(world, this.viewer, u.x, u.y) && !isHidden(u)),
      };
    });
  }

  /**
   * Edificios propios, y nodos y edificios del rival que el jugador ha
   * explorado, tal como se ven, para tocarlos.
   */
  structurePicks(): StructurePick[] {
    const world = this.session.world;
    const picks: StructurePick[] = [];
    for (const s of this.structures()) {
      if (s.owner !== this.viewer && !this.explored(s.f)) continue;
      const c = footprintCenter(s.f);
      const p = mapToWorld(c.x, c.y, heightAt(world.map, c.x, c.y));
      picks.push({
        id: s.id,
        wx: p.x,
        wy: p.y,
        depth: depthOf(c.x, c.y),
        bounds: this.boundsOf(s.kind, s.look),
        halfWidth: ((s.f.w + s.f.h) * TILE_WIDTH) / 4,
        halfHeight: ((s.f.w + s.f.h) * TILE_HEIGHT) / 4,
      });
    }
    return picks;
  }

  private explored(f: Footprint): boolean {
    for (let j = f.y; j < f.y + f.h; j++) {
      for (let i = f.x; i < f.x + f.w; i++) {
        if (visibilityAt(this.session.world, this.viewer, i, j) !== HIDDEN) return true;
      }
    }
    return false;
  }

  private structureAt(sx: number, sy: number): StructurePick | null {
    const w = this.camera.screenToWorld(sx, sy);
    return structureAt(this.structurePicks(), w.x, w.y);
  }

  /** ¿Hay unidades propias en la selección (a quienes mandar)? */
  private commandsUnits(): boolean {
    return this.session.world.units.some(
      (u) => u.owner === this.viewer && this.selection.has(u.id),
    );
  }

  private tap(sx: number, sy: number, additive: boolean, contextual: boolean): void {
    const unit = this.ownUnitAt(sx, sy);
    if (contextual) {
      // Táctil: tocar una unidad propia la selecciona; con unidades elegidas, tocar otra
      // cosa es una orden; si no, se elige lo tocado (un enemigo, para verlo).
      if (unit) this.selection.set([unit.id]);
      else if (this.commandsUnits()) this.moveSelectionTo(sx, sy);
      else {
        const other = this.otherUnitAt(sx, sy) ?? this.structureAt(sx, sy);
        if (other) this.selection.set([other.id]);
        else this.selection.clear();
      }
      return;
    }
    const target = unit ?? this.structureAt(sx, sy);
    if (target) {
      if (additive) this.selection.toggle(target.id);
      else this.selection.set([target.id]);
      return;
    }
    // Una unidad ajena (enemigo o animal) se elige sola, para ver lo que es.
    const other = additive ? null : this.otherUnitAt(sx, sy);
    if (other) this.selection.set([other.id]);
    else if (!additive) this.selection.clear();
  }

  private selectBox(x0: number, y0: number, x1: number, y1: number, additive: boolean): void {
    const a = this.camera.screenToWorld(x0, y0);
    const b = this.camera.screenToWorld(x1, y1);
    const inside = unitsInRect(this.ownPicks(), a.x, a.y, b.x, b.y);
    // El ganado propio solo se elige con la caja si no hay nada más dentro.
    const rules = this.session.rules;
    const people = inside.filter((u) => !rules.units[u.kind]?.animal);
    const ids = (people.length > 0 ? people : inside).map((u) => u.id);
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

  /** Orden inteligente en un punto de pantalla: recoger si hay un recurso, si no, mover. */
  private moveSelectionTo(sx: number, sy: number): void {
    // Solo edificios propios elegidos: el clic derecho pone su punto de reunión.
    if (!this.commandsUnits() && this.selectedTrainers().length > 0) {
      this.rallyAt(sx, sy);
      return;
    }
    const animal = this.huntsAnimals() ? this.animalAt(sx, sy) : null;
    if (animal) {
      this.orderHunt(animal.id);
      return;
    }
    const enemy = this.selectedAttackers().length > 0 ? this.enemyAt(sx, sy) : null;
    if (enemy !== null) {
      this.orderAttack(enemy);
      return;
    }
    const structure = this.structureAt(sx, sy);
    const world = this.session.world;
    const node = structure && world.nodes.find((n) => n.id === structure.id);
    const site =
      structure &&
      world.buildings.find((b) => b.id === structure.id && b.owner === this.viewer && !b.built);
    const farm =
      structure &&
      world.buildings.find(
        (b) =>
          b.id === structure.id &&
          b.owner === this.viewer &&
          b.built &&
          this.session.rules.buildings?.[b.kind]?.farm,
      );
    if (node) this.orderGather(node.id);
    else if (site && this.selectedBuilders().length > 0) this.orderConstruct(site.id);
    else if (farm && this.huntsAnimals()) this.orderGather(farm.id);
    else this.orderMoveTo(this.mapPointAt(sx, sy));
  }

  /** Manda la selección propia a construir unos cimientos propios (los que no saben, van hasta ellos). */
  orderConstruct(buildingId: number): void {
    const { world, rules } = this.session;
    const building = world.buildings.find((b) => b.id === buildingId);
    const ids = new Set(this.selection.list());
    const units = world.units.filter((u) => ids.has(u.id) && u.owner === this.viewer);
    if (!building || units.length === 0) return;
    this.session.queue({
      type: 'construct',
      player: this.viewer,
      units: units.map((u) => u.id),
      building: building.id,
    });
    const center = footprintCenter(buildingFootprint(rules, building));
    this.markers.push({ x: center.x, y: center.y, age: 0 });
  }

  /** ¿Hay en la selección alguna unidad propia que sepa recoger (y, por tanto, cazar)? */
  private huntsAnimals(): boolean {
    const { world, rules } = this.session;
    return world.units.some(
      (u) => u.owner === this.viewer && this.selection.has(u.id) && rules.units[u.kind]?.gatherer,
    );
  }

  /**
   * Enemigo bajo un punto de pantalla al que se puede atacar: una unidad que se
   * ve o un edificio descubierto, de otro bando. null si no hay ninguno.
   */
  private enemyAt(sx: number, sy: number): number | null {
    const { world, rules } = this.session;
    const w = this.camera.screenToWorld(sx, sy);
    const enemies = this.picks().filter(
      (u) => u.visible && hostile(world, this.viewer, u.owner) && rules.units[u.kind]?.hp,
    );
    const unit = unitAt(enemies, w.x, w.y);
    if (unit) return unit.id;
    const structure = this.structureAt(sx, sy);
    const building = structure && world.buildings.find((b) => b.id === structure.id);
    if (
      building &&
      hostile(world, this.viewer, building.owner) &&
      rules.buildings?.[building.kind]?.hp
    ) {
      return building.id;
    }
    return null;
  }

  /** Unidad ajena (enemigo o animal) que el jugador ve bajo un punto de pantalla. */
  private otherUnitAt(sx: number, sy: number): UnitPick | null {
    const others = this.picks().filter((u) => u.visible && u.owner !== this.viewer);
    const w = this.camera.screenToWorld(sx, sy);
    return unitAt(others, w.x, w.y);
  }

  /** Animal que el jugador ve bajo un punto de pantalla (salvaje, ganado propio o ajeno). */
  private animalAt(sx: number, sy: number): UnitPick | null {
    const rules = this.session.rules;
    const animals = this.picks().filter(
      (u) => u.visible && rules.units[u.kind]?.animal && !this.selection.has(u.id),
    );
    const w = this.camera.screenToWorld(sx, sy);
    return unitAt(animals, w.x, w.y);
  }

  /** Manda la selección propia a cazar un animal (los que no saben, van hasta él). */
  orderHunt(animalId: number): void {
    const world = this.session.world;
    const animal = world.units.find((u) => u.id === animalId);
    const ids = new Set(this.selection.list());
    const units = world.units.filter((u) => ids.has(u.id) && u.owner === this.viewer);
    if (!animal || units.length === 0) return;
    this.session.queue({
      type: 'hunt',
      player: this.viewer,
      units: units.map((u) => u.id),
      animal: animal.id,
    });
    this.markers.push({ x: animal.x, y: animal.y, age: 0 });
  }

  /**
   * Manda la selección propia a recoger de un nodo: los que saben, recogen; los
   * demás van hasta él. Marca el centro del nodo.
   */
  orderGather(nodeId: number): void {
    const { world, rules } = this.session;
    const node = world.nodes.find((n) => n.id === nodeId);
    // Una granja propia también se "recoge": la cultiva un aldeano.
    const farm = node ? undefined : world.buildings.find((b) => b.id === nodeId);
    const ids = new Set(this.selection.list());
    const units = world.units.filter((u) => ids.has(u.id) && u.owner === this.viewer);
    if ((!node && !farm) || units.length === 0) return;
    this.session.queue({
      type: 'gather',
      player: this.viewer,
      units: units.map((u) => u.id),
      node: nodeId,
    });
    const center = footprintCenter(
      node ? nodeFootprint(rules, node) : buildingFootprint(rules, farm!),
    );
    this.markers.push({ x: center.x, y: center.y, age: 0 });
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
