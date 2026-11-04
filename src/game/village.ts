import { z } from 'zod';
import { type Catalog, CATALOG } from '../data/catalog';
import { IdSchema } from '../data/ids';
import { migrate, type Migration } from '../data/migrations';
import { HOUSE, type VillageBuildingType, type VillageData } from '../data/village';
import type { TechEffect } from '../sim/rules';

/**
 * La aldea del jugador (docs/VILLAGE_DESIGN.md): todo con funciones puras y sin
 * la hora, como la simulación. Se guarda versionada y con migraciones.
 */

export const VILLAGE_FORMAT = 'age-of-serrano/aldea';
export const VILLAGE_VERSION = 1;

/** Migraciones del estado de la aldea: VILLAGE_MIGRATIONS[n] convierte de n a n + 1. */
export const VILLAGE_MIGRATIONS: Readonly<Record<number, Migration>> = {};

const PlacedSchema = z
  .object({
    id: z.number().int().positive(),
    kind: IdSchema,
    x: z.number().int().min(0),
    y: z.number().int().min(0),
    level: z.number().int().min(1).max(5),
  })
  .strict();

export const VillageStateSchema = z
  .object({
    format: z.literal(VILLAGE_FORMAT),
    version: z.literal(VILLAGE_VERSION),
    /** Jornadas sin recoger: cada misión ganada desde la última visita es una. */
    days: z.number().int().min(0),
    /** Misiones ganadas (de todas las campañas) ya contadas como jornadas. */
    wins: z.number().int().min(0),
    resources: z.record(z.string(), z.number().int().min(0)),
    /** Solo sube: no se gasta. */
    respect: z.number().int().min(0),
    buildings: z.array(PlacedSchema),
    nextId: z.number().int().positive(),
    /** Qué se entrena en las misiones en lugar de cada tropa: el personaje elegido (por id). */
    choices: z.record(z.string(), IdSchema).default({}),
  })
  .strict();

export type VillageState = z.infer<typeof VillageStateSchema>;
export type PlacedBuilding = VillageState['buildings'][number];

/** La aldea de quien empieza: los recursos y los edificios del principio. */
export function newVillage(data: VillageData): VillageState {
  return {
    format: VILLAGE_FORMAT,
    version: VILLAGE_VERSION,
    days: 0,
    wins: 0,
    resources: { ...data.start.resources },
    respect: 0,
    buildings: data.start.buildings.map((b, k) => ({ id: k + 1, ...b, level: 1 })),
    nextId: data.start.buildings.length + 1,
    choices: {},
  };
}

/** Lee una aldea guardada: la migra y la comprueba. Falla con el problema en español. */
export function parseVillageState(raw: unknown): VillageState {
  const doc = migrate(raw, VILLAGE_VERSION, VILLAGE_MIGRATIONS, 'Aldea');
  const parsed = VillageStateSchema.safeParse(doc);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`Aldea: ${issue?.path.join('.') || 'aldea'}: ${issue?.message ?? 'no válida'}`);
  }
  return parsed.data;
}

function typeOf(data: VillageData, kind: string): VillageBuildingType | undefined {
  return data.buildings.find((b) => b.id === kind);
}

/** Nivel de la casa del héroe (el de la aldea); 0 si no la hay. */
export function villageLevel(state: VillageState): number {
  return state.buildings.find((b) => b.kind === HOUSE)?.level ?? 0;
}

/**
 * Cuenta las misiones ganadas: las que haya de más desde la última vez son
 * jornadas nuevas, que se recogen al entrar.
 */
export function addWins(state: VillageState, totalWins: number): VillageState {
  if (totalWins <= state.wins) return state;
  return { ...state, days: state.days + (totalWins - state.wins), wins: totalWins };
}

/** Hasta cuánto se guarda de cada recurso: el del almacén o, sin él, el de siempre. */
export function storageOf(state: VillageState, data: VillageData): number {
  let storage = data.storage;
  for (const b of state.buildings) {
    const level = typeOf(data, b.kind)?.levels[b.level - 1];
    if (level?.storage) storage = Math.max(storage, level.storage);
  }
  return storage;
}

/** Lo que dan los edificios en una jornada, por recurso, y la parte que va al respeto. */
export function dailyYield(
  state: VillageState,
  data: VillageData,
): { produce: Record<string, number>; respectRate: number } {
  const produce: Record<string, number> = {};
  let respectRate = 0;
  for (const b of state.buildings) {
    const level = typeOf(data, b.kind)?.levels[b.level - 1];
    for (const [id, amount] of Object.entries(level?.produce ?? {})) {
      produce[id] = (produce[id] ?? 0) + amount;
    }
    respectRate = Math.max(respectRate, level?.respect ?? 0);
  }
  return { produce, respectRate };
}

