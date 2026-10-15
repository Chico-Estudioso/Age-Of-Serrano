import { z } from 'zod';
import type { Rules } from '../sim/rules';
import rawBuildings from './buildings.json';
import rawCommands from './commands.json';
import rawEconomy from './economy.json';
import rawNodes from './nodes.json';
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
  /** Si recoge recursos: cuánto lleva encima y cuánto recoge por segundo de cada uno. */
  gatherer: z
    .object({
      capacity: z.number().int().positive().max(100),
      rates: z.record(z.string(), z.number().positive().max(10)),
    })
    .optional(),
  /** Lo que cuesta entrenarla, por id de recurso. */
  cost: z.record(z.string(), z.number().int().min(0)).optional(),
  /** Segundos que tarda en entrenarse. */
  trainTime: z.number().positive().max(300).optional(),
  /** Edificios que sabe construir, en el orden de su botonera (como mucho 12). */
  builds: z.array(z.string()).max(12).default([]),
  /** Si es un animal: la comida que da al cazarlo y en qué nodo se convierte. */
  animal: z
    .object({
      food: z.number().int().positive(),
      carcass: z.string().min(1),
      /** Ganado: es del jugador que se acerque y engorda hasta `maxFood`. */
      herdable: z.boolean().default(false),
      fattenPerMinute: z.number().positive().optional(),
      maxFood: z.number().int().positive().optional(),
      /** Da vueltas por los alrededores cuando no es de nadie. */
      wanders: z.boolean().default(false),
    })
    .optional(),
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

/** Casillas que ocupa: ancho (eje x) y alto (eje y). */
const SizeSchema = z.tuple([z.number().int().min(1).max(8), z.number().int().min(1).max(8)]);

export const BuildingTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  size: SizeSchema,
  /** Radio de visión en casillas. */
  sight: z.number().positive().max(20),
  /** Plazas de población que da a su dueño. */
  population: z.number().int().min(0).max(200).default(0),
  /** Recursos que se pueden dejar en él. */
  dropSite: z.array(z.string()).default([]),
  /** Unidades que entrena, en el orden de la botonera (como mucho 12). */
  trains: z.array(z.string()).max(12).default([]),
  /** Lo que cuesta construirlo, por id de recurso. */
  cost: z.record(z.string(), z.number().int().min(0)).optional(),
  /** Segundos que tarda un aldeano en construirlo; sin él, no se puede construir. */
  buildTime: z.number().positive().max(600).optional(),
  /** false: se puede pisar (la granja). */
  blocking: z.boolean().default(true),
  /** Granja: un aldeano saca de ella sin fin ese recurso, a ese ritmo por segundo. */
  farm: z.object({ resource: z.string().min(1), rate: z.number().positive().max(10) }).optional(),
  /** Id del atlas en public/art. */
  sprite: z.string().min(1),
});

/** Nodo de recurso fijo en el mapa (árbol, mina, arbusto de bayas…). */
export const NodeTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Recurso que da. */
  resource: z.string().min(1),
  /** Cantidad con la que empieza (valores provisionales hasta el equilibrado). */
  amount: z.number().int().positive(),
  size: SizeSchema,
  /** Id del atlas en public/art. */
  sprite: z.string().min(1),
  /** Color en el minimapa. */
  color: HEX_COLOR,
  /** false: se puede pisar (la carne de un animal cazado). */
  blocking: z.boolean().default(true),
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
export type BuildingType = z.infer<typeof BuildingTypeSchema>;
export type NodeType = z.infer<typeof NodeTypeSchema>;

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

const BuildingListSchema = z
  .array(BuildingTypeSchema)
  .refine((buildings) => unique(buildings, (b) => b.id), 'ids de edificio repetidos');

const NodeListSchema = z
  .array(NodeTypeSchema)
  .refine((nodes) => unique(nodes, (n) => n.id), 'ids de nodo repetidos');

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
  buildings: Readonly<Record<string, BuildingType>>;
  nodes: Readonly<Record<string, NodeType>>;
}

/** Datos sin validar de cada archivo; lo que no se da es el del juego. */
export interface CatalogData {
  units?: unknown;
  terrains?: unknown;
  commands?: unknown;
  resources?: unknown;
  economy?: unknown;
  buildings?: unknown;
  nodes?: unknown;
}

