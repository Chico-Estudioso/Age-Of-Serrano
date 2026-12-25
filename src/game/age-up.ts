import { type Catalog, techsOfRace } from '../data/catalog';
import { raceTrains, researchProblem } from '../sim/production';
import type { Rules } from '../sim/rules';
import { currentAge, nextAge } from '../sim/techs';
import { researchCost, researchTime } from '../sim/traits';
import type { World } from '../sim/world';
import { commandPicture, type CommandPicture } from './hud-icons';
import { type CostView, costViews, effectsText, RESEARCH_PREFIX } from './hud-model';
import { legendOf } from './legend';

/** Algo que llega con una edad: su dibujo, su nombre y, en una frase, para qué sirve. */
export interface AgeGainView {
  id: string;
  name: string;
  help: string;
  picture: CommandPicture;
}

/** Lo que llega de una clase: los edificios, las tropas… */
export interface AgeGroupView {
  name: string;
  items: AgeGainView[];
}

/**
 * Una manera de avanzar. Hoy cada edad tiene una; con varias (como los dioses de
 * Age of Mythology), una tarjeta por cada una y se elige pulsando su botón.
 */
export interface AgeOptionView {
  /** La orden que la confirma. */
  command: string;
  name: string;
  groups: AgeGroupView[];
  costs: CostView[];
  /** Segundos que tarda. */
  time: number;
  /** Por qué no se puede ahora, o null. */
  problem: string | null;
}

export interface AgeUpView {
  from: { id: string; name: string };
  to: { id: string; name: string };
  options: AgeOptionView[];
}

/**
 * La pantalla del cambio de era: lo que consigue `viewer` con la edad siguiente,
 * según su raza y lo que le vete la misión. Null si no hay más edades o no se
 * avanza en ese edificio.
 */
export function ageUpView(
  world: World,
  catalog: Catalog,
  rules: Rules,
  viewer: number,
  building: World['buildings'][number],
): AgeUpView | null {
  const player = world.players.find((p) => p.id === viewer);
  const next = catalog.ages.find((a) => a.id === nextAge(world, rules, viewer));
  const now = catalog.ages.find((a) => a.id === currentAge(world, rules, viewer));
  if (!player || !next || !now || next.building !== building.kind) return null;
  const race = player.race ?? '';
  const raceType = catalog.races.find((r) => r.id === race);
  const arrives = (thing: { age?: string }) => thing.age === next.id;
  const summary = (kind: string) => legendOf(catalog, kind, race)?.summary ?? '';
  const mine = Object.values(catalog.units).filter((u) => raceTrains(rules, race, u.id));
  const buildable = new Set(mine.flatMap((u) => u.builds));
  const buildings = Object.values(catalog.buildings);
  // Con un personaje del respeto elegido, en lugar del de siempre (como en la botonera).
  const units = mine
    .filter((u) => arrives(u) && !player.bans?.includes(u.id))
    .filter((u) => buildings.some((b) => b.trains.includes(u.id)))
    .map((u) => catalog.units[player.swaps?.[u.id] ?? u.id] ?? u);
  const groups: AgeGroupView[] = [
    {
      name: 'De tu raza',
      items: (raceType?.traits ?? []).filter(arrives).map((t) => ({
        id: t.name,
        name: t.name,
        help: t.help,
        picture: raceType?.portrait
          ? { portrait: raceType.portrait }
          : commandPicture(`${RESEARCH_PREFIX}${next.id}`),
      })),
    },
    {
      name: 'Edificios',
      items: buildings
        .filter((b) => arrives(b) && buildable.has(b.id))
        .map((b) => ({
          id: b.id,
          name: b.name,
          help: summary(b.id),
          picture: { portrait: b.id },
        })),
    },
    {
      name: 'Tropas',
      items: units.map((u) => ({
        id: u.id,
        name: u.name,
        help: summary(u.id),
        picture: { portrait: u.id },
      })),
    },
    {
      name: 'Mejoras',
      items: techsOfRace(Object.values(catalog.techs), race)
        .filter(arrives)
        .map((t) => ({
          id: t.id,
          name: t.name,
          help: capitalize(effectsText(t.effects, catalog, race)),
          picture: commandPicture(`${RESEARCH_PREFIX}${t.id}`),
        })),
    },
  ];
  // Con lo que cambia su raza (los Sergones, más baratos y rápidos).
  const price = researchCost(world, rules, viewer, next.id);
  return {
    from: { id: now.id, name: now.name },
    to: { id: next.id, name: next.name },
    options: [
      {
        command: `${RESEARCH_PREFIX}${next.id}`,
        name: next.name,
        groups: groups.filter((g) => g.items.length > 0),
        costs: costViews(price, catalog, player),
        time: researchTime(world, rules, viewer, next.id),
        problem: researchProblem(world, rules, viewer, building, next.id),
      },
    ],
  };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
