import { type Catalog, CATALOG } from '../data/catalog';
import { type MapFile, objectProblems } from '../data/map-format';
import { unitSpot } from './map-doc';
import {
  addPlayer,
  freeSide,
  type MapDefeat,
  type MapObjective,
  objectiveText,
  updatePlayer,
} from './mission-doc';
import { type MapAction, type MapTrigger, variableName } from './trigger-doc';

/**
 * Plantillas de misión (docs/GUIA_CAMPANA.md, apartado 5): ponen en el mapa
 * abierto las regiones, variables, objetivos, derrota y triggers de un tipo de
 * misión, ya enlazados entre sí. Las regiones salen según dónde estén tu base
 * y la del enemigo; después se cambia lo que haga falta. Los objetivos y la
 * derrota se sustituyen por los de la plantilla; lo demás se añade.
 */

export type TemplateId = 'oleadas' | 'escolta' | 'rescate' | 'traicion' | 'contrarreloj' | 'huida';

export const MISSION_TEMPLATES: readonly { id: TemplateId; name: string; help: string }[] = [
  {
    id: 'oleadas',
    name: 'Defensa por oleadas',
    help: 'Aguanta 15 minutos: cada minuto y medio llega una oleada por la Entrada hacia tu Base, y la quinta es la grande.',
  },
  {
    id: 'escolta',
    name: 'Escolta',
    help: 'Lleva a tu héroe de la Salida al Destino; si muere, pierdes. A mitad de camino, una emboscada.',
  },
  {
    id: 'rescate',
    name: 'Rescate',
    help: 'Llega a la Prisión: los prisioneros se unen a ti y aparece el objetivo de acabar con el enemigo.',
  },
  {
    id: 'traicion',
    name: 'Traición',
    help: 'Un aliado de la IA lucha contigo hasta el minuto 10; entonces se pasa al enemigo con todo lo suyo.',
  },
  {
    id: 'contrarreloj',
    name: 'Contrarreloj',
    help: 'Destruye su centro urbano en 20 minutos, con avisos cuando quedan 5 y 1.',
  },
  {
    id: 'huida',
    name: 'Huida',
    help: 'Lleva a tu héroe al Paso antes de que te alcancen: cada minuto llegan perseguidores por detrás.',
  },
];

type Player = MapFile['players'][number];
/** Un objetivo sin su texto (lo pone la plantilla), de cualquier tipo. */
type ObjectiveDraft<O = MapObjective> = O extends MapObjective ? Omit<O, 'text'> : never;
type Point = { x: number; y: number };

/** Un id libre a partir de un nombre (zona "Entrada" → `entrada`, `entrada-2`…). */
function freeId(base: string, taken: readonly string[]): string {
  const id = variableName(base) || 'plantilla';
  let candidate = id;
  for (let n = 2; taken.includes(candidate); n++) candidate = `${id}-${n}`;
  return candidate;
}

/** Dónde está un jugador: el centro de su primer edificio o, si no tiene, su primera unidad. */
function homeOf(doc: MapFile, player: number, catalog: Catalog): Point | null {
  const building = doc.buildings.find((b) => b.owner === player);
  if (building) {
    const [w, h] = catalog.buildings[building.kind]?.size ?? [1, 1];
    return { x: building.x + w / 2, y: building.y + h / 2 };
  }
  const unit = doc.units.find((u) => u.owner === player);
  return unit ? { x: unit.x, y: unit.y } : null;
}

const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** La primera tropa de a pie de la raza (no héroe ni aldeano): la de las oleadas. */
function infantryOf(race: string, catalog: Catalog): string {
  const unit = Object.values(catalog.units).find(
    (u) => u.race === race && u.attack && !u.hero && !u.gatherer && u.domain === 'land',
  );
  return unit?.id ?? 'soldado';
}

/** El primer héroe de la raza. */
function heroOf(race: string, catalog: Catalog): string | null {
  return Object.values(catalog.units).find((u) => u.race === race && u.hero)?.id ?? null;
}

/** Lo que va cambiando la plantilla: el mapa y lo que se ha añadido (para contarlo). */
class Builder {
  regions = 0;
  triggers = 0;

  constructor(
    public doc: MapFile,
    readonly catalog: Catalog,
  ) {}

  get me(): Player {
    return this.doc.players[0]!;
  }

