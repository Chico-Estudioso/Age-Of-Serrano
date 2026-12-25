import { z } from 'zod';
import type { WorldOptions } from '../sim/world';
import { type Catalog, CATALOG } from './catalog';
import { IdSchema } from './ids';
import { MapError, type MapFile, mapToWorldOptions, parseMap } from './map-format';
import { migrate, type Migration } from './migrations';

z.config(z.locales.es());

export const CAMPAIGN_FORMAT = 'age-of-serrano/campana';
export const CAMPAIGN_VERSION = 1;

/** Migraciones del formato de campaña: CAMPAIGN_MIGRATIONS[n] convierte de n a n + 1. */
export const CAMPAIGN_MIGRATIONS: Readonly<Record<number, Migration>> = {};

/**
 * Un paso de la campaña: una misión (un mapa) o una escena. Con `aldea`, al
 * ganar la misión se pasa por la aldea antes de la siguiente
 * (docs/VILLAGE_DESIGN.md, apartado 1). Una escena es un mapa del que solo se
 * ve su primera cinemática, sin jugarlo: al acabar (o saltarla) sigue la
 * campaña (docs/CINEMATICAS.md, "Entre misiones").
 */
const NodeSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('mision'),
      /** Id del mapa, entre los de la campaña. */
      map: IdSchema,
      /** Visitar la aldea al ganarla (con la sesión iniciada). */
      aldea: z.boolean().default(false),
    })
    .strict(),
  z
    .object({
      type: z.literal('escena'),
      /** Id del mapa, entre los de la campaña: se ve su primera cinemática. */
      map: IdSchema,
    })
    .strict(),
]);

export const CampaignSchema = z
  .object({
    format: z.literal(CAMPAIGN_FORMAT),
    version: z.literal(CAMPAIGN_VERSION),
    id: IdSchema,
    name: z.string().trim().min(1).max(60),
    description: z.string().max(600).default(''),
    author: z.string().max(60).default(''),
    /** En orden: cada paso se abre al ganar (o ver) el anterior. */
    nodes: z.array(NodeSchema).min(1).max(40),
  })
  .strict();

export type Campaign = z.infer<typeof CampaignSchema>;
export type CampaignNode = Campaign['nodes'][number];

/** Pone a cada jugador, como veto, lo que no se entrena en las misiones de campaña (`skirmishOnly`). */
export function banSkirmishOnly(
  players: readonly { bans?: string[] }[],
  catalog: Catalog = CATALOG,
): void {
  const banned = Object.values(catalog.units).flatMap((u) => (u.skirmishOnly ? [u.id] : []));
  if (banned.length === 0) return;
  for (const p of players) p.bans = [...new Set([...(p.bans ?? []), ...banned])];
}

/** La partida de una misión de campaña: la de su mapa, sin la tropa que no sale en ellas. */
export function campaignWorldOptions(
  map: MapFile,
  seed: number,
  catalog: Catalog = CATALOG,
): WorldOptions {
  const options = mapToWorldOptions(map, seed);
  banSkirmishOnly(options.players, catalog);
  return options;
}

/** Una campaña lista para jugar: su guion y sus mapas, ya comprobados. */
export interface LoadedCampaign {
  campaign: Campaign;
  /** Mapa de cada nodo, en el mismo orden. */
  maps: MapFile[];
}

/**
 * Lee una campaña desde JSON con sus mapas (`maps`, por id): migra a la versión
 * actual, valida la estructura y comprueba que cada nodo tiene su mapa y que el
 * mapa es válido. Falla con todos los problemas en español.
 */
export function parseCampaign(
  raw: unknown,
  maps: Readonly<Record<string, unknown>>,
  catalog: Catalog = CATALOG,
): LoadedCampaign {
  let doc: Record<string, unknown>;
  try {
    doc = migrate(raw, CAMPAIGN_VERSION, CAMPAIGN_MIGRATIONS, 'Campaña');
  } catch (err) {
    throw new MapError('No se puede leer la campaña', [(err as Error).message]);
  }
  const parsed = CampaignSchema.safeParse(doc);
  if (!parsed.success) {
    throw new MapError(
      'La campaña no es válida',
      parsed.error.issues.map((i) => `${i.path.join('.') || 'campaña'}: ${i.message}`),
    );
  }
  const campaign = parsed.data;
  const problems: string[] = [];
  const loaded: MapFile[] = [];
  campaign.nodes.forEach((node, k) => {
    const label = `${node.type === 'escena' ? 'Escena' : 'Misión'} ${k + 1} (${node.map})`;
    if (campaign.nodes.findIndex((n) => n.map === node.map) !== k) {
      problems.push(`${label}: el mapa ya está antes en la campaña`);
      return;
    }
    const raw = maps[node.map];
    if (raw === undefined) {
      problems.push(`${label}: no está el mapa`);
      return;
    }
    try {
      const map = parseMap(raw, catalog);
      if (node.type === 'escena' && map.cinematics.length === 0) {
        problems.push(`${label}: el mapa no tiene ninguna cinemática que enseñar`);
      }
      loaded.push(map);
    } catch (err) {
      const inner = err instanceof MapError ? err.problems : [(err as Error).message];
      for (const p of inner) problems.push(`${label}: ${p}`);
    }
  });
  if (problems.length > 0) throw new MapError('La campaña no es válida', problems);
  return { campaign, maps: loaded };
}