export function buildCatalog(data: CatalogData = {}): Catalog {
  const unitList = UnitListSchema.parse(data.units ?? rawUnits);
  const terrainList = TerrainListSchema.parse(data.terrains ?? rawTerrains);
  const commandList = CommandListSchema.parse(data.commands ?? rawCommands);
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
  const resourceList = ResourceListSchema.parse(data.resources ?? rawResources);
  const isResource = (id: string): boolean => resourceList.some((r) => r.id === id);
  for (const unit of unitList) {
    const unknown = Object.keys(unit.gatherer?.rates ?? {}).filter((id) => !isResource(id));
    if (unknown.length > 0) {
      throw new Error(`La unidad ${unit.id} recoge recursos que no existen: ${unknown.join(', ')}`);
    }
    const unknownCost = Object.keys(unit.cost ?? {}).filter((id) => !isResource(id));
    if (unknownCost.length > 0) {
      throw new Error(
        `La unidad ${unit.id} cuesta recursos que no existen: ${unknownCost.join(', ')}`,
      );
    }
  }
  const economyData = EconomySchema.parse(data.economy ?? rawEconomy);
  const unknownResources = Object.keys(economyData.startingResources).filter(
    (id) => !isResource(id),
  );
  if (unknownResources.length > 0) {
    throw new Error(`economy.json usa recursos que no existen: ${unknownResources.join(', ')}`);
  }
  const buildingList = BuildingListSchema.parse(data.buildings ?? rawBuildings);
  for (const building of buildingList) {
    for (const id of building.trains) {
      const unit = unitList.find((u) => u.id === id);
      if (!unit)
        throw new Error(`El edificio ${building.id} entrena una unidad que no existe: ${id}`);
      if (!unit.trainTime) {
        throw new Error(
          `El edificio ${building.id} entrena ${id}, que no tiene tiempo de entrenamiento`,
        );
      }
    }
    const unknown = building.dropSite.filter((id) => !isResource(id));
    if (unknown.length > 0) {
      throw new Error(
        `El edificio ${building.id} recoge recursos que no existen: ${unknown.join(', ')}`,
      );
    }
    if (building.farm && !isResource(building.farm.resource)) {
      throw new Error(
        `La granja ${building.id} da un recurso que no existe: ${building.farm.resource}`,
      );
    }
    const unknownCost = Object.keys(building.cost ?? {}).filter((id) => !isResource(id));
    if (unknownCost.length > 0) {
      throw new Error(
        `El edificio ${building.id} cuesta recursos que no existen: ${unknownCost.join(', ')}`,
      );
    }
  }
  for (const unit of unitList) {
    for (const id of unit.builds) {
      const building = buildingList.find((b) => b.id === id);
      if (!building)
        throw new Error(`La unidad ${unit.id} construye un edificio que no existe: ${id}`);
      if (!building.buildTime) {
        throw new Error(
          `La unidad ${unit.id} construye ${id}, que no tiene tiempo de construcción`,
        );
      }
    }
  }
  const nodeList = NodeListSchema.parse(data.nodes ?? rawNodes);
  for (const node of nodeList) {
    if (!isResource(node.resource)) {
      throw new Error(`El nodo ${node.id} da un recurso que no existe: ${node.resource}`);
    }
  }
  for (const unit of unitList) {
    const carcass = unit.animal?.carcass;
    if (carcass && !nodeList.some((n) => n.id === carcass)) {
      throw new Error(`El animal ${unit.id} se convierte en un nodo que no existe: ${carcass}`);
    }
  }
  // Un mismo id no puede ser a la vez unidad, edificio o nodo: la selección y los retratos los mezclan.
  const kinds = [...unitList, ...buildingList, ...nodeList].map((k) => k.id);
  const repeated = kinds.filter((id, k) => kinds.indexOf(id) !== k);
  if (repeated.length > 0) {
    throw new Error(`Ids repetidos entre unidades, edificios y nodos: ${repeated.join(', ')}`);
  }
  return {
    units: Object.fromEntries(unitList.map((u) => [u.id, u])),
    terrains: Object.fromEntries(terrainList.map((t) => [t.char, t])),
    commands: byId,
    resources: resourceList,
    economy: economyData,
    buildings: Object.fromEntries(buildingList.map((b) => [b.id, b])),
    nodes: Object.fromEntries(nodeList.map((n) => [n.id, n])),
  };
}

/** Catálogo del juego, validado al cargar. */
export const CATALOG: Catalog = buildCatalog();

/** Nombre visible de un tipo de unidad, edificio o nodo. */
export function kindName(catalog: Catalog, kind: string): string {
  return (catalog.units[kind] ?? catalog.buildings[kind] ?? catalog.nodes[kind])?.name ?? kind;
}

/** Id del atlas de un tipo de unidad, edificio o nodo. */
export function kindSprite(catalog: Catalog, kind: string): string {
  return (catalog.units[kind] ?? catalog.buildings[kind] ?? catalog.nodes[kind])?.sprite ?? kind;
}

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
          ...(u.gatherer ? { gatherer: u.gatherer } : {}),
          ...(u.animal ? { animal: u.animal } : {}),
          ...(u.cost ? { cost: u.cost } : {}),
          ...(u.trainTime ? { trainTime: u.trainTime } : {}),
          ...(u.builds.length > 0 ? { builds: u.builds } : {}),
        },
      ]),
    ),
    terrains: Object.fromEntries(
      Object.values(catalog.terrains).map((t) => [
        t.char,
        { id: t.id, land: t.land, water: t.water, buildable: t.buildable },
      ]),
    ),
    economy: catalog.economy,
    buildings: Object.fromEntries(
      Object.values(catalog.buildings).map((b) => [
        b.id,
        {
          id: b.id,
          size: b.size,
          sight: b.sight,
          population: b.population,
          dropSite: b.dropSite,
          trains: b.trains,
          ...(b.cost ? { cost: b.cost } : {}),
          ...(b.buildTime ? { buildTime: b.buildTime } : {}),
          ...(b.blocking ? {} : { blocking: false }),
          ...(b.farm ? { farm: b.farm } : {}),
        },
      ]),
    ),
    nodes: Object.fromEntries(
      Object.values(catalog.nodes).map((n) => [
        n.id,
        { id: n.id, resource: n.resource, amount: n.amount, size: n.size, blocking: n.blocking },
      ]),
    ),
  };
}