  /** El primer enemigo (de otro bando que el tuyo); si no hay, uno nuevo con la IA normal. */
  enemy(): Player {
    const found = this.doc.players.find((p) => p.side !== this.me.side);
    if (found) return found;
    this.doc = addPlayer(this.doc, freeSide(this.doc));
    const added = this.doc.players[this.doc.players.length - 1]!;
    this.doc = updatePlayer(this.doc, added.id, { name: 'Enemigo', ai: 'normal' });
    return this.doc.players.find((p) => p.id === added.id)!;
  }

  /** Un aliado (de tu bando y no tú); si no hay, uno nuevo con la IA normal. */
  ally(): Player {
    const found = this.doc.players.find((p) => p.side === this.me.side && p.id !== this.me.id);
    if (found) return found;
    this.doc = addPlayer(this.doc, this.me.side);
    const added = this.doc.players[this.doc.players.length - 1]!;
    this.doc = updatePlayer(this.doc, added.id, { name: 'Aliado', ai: 'normal' });
    return this.doc.players.find((p) => p.id === added.id)!;
  }

  /** Tu base y la del enemigo (o, sin nada puesto, dos esquinas opuestas). */
  bases(enemy: Player): { home: Point; foe: Point } {
    const { width: w, height: h } = this.doc;
    return {
      home: homeOf(this.doc, this.me.id, this.catalog) ?? { x: w * 0.25, y: h * 0.25 },
      foe: homeOf(this.doc, enemy.id, this.catalog) ?? { x: w * 0.75, y: h * 0.75 },
    };
  }

  /** Una región cuadrada de `size` casillas centrada en el punto, dentro del mapa. */
  region(name: string, at: Point, size: number): string {
    const id = freeId(
      name,
      this.doc.regions.map((r) => r.id),
    );
    const side = Math.min(size, this.doc.width, this.doc.height);
    const clamp = (v: number, max: number) => Math.max(0, Math.min(max - side, v));
    const x = clamp(Math.round(at.x - side / 2), this.doc.width);
    const y = clamp(Math.round(at.y - side / 2), this.doc.height);
    this.doc = {
      ...this.doc,
      regions: [...this.doc.regions, { id, name, x, y, width: side, height: side }],
    };
    this.regions++;
    return id;
  }

  variable(name: string): string {
    const id = freeId(name, Object.keys(this.doc.variables));
    this.doc = { ...this.doc, variables: { ...this.doc.variables, [id]: 0 } };
    return id;
  }

  /** Los objetivos y la derrota de la plantilla, en lugar de los que hubiera. */
  mission(objectives: ObjectiveDraft[], defeat: MapDefeat[]): void {
    const ids: string[] = [];
    const full = objectives.map((o) => {
      const id = freeId(o.id, ids);
      ids.push(id);
      const objective = { ...o, id, text: '' } as MapObjective;
      return { ...objective, text: objectiveText(this.doc, objective, this.catalog) };
    });
    this.doc = { ...this.doc, objectives: full, defeat };
  }

  trigger(
    name: string,
    event: MapTrigger['event'],
    actions: MapAction[],
    options: { once?: boolean; conditions?: MapTrigger['conditions'] } = {},
  ): void {
    const id = freeId(
      name,
      this.doc.triggers.map((t) => t.id),
    );
    const trigger: MapTrigger = {
      id,
      name,
      enabled: true,
      once: options.once ?? true,
      event,
      conditions: options.conditions ?? [],
      actions,
    };
    this.doc = { ...this.doc, triggers: [...this.doc.triggers, trigger] };
    this.triggers++;
  }

  /**
   * Tu héroe: el que ya tengas en el mapa o, si no, uno de tu raza puesto cerca
   * de `near` en el primer sitio libre (sin pisar edificios, recursos ni agua).
   */
  hero(near: Point): string | null {
    const has = this.doc.units.find(
      (u) => u.owner === this.me.id && this.catalog.units[u.kind]?.hero,
    );
    if (has) return has.kind;
    const kind = heroOf(this.me.race, this.catalog);
    if (!kind) return null;
    const before = objectProblems(this.doc, this.catalog).length;
    for (let ring = 2; ring < 12; ring++) {
      for (let k = 0; k < ring * 8; k++) {
        const angle = (k / (ring * 8)) * 2 * Math.PI;
        const spot = unitSpot(
          this.doc,
          Math.floor(near.x + ring * Math.cos(angle)) + 0.5,
          Math.floor(near.y + ring * Math.sin(angle)) + 0.5,
        );
        const next = {
          ...this.doc,
          units: [...this.doc.units, { owner: this.me.id, kind, ...spot }],
        };
        if (objectProblems(next, this.catalog).length === before) {
          this.doc = next;
          return kind;
        }
      }
    }
    return null;
  }
}

