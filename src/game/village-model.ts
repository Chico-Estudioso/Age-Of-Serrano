import type { Catalog } from '../data/catalog';
import { HOUSE, type VillageData } from '../data/village';
import { iconUrl } from './hud-model';
import {
  buildProblem,
  dailyYield,
  fits,
  type Harvest,
  nextCharacter,
  storageOf,
  upgradeProblem,
  type VillageState,
  villageLevel,
} from './village';

/** Una cantidad de un recurso, con su icono. */
export interface AmountView {
  id: string;
  name: string;
  amount: number;
  icon: string;
}

/** Un edificio que se puede (o no) construir, en la lista de construir. */
export interface BuildOption {
  kind: string;
  name: string;
  help: string;
  cost: AmountView[];
  /** Por qué no se puede (aunque haya sitio), o null. */
  problem: string | null;
}

/** El edificio elegido, en el panel. */
export interface SelectedView {
  id: number;
  kind: string;
  name: string;
  level: number;
  maxLevel: number;
  help: string;
  /** Lo que da cada jornada ("160 comida", "10 % al respeto"…). */
  yields: string[];
  /** Lo que cuesta el siguiente nivel, o null si ya está al máximo. */
  upgradeCost: AmountView[] | null;
  upgradeProblem: string | null;
  /** La casa del héroe no se mueve (es el centro). */
  movable: boolean;
}

/** Un personaje del respeto, desbloqueado o no, y si se entrena en lugar de su tropa. */
export interface CharacterView {
  unit: string;
  name: string;
  replaces: string;
  replacesName: string;
  respect: number;
  unlocked: boolean;
  chosen: boolean;
}

export interface VillageView {
  level: number;
  resources: AmountView[];
  storage: number;
  respect: number;
  /** "Faltan 40 de respeto para Cerbero", o null si están todos. */
  nextUnlock: string | null;
  /** Lo que hay por recoger (jornadas sin recoger), o null si nada. */
  pending: number;
  buildings: { id: number; label: string; selected: boolean }[];
  build: BuildOption[];
  selected: SelectedView | null;
  characters: CharacterView[];
}

function amounts(catalog: Catalog, values: Readonly<Record<string, number>>): AmountView[] {
  return catalog.resources
    .filter((r) => (values[r.id] ?? 0) > 0)
    .map((r) => ({ id: r.id, name: r.name, amount: values[r.id]!, icon: iconUrl(r.id) }));
}

/** "160 de comida y 40 de oro". */
export function amountText(list: readonly AmountView[]): string {
  const parts = list.map((a) => `${a.amount} de ${a.name.toLowerCase()}`);
  return parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}`
    : (parts[0] ?? 'nada');
}

/** "Desde tu última visita: +480 de comida y +12 de respeto" (o null si no había nada). */
export function harvestText(harvest: Harvest, catalog: Catalog): string | null {
  if (harvest.days === 0) return null;
  const parts = amounts(catalog, harvest.resources).map(
    (a) => `+${a.amount} de ${a.name.toLowerCase()}`,
  );
  if (harvest.respect > 0) parts.push(`+${harvest.respect} de respeto`);
  const days = harvest.days === 1 ? '1 jornada' : `${harvest.days} jornadas`;
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts[0];
  return `Desde tu última visita (${days}): ${list ?? 'nada, aún no tienes edificios que produzcan'}`;
}

/** Lo que se enseña de la aldea: la barra, la lista de construir, el elegido y los personajes. */
export function villageView(
  state: VillageState,
  data: VillageData,
  catalog: Catalog,
  selectedId: number | null,
): VillageView {
  const types = new Map(data.buildings.map((b) => [b.id, b]));
  const placed = state.buildings.map((b) => {
    const type = types.get(b.kind);
    return {
      id: b.id,
      label: `${type?.name ?? b.kind} (nivel ${b.level})`,
      selected: b.id === selectedId,
    };
  });
  // Lo que se puede construir: sin mirar el sitio (se elige después).
  const build = data.buildings
    .filter((t) => !(t.unique && state.buildings.some((b) => b.kind === t.id)))
    .map((t) => {
      const problem = buildProblem(state, data, t.id, -1, -1);
      return {
        kind: t.id,
        name: t.name,
        help: t.help,
        cost: amounts(catalog, t.levels[0]!.cost),
        problem: problem === 'no cabe ahí' ? null : problem,
      };
    });
  const chosen = state.buildings.find((b) => b.id === selectedId);
  let selected: SelectedView | null = null;
  if (chosen) {
    const type = types.get(chosen.kind)!;
    const level = type.levels[chosen.level - 1]!;
    const yields = amounts(catalog, level.produce ?? {}).map(
      (a) => `${a.amount} de ${a.name.toLowerCase()} por jornada`,
    );
    if (level.storage) yields.push(`caben ${level.storage} de cada recurso`);
    if (level.respect)
      yields.push(`${Math.round(level.respect * 100)} % de lo producido, al respeto`);
    if (type.shop) yields.push(`mejora ${type.shop.map((c) => className(catalog, c)).join(' y ')}`);
    const next = type.levels[chosen.level];
    selected = {
      id: chosen.id,
      kind: chosen.kind,
      name: type.name,
      level: chosen.level,
      maxLevel: type.levels.length,
      help: type.help,
      yields,
      upgradeCost: next ? amounts(catalog, next.cost) : null,
      upgradeProblem: upgradeProblem(state, data, chosen.id),
      movable: chosen.kind !== HOUSE,
    };
  }
  const next = nextCharacter(state, data);
  return {
    level: villageLevel(state),
    resources: catalog.resources.map((r) => ({
      id: r.id,
      name: r.name,
      amount: state.resources[r.id] ?? 0,
      icon: iconUrl(r.id),
    })),
    storage: storageOf(state, data),
    respect: state.respect,
    nextUnlock: next ? `Faltan ${next.missing} de respeto para ${next.character.name}` : null,
    pending: state.days,
    buildings: placed,
    build,
    selected,
    characters: data.characters.map((c) => ({
      unit: c.unit,
      name: c.name,
      replaces: c.replaces,
      replacesName: catalog.units[c.replaces]?.name ?? c.replaces,
      respect: c.respect,
      unlocked: state.respect >= c.respect,
      chosen: state.choices[c.replaces] === c.unit,
    })),
  };
}

function className(catalog: Catalog, id: string): string {
  return (catalog.combat.classes.find((c) => c.id === id)?.name ?? id).toLowerCase();
}

/** Lo que da la aldea cada jornada, en una frase (para el panel de la casa). */
export function dailyText(state: VillageState, data: VillageData, catalog: Catalog): string {
  const { produce, respectRate } = dailyYield(state, data);
  const list = amounts(catalog, produce);
  const text = list.length > 0 ? amountText(list) : 'nada';
  return respectRate > 0
    ? `${text}, del que el ${Math.round(respectRate * 100)} % va al respeto`
    : text;
}

/** ¿Se puede poner un edificio de ese tipo (o mover ese) con su esquina en (x, y)? */
export function placementOk(
  state: VillageState,
  data: VillageData,
  kind: string,
  x: number,
  y: number,
  moving = 0,
): boolean {
  const type = data.buildings.find((b) => b.id === kind);
  if (!type) return false;
  if (moving) return fits(state, data, type.size, x, y, moving);
  return buildProblem(state, data, kind, x, y) === null;
}
