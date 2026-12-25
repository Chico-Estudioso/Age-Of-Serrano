import { z } from 'zod';
import { DIFFICULTIES, type Difficulty } from '../sim/ai';
import {
  CINEMATIC_ANIMS,
  CINEMATIC_IMAGE_EFFECTS,
  CINEMATIC_ZOOMS,
  cinematicLength,
  MAX_CINEMATIC_SECONDS,
  MAX_EXPLOSION_SIZE,
} from '../sim/cinematics';
import type { MissionState } from '../sim/mission';
import { copyAction, copyCinematic, MAX_SPAWN, type ScriptSetup } from '../sim/triggers';
import { isPassable, type MapState } from '../sim/terrain';
import type { PlayerSetup, WorldOptions } from '../sim/world';
import { AUDIO } from './audio';
import { type Catalog, CATALOG, rulesFrom } from './catalog';
import { CharacterSchema, CHARACTERS } from './characters';
import { IdSchema } from './ids';
import { migrate, type Migration } from './migrations';
import { MusicChoiceSchema, MusicFadeSchema, TrackIdSchema, TrackVolumeSchema } from './soundtrack';
import { TEAMS } from './teams';

z.config(z.locales.es());

export const MAP_FORMAT = 'age-of-serrano/mapa';
export const MAP_VERSION = 9;

/** Migraciones del formato de mapa: MAP_MIGRATIONS[n] convierte de n a n + 1. */
export const MAP_MIGRATIONS: Readonly<Record<number, Migration>> = {
  // v2: misiones. Los mapas de antes no tienen autor, regiones, objetivos ni derrota propia.
  1: (doc) => ({ ...doc, author: '', regions: [], objectives: [], defeat: [] }),
  // v3: triggers y variables (Fase 6). Los mapas de antes no tienen.
  2: (doc) => ({ ...doc, variables: {}, triggers: [] }),
  // v4: personajes y diálogos (Fase 6).
  3: (doc) => ({ ...doc, characters: [], dialogs: [] }),
  // v5: cinemáticas (Fase 6).
  4: (doc) => ({ ...doc, cinematics: [] }),
  // v6: razas. En los mapas de antes todos jugaban con las tropas de los Sergones.
  5: (doc) => ({
    ...doc,
    players: (Array.isArray(doc.players) ? doc.players : []).map((p: unknown) =>
      typeof p === 'object' && p !== null ? { ...p, race: 'sergones' } : p,
    ),
  }),
  // v7: bandos. En los mapas de antes cada jugador iba solo (su bando es su id).
  6: (doc) => ({
    ...doc,
    players: (Array.isArray(doc.players) ? doc.players : []).map((p: unknown) =>
      typeof p === 'object' && p !== null ? { ...p, side: (p as { id?: unknown }).id } : p,
    ),
  }),
  // v9: edad de inicio de cada jugador. En los mapas de antes todos empezaban en la primera.
  8: (doc) => ({
    ...doc,
    players: (Array.isArray(doc.players) ? doc.players : []).map((p: unknown) =>
      typeof p === 'object' && p !== null ? { ...p, age: null } : p,
    ),
  }),
  // v8: actores que hacen de una tropa del mapa. Los de antes eran solo de la cinemática.
  7: (doc) => ({
    ...doc,
    cinematics: (Array.isArray(doc.cinematics) ? doc.cinematics : []).map((c: unknown) =>
      typeof c === 'object' && c !== null && Array.isArray((c as { actors?: unknown }).actors)
        ? {
            ...c,
            actors: (c as { actors: unknown[] }).actors.map((a) =>
              typeof a === 'object' && a !== null ? { ...a, fromMap: false } : a,
            ),
          }
        : c,
    ),
  }),
};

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
  /**
   * En un jugador sin IA, si sus unidades usan sus habilidades solas cuando les sirven:
   * para que un héroe enemigo pelee como tal aunque lo muevan los triggers.
   */
  casts: z.boolean().optional(),
  /** Tropas y héroes que no puede entrenar en este mapa (alguien que en la historia ya no está). */
  bans: z.array(z.string().min(1)).max(50).optional(),
  /** Su raza (id de src/data/races.json). */
  race: z.string().min(1),
  /** Su bando (1 a 8): los del mismo bando son aliados. */
  side: z.number().int().min(1).max(8),
  /**
   * La edad en la que empieza (id de src/data/ages.json), con las de antes ya
   * pasadas; null, la primera. Para las misiones del final de una campaña.
   */
  age: z.string().min(1).nullable().default(null),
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
  /** Escondido hasta que lo enseña un trigger (acción "showObjective"). */
  hidden: z.boolean().default(false),
});

