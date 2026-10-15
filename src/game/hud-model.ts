import { type Catalog, COMMAND_KEYS, type CommandKey, kindName } from '../data/catalog';
import { populationCap, populationUsed, stock } from '../sim/economy';
import { hasRoomFor, trainProblem } from '../sim/production';
import type { Rules } from '../sim/rules';
import type { BuildTask, GatherTask, World } from '../sim/world';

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
  | {
      type: 'single';
      id: number;
      kind: string;
      name: string;
      owner: number;
      stats: StatView[];
      /** Cola de entrenamiento, si es un edificio propio que entrena. */
      queue?: QueueItemView[];
    }
  | { type: 'group'; total: number; onlyUnits: boolean; groups: UnitGroupView[] };

export interface CommandView {
  key: CommandKey;
  id: string;
  name: string;
  help: string;
  enabled: boolean;
  /** Texto pequeño bajo el nombre (lo que cuesta), si hace falta. */
  detail?: string;
}

/** Una unidad en la cola de un edificio. */
export interface QueueItemView {
  kind: string;
  name: string;
  /** De 0 a 1, solo la primera (las demás esperan). */
  progress: number;
  /** La primera no avanza porque no hay población para ella. */
  waiting: boolean;
}

/** Prefijo de las órdenes de entrenar de la botonera de un edificio: `entrenar:<unidad>`. */
export const TRAIN_PREFIX = 'entrenar:';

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
  const buildings = world.buildings.filter((b) => ids.has(b.id));
  const nodes = world.nodes.filter((n) => ids.has(n.id));
  const player = world.players.find((p) => p.id === viewer);
  return {
    resources: catalog.resources.map((r) => ({
      ...r,
      amount: player ? Math.floor(stock(player, r.id)) : 0,
    })),
    population: {
      used: populationUsed(world, rules, viewer),
      cap: populationCap(world, rules, viewer),
    },
    selection: selectionView(world, rules, viewer, units, buildings, nodes, catalog),
    commands:
      units.length > 0
        ? commandSlots(units, catalog, available)
        : trainSlots(world, rules, viewer, buildings, catalog),
  };
}

/** Botonera de un edificio propio: un botón por unidad que entrena, con lo que cuesta. */
function trainSlots(
  world: World,
  rules: Rules,
  viewer: number,
  buildings: World['buildings'],
  catalog: Catalog,
): (CommandView | null)[] {
  const building = buildings.find((b) => b.owner === viewer);
  const trains = building ? (catalog.buildings[building.kind]?.trains ?? []) : [];
  return COMMAND_KEYS.map((key, slot) => {
    const kind = trains[slot];
    const unit = kind ? catalog.units[kind] : undefined;
    if (!building || !kind || !unit) return null;
    const cost = costText(unit.cost ?? {}, catalog);
    return {
      key,
      id: `${TRAIN_PREFIX}${kind}`,
      name: unit.name,
      help: `entrenar (${cost}, ${decimal.format(unit.trainTime ?? 0)} s)`,
      detail: cost,
      enabled: trainProblem(world, rules, viewer, building, kind) === null,
    };
  });
}

