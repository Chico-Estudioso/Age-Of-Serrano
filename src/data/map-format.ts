import { z } from 'zod';
import { DIFFICULTIES, type Difficulty } from '../sim/ai';
import type { MissionState } from '../sim/mission';
import { isPassable, type MapState } from '../sim/terrain';
import type { WorldOptions } from '../sim/world';
import { type Catalog, CATALOG, rulesFrom } from './catalog';
import { migrate, type Migration } from './migrations';
import { TEAMS } from './teams';

z.config(z.locales.es());

export const MAP_FORMAT = 'age-of-serrano/mapa';
export const MAP_VERSION = 2;

/** Migraciones del formato de mapa: MAP_MIGRATIONS[n] convierte de n a n + 1. */
export const MAP_MIGRATIONS: Readonly<Record<number, Migration>> = {
  // v2: misiones. Los mapas de antes no tienen autor, regiones, objetivos ni derrota propia.
  1: (doc) => ({ ...doc, author: '', regions: [], objectives: [], defeat: [] }),
};

/** Identificador de una región o un objetivo: minúsculas, números y guiones. */
const IdSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones');

const PlayerSchema = z.object({
  id: z.number().int().min(1).max(8),
  name: z.string().min(1).max(40),
  team: z.string().min(1),
  /** Recursos al empezar; si no se dan, los de src/data/economy.json. */
  resources: z.record(z.string(), z.number().int().min(0)).optional(),
  /** En una misión, la dificultad de la IA que lo maneja (null: nadie, o quien juega). */
  ai: z
    .enum(DIFFICULTIES as unknown as [Difficulty, ...Difficulty[]])
    .nullable()
    .default(null),
});

/** Zona rectangular con nombre: casillas enteras desde (x, y). */
const RegionSchema = z
  .object({
    id: IdSchema,
    name: z.string().min(1).max(40),
    x: z.number().int().min(0),
    y: z.number().int().min(0),
    width: z.number().int().min(1),
    height: z.number().int().min(1),
  })
  .strict();

const ObjectiveBase = z.object({
  id: IdSchema,
  /** Lo que lee el jugador. */
  text: z.string().min(1).max(120),
  /** Secundario: no hace falta para ganar. */
  optional: z.boolean().default(false),
});

/** Objetivo de una misión (los cumple el primer jugador, el que juega). */
const ObjectiveSchema = z.discriminatedUnion('type', [
  ObjectiveBase.extend({ type: z.literal('conquer'), player: z.number().int() }).strict(),
  ObjectiveBase.extend({
    type: z.literal('destroy'),
    player: z.number().int(),
    kind: z.string().min(1),
  }).strict(),
  ObjectiveBase.extend({
    type: z.literal('build'),
    kind: z.string().min(1),
    count: z.number().int().min(1).max(100).default(1),
  }).strict(),
  ObjectiveBase.extend({
    type: z.literal('gather'),
    resource: z.string().min(1),
    amount: z.number().int().min(1),
  }).strict(),
  ObjectiveBase.extend({
    type: z.literal('reach'),
    region: IdSchema,
    kind: z.string().min(1).nullable().default(null),
  }).strict(),
  ObjectiveBase.extend({
    type: z.literal('survive'),
    minutes: z.number().positive().max(600),
  }).strict(),
]);

/** Además de quedarse sin nada, cuándo se pierde la misión. */
const DefeatSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('timeLimit'), minutes: z.number().positive().max(600) }).strict(),
  z.object({ type: z.literal('lose'), kind: z.string().min(1) }).strict(),
]);

const UnitSpawnSchema = z.object({
  owner: z.number().int(),
  kind: z.string().min(1),
  x: z.number(),
  y: z.number(),
});

/** Edificio: (x, y) es la casilla de su esquina superior (la de menor x e y). */
const BuildingSpawnSchema = z.object({
  owner: z.number().int(),
  kind: z.string().min(1),
  x: z.number().int(),
  y: z.number().int(),
});

/** Nodo de recurso: (x, y) es la casilla de su esquina superior; `amount`, si no es la del tipo. */
const NodeSpawnSchema = z.object({
  kind: z.string().min(1),
  x: z.number().int(),
  y: z.number().int(),
  amount: z.number().int().positive().optional(),
});