/** "Desde tu última visita: +120 de oro…": lo que dan las jornadas sin recoger. */
export interface Harvest {
  days: number;
  resources: Record<string, number>;
  respect: number;
}

/** Recursos convertidos por el mercado que dan un punto de respeto. */
export const RESOURCES_PER_RESPECT = 2;

/**
 * Recoge las jornadas sin recoger. En cada una, el mercado convierte en respeto
 * su parte de lo producido (un punto por cada `RESOURCES_PER_RESPECT` recursos)
 * y el resto va al almacén, sin pasar de lo que cabe.
 */
export function collect(
  state: VillageState,
  data: VillageData,
): { state: VillageState; harvest: Harvest } {
  const { produce, respectRate } = dailyYield(state, data);
  const storage = storageOf(state, data);
  const resources = { ...state.resources };
  const gained: Record<string, number> = {};
  let respect = state.respect;
  let converted = 0;
  for (let day = 0; day < state.days; day++) {
    for (const [id, amount] of Object.entries(produce)) {
      const toRespect = Math.round(amount * respectRate);
      converted += toRespect;
      const before = resources[id] ?? 0;
      resources[id] = Math.min(storage, before + amount - toRespect);
      gained[id] = (gained[id] ?? 0) + (resources[id] - before);
    }
  }
  const respectGained = Math.floor(converted / RESOURCES_PER_RESPECT);
  respect += respectGained;
  return {
    state: { ...state, days: 0, resources, respect },
    harvest: { days: state.days, resources: gained, respect: respectGained },
  };
}

/** ¿Hay bastante? */
function affords(
  resources: Readonly<Record<string, number>>,
  cost: Readonly<Record<string, number>>,
) {
  return Object.entries(cost).every(([id, amount]) => (resources[id] ?? 0) >= amount);
}

function pay(
  resources: Readonly<Record<string, number>>,
  cost: Readonly<Record<string, number>>,
): Record<string, number> {
  const left = { ...resources };
  for (const [id, amount] of Object.entries(cost)) left[id] = (left[id] ?? 0) - amount;
  return left;
}

/** ¿Cabe un edificio de ese tamaño en (x, y) sin salirse ni pisar a otro (salvo a `ignore`)? */
export function fits(
  state: VillageState,
  data: VillageData,
  size: readonly [number, number],
  x: number,
  y: number,
  ignore = 0,
): boolean {
  if (x < 0 || y < 0 || x + size[0] > data.size || y + size[1] > data.size) return false;
  return state.buildings.every((b) => {
    if (b.id === ignore) return true;
    const s = typeOf(data, b.kind)?.size ?? [1, 1];
    return x + size[0] <= b.x || b.x + s[0] <= x || y + size[1] <= b.y || b.y + s[1] <= y;
  });
}

/** Por qué no se puede construir ese edificio ahí (en español), o null si se puede. */
export function buildProblem(
  state: VillageState,
  data: VillageData,
  kind: string,
  x: number,
  y: number,
): string | null {
  const type = typeOf(data, kind);
  if (!type) return 'ese edificio no existe';
  if (type.unique && state.buildings.some((b) => b.kind === kind)) return 'ya lo tienes';
  if (villageLevel(state) < type.requires) {
    return `necesita la casa del héroe a nivel ${type.requires}`;
  }
  if (!affords(state.resources, type.levels[0]!.cost)) return 'no tienes bastantes recursos';
  if (!fits(state, data, type.size, x, y)) return 'no cabe ahí';
  return null;
}

/** Construye (al momento: se paga y ya está). Si no se puede, la aldea queda igual. */
export function build(
  state: VillageState,
  data: VillageData,
  kind: string,
  x: number,
  y: number,
): VillageState {
  if (buildProblem(state, data, kind, x, y) !== null) return state;
  const cost = typeOf(data, kind)!.levels[0]!.cost;
  return {
    ...state,
    resources: pay(state.resources, cost),
    buildings: [...state.buildings, { id: state.nextId, kind, x, y, level: 1 }],
    nextId: state.nextId + 1,
  };
}

/** Por qué no se puede mejorar ese edificio (en español), o null si se puede. */
export function upgradeProblem(state: VillageState, data: VillageData, id: number): string | null {
  const b = state.buildings.find((p) => p.id === id);
  const type = b ? typeOf(data, b.kind) : undefined;
  if (!b || !type) return 'ese edificio no existe';
  if (b.level >= type.levels.length) return 'ya está al máximo';
  // Ninguno pasa del nivel de la casa (la casa, claro, sí).
  if (b.kind !== HOUSE && b.level >= villageLevel(state)) {
    return `necesita la casa del héroe a nivel ${b.level + 1}`;
  }
  if (!affords(state.resources, type.levels[b.level]!.cost)) return 'no tienes bastantes recursos';
  return null;
}

