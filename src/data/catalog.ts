import { z } from 'zod';
import type { Rules } from '../sim/rules';
import rawUnits from './units.json';

export const UnitTypeSchema = z.object({
  id: z.string().min(1),
  /** Nombre visible en el juego (español). */
  name: z.string().min(1),
  domain: z.enum(['land', 'water']),
  speed: z.number().positive().max(10),
  sight: z.number().positive().max(20),
  /** Id del atlas en public/art. */
  sprite: z.string().min(1),
});

export type UnitType = z.infer<typeof UnitTypeSchema>;

const UnitListSchema = z
  .array(UnitTypeSchema)
  .min(1)
  .refine((units) => new Set(units.map((u) => u.id)).size === units.length, 'ids repetidos');

export interface Catalog {
  units: Readonly<Record<string, UnitType>>;
}

export function buildCatalog(units: unknown): Catalog {
  const list = UnitListSchema.parse(units);
  return { units: Object.fromEntries(list.map((u) => [u.id, u])) };
}

/** Catálogo del juego, validado al cargar. */
export const CATALOG: Catalog = buildCatalog(rawUnits);

/** Las reglas que necesita la simulación salen del catálogo. */
export function rulesFrom(catalog: Catalog): Rules {
  return {
    units: Object.fromEntries(
      Object.values(catalog.units).map((u) => [
        u.id,
        { id: u.id, speed: u.speed, sight: u.sight, domain: u.domain },
      ]),
    ),
  };
}
