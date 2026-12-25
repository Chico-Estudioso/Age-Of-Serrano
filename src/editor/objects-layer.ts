import { Container, Graphics, type Spritesheet } from 'pixi.js';
import { buildingSprite, CATALOG } from '../data/catalog';
import { type MapFile, type ObjectRef, playerSetup, toMapState } from '../data/map-format';
import { TEAMS } from '../data/teams';
import { type SpriteBounds, structureAt, type StructurePick, unitAt } from '../game/selection';
import { depthOf, mapToWorld, TILE_HEIGHT, TILE_WIDTH } from '../render/iso';
import { atlasMeta, LayeredSprite } from '../render/layered-sprite';
import { flatKinds, makeShadowLayer } from '../render/shadows';
import { StructuresView } from '../render/structures-view';
import { UnitsView } from '../render/units-view';
import type { Rules } from '../sim/rules';
import { buildingFootprint, footprintCenter, nodeFootprint } from '../sim/structures';
import { heightAt, type MapState } from '../sim/terrain';
import { createWorld, NEVER_HURT, type World } from '../sim/world';

/** Los ids de la vista: unidades desde 1, edificios y nodos más arriba. */
const BUILDINGS_FROM = 1_000_000;
const NODES_FROM = 2_000_000;
const OK = 0x6fdc6f;
const BAD = 0xe0574a;

/** Lo que se va a poner o adónde se lleva algo, para el fantasma. */
export interface Ghost {
  kind: string;
  /** Dueño (0, la naturaleza; null, un nodo, que no es de nadie). */
  owner: number | null;
  /** Pies de una unidad, o casilla de arriba de un edificio o nodo. */
  x: number;
  y: number;
}

/**
 * Las unidades, edificios y recursos del mapa que se edita, dibujados con las
 * mismas vistas que el juego, y el fantasma de lo que se va a poner.
 */
export class ObjectsLayer extends Container {
  private layer = new Container({ sortableChildren: true });
  /** Las sombras, debajo de todo lo del mapa. */
  private shadows = makeShadowLayer();
  private units: UnitsView | null = null;
  private structures: StructuresView | null = null;
  private world: World | null = null;
  private colorOf: Record<number, string> = {};
  /** La raza de cada jugador: sus edificios son de su estilo. */
  private raceOf: Record<number, string> = {};
  private readonly ghost = new Container();
  private readonly ghostGround = new Graphics();
  private ghostSprite: LayeredSprite | null = null;
  private ghostShown = '';

  constructor(
    private readonly sheets: Readonly<Record<string, Spritesheet>>,
    private readonly rules: Rules,
  ) {
    super();
    this.ghost.addChild(this.ghostGround);
    this.ghost.visible = false;
    this.addChild(this.shadows, this.layer, this.ghost);
  }

  /** Vuelve a dibujar todo lo del mapa (tras ponerlo, quitarlo, moverlo o cambiar las alturas). */
  show(doc: MapFile): void {
    this.layer.destroy({ children: true });
    this.shadows.destroy({ children: true });
    this.shadows = makeShadowLayer();
    this.layer = new Container({ sortableChildren: true });
    this.addChildAt(this.layer, 0);
    this.addChildAt(this.shadows, 0);
    const teamColor = Object.fromEntries(TEAMS.map((t) => [t.id, t.color]));
    this.colorOf = Object.fromEntries(
      doc.players.map((p) => [p.id, teamColor[p.team] ?? '#ffffff']),
    );
    this.raceOf = Object.fromEntries(doc.players.map((p) => [p.id, p.race]));
    const spriteOf = Object.fromEntries(Object.values(CATALOG.units).map((u) => [u.id, u.sprite]));
    const radiusOf = Object.fromEntries(Object.values(CATALOG.units).map((u) => [u.id, u.radius]));
    const flat = flatKinds(Object.values(CATALOG.buildings), Object.values(CATALOG.nodes));
    const looks = { sheets: this.sheets, colorOf: this.colorOf };
    this.units = new UnitsView({ ...looks, spriteOf, radiusOf }, this.layer, this.shadows);
    this.structures = new StructuresView(
      { ...looks, spriteOf: (kind, race) => buildingSprite(CATALOG, kind, race), flat },
      this.layer,
      this.shadows,
    );
    this.world = previewWorld(doc, this.rules);
    this.highlight(null);
  }

  /** Marca algo con el anillo de selección (lo que se va a mover o a borrar). */
  highlight(ref: ObjectRef | null): void {
    if (!this.world) return;
    const selected = new Set(ref ? [idOf(ref)] : []);
    this.units?.sync(this.world, 0, undefined, selected);
    this.structures?.sync(this.world, this.rules, undefined, selected);
  }

  /** Lo que se ve bajo el punto (wx, wy) de mundo: primero las unidades, como en el juego. */
  pick(doc: MapFile, wx: number, wy: number): ObjectRef | null {
    const map = toMapState(doc);
    const unit = unitAt(
      doc.units.map((u, index) => {
        const p = mapToWorld(u.x, u.y, heightAt(map, u.x, u.y));
        return {
          id: index,
          owner: u.owner,
          kind: u.kind,
          wx: p.x,
          wy: p.y,
          depth: depthOf(u.x, u.y),
          visible: true,
        };
      }),
      wx,
      wy,
    );
    if (unit) return { list: 'units', index: unit.id };
    const picks: StructurePick[] = [];
    const refs: ObjectRef[] = [];
    const add = (
      ref: ObjectRef,
      kind: string,
      f: { x: number; y: number; w: number; h: number },
      race?: string,
    ) => {
      const c = footprintCenter(f);
      const p = mapToWorld(c.x, c.y, heightAt(map, c.x, c.y));
      picks.push({
        id: refs.length,
        wx: p.x,
        wy: p.y,
        depth: depthOf(c.x, c.y),
        bounds: this.boundsOf(kind, race),
        halfWidth: ((f.w + f.h) * TILE_WIDTH) / 4,
        halfHeight: ((f.w + f.h) * TILE_HEIGHT) / 4,
      });
      refs.push(ref);
    };
    doc.buildings.forEach((b, index) => {
      if (this.rules.buildings?.[b.kind]) {
        const race = b.look ?? b.race ?? this.raceOf[b.owner];
        add({ list: 'buildings', index }, b.kind, buildingFootprint(this.rules, b), race);
      }
    });
    doc.nodes.forEach((n, index) => {
      if (this.rules.nodes?.[n.kind]) {
        add({ list: 'nodes', index }, n.kind, nodeFootprint(this.rules, n));
      }
    });
    const hit = structureAt(picks, wx, wy);
    return hit ? (refs[hit.id] ?? null) : null;
  }