/** Mejora un nivel (al momento). Si no se puede, la aldea queda igual. */
export function upgrade(state: VillageState, data: VillageData, id: number): VillageState {
  if (upgradeProblem(state, data, id) !== null) return state;
  const b = state.buildings.find((p) => p.id === id)!;
  const cost = typeOf(data, b.kind)!.levels[b.level]!.cost;
  return {
    ...state,
    resources: pay(state.resources, cost),
    buildings: state.buildings.map((p) => (p.id === id ? { ...p, level: p.level + 1 } : p)),
  };
}

/** Lo cambia de sitio, si cabe. Si no, la aldea queda igual. */
export function move(
  state: VillageState,
  data: VillageData,
  id: number,
  x: number,
  y: number,
): VillageState {
  const b = state.buildings.find((p) => p.id === id);
  const type = b ? typeOf(data, b.kind) : undefined;
  if (!b || !type || !fits(state, data, type.size, x, y, id)) return state;
  return { ...state, buildings: state.buildings.map((p) => (p.id === id ? { ...p, x, y } : p)) };
}

/** Los personajes desbloqueados con el respeto que hay, en orden. */
export function unlockedCharacters(
  state: Pick<VillageState, 'respect'>,
  data: VillageData,
): VillageData['characters'] {
  return data.characters.filter((c) => state.respect >= c.respect);
}

/** El siguiente personaje por desbloquear y cuánto respeto le falta, o null si están todos. */
export function nextCharacter(
  state: Pick<VillageState, 'respect'>,
  data: VillageData,
): { character: VillageData['characters'][number]; missing: number } | null {
  const character = data.characters.find((c) => state.respect < c.respect);
  return character ? { character, missing: character.respect - state.respect } : null;
}

/**
 * Elige qué se entrena en las misiones en lugar de `replaces`: el personaje (si
 * está desbloqueado) o, con null, la tropa normal.
 */
export function choose(
  state: VillageState,
  data: VillageData,
  replaces: string,
  character: string | null,
): VillageState {
  const choices = { ...state.choices };
  if (character === null) {
    delete choices[replaces];
  } else {
    const unlocked = unlockedCharacters(state, data).some(
      (c) => c.unit === character && c.replaces === replaces,
    );
    if (!unlocked) return state;
    choices[replaces] = character;
  }
  return { ...state, choices };
}

/** Nivel de la tienda de guerra de ese tipo (0 si no la hay). */
export function shopLevel(state: VillageState, kind: string): number {
  return state.buildings.find((b) => b.kind === kind)?.level ?? 0;
}

/** Lo que la aldea le da al jugador en las misiones de campaña. */
export interface VillageBonus {
  /** Mejoras de las tiendas de guerra, como tecnologías ya investigadas. */
  bonuses: TechEffect[];
  /** Tropas cambiadas por el personaje del respeto elegido (tropa → personaje). */
  swaps: Record<string, string>;
}

/**
 * Las mejoras de cada tienda de guerra según su nivel (para las tropas de sus
 * clases, sin los héroes) y los personajes elegidos que siguen desbloqueados.
 */
export function villageBonus(
  state: VillageState,
  data: VillageData,
  catalog: Catalog = CATALOG,
): VillageBonus {
  const bonuses: TechEffect[] = [];
  for (const type of data.buildings) {
    const bonus = type.levels[shopLevel(state, type.id) - 1]?.bonus;
    if (!type.shop || !bonus) continue;
    const units = Object.values(catalog.units)
      .filter((u) => !u.hero && u.classes.some((c) => type.shop!.includes(c)))
      .map((u) => u.id);
    if (units.length === 0) continue;
    if (bonus.attack !== 1) bonuses.push({ type: 'attack', multiply: bonus.attack, units });
    if (bonus.armor > 0) bonuses.push({ type: 'armor', add: bonus.armor, units });
    if (bonus.material) bonuses.push({ type: 'equipment', material: bonus.material, units });
  }
  const unlocked = unlockedCharacters(state, data);
  const swaps: Record<string, string> = {};
  for (const [replaces, unit] of Object.entries(state.choices)) {
    if (unlocked.some((c) => c.replaces === replaces && c.unit === unit)) swaps[replaces] = unit;
  }
  return { bonuses, swaps };
}

/** El primer sitio libre para un edificio de ese tamaño, en espiral desde la casa; null si no cabe. */
export function freeSpot(
  state: VillageState,
  data: VillageData,
  size: readonly [number, number],
): { x: number; y: number } | null {
  const house = state.buildings.find((b) => b.kind === HOUSE);
  const cx = house?.x ?? Math.floor(data.size / 2);
  const cy = house?.y ?? Math.floor(data.size / 2);
  for (let r = 0; r < data.size; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        // Un hueco de una casilla alrededor, para que se pueda pasar entre edificios.
        const x = cx + dx * 4;
        const y = cy + dy * 4;
        if (fits(state, data, size, x, y)) return { x, y };
      }
    }
  }
  return null;
}
