import { z } from 'zod';
import type { Rules } from '../sim/rules';
import rawTerrains from './terrains.json';
import rawUnits from './units.json';

const HEX_COLOR = z.string().regex(/^#[0-9a-f]{6}$/i, 'Color en formato #rrggbb');

export const UnitTypeSchema = z.object({
  id: z.string().min(1),
  /** Nombre visible en el juego (español). */
  name: z.string().min(1),
  domain: z.enum(['land', 'water']),
  speed: z.number().positive().max(10),
  sight: z.number().positive().max(20),
  /** Radio del cuerpo en casillas (los soldados, 0,3). */
  radius: z.number().positive().max(2),
  /** Id del atlas en public/art. */
  sprite: z.string().min(1),
});

export const TerrainTypeSchema = z.object({
  id: z.string().min(1),
  /** Carácter que lo representa en los archivos de mapa. */
  char: z.string().length(1),
  name: z.string().min(1),
  color: HEX_COLOR,
  land: z.boolean(),
  water: z.boolean(),
  buildable: z.boolean(),
});

export type UnitType = z.infer<typeof UnitTypeSchema>;
export type TerrainType = z.infer<typeof TerrainTypeSchema>;

function unique<T>(items: T[], key: (item: T) => string): boolean {
  return new Set(items.map(key)).size === items.length;
}

const UnitListSchema = z
  .array(UnitTypeSchema)
  .min(1)
  .refine((units) => unique(units, (u) => u.id), 'ids repetidos');

const TerrainListSchema = z
  .array(TerrainTypeSchema)
  .min(1)
  .refine((terrains) => unique(terrains, (t) => t.id), 'ids de terreno repetidos')
  .refine((terrains) => unique(terrains, (t) => t.char), 'caracteres de terreno repetidos');

export interface Catalog {
  units: Readonly<Record<string, UnitType>>;
  /** Por carácter del mapa. */
  terrains: Readonly<Record<string, TerrainType>>;
}

export function buildCatalog(units: unknown, terrains: unknown = rawTerrains): Catalog {
  const unitList = UnitListSchema.parse(units);
  const terrainList = TerrainListSchema.parse(terrains);
  return {
    units: Object.fromEntries(unitList.map((u) => [u.id, u])),
    terrains: Object.fromEntries(terrainList.map((t) => [t.char, t])),
  };
}

/** Catálogo del juego, validado al cargar. */
export const CATALOG: Catalog = buildCatalog(rawUnits, rawTerrains);

/** Las reglas que necesita la simulación salen del catálogo. */
export function rulesFrom(catalog: Catalog): Rules {
  return {
    units: Object.fromEntries(
      Object.values(catalog.units).map((u) => [
        u.id,
        { id: u.id, speed: u.speed, sight: u.sight, radius: u.radius, domain: u.domain },
      ]),
    ),
    terrains: Object.fromEntries(
      Object.values(catalog.terrains).map((t) => [
        t.char,
        { id: t.id, land: t.land, water: t.water },
      ]),
    ),
  };
}