const CompareSchema = z.enum(['<', '<=', '=', '>=', '>']);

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
    type: z.literal('units'),
    kind: z.string().min(1),
    count: z.number().int().min(1).max(200).default(1),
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
  ObjectiveBase.extend({
    type: z.literal('variable'),
    name: IdSchema,
    op: CompareSchema,
    value: z.number(),
  }).strict(),
]);

/** Además de quedarse sin nada, cuándo se pierde la misión. */
const DefeatSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('timeLimit'), minutes: z.number().positive().max(600) }).strict(),
  z.object({ type: z.literal('lose'), kind: z.string().min(1) }).strict(),
]);

/** Un tipo de unidad o edificio, o null: cualquiera. */
const AnyKindSchema = z.string().min(1).nullable().default(null);
const PlayerRefSchema = z.number().int().min(0).max(8);

/** Cuándo salta un trigger (src/sim/triggers.ts). */
const TriggerEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }).strict(),
  z
    .object({
      type: z.literal('time'),
      seconds: z.number().positive().max(36_000),
      repeat: z.boolean().default(false),
    })
    .strict(),
  z
    .object({
      type: z.literal('enterRegion'),
      region: IdSchema,
      player: PlayerRefSchema,
      kind: AnyKindSchema,
    })
    .strict(),
  z.object({ type: z.literal('unitDies'), player: PlayerRefSchema, kind: AnyKindSchema }).strict(),
  z
    .object({ type: z.literal('buildingBuilt'), player: PlayerRefSchema, kind: AnyKindSchema })
    .strict(),
  z
    .object({
      type: z.literal('resource'),
      player: PlayerRefSchema,
      resource: z.string().min(1),
      amount: z.number().int().min(1),
    })
    .strict(),
  z
    .object({ type: z.literal('variable'), name: IdSchema, op: CompareSchema, value: z.number() })
    .strict(),
  z.object({ type: z.literal('missionEnd'), result: z.enum(['victoria', 'derrota']) }).strict(),
]);

const TriggerConditionSchema = z.discriminatedUnion('type', [
  z
    .object({ type: z.literal('variable'), name: IdSchema, op: CompareSchema, value: z.number() })
    .strict(),
  z
    .object({
      type: z.literal('count'),
      player: PlayerRefSchema,
      kind: AnyKindSchema,
      region: IdSchema.nullable().default(null),
      op: CompareSchema,
      value: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      type: z.literal('resource'),
      player: PlayerRefSchema,
      resource: z.string().min(1),
      op: CompareSchema,
      value: z.number().int().min(0),
    })
    .strict(),
]);

const TriggerActionSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('spawn'),
      player: PlayerRefSchema,
      kind: z.string().min(1),
      count: z.number().int().min(1).max(MAX_SPAWN),
      region: IdSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('order'),
      player: PlayerRefSchema,
      kind: AnyKindSchema,
      from: IdSchema.nullable().default(null),
      to: IdSchema,
      attack: z.boolean().default(false),
    })
    .strict(),
  z.object({ type: z.literal('showObjective'), objective: IdSchema }).strict(),
  z.object({ type: z.literal('message'), text: z.string().min(1).max(300) }).strict(),
  z
    .object({
      type: z.literal('setVariable'),
      name: IdSchema,
      op: z.enum(['set', 'add']).default('set'),
      value: z.number(),
    })
    .strict(),
  z
    .object({
      type: z.literal('enableTrigger'),
      trigger: IdSchema,
      enabled: z.boolean().default(true),
    })
    .strict(),
  z.object({ type: z.literal('victory') }).strict(),
  z.object({ type: z.literal('defeat') }).strict(),
  z.object({ type: z.literal('dialog'), dialog: IdSchema }).strict(),
  z.object({ type: z.literal('cinematic'), cinematic: IdSchema }).strict(),
  z
    .object({
      type: z.literal('music'),
      music: MusicChoiceSchema,
      fade: MusicFadeSchema.default(2),
    })
    .strict(),
  z
    .object({
      type: z.literal('changeOwner'),
      player: PlayerRefSchema,
      kind: AnyKindSchema,
      region: IdSchema.nullable().default(null),
      to: PlayerRefSchema,
      buildings: z.boolean().default(false),
    })
    .strict(),
  z
    .object({
      type: z.literal('transform'),
      player: PlayerRefSchema,
      kind: z.string().min(1),
      region: IdSchema.nullable().default(null),
      to: z.string().min(1),
    })
    .strict(),
  z
    .object({
      type: z.literal('terrain'),
      region: IdSchema,
      terrain: z.string().length(1),
      from: z.string().length(1).nullable().default(null),
    })
    .strict(),
  z
    .object({
      type: z.literal('building'),
      player: PlayerRefSchema,
      kind: z.string().min(1),
      region: IdSchema,
    })
    .strict(),
  z.object({ type: z.literal('burn'), region: IdSchema }).strict(),
  z
    .object({
      type: z.literal('resources'),
      player: PlayerRefSchema,
      resource: z.string().min(1),
      amount: z.number().int().min(-100_000).max(100_000),
    })
    .strict(),
]);

/** Nombre estable del audio de una línea: `public/voces/<nombre>.m4a`. */
/** El nombre de una ilustración: `public/ilustraciones/<nombre>.jpg`. */
const IllustrationSchema = z
  .string()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones');

const VoiceSchema = z
  .string()
  .max(60)
  .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones')
  .nullable()
  .default(null);

