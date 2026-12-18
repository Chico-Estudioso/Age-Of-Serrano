import { Graphics } from 'pixi.js';
import { isRanged } from '../sim/combat';
import type { Rules } from '../sim/rules';
import { buildingFootprint, footprintCenter } from '../sim/structures';
import type { World } from '../sim/world';
import { mapToWorld } from './iso';

/** Velocidad de las flechas en el dibujo (casillas por segundo). */
const SPEED = 14;
/** Altura del arco a mitad de camino, por casilla de distancia (px de mundo). */
const ARC = 6;
/** De dónde sale y adónde llega la flecha: a media altura de quien dispara y del objetivo. */
const LIFT = 30;
/** Las de las torres salen de arriba, de las almenas. */
const TOWER_LIFT = 110;
const LENGTH = 10;
const COLOR = 0x3b2416;
/** Las piedras (de los que golpean con aplastamiento a distancia: la catapulta), más lentas y más altas. */
const STONE_SPEED = 7;
const STONE_ARC = 24;
const STONE_RADIUS = 3;
const STONE_COLOR = 0x6e655c;
const STONE_EDGE = 0x3a332d;

interface Flight {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Tiempo que lleva volando y el que tarda (ms). */
  t: number;
  duration: number;
  stone: boolean;
}

/** ¿Tira piedras? Los que atacan a distancia con aplastamiento. */
function throwsStones(rules: Rules, kind: string): boolean {
  return (rules.units[kind]?.attack?.damage.aplastamiento ?? 0) > 0;
}

/**
 * Flechas de los que atacan a distancia y de las torres, y piedras de las catapultas. La simulación hace el
 * daño al instante; esto solo dibuja la flecha volando desde quien dispara hasta
 * su objetivo cada vez que dispara (cuando su recarga vuelve a empezar).
 */
export class Projectiles extends Graphics {
  private readonly cooldowns = new Map<number, number>();
  private readonly towers = new Map<number, number>();
  private flights: Flight[] = [];

  update(
    world: World,
    rules: Rules,
    deltaMs: number,
    heightAt: (x: number, y: number) => number,
    visible: (x: number, y: number) => boolean,
  ): void {
    const seen = new Set<number>();
    for (const unit of world.units) {
      const task = unit.task;
      if (task?.type !== 'attack' || task.phase !== 'attacking' || !isRanged(rules, unit.kind)) {
        continue;
      }
      seen.add(unit.id);
      const before = this.cooldowns.get(unit.id);
      this.cooldowns.set(unit.id, task.cooldown);
      // La recarga ha vuelto a empezar: acaba de disparar.
      if (before === undefined || task.cooldown <= before) continue;
      if (!visible(unit.x, unit.y) && !visible(task.x, task.y)) continue;
      const a = mapToWorld(unit.x, unit.y, heightAt(unit.x, unit.y));
      const b = mapToWorld(task.x, task.y, heightAt(task.x, task.y));
      const tiles = Math.hypot(task.x - unit.x, task.y - unit.y);
      const stone = throwsStones(rules, unit.kind);
      this.flights.push({
        x0: a.x,
        y0: a.y - LIFT,
        x1: b.x,
        y1: b.y - (stone ? 0 : LIFT),
        t: 0,
        duration: Math.max(120, (tiles / (stone ? STONE_SPEED : SPEED)) * 1000),
        stone,
      });
    }
    for (const id of this.cooldowns.keys()) if (!seen.has(id)) this.cooldowns.delete(id);
    const shooting = new Set<number>();
    for (const b of world.buildings) {
      const shot = b.shot;
      if (!shot || shot.target === 0) continue;
      shooting.add(b.id);
      const before = this.towers.get(b.id);
      this.towers.set(b.id, shot.cooldown);
      if (before === undefined || shot.cooldown <= before) continue;
      const c = footprintCenter(buildingFootprint(rules, b));
      if (!visible(c.x, c.y) && !visible(shot.x, shot.y)) continue;
      const a = mapToWorld(c.x, c.y, heightAt(c.x, c.y));
      const t = mapToWorld(shot.x, shot.y, heightAt(shot.x, shot.y));
      const tiles = Math.hypot(shot.x - c.x, shot.y - c.y);
      this.flights.push({
        x0: a.x,
        y0: a.y - TOWER_LIFT,
        x1: t.x,
        y1: t.y - LIFT,
        t: 0,
        duration: Math.max(120, (tiles / SPEED) * 1000),
        stone: false,
      });
    }
    for (const id of this.towers.keys()) if (!shooting.has(id)) this.towers.delete(id);

    this.clear();
    this.flights = this.flights.filter((f) => (f.t += deltaMs) < f.duration);
    for (const f of this.flights) {
      const k = f.t / f.duration;
      const arc = (f.stone ? STONE_ARC : ARC) * (Math.hypot(f.x1 - f.x0, f.y1 - f.y0) / 48);
      const at = (u: number) => ({
        x: f.x0 + (f.x1 - f.x0) * u,
        y: f.y0 + (f.y1 - f.y0) * u - arc * 4 * u * (1 - u),
      });
      const head = at(k);
      if (f.stone) {
        this.circle(head.x, head.y, STONE_RADIUS)
          .fill(STONE_COLOR)
          .stroke({ width: 1, color: STONE_EDGE });
        continue;
      }
      const tail = at(Math.max(0, k - LENGTH / Math.max(1, Math.hypot(f.x1 - f.x0, f.y1 - f.y0))));
      this.moveTo(tail.x, tail.y).lineTo(head.x, head.y).stroke({ width: 2, color: COLOR });
    }
  }
}