export const MapFileSchema = z
  .object({
    format: z.literal(MAP_FORMAT),
    version: z.literal(MAP_VERSION),
    name: z.string().min(1).max(60),
    description: z.string().max(500).default(''),
    author: z.string().max(60).default(''),
    width: z.number().int().min(8).max(256),
    height: z.number().int().min(8).max(256),
    /** `height` filas de `width` caracteres de terreno. */
    terrain: z.array(z.string()),
    /** `height + 1` filas de `width + 1` dígitos: altura (0-9) de cada esquina. */
    heights: z.array(z.string().regex(/^[0-9]*$/, 'Solo dígitos del 0 al 9')),
    /** Niebla de guerra activada en este mapa. */
    fog: z.boolean().default(true),
    players: z.array(PlayerSchema).min(1).max(8),
    units: z.array(UnitSpawnSchema).default([]),
    buildings: z.array(BuildingSpawnSchema).default([]),
    nodes: z.array(NodeSpawnSchema).default([]),
    /** Zonas con nombre (para los objetivos de llegar y, más adelante, los triggers). */
    regions: z.array(RegionSchema).default([]),
    /** Objetivos de la misión; sin ninguno, es un mapa libre y se gana conquistando. */
    objectives: z.array(ObjectiveSchema).default([]),
    defeat: z.array(DefeatSchema).default([]),
  })
  .superRefine((map, ctx) => {
    const issue = (message: string, path: (string | number)[]): void => {
      ctx.addIssue({ code: 'custom', message, path });
    };
    if (map.terrain.length !== map.height) {
      issue(`Debe haber ${map.height} filas de terreno`, ['terrain']);
    }
    map.terrain.forEach((row, j) => {
      if (row.length !== map.width)
        issue(`La fila debe tener ${map.width} casillas`, ['terrain', j]);
    });
    if (map.heights.length !== map.height + 1) {
      issue(`Debe haber ${map.height + 1} filas de alturas`, ['heights']);
    }
    map.heights.forEach((row, j) => {
      if (row.length !== map.width + 1) {
        issue(`La fila debe tener ${map.width + 1} alturas`, ['heights', j]);
      }
    });
    const ids = map.players.map((p) => p.id);
    if (new Set(ids).size !== ids.length) issue('Hay jugadores con el mismo id', ['players']);
    map.units.forEach((u, k) => {
      // Dueño 0: la naturaleza (animales salvajes y ganado que aún no es de nadie).
      if (u.owner !== 0 && !ids.includes(u.owner)) {
        issue(`Jugador ${u.owner} desconocido`, ['units', k, 'owner']);
      }
      if (u.x < 0 || u.y < 0 || u.x >= map.width || u.y >= map.height) {
        issue('La unidad está fuera del mapa', ['units', k]);
      }
    });
    map.buildings.forEach((b, k) => {
      if (!ids.includes(b.owner)) {
        issue(`Jugador ${b.owner} desconocido`, ['buildings', k, 'owner']);
      }
    });
    const regionIds = map.regions.map((r) => r.id);
    if (new Set(regionIds).size !== regionIds.length) {
      issue('Hay regiones con el mismo id', ['regions']);
    }
    map.regions.forEach((r, k) => {
      if (r.x + r.width > map.width || r.y + r.height > map.height) {
        issue(`La región "${r.id}" se sale del mapa`, ['regions', k]);
      }
    });
    const objectiveIds = map.objectives.map((o) => o.id);
    if (new Set(objectiveIds).size !== objectiveIds.length) {
      issue('Hay objetivos con el mismo id', ['objectives']);
    }
    const self = map.players[0]?.id;
    map.objectives.forEach((o, k) => {
      if (o.type === 'conquer' || o.type === 'destroy') {
        if (!ids.includes(o.player)) {
          issue(`Jugador ${o.player} desconocido`, ['objectives', k, 'player']);
        } else if (o.player === self) {
          issue('El objetivo es contra quien juega la misión', ['objectives', k, 'player']);
        }
      }
      if (o.type === 'reach' && !regionIds.includes(o.region)) {
        issue(`Región "${o.region}" desconocida`, ['objectives', k, 'region']);
      }
    });
  });

export type MapFile = z.infer<typeof MapFileSchema>;

/** Error al cargar un mapa, con todos los problemas en español. */
export class MapError extends Error {
  readonly problems: string[];

  constructor(message: string, problems: string[]) {
    super(`${message}:\n- ${problems.join('\n- ')}`);
    this.problems = problems;
    this.name = 'MapError';
  }
}

/**
 * Lee un mapa desde JSON mirando solo su forma: lo migra a la versión actual y
 * valida el esquema. El editor abre así los mapas a medio hacer (lo que esté
 * mal colocado lo dice después, con `parseMap`).
 */