/** Un diálogo: líneas de quién habla, qué dice y, si lo hay, su audio. */
const DialogSchema = z
  .object({
    id: IdSchema,
    name: z.string().max(80).default(''),
    lines: z
      .array(
        z
          .object({
            character: IdSchema,
            text: z.string().min(1).max(300),
            audio: VoiceSchema,
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

/** Segundo de la cinemática en que pasa algo (de décima en décima). */
const AtSchema = z.number().min(0).max(MAX_CINEMATIC_SECONDS);
/** Lo que dura algo en una cinemática (s). */
const DurationSchema = z.number().min(0).max(60);
/** Un punto del mapa (se comprueba que esté dentro al leer el mapa entero). */
const PointSchema = { x: z.number(), y: z.number() };

/** Lo que pasa en una cinemática (src/sim/cinematics.ts). */
const CinematicEventSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('camera'),
      at: AtSchema,
      duration: DurationSchema.default(0),
      ...PointSchema,
      zoom: z
        .number()
        .refine((z) => (CINEMATIC_ZOOMS as readonly number[]).includes(z), {
          message: `El zoom es uno de ${CINEMATIC_ZOOMS.join(', ')}`,
        })
        .default(1),
    })
    .strict(),
  z.object({ type: z.literal('show'), at: AtSchema, actor: IdSchema }).strict(),
  z.object({ type: z.literal('hide'), at: AtSchema, actor: IdSchema }).strict(),
  z
    .object({
      type: z.literal('move'),
      at: AtSchema,
      duration: DurationSchema,
      actor: IdSchema,
      ...PointSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('animate'),
      at: AtSchema,
      duration: DurationSchema,
      actor: IdSchema,
      anim: z.enum(CINEMATIC_ANIMS),
    })
    .strict(),
  z
    .object({
      type: z.literal('line'),
      at: AtSchema,
      duration: DurationSchema,
      character: IdSchema,
      text: z.string().min(1).max(300),
      audio: VoiceSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('fade'),
      at: AtSchema,
      duration: DurationSchema,
      to: z.number().min(0).max(1),
    })
    .strict(),
  z.object({ type: z.literal('sound'), at: AtSchema, sound: z.string().min(1) }).strict(),
  z
    .object({
      type: z.literal('explosion'),
      at: AtSchema,
      ...PointSchema,
      size: z.number().min(0.5).max(MAX_EXPLOSION_SIZE).default(1),
    })
    .strict(),
  z.object({ type: z.literal('music'), at: AtSchema, play: z.boolean() }).strict(),
  z
    .object({
      type: z.literal('track'),
      at: AtSchema,
      track: TrackIdSchema.nullable(),
      volume: TrackVolumeSchema.default(0.8),
      fade: MusicFadeSchema.default(1),
      duck: TrackVolumeSchema.default(1),
    })
    .strict(),
  z
    .object({
      type: z.literal('musicVolume'),
      at: AtSchema,
      duration: DurationSchema,
      to: TrackVolumeSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('image'),
      at: AtSchema,
      duration: DurationSchema,
      image: IllustrationSchema,
      effect: z.enum(CINEMATIC_IMAGE_EFFECTS).default('quieta'),
      fade: z.number().min(0).max(5).default(1),
    })
    .strict(),
]);

/** Una cinemática: sus actores (sprites de unidad que empiezan escondidos) y lo que pasa. */
const CinematicSchema = z
  .object({
    id: IdSchema,
    name: z.string().max(80).default(''),
    actors: z
      .array(
        z
          .object({
            id: IdSchema,
            kind: z.string().min(1),
            team: z.string().min(1).default('azul'),
            ...PointSchema,
            /** Hace de la tropa del mapa que tiene debajo, que se esconde mientras dura. */
            fromMap: z.boolean().default(false),
          })
          .strict(),
      )
      .max(20)
      .default([]),
    events: z.array(CinematicEventSchema).max(200).default([]),
  })
  .strict();

/** Un trigger: cuándo salta, qué tiene que cumplirse y qué hace. */
const TriggerSchema = z
  .object({
    id: IdSchema,
    name: z.string().max(80).default(''),
    enabled: z.boolean().default(true),
    once: z.boolean().default(true),
    event: TriggerEventSchema,
    conditions: z.array(TriggerConditionSchema).default([]),
    actions: z.array(TriggerActionSchema).default([]),
  })
  .strict();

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
  /** La raza de la que entrena, si no es la de su dueño (solo en el JSON). */
  race: z.string().min(1).optional(),
  /** La raza de quien lo levantó, si no es la de su dueño: solo cambia el dibujo (solo en el JSON). */
  look: z.string().min(1).optional(),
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
    /** Variables numéricas de los triggers, con su valor al empezar. */
    variables: z.record(IdSchema, z.number()).default({}),
    /** Triggers: eventos, condiciones y acciones (Fase 6). */
    triggers: z.array(TriggerSchema).default([]),
    /** Personajes de este mapa (además de los del juego, `src/data/characters.json`). */
    characters: z.array(CharacterSchema).default([]),
    /** Diálogos que lanzan los triggers. */
    dialogs: z.array(DialogSchema).default([]),
    /** Cinemáticas que lanzan los triggers. */
    cinematics: z.array(CinematicSchema).default([]),
    /** La música al empezar (los triggers la pueden cambiar): por defecto, la del juego. */
    music: MusicChoiceSchema.default({ kind: 'synth' }),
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
      if (o.type === 'variable' && !Object.hasOwn(map.variables, o.name)) {
        issue(`Variable "${o.name}" sin declarar`, ['objectives', k, 'name']);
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
    if (!catalog.races.some((r) => r.id === p.race)) {
      problems.push(`Jugador ${p.id}: raza desconocida "${p.race}"`);
    }
    if (p.age !== null && !catalog.ages.some((a) => a.id === p.age)) {
      problems.push(`Jugador ${p.id}: edad desconocida "${p.age}"`);
    }
    for (const id of Object.keys(p.resources ?? {})) {
      if (!catalog.resources.some((r) => r.id === id)) {
        problems.push(`Jugador ${p.id}: recurso desconocido "${id}"`);
      }
    }
    for (const id of p.bans ?? []) {
      if (!catalog.units[id]) problems.push(`Jugador ${p.id}: tropa desconocida "${id}"`);
    }
  }
  for (const b of map.buildings) {
    for (const race of [b.race, b.look]) {
      if (race !== undefined && !catalog.races.some((r) => r.id === race)) {
        problems.push(`Edificio en (${b.x}, ${b.y}): raza desconocida "${race}"`);
      }
    }
  }
  for (const p of objectProblems(map, catalog)) problems.push(p.text);
  checkMission(map, catalog, problems);
  checkTriggers(map, catalog, problems);
  checkDialogs(map, catalog, problems);
  checkCinematics(map, catalog, problems);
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
  // Las de lo que se pisa (la carne, los asentamientos): nada más encima, salvo unidades.
  const ground = new Map<number, { label: string; ref: ObjectRef }>();
  const occupy = (
    ref: ObjectRef,
    label: string,
    size: readonly [number, number],
    x: number,
    y: number,
    // Edificios, en lo que se puede construir; nodos, en tierra; muelles y peces, en el agua.
    where: 'build' | 'land' | 'water',
    walkable = false,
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
        const other = taken.get(i + j * map.width) ?? ground.get(i + j * map.width);
        if (other) {
          problems.push({
            text: `${label} pisa ${other.label} en (${i}, ${j})`,
            refs: [ref, other.ref],
          });
          return;
        }
      }
    }
    const cells = walkable ? ground : taken;
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) cells.set(i + j * map.width, { label, ref });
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
  // Un asentamiento con un centro urbano justo encima: ya está ocupado (en la partida no sale).
  const settled = (n: { kind: string; x: number; y: number }) =>
    map.buildings.some((b) => {
      const type = catalog.buildings[b.kind];
      const size = catalog.nodes[n.kind]?.size;
      return (
        type?.settlement &&
        b.x === n.x &&
        b.y === n.y &&
        type.size[0] === size?.[0] &&
        type.size[1] === size?.[1]
      );
    });
  map.nodes.forEach((n, index) => {
    const ref: ObjectRef = { list: 'nodes', index };
    const type = catalog.nodes[n.kind];
    if (!type) problems.push({ text: `Nodo ${index}: tipo desconocido "${n.kind}"`, refs: [ref] });
    else if (!(type.settlement && settled(n))) {
      const where = type.water ? 'water' : 'land';
      occupy(ref, `Nodo ${index} (${n.kind})`, type.size, n.x, n.y, where, !type.blocking);
    }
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
    } else if (u.owner === 0 && !type.animal && !type.pet) {
      problems.push({
        text: `${label}: solo los animales y las mascotas pueden ser de la naturaleza (dueño 0)`,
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
    if (o.type === 'units' && !catalog.units[o.kind]) {
      problems.push(`${label}: unidad desconocida "${o.kind}"`);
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

/** Lo que nombran los triggers existe: jugadores, regiones, tipos, recursos, variables, objetivos y triggers. */
function checkTriggers(map: MapFile, catalog: Catalog, problems: string[]): void {
  const players = new Set([0, ...map.players.map((p) => p.id)]);
  const regions = new Set(map.regions.map((r) => r.id));
  const variables = new Set(Object.keys(map.variables));
  const objectives = new Set(map.objectives.map((o) => o.id));
  const triggers = map.triggers.map((t) => t.id);
  if (new Set(triggers).size !== triggers.length) problems.push('Hay triggers con el mismo id');
  const shown = new Set<string>();
  for (const t of map.triggers) {
    const label = `Trigger "${t.id}"`;
    const player = (id: number) => {
      if (!players.has(id)) problems.push(`${label}: jugador ${id} desconocido`);
    };
    const region = (id: string | null) => {
      if (id !== null && !regions.has(id)) problems.push(`${label}: región "${id}" desconocida`);
    };
    const kind = (id: string | null, what: 'unit' | 'any') => {
      if (id === null) return;
      const ok = what === 'unit' ? catalog.units[id] : (catalog.units[id] ?? catalog.buildings[id]);
      if (!ok) problems.push(`${label}: tipo desconocido "${id}"`);
    };
    const resource = (id: string) => {
      if (!catalog.resources.some((r) => r.id === id)) {
        problems.push(`${label}: recurso desconocido "${id}"`);
      }
    };
    const variable = (name: string) => {
      if (!variables.has(name)) problems.push(`${label}: variable "${name}" sin declarar`);
    };
    const e = t.event;
    if (e.type === 'enterRegion') {
      region(e.region);
      player(e.player);
      kind(e.kind, 'unit');
    } else if (e.type === 'unitDies') {
      player(e.player);
      kind(e.kind, 'unit');
    } else if (e.type === 'buildingBuilt') {
      player(e.player);
      if (e.kind !== null && !catalog.buildings[e.kind]) {
        problems.push(`${label}: edificio desconocido "${e.kind}"`);
      }
    } else if (e.type === 'resource') {
      player(e.player);
      resource(e.resource);
    } else if (e.type === 'variable') {
      variable(e.name);
    }
    for (const c of t.conditions) {
      if (c.type === 'variable') variable(c.name);
      else if (c.type === 'resource') {
        player(c.player);
        resource(c.resource);
      } else {
        player(c.player);
        kind(c.kind, 'any');
        region(c.region);
      }
    }
    for (const a of t.actions) {
      if (a.type === 'spawn') {
        player(a.player);
        kind(a.kind, 'unit');
        region(a.region);
        const type = catalog.units[a.kind];
        if (a.player === 0 && type && !type.animal && !type.pet) {
          problems.push(`${label}: solo los animales y las mascotas pueden ser de la naturaleza`);
        }
      } else if (a.type === 'order') {
        player(a.player);
        kind(a.kind, 'unit');
        region(a.from);
        region(a.to);
      } else if (a.type === 'showObjective') {
        if (!objectives.has(a.objective)) {
          problems.push(`${label}: objetivo "${a.objective}" desconocido`);
        }
        shown.add(a.objective);
      } else if (a.type === 'setVariable') {
        variable(a.name);
      } else if (a.type === 'enableTrigger' && !triggers.includes(a.trigger)) {
        problems.push(`${label}: trigger "${a.trigger}" desconocido`);
      } else if (a.type === 'dialog' && !map.dialogs.some((d) => d.id === a.dialog)) {
        problems.push(`${label}: diálogo "${a.dialog}" desconocido`);
      } else if (a.type === 'cinematic' && !map.cinematics.some((c) => c.id === a.cinematic)) {
        problems.push(`${label}: cinemática "${a.cinematic}" desconocida`);
      } else if (a.type === 'changeOwner') {
        player(a.player);
        player(a.to);
        kind(a.kind, 'any');
        region(a.region);
        if (a.to === 0) problems.push(`${label}: no se puede pasar al bando de la naturaleza`);
        else if (a.to === a.player) problems.push(`${label}: cambia de bando al mismo jugador`);
      } else if (a.type === 'transform') {
        player(a.player);
        kind(a.kind, 'unit');
        kind(a.to, 'unit');
        region(a.region);
        const [from, to] = [catalog.units[a.kind], catalog.units[a.to]];
        if (a.kind === a.to) problems.push(`${label}: transforma una unidad en la misma`);
        else if (from && to && from.domain !== to.domain) {
          problems.push(`${label}: ${from.name} y ${to.name} no van por el mismo sitio`);
        }
      } else if (a.type === 'terrain') {
        region(a.region);
        for (const c of a.from === null ? [a.terrain] : [a.terrain, a.from]) {
          if (!catalog.terrains[c]) {
            problems.push(`${label}: terreno desconocido "${c}"`);
          }
        }
        if (a.from === a.terrain) problems.push(`${label}: cambia un terreno por el mismo`);
      } else if (a.type === 'building') {
        player(a.player);
        region(a.region);
        if (!catalog.buildings[a.kind]) problems.push(`${label}: edificio desconocido "${a.kind}"`);
        else if (a.player === 0)
          problems.push(`${label}: los edificios no pueden ser de la naturaleza`);
        else {
          const r = map.regions.find((g) => g.id === a.region);
          const [w, h] = catalog.buildings[a.kind]!.size;
          if (r && (r.width < w || r.height < h)) {
            problems.push(`${label}: ${catalog.buildings[a.kind]!.name} no cabe en la región`);
          }
        }
      } else if (a.type === 'burn') {
        region(a.region);
      } else if (a.type === 'resources') {
        player(a.player);
        resource(a.resource);
        if (a.player === 0) problems.push(`${label}: la naturaleza no tiene recursos`);
        if (a.amount === 0) problems.push(`${label}: da 0 de ${a.resource}`);
      }
    }
  }
  for (const o of map.objectives) {
    if (o.hidden && !shown.has(o.id)) {
      problems.push(`Objetivo "${o.id}": está escondido y ningún trigger lo enseña`);
    }
  }
}

/** Personajes y diálogos: ids sin repetir, quien habla existe y los retratos se pueden dibujar. */
function checkDialogs(map: MapFile, catalog: Catalog, problems: string[]): void {
  const ids = map.characters.map((c) => c.id);
  if (new Set(ids).size !== ids.length) problems.push('Hay personajes con el mismo id');
  for (const c of map.characters) {
    if (CHARACTERS.some((g) => g.id === c.id)) {
      problems.push(`Personaje "${c.id}": ya hay uno del juego con ese id`);
    }
    if (c.portrait && 'unit' in c.portrait) {
      if (!catalog.units[c.portrait.unit]) {
        problems.push(`Personaje "${c.id}": unidad desconocida "${c.portrait.unit}"`);
      }
      if (!TEAMS.some((t) => t.id === (c.portrait as { team: string }).team)) {
        problems.push(`Personaje "${c.id}": color desconocido "${c.portrait.team}"`);
      }
    }
  }
  const dialogs = map.dialogs.map((d) => d.id);
  if (new Set(dialogs).size !== dialogs.length) problems.push('Hay diálogos con el mismo id');
  const known = new Set([...ids, ...CHARACTERS.map((c) => c.id)]);
  for (const d of map.dialogs) {
    d.lines.forEach((line, k) => {
      if (!known.has(line.character)) {
        problems.push(
          `Diálogo "${d.id}", línea ${k + 1}: personaje "${line.character}" desconocido`,
        );
      }
    });
  }
}

/**
 * Cinemáticas: ids sin repetir, actores de tipos y colores que existen, puntos
 * dentro del mapa, quien habla existe, sonidos del juego y que no pasen del máximo.
 */
function checkCinematics(map: MapFile, catalog: Catalog, problems: string[]): void {
  const ids = map.cinematics.map((c) => c.id);
  if (new Set(ids).size !== ids.length) problems.push('Hay cinemáticas con el mismo id');
  const speakers = new Set([...map.characters, ...CHARACTERS].map((c) => c.id));
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x <= map.width && y <= map.height;
  for (const c of map.cinematics) {
    const label = `Cinemática "${c.id}"`;
    const actors = c.actors.map((a) => a.id);
    if (new Set(actors).size !== actors.length) problems.push(`${label}: actores con el mismo id`);
    for (const a of c.actors) {
      if (!catalog.units[a.kind]) problems.push(`${label}: unidad desconocida "${a.kind}"`);
      if (!TEAMS.some((t) => t.id === a.team))
        problems.push(`${label}: color desconocido "${a.team}"`);
      if (!inside(a.x, a.y)) problems.push(`${label}: el actor "${a.id}" está fuera del mapa`);
    }
    c.events.forEach((e, k) => {
      const at = `${label}, evento ${k + 1}`;
      if ('actor' in e && !actors.includes(e.actor)) {
        problems.push(`${at}: actor "${e.actor}" desconocido`);
      }
      if (
        (e.type === 'camera' || e.type === 'move' || e.type === 'explosion') &&
        !inside(e.x, e.y)
      ) {
        problems.push(`${at}: el punto está fuera del mapa`);
      }
      if (e.type === 'line' && !speakers.has(e.character)) {
        problems.push(`${at}: personaje "${e.character}" desconocido`);
      }
      if (e.type === 'sound' && !AUDIO.sounds[e.sound]) {
        problems.push(`${at}: sonido "${e.sound}" desconocido`);
      }
    });
    if (cinematicLength(c) > MAX_CINEMATIC_SECONDS) {
      problems.push(`${label}: dura más de ${MAX_CINEMATIC_SECONDS} s`);
    }
  }
}

/** Los triggers del mapa, o null si no tiene. */
export function scriptOf(map: MapFile): ScriptSetup | null {
  if (map.triggers.length === 0) return null;
  return {
    player: map.players[0]?.id ?? 1,
    triggers: map.triggers.map((t) => ({
      ...t,
      event: { ...t.event },
      conditions: t.conditions.map((c) => ({ ...c })),
      actions: t.actions.map(copyAction),
    })),
    variables: { ...map.variables },
    regions: map.regions.map((r) => ({ ...r })),
    characters: map.characters.map((c) => ({ ...c, portrait: c.portrait && { ...c.portrait } })),
    dialogs: map.dialogs.map((d) => ({ ...d, lines: d.lines.map((l) => ({ ...l })) })),
    cinematics: map.cinematics.map(copyCinematic),
  };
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
/**
 * Las edades que ya ha pasado quien empieza en `age` (en orden, sin la primera,
 * que no se investiga): son tecnologías, como al avanzar en la partida.
 */
export function startingAges(age: string | null, catalog: Catalog = CATALOG): string[] {
  const index = age === null ? 0 : catalog.ages.findIndex((a) => a.id === age);
  return catalog.ages.slice(1, Math.max(index, 0) + 1).map((a) => a.id);
}

/** Un jugador del mapa tal como lo crea la simulación: su edad de inicio, en tecnologías. */
export function playerSetup(
  p: MapFile['players'][number],
  catalog: Catalog = CATALOG,
): PlayerSetup {
  const { age, ...rest } = p;
  return { ...rest, techs: startingAges(age, catalog) };
}

export function mapToWorldOptions(map: MapFile, seed: number): WorldOptions {
  return {
    seed,
    map: toMapState(map),
    players: map.players.map((p) => playerSetup(p)),
    units: map.units.map((u) => ({ ...u })),
    buildings: map.buildings.map((b) => ({ ...b })),
    nodes: map.nodes.map((n) => ({ ...n })),
    fog: map.fog,
    mission: missionOf(map),
    script: scriptOf(map),
    music: { ...map.music },
  };
}
