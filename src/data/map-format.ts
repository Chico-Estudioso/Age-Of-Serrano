import { z } from 'zod';
import { isPassable, type MapState } from '../sim/terrain';
import type { WorldOptions } from '../sim/world';
import { type Catalog, CATALOG, rulesFrom } from './catalog';
import { migrate, type Migration } from './migrations';
import { TEAMS } from './teams';

z.config(z.locales.es());

export const MAP_FORMAT = 'age-of-serrano/mapa';
export const MAP_VERSION = 1;

/** Migraciones del formato de mapa: MAP_MIGRATIONS[n] convierte de n a n + 1. */
export const MAP_MIGRATIONS: Readonly<Record<number, Migration>> = {};

const PlayerSchema = z.object({
  id: z.number().int().min(1).max(8),
  name: z.string().min(1).max(40),
  team: z.string().min(1),
  /** Recursos al empezar; si no se dan, los de src/data/economy.json. */
  resources: z.record(z.string(), z.number().int().min(0)).optional(),
});

const UnitSpawnSchema = z.object({
  owner: z.number().int(),
  kind: z.string().min(1),
  x: z.number(),
  y: z.number(),
});

export const MapFileSchema = z
  .object({
    format: z.literal(MAP_FORMAT),
    version: z.literal(MAP_VERSION),
    name: z.string().min(1).max(60),
    description: z.string().max(500).default(''),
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
      if (!ids.includes(u.owner)) issue(`Jugador ${u.owner} desconocido`, ['units', k, 'owner']);
      if (u.x < 0 || u.y < 0 || u.x >= map.width || u.y >= map.height) {
        issue('La unidad está fuera del mapa', ['units', k]);
      }
    });
  });

export type MapFile = z.infer<typeof MapFileSchema>;

/** Error al cargar un mapa, con todos los problemas en español. */
export class MapError extends Error {
  constructor(
    message: string,
    readonly problems: string[],
  ) {
    super(`${message}:\n- ${problems.join('\n- ')}`);
    this.name = 'MapError';
  }
}

/**
 * Lee un mapa desde JSON: migra a la versión actual, valida la estructura y
 * comprueba que terrenos, unidades y equipos existen en el catálogo.
 */
export function parseMap(raw: unknown, catalog: Catalog = CATALOG): MapFile {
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
  const map = parsed.data;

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
  const rules = rulesFrom(catalog);
  const state = toMapState(map);
  map.units.forEach((u, k) => {
    const type = catalog.units[u.kind];
    if (!type) problems.push(`Unidad ${k}: tipo desconocido "${u.kind}"`);
    else if (unknownChars.size === 0 && !isPassable(state, rules, type.domain, u.x, u.y)) {
      problems.push(`Unidad ${k} (${u.kind}) en terreno no transitable`);
    }
  });
  if (problems.length > 0) throw new MapError('El mapa no es válido', problems);
  return map;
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
    fog: map.fog,
  };
}
