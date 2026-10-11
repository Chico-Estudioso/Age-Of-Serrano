import type { Point } from '../sim/world';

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

/**
 * Huecos de una formación en rejilla centrada en `center` (casillas), para que
 * un grupo no se amontone en un único punto.
 */
export function formationSlots(count: number, center: Point, spacing = 0.75): Point[] {
  if (count <= 0) return [];
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const slots: Point[] = [];
  for (let k = 0; k < count; k++) {
    const r = Math.floor(k / cols);
    const c = k % cols;
    // La última fila, si está incompleta, también se centra.
    const inRow = r === rows - 1 ? count - r * cols : cols;
    slots.push({
      x: center.x + (c - (inRow - 1) / 2) * spacing,
      y: center.y + (r - (rows - 1) / 2) * spacing,
    });
  }
  return slots;
}

/**
 * Reparte los huecos de la formación entre las unidades: cada hueco va a la unidad
 * libre más cercana, para que no se crucen al llegar.
 */
export function assignSlots(
  units: readonly { id: number; x: number; y: number }[],
  slots: readonly Point[],
): Map<number, Point> {
  const result = new Map<number, Point>();
  const free = [...units];
  for (const slot of slots) {
    let bestIndex = -1;
    let bestDist = Infinity;
    free.forEach((u, index) => {
      const d = (u.x - slot.x) ** 2 + (u.y - slot.y) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestIndex = index;
      }
    });
    if (bestIndex < 0) break;
    const [unit] = free.splice(bestIndex, 1);
    if (unit) result.set(unit.id, slot);
  }
  return result;
}