/** ¿Tiene ese jugador algún edificio de ese tipo al empezar? */
const startsWith = (doc: MapFile, player: number, kind: string) =>
  doc.buildings.some((b) => b.owner === player && b.kind === kind);

/**
 * Pone la plantilla en el mapa. Devuelve el mapa nuevo y un resumen de lo que
 * ha puesto, o un motivo si en este mapa no se puede.
 */
export function applyTemplate(
  doc: MapFile,
  id: TemplateId,
  catalog: Catalog = CATALOG,
): { doc: MapFile; summary: string } | { problem: string } {
  if (doc.players.length === 0) return { problem: 'El mapa no tiene jugadores.' };
  const b = new Builder(doc, catalog);
  const me = b.me;
  const town = 'centro-urbano';
  const myTown = startsWith(b.doc, me.id, town);
  const loseTown: MapDefeat[] = myTown ? [{ type: 'lose', kind: town }] : [];

  switch (id) {
    case 'oleadas': {
      const enemy = b.enemy();
      const { home, foe } = b.bases(enemy);
      const base = b.region('Base', home, 8);
      const entrance = b.region('Entrada', lerp(home, foe, 0.6), 4);
      const wave = b.variable('oleada');
      const troops = infantryOf(enemy.race, catalog);
      b.mission(
        [{ id: 'resistir', type: 'survive', minutes: 15, optional: false, hidden: false }],
        loseTown,
      );
      b.trigger(
        'Oleada',
        { type: 'time', seconds: 90, repeat: true },
        [
          { type: 'spawn', player: enemy.id, kind: troops, count: 4, region: entrance },
          { type: 'order', player: enemy.id, kind: null, from: entrance, to: base, attack: true },
          { type: 'setVariable', name: wave, op: 'add', value: 1 },
          { type: 'message', text: '¡Llega otra oleada!' },
        ],
        { once: false },
      );
      b.trigger('La gran oleada', { type: 'variable', name: wave, op: '=', value: 5 }, [
        { type: 'message', text: '¡Viene todo su ejército!' },
        { type: 'spawn', player: enemy.id, kind: troops, count: 12, region: entrance },
        { type: 'order', player: enemy.id, kind: null, from: entrance, to: base, attack: true },
      ]);
      break;
    }
    case 'escolta': {
      const enemy = b.enemy();
      const { home, foe } = b.bases(enemy);
      const hero = b.hero(home);
      if (!hero) return { problem: 'Tu raza no tiene héroes para escoltar.' };
      b.region('Salida', home, 6);
      const ambush = b.region('Emboscada', lerp(home, foe, 0.5), 5);
      const goal = b.region('Destino', lerp(home, foe, 0.85), 4);
      b.mission(
        [
          {
            id: 'destino',
            type: 'reach',
            region: goal,
            kind: hero,
            optional: false,
            hidden: false,
          },
        ],
        [{ type: 'lose', kind: hero }],
      );
      b.trigger('Emboscada', { type: 'enterRegion', region: ambush, player: me.id, kind: null }, [
        { type: 'message', text: '¡Una emboscada!' },
        {
          type: 'spawn',
          player: enemy.id,
          kind: infantryOf(enemy.race, catalog),
          count: 5,
          region: ambush,
        },
        { type: 'order', player: enemy.id, kind: null, from: ambush, to: ambush, attack: true },
      ]);
      break;
    }
    case 'rescate': {
      const enemy = b.enemy();
      const { home, foe } = b.bases(enemy);
      const prison = b.region('Prisión', lerp(home, foe, 0.6), 4);
      const finish: ObjectiveDraft = startsWith(b.doc, enemy.id, town)
        ? {
            id: 'fortaleza',
            type: 'destroy',
            player: enemy.id,
            kind: town,
            optional: false,
            hidden: true,
          }
        : { id: 'fortaleza', type: 'conquer', player: enemy.id, optional: false, hidden: true };
      b.mission(
        [
          {
            id: 'prision',
            type: 'reach',
            region: prison,
            kind: null,
            optional: false,
            hidden: false,
          },
          finish,
        ],
        loseTown,
      );
      b.trigger('Liberados', { type: 'enterRegion', region: prison, player: me.id, kind: null }, [
        {
          type: 'spawn',
          player: me.id,
          kind: infantryOf(me.race, catalog),
          count: 6,
          region: prison,
        },
        { type: 'message', text: '¡Los prisioneros se unen a ti!' },
        { type: 'showObjective', objective: 'fortaleza' },
      ]);
      break;
    }
    case 'traicion': {
      const enemy = b.enemy();
      const ally = b.ally();
      b.mission(
        [{ id: 'enemigo', type: 'conquer', player: enemy.id, optional: false, hidden: false }],
        loseTown,
      );
      b.trigger('La traición', { type: 'time', seconds: 600, repeat: false }, [
        { type: 'message', text: `¡${ally.name} nos traiciona y se une a ${enemy.name}!` },
        {
          type: 'changeOwner',
          player: ally.id,
          kind: null,
          region: null,
          to: enemy.id,
          buildings: true,
        },
      ]);
      break;
    }
    case 'contrarreloj': {
      const enemy = b.enemy();
      const target: ObjectiveDraft = startsWith(b.doc, enemy.id, town)
        ? {
            id: 'centro',
            type: 'destroy',
            player: enemy.id,
            kind: town,
            optional: false,
            hidden: false,
          }
        : { id: 'enemigo', type: 'conquer', player: enemy.id, optional: false, hidden: false };
      b.mission([target], [{ type: 'timeLimit', minutes: 20 }, ...loseTown]);
      b.trigger('Quedan 5 minutos', { type: 'time', seconds: 15 * 60, repeat: false }, [
        { type: 'message', text: '¡Quedan 5 minutos!' },
      ]);
      b.trigger('Último minuto', { type: 'time', seconds: 19 * 60, repeat: false }, [
        { type: 'message', text: '¡Último minuto!' },
      ]);
      break;
    }
    case 'huida': {
      const enemy = b.enemy();
      const { home, foe } = b.bases(enemy);
      const hero = b.hero(home);
      if (!hero) return { problem: 'Tu raza no tiene héroes para la huida.' };
      // El paso: la esquina más lejos de los dos (ni la tuya ni la suya).
      const { width: w, height: h } = b.doc;
      const corners = [
        { x: w * 0.12, y: h * 0.12 },
        { x: w * 0.88, y: h * 0.12 },
        { x: w * 0.12, y: h * 0.88 },
        { x: w * 0.88, y: h * 0.88 },
      ];
      const far = (p: Point) =>
        Math.min(Math.hypot(p.x - home.x, p.y - home.y), Math.hypot(p.x - foe.x, p.y - foe.y));
      const pass = corners.reduce((best, p) => (far(p) > far(best) ? p : best));
      const goal = b.region('Paso', pass, 4);
      const behind = b.region('Perseguidores', lerp(home, foe, 0.35), 4);
      b.mission(
        [{ id: 'paso', type: 'reach', region: goal, kind: hero, optional: false, hidden: false }],
        [{ type: 'lose', kind: hero }],
      );
      b.trigger(
        'Persecución',
        { type: 'time', seconds: 60, repeat: true },
        [
          {
            type: 'spawn',
            player: enemy.id,
            kind: infantryOf(enemy.race, catalog),
            count: 4,
            region: behind,
          },
          { type: 'order', player: enemy.id, kind: null, from: behind, to: goal, attack: true },
        ],
        { once: false },
      );
      break;
    }
  }
  const name = MISSION_TEMPLATES.find((t) => t.id === id)!.name;
  const parts = [
    b.regions > 0 ? `${b.regions} ${b.regions === 1 ? 'región' : 'regiones'}` : null,
    `${b.doc.objectives.length} ${b.doc.objectives.length === 1 ? 'objetivo' : 'objetivos'}`,
    `${b.triggers} ${b.triggers === 1 ? 'trigger' : 'triggers'}`,
  ].filter((p): p is string => p !== null);
  return { doc: b.doc, summary: `${name}: ${parts.join(', ')}.` };
}
