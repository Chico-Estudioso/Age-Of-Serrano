import { z } from 'zod';
import type { Rules } from '../sim/rules';
import rawCommands from './commands.json';
import rawEconomy from './economy.json';
import rawResources from './resources.json';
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
  /** Órdenes de su botonera (ids de commands.json). */
  commands: z.array(z.string()).default([]),
  /** Plazas de población que ocupa. */
  population: z.number().int().min(0).max(20).default(1),
});

/** Teclas de la botonera de 4 x 3 (docs/CONTROLS.md), en orden de lectura. */
export const COMMAND_KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V'] as const;
export type CommandKey = (typeof COMMAND_KEYS)[number];

export const CommandTypeSchema = z.object({
  id: z.string().min(1),
  /** Texto del botón (español). */
  name: z.string().min(1),
  /** Posición en la botonera, que es también su atajo de teclado. */
  key: z.enum(COMMAND_KEYS),
  /** Explicación corta para la ayuda del botón. */
  help: z.string().default(''),
});

export const ResourceTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: HEX_COLOR,
});

/** Economía general (valores provisionales hasta el equilibrado). */
export const EconomySchema = z.object({
  /** Recursos de cada jugador al empezar, por id de recurso. */
  startingResources: z.record(z.string(), z.number().int().min(0)),
  /** Población máxima sin edificios que den más. */
  basePopulationCap: z.number().int().min(0),
  /** Población máxima absoluta. */
  maxPopulation: z.number().int().positive(),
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
export type CommandType = z.infer<typeof CommandTypeSchema>;
export type ResourceType = z.infer<typeof ResourceTypeSchema>;
export type Economy = z.infer<typeof EconomySchema>;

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

const CommandListSchema = z
  .array(CommandTypeSchema)
  .refine((commands) => unique(commands, (c) => c.id), 'ids de orden repetidos');

const ResourceListSchema = z
  .array(ResourceTypeSchema)
  .min(1)
  .refine((resources) => unique(resources, (r) => r.id), 'ids de recurso repetidos');

export interface Catalog {
  units: Readonly<Record<string, UnitType>>;
  /** Por carácter del mapa. */
  terrains: Readonly<Record<string, TerrainType>>;
  commands: Readonly<Record<string, CommandType>>;
  /** En el orden en que se muestran en la barra de recursos. */
  resources: readonly ResourceType[];
  economy: Economy;
}

export function buildCatalog(
  units: unknown,
  terrains: unknown = rawTerrains,
  commands: unknown = rawCommands,
  resources: unknown = rawResources,
  economy: unknown = rawEconomy,
): Catalog {
  const unitList = UnitListSchema.parse(units);
  const terrainList = TerrainListSchema.parse(terrains);
  const commandList = CommandListSchema.parse(commands);
  const byId = Object.fromEntries(commandList.map((c) => [c.id, c]));
  for (const unit of unitList) {
    const unknown = unit.commands.filter((id) => !byId[id]);
    if (unknown.length > 0) {
      throw new Error(`La unidad ${unit.id} usa órdenes que no existen: ${unknown.join(', ')}`);
    }
    const keys = unit.commands.map((id) => byId[id]!.key);
    if (new Set(keys).size !== keys.length) {
      throw new Error(`La unidad ${unit.id} tiene dos órdenes en la misma tecla`);
    }
  }
  const resourceList = ResourceListSchema.parse(resources);
  const economyData = EconomySchema.parse(economy);
  const unknownResources = Object.keys(economyData.startingResources).filter(
    (id) => !resourceList.some((r) => r.id === id),
  );
  if (unknownResources.length > 0) {
    throw new Error(`economy.json usa recursos que no existen: ${unknownResources.join(', ')}`);
  }
  return {
    units: Object.fromEntries(unitList.map((u) => [u.id, u])),
    terrains: Object.fromEntries(terrainList.map((t) => [t.char, t])),
    commands: byId,
    resources: resourceList,
    economy: economyData,
  };
}

/** Catálogo del juego, validado al cargar. */
export const CATALOG: Catalog = buildCatalog(
  rawUnits,
  rawTerrains,
  rawCommands,
  rawResources,
  rawEconomy,
);

/** Las reglas que necesita la simulación salen del catálogo. */
export function rulesFrom(catalog: Catalog): Rules {
  return {
    units: Object.fromEntries(
      Object.values(catalog.units).map((u) => [
        u.id,
        {
          id: u.id,
          speed: u.speed,
          sight: u.sight,
          radius: u.radius,
          domain: u.domain,
          population: u.population,
        },
      ]),
    ),
    terrains: Object.fromEntries(
      Object.values(catalog.terrains).map((t) => [
        t.char,
        { id: t.id, land: t.land, water: t.water },
      ]),
    ),
    economy: catalog.economy,
  };
}