export function readMap(raw: unknown): MapFile {
  let doc: Record<string, unknown>;
  try {
    doc = migrate(raw, MAP_VERSION, MAP_MIGRATIONS, 'Mapa');
  } catch (err) {
    throw new MapError('No se puede leer el mapa', [(err as Error).message]);
  }
  const parsed = MapFileSchema.safeParse(doc);
  if (!parsed.success) {
    throw new MapError(
      'El mapa no es válido',
      parsed.error.issues.map((i) => `${i.path.join('.') || 'mapa'}: ${i.message}`),
    );
  }
  return parsed.data;
}

/**
 * Lee un mapa desde JSON: migra a la versión actual, valida la estructura y
 * comprueba que terrenos, unidades y equipos existen en el catálogo.
 */
export function parseMap(raw: unknown, catalog: Catalog = CATALOG): MapFile {
  const map = readMap(raw);

  const problems: string[] = [];
  const unknownChars = new Set(
    map.terrain
      .join('')
      .split('')
      .filter((c) => !catalog.terrains[c]),
  );
  for (const c of unknownChars) problems.push(`Terreno desconocido: "${c}"`);
  for (const p of map.players) {
    if (!TEAMS.some((t) => t.id === p.team))
      problems.push(`Color de equipo desconocido: ${p.team}`);
    for (const id of Object.keys(p.resources ?? {})) {
      if (!catalog.resources.some((r) => r.id === id)) {
        problems.push(`Jugador ${p.id}: recurso desconocido "${id}"`);
      }
    }
  }
  for (const p of objectProblems(map, catalog)) problems.push(p.text);
  checkMission(map, catalog, problems);
  if (problems.length > 0) throw new MapError('El mapa no es válido', problems);
  return map;
}

/** Algo colocado en el mapa: en qué lista está y en qué posición. */
export interface ObjectRef {
  list: 'units' | 'buildings' | 'nodes';
  index: number;
}

/** Algo mal colocado y a qué afecta: lo que tiene el problema y, si pisa otra cosa, esa otra. */
export interface ObjectProblem {
  text: string;
  refs: ObjectRef[];
}

/**
 * Lo que está mal colocado en el mapa: tipos desconocidos, cosas que se salen,
 * en un terreno que no les va o encima de otras. `rules`, para no rehacerlas
 * en cada llamada (el editor lo mira a cada movimiento del ratón).
 */
export function objectProblems(
  map: MapFile,
  catalog: Catalog = CATALOG,
  rules = rulesFrom(catalog),
): ObjectProblem[] {
  const problems: ObjectProblem[] = [];
  const state = toMapState(map);
  // Casillas ocupadas por edificios y nodos, con el nombre de lo que las ocupa.
  const taken = new Map<number, { label: string; ref: ObjectRef }>();
  const occupy = (
    ref: ObjectRef,
    label: string,
    size: readonly [number, number],
    x: number,
    y: number,
    // Edificios, en lo que se puede construir; nodos, en tierra; muelles y peces, en el agua.
    where: 'build' | 'land' | 'water',
  ): void => {
    const [w, h] = size;
    if (x < 0 || y < 0 || x + w > map.width || y + h > map.height) {
      problems.push({ text: `${label} se sale del mapa`, refs: [ref] });
      return;
    }
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const terrain = catalog.terrains[map.terrain[j]?.[i] ?? ''];
        const fits =
          where === 'build'
            ? terrain?.buildable
            : where === 'land'
              ? terrain?.land
              : terrain?.water;
        if (terrain && !fits) {
          problems.push({
            text: `${label} está sobre ${terrain.name.toLowerCase()} (${i}, ${j})`,
            refs: [ref],
          });
          return;
        }
        const other = taken.get(i + j * map.width);
        if (other) {
          problems.push({
            text: `${label} pisa ${other.label} en (${i}, ${j})`,
            refs: [ref, other.ref],
          });
          return;
        }
      }
    }
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) taken.set(i + j * map.width, { label, ref });
    }
  };
  map.buildings.forEach((b, index) => {
    const ref: ObjectRef = { list: 'buildings', index };
    const type = catalog.buildings[b.kind];
    if (!type)
      problems.push({ text: `Edificio ${index}: tipo desconocido "${b.kind}"`, refs: [ref] });
    else {
      occupy(
        ref,
        `Edificio ${index} (${b.kind})`,
        type.size,
        b.x,
        b.y,
        type.dock ? 'water' : 'build',
      );
    }
  });
  map.nodes.forEach((n, index) => {
    const ref: ObjectRef = { list: 'nodes', index };
    const type = catalog.nodes[n.kind];
    if (!type) problems.push({ text: `Nodo ${index}: tipo desconocido "${n.kind}"`, refs: [ref] });
    else
      occupy(ref, `Nodo ${index} (${n.kind})`, type.size, n.x, n.y, type.water ? 'water' : 'land');
  });
  map.units.forEach((u, index) => {
    const ref: ObjectRef = { list: 'units', index };
    const label = `Unidad ${index} (${u.kind})`;
    const type = catalog.units[u.kind];
    // Un terreno desconocido ya es un problema del mapa: no se mira si se puede pisar.
    const known = Boolean(catalog.terrains[map.terrain[Math.floor(u.y)]?.[Math.floor(u.x)] ?? '']);
    if (!type)
      problems.push({ text: `Unidad ${index}: tipo desconocido "${u.kind}"`, refs: [ref] });
    else if (u.x < 0 || u.y < 0 || u.x >= map.width || u.y >= map.height) {
      problems.push({ text: `${label} está fuera del mapa`, refs: [ref] });
    } else if (u.owner === 0 && !type.animal) {
      problems.push({
        text: `${label}: solo los animales pueden ser de la naturaleza (dueño 0)`,
        refs: [ref],
      });
    } else if (known && !isPassable(state, rules, type.domain, u.x, u.y)) {
      problems.push({ text: `${label} en terreno no transitable`, refs: [ref] });
    } else {
      const other = taken.get(Math.floor(u.x) + Math.floor(u.y) * map.width);
      if (other)
        problems.push({ text: `${label} encima de ${other.label}`, refs: [ref, other.ref] });
    }
  });
  return problems;
}

