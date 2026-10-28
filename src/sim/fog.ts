import type { Rules } from './rules';
import { buildingFootprint, footprintCenter } from './structures';
import type { World } from './world';

/** Estado de una casilla para un jugador. */
export const HIDDEN = 0;
export const EXPLORED = 1;
export const VISIBLE = 2;
export type Visibility = typeof HIDDEN | typeof EXPLORED | typeof VISIBLE;

/**
 * Niebla de guerra por jugador. Cada casilla guarda la revisión en la que se
 * vio por última vez: visible si es la revisión actual, explorada si alguna vez
 * se vio (> 0), oculta si nunca. Así no hay que borrar nada en cada tick.
 */
export interface FogState {
  revision: number;
  /** Por id de jugador: `width * height` revisiones (fila a fila). */
  seen: Record<number, number[]>;
}

export function createFog(world: Pick<World, 'map' | 'players'>): FogState {
  const size = world.map.width * world.map.height;
  return {
    revision: 0,
    seen: Object.fromEntries(world.players.map((p) => [p.id, new Array<number>(size).fill(0)])),
  };
}

/**
 * Recalcula lo que ve cada jugador a partir de la visión de sus unidades y
 * edificios. Los del mismo bando ven lo mismo: lo de uno lo ven todos.
 */
export function updateFog(world: World, rules: Rules): void {
  const fog = world.fog;
  if (!fog) return;
  fog.revision++;
  // Los ojos de cada dueño: su niebla y la de sus aliados.
  const eyes = new Map<number, number[][]>();
  for (const p of world.players) {
    const list: number[][] = [];
    for (const q of world.players) {
      const seen = fog.seen[q.id];
      if (q.side === p.side && seen) list.push(seen);
    }
    eyes.set(p.id, list);
  }
  const reveal = (owner: number, x: number, y: number, sight: number | undefined): void => {
    const all = eyes.get(owner);
    if (!all || all.length === 0 || !sight) return;
    const { width, height } = world.map;
    const ci = Math.floor(x);
    const cj = Math.floor(y);
    const offsets = circleOffsets(Math.round(sight));
    for (let k = 0; k < offsets.length; k += 2) {
      const i = ci + offsets[k]!;
      const j = cj + offsets[k + 1]!;
      if (i < 0 || j < 0 || i >= width || j >= height) continue;
      for (const seen of all) seen[j * width + i] = fog.revision;
    }
  };
  for (const unit of world.units) reveal(unit.owner, unit.x, unit.y, rules.units[unit.kind]?.sight);
  for (const building of world.buildings) {
    const center = footprintCenter(buildingFootprint(rules, building));
    reveal(building.owner, center.x, center.y, rules.buildings?.[building.kind]?.sight);
  }
}

/** Qué ve `player` de la casilla (i, j). Sin niebla, todo es visible. */
export function visibilityAt(world: World, player: number, i: number, j: number): Visibility {
  const fog = world.fog;
  if (!fog) return VISIBLE;
  const { width, height } = world.map;
  if (i < 0 || j < 0 || i >= width || j >= height) return HIDDEN;
  const stamp = fog.seen[player]?.[j * width + i] ?? 0;
  return stamp === 0 ? HIDDEN : stamp === fog.revision ? VISIBLE : EXPLORED;
}

/** ¿Ve `player` el punto continuo (x, y) ahora mismo? */
export function isVisibleTo(world: World, player: number, x: number, y: number): boolean {
  return visibilityAt(world, player, Math.floor(x), Math.floor(y)) === VISIBLE;
}

const circles = new Map<number, Int16Array>();

/** Desplazamientos (di, dj) de las casillas dentro de un círculo de radio r. */
function circleOffsets(radius: number): Int16Array {
  let offsets = circles.get(radius);
  if (!offsets) {
    const list: number[] = [];
    for (let dj = -radius; dj <= radius; dj++) {
      for (let di = -radius; di <= radius; di++) {
        if (di * di + dj * dj <= radius * radius + radius) list.push(di, dj);
      }
    }
    offsets = Int16Array.from(list);
    circles.set(radius, offsets);
  }
  return offsets;
}
