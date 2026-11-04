import { z } from 'zod';
import { type Catalog, CATALOG } from './catalog';
import { IdSchema } from './ids';
import rawVillage from './village.json';

z.config(z.locales.es());

/** Recursos por id (comida, madera, oro). */
const AmountsSchema = z.record(z.string(), z.number().int().min(0));

/** Un nivel de un edificio de la aldea: lo que cuesta llegar a él y lo que da. */
const LevelSchema = z
  .object({
    /** Lo que cuesta construirlo (el nivel 1) o mejorarlo a este nivel. */
    cost: AmountsSchema,
    /** Lo que produce en cada jornada. */
    produce: AmountsSchema.optional(),
    /** Hasta cuánto se guarda de cada recurso (el almacén). */
    storage: z.number().int().positive().optional(),
    /** Parte de lo producido en cada jornada que se convierte en respeto (el mercado). */
    respect: z.number().min(0).max(1).optional(),
    /**
     * Tienda de guerra: lo que ganan sus tropas en las misiones (el ataque se
     * multiplica, la armadura se suma) y, si lo dice, el material de su equipo.
     */
    bonus: z
      .object({
        attack: z.number().min(1).max(2).default(1),
        armor: z.number().min(0).max(0.5).default(0),
        material: z.string().min(1).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const VillageBuildingSchema = z
  .object({
    id: IdSchema,
    name: z.string().min(1).max(60),
    /** Explicación corta para el panel del edificio. */
    help: z.string().max(200).default(''),
    /** Dibujo (id de sprite de un edificio, recurso o unidad del juego). */
    sprite: z.string().min(1),
    size: z.tuple([z.number().int().min(1).max(5), z.number().int().min(1).max(5)]),
    /** Solo uno en la aldea. */
    unique: z.boolean().default(false),
    /** Nivel de la casa del héroe desde el que se puede construir (sin él, desde el 1). */
    requires: z.number().int().min(1).max(5).default(1),
    /** Tienda de guerra: las clases de unidad (combat.json) que mejora. */
    shop: z.array(z.string().min(1)).optional(),
    levels: z.array(LevelSchema).min(1).max(5),
  })
  .strict();

/** Un personaje del respeto: con tanto respeto, se puede entrenar en lugar de una tropa. */
const CharacterUnlockSchema = z
  .object({
    respect: z.number().int().positive(),
    /** Unidad del personaje (src/data/units.json). */
    unit: IdSchema,
    name: z.string().min(1).max(40),
    /** Tropa a la que sustituye al entrenarla. */
    replaces: IdSchema,
  })
  .strict();

export const VillageDataSchema = z
  .object({
    /** Lado del mapa de la aldea (casillas). */
    size: z.number().int().min(16).max(64),
    /** Hasta cuánto se guarda de cada recurso sin almacén. */
    storage: z.number().int().positive(),
    /**
     * Misiones que tendrá el juego entero (todas las campañas): con ellas, una
     * aldea normal tiene que llegar al último personaje (lo comprueba un test).
     */
    fullGameMissions: z.number().int().positive(),
    start: z
      .object({
        resources: AmountsSchema,
        buildings: z.array(z.object({ kind: IdSchema, x: z.number().int(), y: z.number().int() })),
      })
      .strict(),
    buildings: z.array(VillageBuildingSchema).min(1),
    /** De menos a más respeto. */
    characters: z.array(CharacterUnlockSchema),
  })
  .strict();

export type VillageData = z.infer<typeof VillageDataSchema>;
export type VillageBuildingType = VillageData['buildings'][number];

/**
 * Lee y comprueba los datos de la aldea: el esquema y que todo encaja con el
 * catálogo (recursos, clases, tropas que se sustituyen) y entre sí (la casa del
 * héroe, los edificios del principio dentro del mapa, umbrales de menos a más).
 */
export function parseVillageData(raw: unknown, catalog: Catalog = CATALOG): VillageData {
  const data = VillageDataSchema.parse(raw);
  const problems: string[] = [];
  const resources = new Set(catalog.resources.map((r) => r.id));
  const classes = new Set(catalog.combat.classes.map((c) => c.id));
  const kinds = new Map(data.buildings.map((b) => [b.id, b]));
  if (kinds.size !== data.buildings.length) problems.push('hay edificios repetidos');
  const house = kinds.get(HOUSE);
  if (!house) problems.push(`falta la casa del héroe (${HOUSE})`);
  const houseLevels = house?.levels.length ?? 1;
  const amounts = (where: string, values: Readonly<Record<string, number>> | undefined) => {
    for (const id of Object.keys(values ?? {})) {
      if (!resources.has(id)) problems.push(`${where}: no hay recurso «${id}»`);
    }
  };
  amounts('inicio', data.start.resources);
  for (const b of data.buildings) {
    for (const level of b.levels) {
      const material = level.bonus?.material;
      if (material && !catalog.materials[material])
        problems.push(`${b.id}: no hay material «${material}»`);
    }
    if (b.requires > houseLevels) problems.push(`${b.id}: pide un nivel de casa que no hay`);
    for (const c of b.shop ?? [])
      if (!classes.has(c)) problems.push(`${b.id}: no hay clase «${c}»`);
    b.levels.forEach((level, k) => {
      amounts(`${b.id}, nivel ${k + 1}`, level.cost);
      amounts(`${b.id}, nivel ${k + 1}`, level.produce);
    });
  }
  for (const s of data.start.buildings) {
    const type = kinds.get(s.kind);
    if (!type) problems.push(`inicio: no hay edificio «${s.kind}»`);
    else if (s.x < 0 || s.y < 0 || s.x + type.size[0] > data.size || s.y + type.size[1] > data.size)
      problems.push(`inicio: ${s.kind} se sale del mapa`);
  }
  if (!data.start.buildings.some((s) => s.kind === HOUSE)) {
    problems.push('inicio: la aldea empieza sin casa del héroe');
  }
  data.characters.forEach((c, k) => {
    if (!catalog.units[c.replaces])
      problems.push(`personaje ${c.unit}: no hay tropa «${c.replaces}»`);
    if (!catalog.units[c.unit]) problems.push(`personaje ${c.unit}: no hay esa unidad`);
    if (k > 0 && c.respect <= data.characters[k - 1]!.respect)
      problems.push('los personajes van de menos a más respeto');
  });
  if (problems.length > 0) throw new Error(`Datos de la aldea: ${problems.join('; ')}`);
  return data;
}

/** El edificio central: su nivel es el de la aldea. */
export const HOUSE = 'casa-heroe';

/** Los datos de la aldea del juego (`src/data/village.json`). */
export const VILLAGE: VillageData = parseVillageData(rawVillage);