  /** Enseña el fantasma (verde si se puede, rojo si no), o lo esconde con null. */
  showGhost(map: MapState, ghost: Ghost | null, valid: boolean): void {
    this.ghost.visible = ghost !== null;
    if (!ghost) return;
    const size = this.sizeOf(ghost.kind);
    const key = `${ghost.kind}/${ghost.owner}/${valid}`;
    if (key !== this.ghostShown) {
      this.ghostShown = key;
      this.redrawGhost(ghost, size, valid);
    }
    const c = size ? { x: ghost.x + size[0] / 2, y: ghost.y + size[1] / 2 } : ghost;
    const p = mapToWorld(c.x, c.y, heightAt(map, c.x, c.y));
    this.ghost.position.set(Math.round(p.x), Math.round(p.y));
  }

  /** Casillas de un edificio o nodo, o null si es una unidad. */
  sizeOf(kind: string): readonly [number, number] | null {
    return CATALOG.buildings[kind]?.size ?? CATALOG.nodes[kind]?.size ?? null;
  }

  private redrawGhost(ghost: Ghost, size: readonly [number, number] | null, valid: boolean): void {
    const color = valid ? OK : BAD;
    this.ghostGround.clear();
    if (size) {
      const [w, h] = size;
      const corner = (x: number, y: number) => mapToWorld(x - w / 2, y - h / 2);
      const points = [corner(0, 0), corner(w, 0), corner(w, h), corner(0, h)];
      this.ghostGround.poly(points.flatMap((p) => [p.x, p.y]));
    } else {
      this.ghostGround.ellipse(0, 0, 20, 10);
    }
    this.ghostGround.fill({ color, alpha: 0.3 }).stroke({ width: 2, color });
    const spriteId = buildingSprite(CATALOG, ghost.kind, this.raceOf[ghost.owner ?? 0]);
    this.ghostSprite?.destroy({ children: true });
    this.ghostSprite = null;
    const sheet = this.sheets[spriteId];
    if (!sheet) return;
    const sprite = new LayeredSprite(sheet, spriteId, this.colorOf[ghost.owner ?? 0] ?? '#ffffff');
    const anims = Object.keys(atlasMeta(sheet).fps);
    sprite.play(anims.includes('reposo') ? 'reposo' : (anims[0] ?? 'reposo'), size ? 'S' : 'SE');
    sprite.alpha = 0.6;
    sprite.tint = valid ? 0xffffff : 0xff9a8a;
    this.ghostSprite = sprite;
    this.ghost.addChild(sprite);
  }

  private boundsOf(kind: string, race?: string): SpriteBounds | null {
    const sheet = this.sheets[buildingSprite(CATALOG, kind, race)];
    const bounds = sheet ? (atlasMeta(sheet).bounds ?? null) : null;
    return bounds && bounds.w > 0 ? bounds : null;
  }
}

function idOf(ref: ObjectRef): number {
  const from = ref.list === 'units' ? 1 : ref.list === 'buildings' ? BUILDINGS_FROM : NODES_FROM;
  return from + ref.index;
}

/**
 * Un mundo solo para dibujar el mapa: con todo lo que tiene, aunque esté mal
 * colocado (el juego no lo dejaría empezar, pero en el editor se tiene que ver).
 */
export function previewWorld(doc: MapFile, rules: Rules): World {
  const world = createWorld(
    { seed: 0, map: toMapState(doc), players: doc.players.map((p) => playerSetup(p)), fog: false },
    rules,
  );
  doc.units.forEach((u, index) => {
    if (!rules.units[u.kind]) return;
    world.units.push({
      id: idOf({ list: 'units', index }),
      owner: u.owner,
      kind: u.kind,
      x: u.x,
      y: u.y,
      px: u.x,
      py: u.y,
      target: null,
      path: [],
      stall: 0,
      retries: 0,
      task: null,
      carry: null,
      food: 0,
      damage: 0,
      hits: 0,
      kills: 0,
      pace: 0,
      effects: [],
      cooldowns: {},
      shieldLost: 0,
      hurtAt: NEVER_HURT,
    });
  });
  doc.buildings.forEach((b, index) => {
    if (!rules.buildings?.[b.kind]) return;
    world.buildings.push({
      id: idOf({ list: 'buildings', index }),
      owner: b.owner,
      kind: b.kind,
      x: b.x,
      y: b.y,
      queue: [],
      progress: 0,
      built: true,
      work: 0,
      rally: null,
      damage: 0,
      shot: null,
    });
  });
  doc.nodes.forEach((n, index) => {
    const type = rules.nodes?.[n.kind];
    if (!type) return;
    world.nodes.push({
      id: idOf({ list: 'nodes', index }),
      kind: n.kind,
      x: n.x,
      y: n.y,
      amount: n.amount ?? type.amount,
    });
  });
  return world;
}
