import { type Catalog, kindName, type UnitType } from '../data/catalog';
import { className, countersOf, STRONG_BONUS } from './counters';

/** Una línea de una ficha: "Acepta: oro, madera y comida". */
export interface LegendFact {
  label: string;
  value: string;
}

/**
 * La ficha de una unidad, un edificio o un recurso, sacada de los datos del juego:
 * qué es, qué hace y sus números. La usan el catálogo del editor y la guía de la
 * partida, así que siempre dicen lo mismo y lo de verdad.
 */
export interface Legend {
  kind: string;
  name: string;
  /** Qué es, en pocas palabras: "Infantería de los Sergones", "Edificio", "Recurso". */
  role: string;
  /** Lo que hace, en una frase. */
  summary: string;
  facts: LegendFact[];
}

const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/** "a", "a y b", "a, b y c". */
function andList(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items.at(-1)}` : (items[0] ?? '');
}

const lower = (text: string) => text.toLowerCase();

/** "1 casilla", "1,5 casillas". */
const tiles = (n: number) => `${decimal.format(n)} ${n === 1 ? 'casilla' : 'casillas'}`;

function resourceName(catalog: Catalog, id: string): string {
  return catalog.resources.find((r) => r.id === id)?.name ?? id;
}

/** "60 comida y 20 oro", o "gratis". */
function costText(catalog: Catalog, cost: Readonly<Record<string, number>> | undefined): string {
  const parts = catalog.resources
    .filter((r) => (cost?.[r.id] ?? 0) > 0)
    .map((r) => `${cost![r.id]} ${lower(r.name)}`);
  return parts.length === 0 ? 'gratis' : andList(parts);
}

function raceName(catalog: Catalog, id: string | undefined): string | null {
  return id ? (catalog.races.find((r) => r.id === id)?.name ?? id) : null;
}

function ageName(catalog: Catalog, id: string | undefined): string | null {
  return id ? (catalog.ages.find((a) => a.id === id)?.name ?? id) : null;
}

/** ¿Es de esa raza (o de ninguna)? Sin raza pedida, todo vale. */
function ofRace(unit: UnitType | undefined, race: string | undefined): boolean {
  return race === undefined || !unit?.race || unit.race === race;
}

/**
 * La ficha de `kind` (unidad, edificio o recurso), o null si no existe. Con `race`,
 * lo que entrena un edificio es solo lo de esa raza (y lo que no es de ninguna).
 */
export function legendOf(catalog: Catalog, kind: string, race?: string): Legend | null {
  if (catalog.units[kind]) return unitLegend(catalog, catalog.units[kind]);
  if (catalog.buildings[kind]) return buildingLegend(catalog, kind, race);
  if (catalog.nodes[kind]) return nodeLegend(catalog, kind);
  return null;
}

function unitLegend(catalog: Catalog, unit: UnitType): Legend {
  const facts: LegendFact[] = [];
  const raceText = raceName(catalog, unit.race);
  const main = unit.classes[0] ? className(catalog, unit.classes[0]) : null;
  const ranged = (unit.attack?.range ?? 0) >= 2;
  const { strong, weak } = countersOf(catalog, unit.id);
  const classes = (ids: readonly string[]) => andList(ids.map((id) => className(catalog, id)));

  let role: string;
  let summary: string;
  if (unit.animal) {
    role = unit.animal.herdable ? 'Ganado' : 'Animal';
    summary = unit.animal.herdable
      ? `Es de quien se le acerque y engorda; da ${unit.animal.food} de comida (más cuanto más engorda).`
      : `Se caza y da ${unit.animal.food} de comida.`;
  } else if (unit.pet) {
    role = 'Mascota';
    summary = unit.follows
      ? `Sigue a ${kindName(catalog, unit.follows)} y no pelea.`
      : 'Pasea por el mapa y no pelea.';
  } else if (unit.gatherer) {
    role = unit.domain === 'water' ? 'Barco de trabajo' : 'Trabajador';
    const gathers = Object.keys(unit.gatherer.rates).map((r) => lower(resourceName(catalog, r)));
    summary = `Recoge ${andList(gathers)}${unit.builds.length > 0 ? ' y construye' : ''}.`;
  } else if (unit.hero) {
    role = raceText ? `Héroe de los ${raceText}` : 'Héroe';
    const abilities = unit.abilities.map((a) => a.name);
    summary = `Único: solo uno a la vez.${abilities.length > 0 ? ` Habilidades: ${andList(abilities)}.` : ''}`;
  } else {
    const what = main ? main.charAt(0).toUpperCase() + main.slice(1) : 'Tropa';
    role = raceText ? `${what} de los ${raceText}` : what;
    const parts = [
      unit.attack?.buildingsOnly
        ? 'Solo ataca edificios'
        : ranged
          ? 'Ataca a distancia'
          : unit.attack
            ? 'Pelea cuerpo a cuerpo'
            : unit.heal
              ? 'No pelea: cura a los tuyos'
              : 'No pelea',
    ];
    if (strong.length > 0) parts.push(`fuerte contra ${classes(strong)}`);
    if (weak.length > 0) parts.push(`débil contra ${classes(weak)}`);
    summary = `${parts.join('; ')}.`;
  }

  // Dónde se entrena: los edificios que lo tienen en su lista.
  const where = Object.values(catalog.buildings)
    .filter((b) => b.trains.includes(unit.id))
    .map((b) => b.name);
  if (where.length > 0) facts.push({ label: 'Se entrena en', value: andList(where) });
  if (unit.cost) facts.push({ label: 'Coste', value: costText(catalog, unit.cost) });
  const age = ageName(catalog, unit.age);
  if (age) facts.push({ label: 'Edad', value: age });
  if (unit.cost && unit.population > 0) {
    facts.push({ label: 'Población', value: String(unit.population * unit.spawnCount) });
  }
  if (unit.spawnCount > 1) facts.push({ label: 'Salen', value: `${unit.spawnCount} de una vez` });
  if (unit.hp) facts.push({ label: 'Vida', value: decimal.format(unit.hp) });
  const attack = unit.attack;
  if (attack) {
    const damage = Object.entries(attack.damage)
      .map(([id, amount]) => {
        const type = catalog.combat.damageTypes.find((t) => t.id === id)?.name ?? id;
        return `${decimal.format(amount)} de ${lower(type)}`;
      })
      .join(' y ');
    const reach = ranged ? `, alcance ${decimal.format(attack.range)}` : '';
    facts.push({
      label: 'Ataque',
      value: `${damage} cada ${decimal.format(attack.reload)} s${reach}`,
    });
    if (attack.buildingsOnly) facts.push({ label: 'Objetivos', value: 'Solo edificios' });
    if (attack.minRange !== undefined) {
      facts.push({
        label: 'Alcance mínimo',
        value: `${tiles(attack.minRange)}: no tira a lo que tiene encima`,
      });
    }
    if (attack.splash) {
      const { fraction, radius } = attack.splash;
      facts.push({
        label: 'En área',
        value: `${Math.round(fraction * 100)} % a ${tiles(radius)}`,
      });
    }
    const strike = attack.strike;
    if (strike) {
      const what = [
        strike.multiply ? `pega ×${decimal.format(strike.multiply)}` : '',
        strike.push ? `empuja ${tiles(strike.push)}` : '',
        strike.stun ? `aturde ${decimal.format(strike.stun)} s` : '',
      ].filter(Boolean);
      facts.push({ label: 'Especial', value: `cada ${strike.every} golpes, ${andList(what)}` });
    }
    if (attack.lifesteal) {
      facts.push({
        label: 'Roba vida',
        value: `se cura el ${Math.round(attack.lifesteal * 100)} % del daño que hace`,
      });
    }
    const bonus = Object.entries(attack.bonus ?? {}).sort((a, b) => b[1] - a[1]);
    const strongBonus = bonus.filter(([, times]) => times >= STRONG_BONUS);
    if (strongBonus.length > 0) {
      facts.push({
        label: 'Fuerte contra',
        value: andList(
          strongBonus.map(([id, times]) => `${className(catalog, id)} (×${decimal.format(times)})`),
        ),
      });
    }
  }
  if (weak.length > 0) facts.push({ label: 'Débil contra', value: classes(weak) });
  const armor = catalog.combat.damageTypes
    .filter((t) => (unit.armor?.[t.id] ?? 0) > 0)
    .map((t) => `${lower(t.name)} ${Math.round(unit.armor[t.id]! * 100)} %`);
  if (unit.hp)
    facts.push({ label: 'Armadura', value: armor.length > 0 ? armor.join(', ') : 'ninguna' });
  facts.push({ label: 'Velocidad', value: decimal.format(unit.speed) });
  if (unit.regen)
    facts.push({ label: 'Se cura', value: `${decimal.format(unit.regen)} por segundo` });
  if (unit.heal) {
    const { amount, reload, range } = unit.heal;
    facts.push({
      label: 'Cura',
      value: `${decimal.format(amount)} de vida cada ${decimal.format(reload)} s al más herido de los tuyos a ${decimal.format(range)} casillas (no a sí mismo, ni al asedio ni a los barcos)`,
    });
  }
  for (const ability of unit.abilities) facts.push({ label: ability.name, value: ability.help });
  if (unit.builds.length > 0) {
    facts.push({
      label: 'Construye',
      value: andList(unit.builds.map((b) => kindName(catalog, b))),
    });
  }
  return { kind: unit.id, name: unit.name, role, summary, facts };
}

function buildingLegend(catalog: Catalog, kind: string, race: string | undefined): Legend {
  const building = catalog.buildings[kind]!;
  const facts: LegendFact[] = [];
  const parts: string[] = [];

  const accepts = building.dropSite.map((id) => lower(resourceName(catalog, id)));
  if (accepts.length > 0) parts.push(`Aquí se deja ${andList(accepts)}`);
  const trains = building.trains.filter((id) => ofRace(catalog.units[id], race));
  const troops = trains.filter((id) => !catalog.units[id]?.hero);
  const heroes = trains.filter((id) => catalog.units[id]?.hero);
  if (troops.length > 0) {
    parts.push(`entrena ${andList(troops.map((id) => lower(kindName(catalog, id))))}`);
  }
  const techs = Object.values(catalog.techs).filter((t) => t.building === kind);
  if (techs.length > 0) parts.push('investiga mejoras');
  if (building.population > 0) parts.push(`aloja ${building.population} de población`);
  if (building.farm) {
    parts.push(`da ${lower(resourceName(catalog, building.farm.resource))} sin fin a un granjero`);
  }
  if (building.attack) parts.push('dispara a las tropas enemigas que se acercan');
  const market = building.market ? catalog.economy.market : undefined;
  if (market) {
    const goods = market.goods.map((id) => lower(resourceName(catalog, id)));
    parts.push(
      `compra y vende ${andList(goods)} por ${lower(resourceName(catalog, market.currency))}`,
    );
  }
  if (building.dock) parts.push('va en la orilla');
  if (building.gate) parts.push('deja pasar a las tropas de su dueño');
  else if (building.line) parts.push('cierra el paso');
  const summary = parts.length > 0 ? `${capitalize(andList(parts))}.` : 'Edificio.';

  if (building.cost) facts.push({ label: 'Coste', value: costText(catalog, building.cost) });
  const age = ageName(catalog, building.age);
  if (age) facts.push({ label: 'Edad', value: age });
  if (building.settlement) {
    const spot = Object.values(catalog.nodes).find((n) => n.settlement);
    facts.push({
      label: 'Dónde',
      value: `Solo encima de un ${lower(spot?.name ?? 'asentamiento')}`,
    });
  }
  if (building.hp) facts.push({ label: 'Vida', value: decimal.format(building.hp) });
  if (building.attack) {
    const { damage, range, reload } = building.attack;
    const what = Object.entries(damage).map(
      ([id, amount]) =>
        `${decimal.format(amount)} de ${lower(catalog.combat.damageTypes.find((t) => t.id === id)?.name ?? id)}`,
    );
    facts.push({ label: 'Dispara', value: `${andList(what)} cada ${decimal.format(reload)} s` });
    const arrows = building.attack.arrows ?? 1;
    if (arrows > 1) {
      facts.push({
        label: 'Flechas',
        value: `${arrows} por andanada: a su objetivo y a los de alrededor`,
      });
    }
    facts.push({ label: 'Alcance', value: `${decimal.format(range)} casillas` });
  }
  facts.push({ label: 'Tamaño', value: `${building.size[0]} x ${building.size[1]} casillas` });
  facts.push({
    label: 'Acepta',
    value: accepts.length > 0 ? capitalize(andList(accepts)) : 'No se deja nada',
  });
  if (troops.length > 0) {
    facts.push({ label: 'Entrena', value: andList(troops.map((id) => kindName(catalog, id))) });
  }
  if (heroes.length > 0) {
    facts.push({ label: 'Héroes', value: andList(heroes.map((id) => kindName(catalog, id))) });
  }
  if (techs.length > 0)
    facts.push({ label: 'Investiga', value: andList(techs.map((t) => t.name)) });
  if (market) {
    facts.push({
      label: 'Comercio',
      value: `De ${market.lot} en ${market.lot}; cada compra sube el precio y cada venta lo baja, para todos`,
    });
  }
  if (building.population > 0) facts.push({ label: 'Población', value: `+${building.population}` });
  return { kind, name: building.name, role: 'Edificio', summary, facts };
}

function nodeLegend(catalog: Catalog, kind: string): Legend {
  const node = catalog.nodes[kind]!;
  if (node.decor) {
    return {
      kind,
      name: node.name,
      role: 'Adorno',
      summary: `No da nada ni se recoge: solo adorna el mapa${node.blocking ? ' y no deja pasar' : ''}.`,
      facts: [
        { label: 'Tamaño', value: `${node.size[0]} x ${node.size[1]} casillas` },
        { label: 'Paso', value: node.blocking ? 'No se puede pasar' : 'Se puede pisar' },
      ],
    };
  }
  if (node.settlement || !node.resource) {
    const where = Object.values(catalog.buildings).filter((b) => b.settlement);
    const age = ageName(catalog, where[0]?.age);
    return {
      kind,
      name: node.name,
      role: 'Asentamiento',
      summary: `Aquí se puede construir un ${lower(where[0]?.name ?? 'centro urbano')}${age ? ` desde la ${age}` : ''}. Si cae, el sitio vuelve a quedar libre.`,
      facts: [
        { label: 'Tamaño', value: `${node.size[0]} x ${node.size[1]} casillas` },
        ...(where.length > 0
          ? [{ label: 'Se construye', value: andList(where.map((b) => b.name)) }]
          : []),
        { label: 'Paso', value: 'Se puede pisar' },
      ],
    };
  }
  const resourceId = node.resource;
  const resource = lower(resourceName(catalog, resourceId));
  const gatherers = Object.values(catalog.units)
    .filter((u) => (u.gatherer?.rates[resourceId] ?? 0) > 0)
    .filter((u) => (node.water ? u.domain === 'water' : u.domain === 'land'))
    .map((u) => u.name);
  const facts: LegendFact[] = [
    { label: 'Da', value: `${node.amount} de ${resource}` },
    { label: 'Tamaño', value: `${node.size[0]} x ${node.size[1]} casillas` },
  ];
  if (gatherers.length > 0) facts.push({ label: 'Lo recoge', value: andList(gatherers) });
  if (!node.blocking) facts.push({ label: 'Paso', value: 'Se puede pisar' });
  return {
    kind,
    name: node.name,
    role: 'Recurso',
    summary: `Da ${resource}${node.water ? ' en el agua' : ''}.`,
    facts,
  };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
