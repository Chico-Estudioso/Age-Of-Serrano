import type { Catalog, UnitType } from '../data/catalog';

/** Desde cuánto bonus una tropa cuenta como "fuerte contra" una clase. */
export const STRONG_BONUS = 1.5;

/** Contra qué clases es fuerte y contra cuáles débil una tropa (ids de combat.json). */
export interface Counters {
  strong: string[];
  weak: string[];
}

/**
 * Contra qué es fuerte y contra qué débil el tipo `kind`, sacado de los bonus de
 * los datos: fuerte contra las clases a las que hace al menos ×1,5; débil contra
 * la clase principal (la primera) de las tropas que se lo hacen a alguna de las
 * suyas. Solo cuentan las tropas que se entrenan, sin héroes ni animales.
 */
export function countersOf(catalog: Catalog, kind: string): Counters {
  const unit = catalog.units[kind];
  if (!unit?.hp) return { strong: [], weak: [] };
  const strong = Object.entries(unit.attack?.bonus ?? {})
    .filter(([, times]) => times >= STRONG_BONUS)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
  const weak: string[] = [];
  for (const other of Object.values(catalog.units)) {
    if (!isTroop(other) || other.id === kind) continue;
    const hits = (unit.classes ?? []).some((c) => (other.attack?.bonus[c] ?? 1) >= STRONG_BONUS);
    const main = other.classes[0];
    if (hits && main && !weak.includes(main)) weak.push(main);
  }
  return { strong, weak };
}

/** Una tropa que se entrena y pelea: con ataque, vida y coste, sin ser héroe ni aldeano. */
function isTroop(unit: UnitType): boolean {
  return Boolean(unit.attack && unit.hp && unit.cost && !unit.hero && !unit.gatherer);
}

/**
 * Las clases de tropa que salen en la tabla de contadores, en orden: las
 * principales de las tropas que se entrenan (infantería, lanceros…).
 */
export function troopClasses(catalog: Catalog): string[] {
  const classes: string[] = [];
  for (const unit of Object.values(catalog.units)) {
    const main = unit.classes[0];
    if (isTroop(unit) && main && !classes.includes(main)) classes.push(main);
  }
  return classes;
}

/** Nombre de una clase en minúscula ("caballería"); si no está, su id. */
export function className(catalog: Catalog, id: string): string {
  return (catalog.combat.classes.find((c) => c.id === id)?.name ?? id).toLowerCase();
}