/** Lo que nombran los objetivos y la derrota existe y tiene sentido al empezar. */
function checkMission(map: MapFile, catalog: Catalog, problems: string[]): void {
  const self = map.players[0]?.id ?? 0;
  const known = (kind: string) => Boolean(catalog.units[kind] ?? catalog.buildings[kind]);
  const starts = (player: number, kind: string) =>
    map.units.some((u) => u.owner === player && u.kind === kind) ||
    map.buildings.some((b) => b.owner === player && b.kind === kind);
  for (const o of map.objectives) {
    const label = `Objetivo "${o.id}"`;
    if (o.type === 'destroy') {
      if (!known(o.kind)) problems.push(`${label}: tipo desconocido "${o.kind}"`);
      else if (!starts(o.player, o.kind)) {
        // Si no lo tiene al empezar, se daría por cumplido en el primer segundo.
        problems.push(`${label}: el jugador ${o.player} no empieza con ningún "${o.kind}"`);
      }
    }
    if (o.type === 'build' && !catalog.buildings[o.kind]) {
      problems.push(`${label}: edificio desconocido "${o.kind}"`);
    }
    if (o.type === 'gather' && !catalog.resources.some((r) => r.id === o.resource)) {
      problems.push(`${label}: recurso desconocido "${o.resource}"`);
    }
    if (o.type === 'reach' && o.kind !== null && !catalog.units[o.kind]) {
      problems.push(`${label}: unidad desconocida "${o.kind}"`);
    }
  }
  for (const d of map.defeat) {
    if (d.type !== 'lose') continue;
    if (!known(d.kind)) problems.push(`Derrota: tipo desconocido "${d.kind}"`);
    else if (!starts(self, d.kind)) {
      problems.push(`Derrota: quien juega no empieza con ningún "${d.kind}"`);
    }
  }
  if (map.defeat.length > 0 && map.objectives.length === 0) {
    problems.push('Hay condiciones de derrota pero ningún objetivo: no es una misión');
  }
}

/** La misión del mapa, o null si es un mapa libre (sin objetivos). */
export function missionOf(map: MapFile): Omit<MissionState, 'done'> | null {
  const player = map.players[0]?.id;
  if (map.objectives.length === 0 || player === undefined) return null;
  return {
    player,
    objectives: map.objectives.map((o) => ({ ...o })),
    defeat: map.defeat.map((d) => ({ ...d })),
    regions: map.regions.map((r) => ({ ...r })),
  };
}

export function toMapState(map: MapFile): MapState {
  return {
    width: map.width,
    height: map.height,
    terrain: [...map.terrain],
    heights: [...map.heights],
  };
}

/** Opciones para crear el mundo de la simulación a partir del mapa. */
export function mapToWorldOptions(map: MapFile, seed: number): WorldOptions {
  return {
    seed,
    map: toMapState(map),
    players: map.players.map((p) => ({ ...p })),
    units: map.units.map((u) => ({ ...u })),
    buildings: map.buildings.map((b) => ({ ...b })),
    nodes: map.nodes.map((n) => ({ ...n })),
    fog: map.fog,
    mission: missionOf(map),
  };
}
