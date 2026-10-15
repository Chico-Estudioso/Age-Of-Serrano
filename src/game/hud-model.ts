import { type Catalog, COMMAND_KEYS, type CommandKey } from '../data/catalog';
import { populationCap, populationUsed, stock } from '../sim/economy';
import type { Rules } from '../sim/rules';
import type { World } from '../sim/world';

export interface ResourceView {
  id: string;
  name: string;
  color: string;
  amount: number;
}

export interface StatView {
  label: string;
  value: string;
}

export interface UnitGroupView {
  kind: string;
  name: string;
  owner: number;
  count: number;
}

export type SelectionView =
  | { type: 'none' }
  | { type: 'single'; id: number; kind: string; name: string; owner: number; stats: StatView[] }
  | { type: 'group'; total: number; groups: UnitGroupView[] };

export interface CommandView {
  key: CommandKey;
  id: string;
  name: string;
  help: string;
  enabled: boolean;
}

/** Lo que muestra el HUD: datos planos, sin DOM, para poder probarlo sin navegador. */
export interface HudModel {
  resources: ResourceView[];
  /** Plazas ocupadas y límite (Infinity si no hay límite). */
  population: { used: number; cap: number };
  selection: SelectionView;
  /** Los 12 huecos de la botonera en orden de lectura (Q W E R / A S D F / Z X C V). */
  commands: (CommandView | null)[];
}

const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/**
 * Construye el modelo del HUD para el jugador `viewer`. `available` dice qué
 * órdenes funcionan ya (las demás salen desactivadas).
 */
export function hudModel(
  world: World,
  catalog: Catalog,
  rules: Rules,
  viewer: number,
  selected: readonly number[],
  available: (commandId: string) => boolean,
): HudModel {
  const ids = new Set(selected);
  const units = world.units.filter((u) => ids.has(u.id));
  const player = world.players.find((p) => p.id === viewer);
  return {
    resources: catalog.resources.map((r) => ({
      ...r,
      amount: player ? Math.floor(stock(player, r.id)) : 0,
    })),
    population: {
      used: populationUsed(world, rules, viewer),
      cap: populationCap(rules),
    },
    selection: selectionView(units, catalog),
    commands: commandSlots(units, catalog, available),
  };
}

function selectionView(units: World['units'], catalog: Catalog): SelectionView {
  if (units.length === 0) return { type: 'none' };
  if (units.length === 1) {
    const unit = units[0]!;
    const type = catalog.units[unit.kind];
    return {
      type: 'single',
      id: unit.id,
      kind: unit.kind,
      name: type?.name ?? unit.kind,
      owner: unit.owner,
      stats: type
        ? [
            { label: 'Velocidad', value: decimal.format(type.speed) },
            { label: 'Visión', value: decimal.format(type.sight) },
          ]
        : [],
    };
  }
  // Un grupo por tipo, en el orden del catálogo.
  const order = Object.keys(catalog.units);
  const groups = new Map<string, UnitGroupView>();
  for (const unit of units) {
    const group = groups.get(unit.kind);
    if (group) group.count++;
    else {
      groups.set(unit.kind, {
        kind: unit.kind,
        name: catalog.units[unit.kind]?.name ?? unit.kind,
        owner: unit.owner,
        count: 1,
      });
    }
  }
  return {
    type: 'group',
    total: units.length,
    groups: [...groups.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)),
  };
}

/** Órdenes de todos los tipos seleccionados; si dos chocan en la misma tecla, gana el primero. */
function commandSlots(
  units: World['units'],
  catalog: Catalog,
  available: (commandId: string) => boolean,
): (CommandView | null)[] {
  const kinds = Object.keys(catalog.units).filter((kind) => units.some((u) => u.kind === kind));
  const byKey = new Map<CommandKey, CommandView>();
  for (const kind of kinds) {
    for (const id of catalog.units[kind]?.commands ?? []) {
      const command = catalog.commands[id];
      if (!command || byKey.has(command.key)) continue;
      byKey.set(command.key, {
        key: command.key,
        id,
        name: command.name,
        help: command.help,
        enabled: available(id),
      });
    }
  }
  return COMMAND_KEYS.map((key) => byKey.get(key) ?? null);
}
