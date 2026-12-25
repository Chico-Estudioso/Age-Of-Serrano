import { Container, Graphics } from 'pixi.js';
import type { Rules } from '../sim/rules';
import { buildingFootprint, type Footprint, footprintCenter } from '../sim/structures';
import { heightAt } from '../sim/terrain';
import type { World } from '../sim/world';
import { mapToWorld } from './iso';
import { atlasMeta, LayeredSprite } from './layered-sprite';
import type { StructureLooks } from './structures-view';

const OK = 0x6fdc6f;
const BAD = 0xe0574a;

/**
 * Fantasma del edificio que se está colocando: sus casillas en el suelo (verde
 * si se puede construir, rojo si no) y el edificio medio transparente encima.
 * En una fila (la muralla), también las casillas de cada tramo. Se dibuja por
 * encima de todo.
 */
export class PlacementGhost extends Container {
  private readonly line = new Graphics();
  private readonly ground = new Graphics();
  private sprite: LayeredSprite | null = null;
  private shown = '';
  private shownLine = '';

  constructor(private readonly looks: StructureLooks) {
    super();
    this.addChild(this.line, this.ground);
    this.visible = false;
  }

  /**
   * `placement` null lo esconde; `owner` da el color de equipo; `tiles`, los
   * tramos de una fila, con lo que impide cada uno (null si cabe).
   */
  update(
    world: World,
    rules: Rules,
    placement: { kind: string; x: number; y: number } | null,
    valid: boolean,
    owner: number,
    tiles: readonly { x: number; y: number; problem: string | null }[] = [],
  ): void {
    this.visible = placement !== null;
    if (!placement) return;
    const f = buildingFootprint(rules, placement);
    const key = `${placement.kind}/${f.w}/${f.h}/${valid}`;
    if (key !== this.shown) {
      this.shown = key;
      const race = world.players.find((p) => p.id === owner)?.race;
      this.redraw(placement.kind, f, valid, owner, race);
    }
    const c = footprintCenter(f);
    const p = mapToWorld(c.x, c.y, heightAt(world.map, c.x, c.y));
    this.position.set(Math.round(p.x), Math.round(p.y));
    const lineKey = `${this.position.x},${this.position.y}|${tiles.map((t) => `${t.x},${t.y},${t.problem === null}`).join(';')}`;
    if (lineKey !== this.shownLine) {
      this.shownLine = lineKey;
      this.drawLine(world, tiles);
    }
  }

  /** Una casilla en el suelo por tramo, respecto a donde está el fantasma. */
  private drawLine(
    world: World,
    tiles: readonly { x: number; y: number; problem: string | null }[],
  ): void {
    this.line.clear();
    for (const t of tiles) {
      const color = t.problem === null ? OK : BAD;
      const corner = (x: number, y: number) => {
        const p = mapToWorld(x, y, heightAt(world.map, t.x + 0.5, t.y + 0.5));
        return [p.x - this.position.x, p.y - this.position.y];
      };
      this.line
        .poly([
          ...corner(t.x, t.y),
          ...corner(t.x + 1, t.y),
          ...corner(t.x + 1, t.y + 1),
          ...corner(t.x, t.y + 1),
        ])
        .fill({ color, alpha: 0.3 })
        .stroke({ width: 1, color });
    }
  }

  private redraw(
    kind: string,
    f: Footprint,
    valid: boolean,
    owner: number,
    race: string | undefined,
  ): void {
    const color = valid ? OK : BAD;
    const corner = (x: number, y: number) => mapToWorld(x - f.w / 2, y - f.h / 2);
    const points = [corner(0, 0), corner(f.w, 0), corner(f.w, f.h), corner(0, f.h)];
    this.ground
      .clear()
      .poly(points.flatMap((p) => [p.x, p.y]))
      .fill({ color, alpha: 0.3 })
      .stroke({ width: 2, color });
    const spriteId = this.looks.spriteOf(kind, race);
    if (this.sprite?.label !== spriteId) {
      this.sprite?.destroy({ children: true });
      this.sprite = null;
      const sheet = this.looks.sheets[spriteId];
      if (sheet) {
        this.sprite = new LayeredSprite(sheet, spriteId, this.looks.colorOf[owner] ?? '#ffffff');
        this.sprite.label = spriteId;
        this.sprite.play(Object.keys(atlasMeta(sheet).fps)[0] ?? 'quieto', 'S');
        this.sprite.alpha = 0.6;
        this.addChild(this.sprite);
      }
    }
    if (this.sprite) this.sprite.tint = valid ? 0xffffff : 0xff9a8a;
  }
}
