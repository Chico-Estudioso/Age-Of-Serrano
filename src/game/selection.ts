/** Una unidad tal como se ve: posición de sus pies en píxeles de mundo. */
export interface UnitPick {
  id: number;
  owner: number;
  kind: string;
  wx: number;
  wy: number;
  depth: number;
  visible: boolean;
}

/** Zona que se puede tocar de una unidad, en píxeles de mundo alrededor de sus pies. */
export const UNIT_HIT = { halfWidth: 12, height: 38, below: 6 };

/** La unidad visible bajo el punto (wx, wy); si se solapan varias, la de delante. */
export function unitAt(units: readonly UnitPick[], wx: number, wy: number): UnitPick | null {
  let best: UnitPick | null = null;
  for (const u of units) {
    if (!u.visible) continue;
    if (Math.abs(wx - u.wx) > UNIT_HIT.halfWidth) continue;
    if (wy > u.wy + UNIT_HIT.below || wy < u.wy - UNIT_HIT.height) continue;
    if (!best || u.depth > best.depth) best = u;
  }
  return best;
}

/** Rectángulo de lo que se ve de un sprite respecto a su punto de apoyo (`meta.bounds` del atlas). */
export interface SpriteBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Un edificio o nodo tal como se ve: centro de sus casillas en píxeles de mundo. */
export interface StructurePick {
  id: number;
  wx: number;
  wy: number;
  depth: number;
  /** Lo que se ve de su sprite; sin él, se toca el rombo de sus casillas. */
  bounds: SpriteBounds | null;
  /** Medio ancho y medio alto del rombo de sus casillas, en píxeles de mundo. */
  halfWidth: number;
  halfHeight: number;
}

/** El edificio o nodo bajo el punto (wx, wy); si se solapan, el de delante. */
export function structureAt(
  structures: readonly StructurePick[],
  wx: number,
  wy: number,
): StructurePick | null {
  let best: StructurePick | null = null;
  for (const s of structures) {
    const b = s.bounds;
    const dx = wx - s.wx;
    const dy = wy - s.wy;
    const hit = b
      ? dx >= b.x && dx <= b.x + b.w && dy >= b.y && dy <= b.y + b.h
      : Math.abs(dx) / s.halfWidth + Math.abs(dy) / s.halfHeight <= 1;
    if (hit && (!best || s.depth > best.depth)) best = s;
  }
  return best;
}

/** Unidades visibles cuyos pies caen dentro del rectángulo (en cualquier orden de esquinas). */
export function unitsInRect(
  units: readonly UnitPick[],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): UnitPick[] {
  const [left, right] = x0 < x1 ? [x0, x1] : [x1, x0];
  const [top, bottom] = y0 < y1 ? [y0, y1] : [y1, y0];
  return units.filter(
    (u) =>
      u.visible &&
      u.wx >= left - UNIT_HIT.halfWidth / 2 &&
      u.wx <= right + UNIT_HIT.halfWidth / 2 &&
      u.wy >= top &&
      u.wy <= bottom + UNIT_HIT.height / 2,
  );
}

/** Unidades seleccionadas por el jugador (estado de la interfaz, no de la simulación). */
export class Selection {
  private readonly ids = new Set<number>();

  get size(): number {
    return this.ids.size;
  }

  has(id: number): boolean {
    return this.ids.has(id);
  }

  list(): number[] {
    return [...this.ids].sort((a, b) => a - b);
  }

  set(ids: Iterable<number>): void {
    this.ids.clear();
    for (const id of ids) this.ids.add(id);
  }

  add(ids: Iterable<number>): void {
    for (const id of ids) this.ids.add(id);
  }

  toggle(id: number): void {
    if (!this.ids.delete(id)) this.ids.add(id);
  }

  clear(): void {
    this.ids.clear();
  }

  /** Quita las unidades que ya no existen. */
  prune(alive: ReadonlySet<number>): void {
    for (const id of this.ids) if (!alive.has(id)) this.ids.delete(id);
  }
}
