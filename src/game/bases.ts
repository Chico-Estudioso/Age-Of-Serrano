import { SIM_TICKS_PER_SECOND } from '../sim/constants';
import type { Rules } from '../sim/rules';
import { buildingFootprint, footprintCenter } from '../sim/structures';
import type { Point, World } from '../sim/world';

/** Una base propia: un edificio de los que fundan aldea (el centro urbano), ya construido. */
export interface BaseView {
  id: number;
  kind: string;
  /** Su número, del 1 en adelante: no cambia mientras siga en pie. */
  n: number;
  /** Su centro, en casillas. */
  at: Point;
  attacked: boolean;
}

/** Hasta dónde llega una base, en casillas desde su centro. */
export const BASE_RADIUS = 14;
/** Lo que dura el aviso desde el último golpe. */
export const ALERT_SECONDS = 6;
/** Cada cuánto se mira (ticks): un cuarto de segundo. */
const EVERY = SIM_TICKS_PER_SECOND / 4;

/**
 * Las bases del jugador y cuál están atacando, comparando los daños de lo suyo con
 * los de la última vez que miró: sin guardar nada nuevo en la partida (como `SoundWatcher`).
 */
export class BaseWatcher {
  private views: BaseView[] = [];
  private readonly numbers = new Map<number, number>();
  private readonly alertUntil = new Map<number, number>();
  private damage = new Map<number, number>();
  private seenAt = -Infinity;
  private last = 0;

  constructor(private readonly viewer: number) {}

  /** Las bases, por su número. Se puede llamar en cada fotograma. */
  update(world: World, rules: Rules): readonly BaseView[] {
    if (world.tick - this.seenAt < EVERY) return this.views;
    this.seenAt = world.tick;
    const towns = world.buildings.filter(
      (b) => b.owner === this.viewer && b.built && rules.buildings?.[b.kind]?.settlement,
    );
    const alive = new Set(towns.map((b) => b.id));
    for (const id of this.numbers.keys()) if (!alive.has(id)) this.numbers.delete(id);
    const taken = new Set(this.numbers.values());
    this.views = towns.map((b) => {
      let n = this.numbers.get(b.id);
      if (!n) {
        for (n = 1; taken.has(n); n++);
        taken.add(n);
        this.numbers.set(b.id, n);
      }
      const at = footprintCenter(buildingFootprint(rules, b));
      return { id: b.id, kind: b.kind, n, at, attacked: false };
    });
    this.views.sort((a, b) => a.n - b.n);

    const damage = new Map<number, number>();
    const look = (id: number, amount: number, where: () => Point): void => {
      damage.set(id, amount);
      // Lo que no estaba la última vez (acaba de salir, o de cambiar de dueño) no cuenta.
      if (amount <= (this.damage.get(id) ?? Infinity)) return;
      const base = this.nearest(where());
      if (base) this.alertUntil.set(base.id, world.tick + ALERT_SECONDS * SIM_TICKS_PER_SECOND);
    };
    for (const u of world.units) if (u.owner === this.viewer) look(u.id, u.damage, () => u);
    for (const b of world.buildings) {
      if (b.owner !== this.viewer) continue;
      look(b.id, b.damage, () => footprintCenter(buildingFootprint(rules, b)));
    }
    this.damage = damage;
    for (const view of this.views) {
      view.attacked = (this.alertUntil.get(view.id) ?? -Infinity) > world.tick;
    }
    return this.views;
  }

  /** La base a la que saltar: una que ataquen o, si no, la siguiente a la última. */
  next(): BaseView | null {
    const after = [
      ...this.views.filter((b) => b.n > this.last),
      ...this.views.filter((b) => b.n <= this.last),
    ];
    const base = after.find((b) => b.attacked) ?? after[0] ?? null;
    if (base) this.last = base.n;
    return base;
  }

  /** Se ha ido a esa base (con su botón): la siguiente es la de detrás. */
  visit(n: number): BaseView | null {
    const base = this.views.find((b) => b.n === n) ?? null;
    if (base) this.last = n;
    return base;
  }

  private nearest(p: Point): BaseView | null {
    let best: BaseView | null = null;
    let distance = BASE_RADIUS;
    for (const base of this.views) {
      const d = Math.hypot(base.at.x - p.x, base.at.y - p.y);
      if (d > distance) continue;
      best = base;
      distance = d;
    }
    return best;
  }
}
