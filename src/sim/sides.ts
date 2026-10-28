import type { World } from './world';

/**
 * Bandos: los jugadores del mismo bando son aliados (no se atacan, ven lo mismo
 * y pasan por sus puertas). Sin bando, cada jugador va solo (su bando es su id).
 * El dueño 0 es la naturaleza: no es de ningún bando ni enemiga de nadie.
 */
export function sideOf(world: Pick<World, 'players'>, owner: number): number {
  if (owner === 0) return 0;
  for (const p of world.players) if (p.id === owner) return p.side;
  return owner;
}

/** ¿Son enemigos? Los de bandos distintos; la naturaleza no es enemiga de nadie. */
export function hostile(world: Pick<World, 'players'>, a: number, b: number): boolean {
  if (a === 0 || b === 0 || a === b) return false;
  return sideOf(world, a) !== sideOf(world, b);
}

/** ¿Son del mismo bando (o el mismo jugador)? La naturaleza no es aliada de nadie. */
export function friendly(world: Pick<World, 'players'>, a: number, b: number): boolean {
  if (a === 0 || b === 0) return false;
  return a === b || sideOf(world, a) === sideOf(world, b);
}

/** Los jugadores del bando de `owner` (él incluido). */
export function sideMembers(world: Pick<World, 'players'>, owner: number): number[] {
  const side = sideOf(world, owner);
  return world.players.filter((p) => p.side === side).map((p) => p.id);
}

/**
 * El bando de cada dueño en una tabla (por id; la naturaleza, 0), para los
 * recorridos que comparan muchas parejas en un tick.
 */
export function sideTable(world: Pick<World, 'players'>): Int32Array {
  let max = 0;
  for (const p of world.players) max = Math.max(max, p.id);
  const table = new Int32Array(max + 1);
  for (let id = 0; id <= max; id++) table[id] = id;
  for (const p of world.players) table[p.id] = p.side;
  return table;
}

/** `hostile` con la tabla de `sideTable` (dueños que no están en ella van solos). */
export function hostileIn(table: Int32Array, a: number, b: number): boolean {
  if (a === 0 || b === 0 || a === b) return false;
  return (table[a] ?? a) !== (table[b] ?? b);
}