/** "50 comida", "60 comida y 20 oro"… */
function costText(cost: Readonly<Record<string, number>>, catalog: Catalog): string {
  const parts = catalog.resources
    .filter((r) => (cost[r.id] ?? 0) > 0)
    .map((r) => `${cost[r.id]} ${r.name.toLowerCase()}`);
  if (parts.length === 0) return 'gratis';
  return parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}`;
}

function selectionView(
  world: World,
  rules: Rules,
  viewer: number,
  units: World['units'],
  buildings: World['buildings'],
  nodes: World['nodes'],
  catalog: Catalog,
): SelectionView {
  const total = units.length + buildings.length + nodes.length;
  if (total === 0) return { type: 'none' };
  if (total === 1 && buildings.length === 1) {
    const building = buildings[0]!;
    const type = catalog.buildings[building.kind];
    const stats: StatView[] = [];
    if (type?.population) stats.push({ label: 'Población', value: `+${type.population}` });
    if (type?.dropSite.length) {
      const names = type.dropSite.map(
        (id) => catalog.resources.find((r) => r.id === id)?.name ?? id,
      );
      const list = names.map((name, k) => (k === 0 ? name : name.toLowerCase())).join(', ');
      stats.push({ label: 'Se deja', value: list });
    }
    const trains = (catalog.buildings[building.kind]?.trains.length ?? 0) > 0;
    return {
      type: 'single',
      id: building.id,
      kind: building.kind,
      name: kindName(catalog, building.kind),
      owner: building.owner,
      stats,
      ...(trains && building.owner === viewer
        ? { queue: queueView(world, rules, building, catalog) }
        : {}),
    };
  }
  if (total === 1 && nodes.length === 1) {
    const node = nodes[0]!;
    const resource = catalog.nodes[node.kind]?.resource ?? '';
    return {
      type: 'single',
      id: node.id,
      kind: node.kind,
      name: kindName(catalog, node.kind),
      owner: 0,
      stats: [
        {
          label: catalog.resources.find((r) => r.id === resource)?.name ?? resource,
          value: String(Math.floor(node.amount)),
        },
      ],
    };
  }
  if (total === 1) {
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
            ...workStats(world, unit, catalog),
            ...(type.animal ? [{ label: 'Comida', value: String(Math.floor(unit.food)) }] : []),
          ]
        : [],
    };
  }
  // Un grupo por tipo, en el orden del catálogo: unidades, edificios y nodos.
  const order = [
    ...Object.keys(catalog.units),
    ...Object.keys(catalog.buildings),
    ...Object.keys(catalog.nodes),
  ];
  const groups = new Map<string, UnitGroupView>();
  const things = [...units, ...buildings, ...nodes.map((n) => ({ kind: n.kind, owner: 0 }))];
  for (const thing of things) {
    const group = groups.get(thing.kind);
    if (group) group.count++;
    else {
      groups.set(thing.kind, {
        kind: thing.kind,
        name: kindName(catalog, thing.kind),
        owner: thing.owner,
        count: 1,
      });
    }
  }
  return {
    type: 'group',
    total,
    onlyUnits: units.length === total,
    groups: [...groups.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)),
  };
}

function queueView(
  world: World,
  rules: Rules,
  building: World['buildings'][number],
  catalog: Catalog,
): QueueItemView[] {
  return building.queue.map((kind, index) => {
    const time = catalog.units[kind]?.trainTime ?? 1;
    return {
      kind,
      name: kindName(catalog, kind),
      // A décimas: el panel no tiene que redibujarse en cada tick.
      progress: index === 0 ? Math.floor((building.progress / time) * 10) / 10 : 0,
      waiting: index === 0 && !hasRoomFor(world, rules, building),
    };
  });
}

const WORK: Record<GatherTask['phase'] | BuildTask['phase'], string> = {
  toNode: 'Va a por',
  gathering: 'Recoge',
  toDrop: 'Lleva a dejar',
  toSite: 'Va a construir',
  building: 'Construye',
};

/** Qué hace y qué lleva encima una unidad que trabaja. */
function workStats(world: World, unit: World['units'][number], catalog: Catalog): StatView[] {
  const name = (id: string) =>
    (catalog.resources.find((r) => r.id === id)?.name ?? id).toLowerCase();
  const stats: StatView[] = [];
  const task = unit.task;
  if (task?.type === 'gather') {
    stats.push({ label: 'Trabajo', value: `${WORK[task.phase]} ${name(task.resource)}` });
  } else if (task?.type === 'build') {
    const kind = world.buildings.find((b) => b.id === task.building)?.kind ?? '';
    stats.push({ label: WORK[task.phase], value: kindName(catalog, kind) });
  }
  if (unit.carry && unit.carry.amount > 0) {
    stats.push({ label: 'Lleva', value: `${unit.carry.amount} de ${name(unit.carry.resource)}` });
  }
  return stats;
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
