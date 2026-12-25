import { z } from 'zod';
import type { AbilityRules, Rules } from '../sim/rules';
import rawAges from './ages.json';
import rawBuildings from './buildings.json';
import rawCombat from './combat.json';
import rawCommands from './commands.json';
import rawEconomy from './economy.json';
import rawMaterials from './materials.json';
import rawNodes from './nodes.json';
import rawRaces from './races.json';
import rawResources from './resources.json';
import rawTechs from './technologies.json';
import rawTerrains from './terrains.json';
import rawUnits from './units.json';

const HEX_COLOR = z.string().regex(/^#[0-9a-f]{6}$/i, 'Color en formato #rrggbb');

/** Lo que para de cada tipo de daño (0 a 0,95), por id de tipo de daño. */
const ArmorSchema = z.record(z.string(), z.number().min(0).max(0.95));

/** Lo que hace cada golpe: daño por tipo, alcance (de borde a borde), recarga y bonus. */
const AttackSchema = z
  .object({
    damage: z
      .record(z.string(), z.number().positive().max(1000))
      .refine((d) => Object.keys(d).length > 0, 'el ataque necesita algún daño'),
    /** Casillas de borde a borde; cuerpo a cuerpo, casi 0. */
    range: z.number().min(0).max(20),
    /** No alcanza lo que tiene más cerca que esto (la catapulta), de borde a borde. */
    minRange: z.number().positive().max(10).optional(),
    /** Solo ataca edificios (el ariete): ni busca ni golpea tropas. */
    buildingsOnly: z.boolean().optional(),
    /** Flechas de cada andanada (solo los edificios que disparan, como la fortaleza). */
    arrows: z.number().int().min(2).max(8).optional(),
    /** Segundos entre golpe y golpe. */
    reload: z.number().positive().max(30),
    /** Multiplicador contra cada clase (los contadores). */
    bonus: z.record(z.string(), z.number().positive().max(20)).default({}),
    /** Cada `every` golpes, uno especial: más daño, empuja casillas o aturde segundos. */
    strike: z
      .object({
        every: z.number().int().min(2).max(20),
        multiply: z.number().positive().max(10).optional(),
        push: z.number().positive().max(5).optional(),
        stun: z.number().positive().max(10).optional(),
      })
      .strict()
      .optional(),
    /** Daño en área: a los enemigos a `radius` casillas del golpeado, esa parte del golpe. */
    splash: z
      .object({ radius: z.number().positive().max(5), fraction: z.number().positive().max(1) })
      .strict()
      .optional(),
    /** Parte del daño que hace que se cura (0,2: un 20 %). */
    lifesteal: z.number().positive().max(1).optional(),
    /** Pega más cuanta menos vida le queda: lo que se suma a su golpe a punto de morir (1: el doble). */
    desperation: z.number().positive().max(5).optional(),
    /** Deja fuego en el suelo donde golpea: radio, segundos que arde y daño por segundo. */
    fire: z
      .object({
        radius: z.number().positive().max(4),
        seconds: z.number().positive().max(30),
        damage: z.number().positive().max(100),
      })
      .strict()
      .optional(),
    /** Atraviesa: los enemigos en línea recta hasta `length` casillas reciben esa parte del golpe. */
    pierce: z
      .object({
        length: z.number().positive().max(15),
        width: z.number().positive().max(3),
        fraction: z.number().positive().max(1),
      })
      .strict()
      .optional(),
  })
  .strict();

/** Tipos de daño y clases de unidad y edificio (src/data/combat.json). */
const CombatSchema = z
  .object({
    damageTypes: z.array(z.object({ id: z.string().min(1), name: z.string().min(1) })).min(1),
    classes: z.array(z.object({ id: z.string().min(1), name: z.string().min(1) })),
    /** Veteranía: bajas para cada rango (de menos a más) y lo que da cada rango. */
    veterancy: z
      .object({
        kills: z.array(z.number().int().positive()).max(5),
        hp: z.number().min(0).max(1),
        attack: z.number().min(0).max(1),
      })
      .refine(
        (v) => v.kills.every((k, i) => i === 0 || k > v.kills[i - 1]!),
        'los umbrales de veteranía van de menos a más',
      )
      .optional(),
  })
  .refine((c) => unique(c.damageTypes, (t) => t.id), 'tipos de daño repetidos')
  .refine((c) => unique(c.classes, (k) => k.id), 'clases repetidas');

/** Lo que hace una habilidad a cada unidad a la que llega (ver AbilityEffect en src/sim/rules.ts). */
const AbilityEffectSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('heal'), amount: z.number().positive().max(1000) }).strict(),
  z.object({ type: z.literal('transfer'), amount: z.number().positive().max(1000) }).strict(),
  z.object({ type: z.literal('sacrifice') }).strict(),
  z
    .object({
      type: z.literal('damage'),
      amount: z.number().positive().max(1000),
      lifesteal: z.number().positive().max(1).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('status'),
      status: z.enum(['stun', 'slow', 'haste', 'rage', 'armorDown', 'flee', 'hidden']),
      seconds: z.number().positive().max(60),
      /** Lenta o con prisa: lo que se multiplica la velocidad; furia: el golpe; sin armadura: lo que se quita. */
      amount: z.number().positive().max(10).optional(),
    })
    .strict(),
]);

/** Una habilidad que se usa con un botón (ver AbilityRules en src/sim/rules.ts). */
/** Teclas de la botonera de 4 x 3 (docs/CONTROLS.md), en orden de lectura. */
export const COMMAND_KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V'] as const;
export type CommandKey = (typeof COMMAND_KEYS)[number];
/** Tecla del botón que abre la página de edificios militares de quien construye. */
export const MILITARY_KEY: CommandKey = 'F';
/** Tecla de volver, en las páginas de la botonera (los héroes, los edificios militares). */
export const BACK_KEY: CommandKey = 'V';

export const AbilitySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones'),
    /** Nombre del botón (español). */
    name: z.string().min(1),
    /** Lo que hace, para la ayuda del botón. */
    help: z.string().min(1),
    /**
     * Su tecla (su sitio) en la botonera, siempre la misma; sin ella, la de su orden en
     * la fila de arriba (la primera, en la Q).
     */
    key: z.enum(COMMAND_KEYS).optional(),
    /** Segundos hasta que se puede volver a usar. */
    cooldown: z.number().positive().max(600),
    target: z.enum(['self', 'around', 'ally', 'enemy', 'point', 'enemyBuilding']),
    /** Hasta dónde llega (aliado, enemigo, punto o edificio enemigo), en casillas. */
    range: z.number().positive().max(20).optional(),
    /** Radio del área (alrededor o en un punto), en casillas. */
    radius: z.number().positive().max(10).optional(),
    /** En un área, a quién llega. */
    affects: z.enum(['allies', 'enemies']).optional(),
    effects: z.array(AbilityEffectSchema).min(1),
  })
  .strict()
  .superRefine((a, ctx) => {
    const needsRange = ['ally', 'enemy', 'point', 'enemyBuilding'].includes(a.target);
    const area = a.target === 'around' || a.target === 'point';
    if (needsRange && !a.range)
      ctx.addIssue({ code: 'custom', message: `${a.id}: le falta "range"` });
    if (area && (!a.radius || !a.affects)) {
      ctx.addIssue({ code: 'custom', message: `${a.id}: un área necesita "radius" y "affects"` });
    }
  });

export const UnitTypeSchema = z.object({
  id: z.string().min(1),
  /** Nombre visible en el juego (español). */
  name: z.string().min(1),
  /** Raza que la entrena (id de races.json); sin ella, la entrenan todas (el aldeano). */
  race: z.string().min(1).optional(),
  domain: z.enum(['land', 'water']),
  speed: z.number().positive().max(10),
  sight: z.number().positive().max(20),
  /** Radio del cuerpo en casillas (los soldados, 0,3). */
  radius: z.number().positive().max(2),
  /** Id del atlas en public/art. */
  sprite: z.string().min(1),
  /** Órdenes de su botonera (ids de commands.json). */
  commands: z.array(z.string()).default([]),
  /** Plazas de población que ocupa. */
  population: z.number().int().min(0).max(20).default(1),
  /** Si recoge recursos: cuánto lleva encima y cuánto recoge por segundo de cada uno. */
  gatherer: z
    .object({
      capacity: z.number().int().positive().max(100),
      rates: z.record(z.string(), z.number().positive().max(10)),
    })
    .optional(),
  /** Lo que cuesta entrenarla, por id de recurso. */
  cost: z.record(z.string(), z.number().int().min(0)).optional(),
  /** Segundos que tarda en entrenarse. */
  trainTime: z.number().positive().max(300).optional(),
  /**
   * Edificios que sabe construir, en el orden de su botonera: como mucho 12 en cada
   * página, la de siempre y la de Militares (las teclas las comprueba el catálogo).
   */
  builds: z.array(z.string()).max(24).default([]),
  /** Edad desde la que se puede entrenar (id de ages.json); sin ella, desde la primera. */
  age: z.string().min(1).optional(),
  /**
   * No se entrena en las misiones de campaña (campaignWorldOptions): las misiones ya
   * hechas están probadas sin ella. En los demás mapas, sí.
   */
  skirmishOnly: z.boolean().default(false),
  /** Vida; sin ella no se le puede atacar (los animales se cazan aparte). */
  hp: z.number().positive().max(100000).optional(),
  /** Lo que para de cada tipo de daño (combat.json). */
  armor: ArmorSchema.default({}),
  /** Clases a las que pertenece (combat.json): los bonus van contra ellas. */
  classes: z.array(z.string()).default([]),
  /** Cómo ataca; sin él, no ataca. */
  attack: AttackSchema.optional(),
  /** Vida que recupera por segundo, sola. */
  regen: z.number().positive().max(100).optional(),
  /**
   * Si cura (los sanadores del templo): la vida que le devuelve al más herido de los
   * suyos que tenga a `range` casillas, cada `reload` segundos.
   */
  heal: z
    .object({
      amount: z.number().positive().max(100),
      reload: z.number().positive().max(30),
      range: z.number().positive().max(10),
    })
    .strict()
    .optional(),
  /**
   * Aura: lo que da a los de su bando a `radius` casillas (multiplicar su golpe o su
   * velocidad, o recargarles `shield` de escudo por segundo).
   */
  aura: z
    .object({
      radius: z.number().positive().max(10),
      attack: z.number().min(1).max(3).optional(),
      speed: z.number().min(1).max(2).optional(),
      shield: z.number().positive().max(50).optional(),
    })
    .strict()
    .refine((a) => a.attack ?? a.speed ?? a.shield, 'el aura tiene que dar algo')
    .optional(),
  /** Al morir, cura `heal` a los de su bando a `radius` casillas. */
  lastBreath: z
    .object({ radius: z.number().positive().max(10), heal: z.number().positive().max(200) })
    .strict()
    .optional(),
  /** Habilidades que se usan con un botón (de la Q a la R), como mucho 4. */
  abilities: z.array(AbilitySchema).max(4).default([]),
  /** Héroe: único (uno a la vez por jugador); se entrena en su página de la botonera. */
  hero: z.boolean().default(false),
  /** Cuántas salen cada vez que se entrena (Cerbero: tres). */
  spawnCount: z.number().int().min(1).max(5).default(1),
  /** Unidad que sale con ella y la sigue (Milo con Durotan). */
  companion: z.string().min(1).optional(),
  /** Tipo de unidad a la que sigue (la mascota de un héroe); sin él, se va. */
  follows: z.string().min(1).optional(),
  /**
   * Mascota que pasea (Karuna, Nero…): sin dueño da vueltas por los alrededores. Como
   * no tiene vida, no se puede atacar ni cuenta para la partida, y no se caza.
   */
  pet: z.boolean().default(false),
  /**
   * Lo que se ve al disparar: flecha, piedra, bomba o rayo. Sin él, piedra si golpea con
   * aplastamiento y flecha si no.
   */
  projectile: z.enum(['arrow', 'stone', 'bomb', 'beam']).optional(),
  /** Lo que se agranda su dibujo (los héroes, para que se distingan). */
  scale: z.number().min(0.5).max(3).default(1),
  /** Si es un animal: la comida que da al cazarlo y en qué nodo se convierte. */
  animal: z
    .object({
      food: z.number().int().positive(),
      carcass: z.string().min(1),
      /** Ganado: es del jugador que se acerque y engorda hasta `maxFood`. */
      herdable: z.boolean().default(false),
      fattenPerMinute: z.number().positive().optional(),
      maxFood: z.number().int().positive().optional(),
      /** Da vueltas por los alrededores cuando no es de nadie. */
      wanders: z.boolean().default(false),
    })
    .optional(),
});

export const CommandTypeSchema = z.object({
  id: z.string().min(1),
  /** Texto del botón (español). */
  name: z.string().min(1),
  /** Posición en la botonera, que es también su atajo de teclado. */
  key: z.enum(COMMAND_KEYS),
  /** Explicación corta para la ayuda del botón. */
  help: z.string().default(''),
});

export const ResourceTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: HEX_COLOR,
});

/** Economía general (valores provisionales hasta el equilibrado). */
export const EconomySchema = z.object({
  /** Recursos de cada jugador al empezar, por id de recurso. */
  startingResources: z.record(z.string(), z.number().int().min(0)),
  /** Población máxima sin edificios que den más. */
  basePopulationCap: z.number().int().min(0),
  /** Población máxima absoluta. */
  maxPopulation: z.number().int().positive(),
  /** El mercado: qué se compra y se vende, con qué y a qué precios. */
  market: z
    .object({
      /** Con qué se paga y qué se cobra (id de recurso). */
      currency: z.string().min(1),
      /** Lo que se compra y se vende (ids de recurso). */
      goods: z.array(z.string().min(1)).min(1),
      /** Cuánto se compra o se vende de una vez. */
      lot: z.number().int().positive(),
      /** Precio de un lote al empezar, en la moneda (sin la comisión). */
      basePrice: z.number().int().positive(),
      minPrice: z.number().int().positive(),
      maxPrice: z.number().int().positive(),
      /** Cuánto sube el precio con cada compra y baja con cada venta. */
      step: z.number().int().positive(),
      /** Lo que se queda el mercado: comprar cuesta el precio más esto y vender da el precio menos esto. */
      commission: z.number().min(0).max(0.9),
      /** Cada cuántos segundos vuelve cada precio un punto hacia el de partida. */
      recoverSeconds: z.number().positive(),
    })
    .refine((m) => m.minPrice <= m.basePrice && m.basePrice <= m.maxPrice, {
      message: 'el precio de partida del mercado tiene que estar entre el mínimo y el máximo',
    })
    .optional(),
});

/** Casillas que ocupa: ancho (eje x) y alto (eje y). */
const SizeSchema = z.tuple([z.number().int().min(1).max(8), z.number().int().min(1).max(8)]);

export const BuildingTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Su tecla (su sitio) en la botonera de quien lo construye, siempre la misma. */
  key: z.enum(COMMAND_KEYS).optional(),
  /**
   * Va en la página «Militares» de la botonera de quien lo construye (el cuartel,
   * la torre, las murallas), que se abre con su botón; si no, en la de siempre.
   */
  military: z.boolean().default(false),
  size: SizeSchema,
  /** Radio de visión en casillas. */
  sight: z.number().positive().max(20),
  /** Plazas de población que da a su dueño. */
  population: z.number().int().min(0).max(200).default(0),
  /** Recursos que se pueden dejar en él. */
  dropSite: z.array(z.string()).default([]),
  /**
   * Unidades que entrena, en el orden de la botonera. Cada jugador ve las de su
   * raza y las que no son de ninguna (como mucho 12).
   */
  trains: z.array(z.string()).default([]),
  /** Lo que cuesta construirlo, por id de recurso. */
  cost: z.record(z.string(), z.number().int().min(0)).optional(),
  /** Segundos que tarda un aldeano en construirlo; sin él, no se puede construir. */
  buildTime: z.number().positive().max(600).optional(),
  /** false: se puede pisar (la granja). */
  blocking: z.boolean().default(true),
  /** Granja: un aldeano saca de ella sin fin ese recurso, a ese ritmo por segundo. */
  farm: z.object({ resource: z.string().min(1), rate: z.number().positive().max(10) }).optional(),
  /** Edad desde la que se puede construir (id de ages.json); sin ella, desde la primera. */
  age: z.string().min(1).optional(),
  /** Muelle: va en el agua junto a la orilla; lo que admite solo lo dejan los barcos. */
  dock: z.boolean().default(false),
  /** Mercado: en él se compra y se vende (economy.json dice qué y a qué precio). */
  market: z.boolean().default(false),
  /** Se pone en fila, tramo a tramo (la muralla), y quien acaba uno sigue con el de al lado. */
  line: z.boolean().default(false),
  /** Puerta: las unidades de su dueño pasan por ella; las demás, no. */
  gate: z.boolean().default(false),
  /**
   * Solo se construye encima de un asentamiento abandonado (el centro urbano); al
   * caer, deja otro en su sitio.
   */
  settlement: z.boolean().default(false),
  /** Vida (acabado); sin ella no se le puede atacar. */
  hp: z.number().positive().max(100000).optional(),
  /** Lo que para de cada tipo de daño (combat.json). */
  armor: ArmorSchema.default({}),
  /** Clases a las que pertenece (combat.json). */
  classes: z.array(z.string()).default([]),
  /**
   * Dispara (la torre): acabado, a la tropa enemiga más cercana a su alcance,
   * contado desde su borde. Sin golpe especial, área ni robo de vida.
   */
  attack: AttackSchema.optional(),
  /** Id del atlas en public/art. */
  sprite: z.string().min(1),
});

/** Nodo de recurso fijo en el mapa (árbol, mina, arbusto de bayas…). */
export const NodeTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Recurso que da (sin él, un asentamiento abandonado o un adorno). */
  resource: z.string().min(1).optional(),
  /** Cantidad con la que empieza (valores provisionales hasta el equilibrado). */
  amount: z.number().int().positive(),
  size: SizeSchema,
  /** Id del atlas en public/art. */
  sprite: z.string().min(1),
  /** Color en el minimapa. */
  color: HEX_COLOR,
  /** false: se puede pisar (la carne de un animal cazado). */
  blocking: z.boolean().default(true),
  /** Está en el agua (los peces): solo lo alcanzan los barcos. */
  water: z.boolean().default(false),
  /**
   * Asentamiento abandonado: no da nada; encima se construye un centro urbano
   * (los edificios con `settlement`), y al caer este vuelve a quedar libre.
   */
  settlement: z.boolean().default(false),
  /**
   * Adorno (los cristales del Yacimiento): no da nada ni se recoge; solo está
   * ahí y, si bloquea, no deja pasar.
   */
  decor: z.boolean().default(false),
});

export const TerrainTypeSchema = z.object({
  id: z.string().min(1),
  /** Carácter que lo representa en los archivos de mapa. */
  char: z.string().length(1),
  name: z.string().min(1),
  color: HEX_COLOR,
  land: z.boolean(),
  water: z.boolean(),
  buildable: z.boolean(),
  /** Detalles pequeños que se dibujan en algunas casillas (solo se ven: no cambian nada). */
  detail: z
    .enum(['matas', 'piedras', 'grietas', 'olas', 'brasas', 'costra', 'burbujas', 'tablas'])
    .optional(),
  /**
   * Detalles dibujados (hoja `detalles-suelo`: matas, flores, matorrales…) que se
   * reparten por sus casillas, como mucho uno en cada una. Solo se ven.
   */
  scatter: z
    .array(
      z
        .object({
          /** Animación de la hoja; cada fotograma es una variante. */
          sprite: z.string().min(1),
          /** En qué parte de las casillas sale, de media (0-1). */
          chance: z.number().positive().max(1),
          /** Sale a rodales: mucho en unas zonas y nada en otras. */
          patchy: z.boolean().optional(),
        })
        .strict(),
    )
    .min(1)
    .optional(),
  /**
   * Se dibuja como un líquido aunque no se pueda navegar (solo se ve): agua que
   * hierve o lava. Sin él, se ve como agua si `water` lo dice.
   */
  liquid: z.enum(['hirviendo', 'lava']).optional(),
});

/** Para qué unidades vale un efecto; sin él, para todas. */
const EffectUnits = z.array(z.string().min(1)).min(1).optional();

/** Lo que cambia una tecnología (ver TechEffect en src/sim/rules.ts). */
export const TechEffectSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('gatherRate'),
      resource: z.string().min(1),
      multiply: z.number().positive().max(10),
      units: EffectUnits,
    })
    .strict(),
  z
    .object({
      type: z.literal('carryCapacity'),
      add: z.number().int().min(-50).max(100),
      units: EffectUnits,
    })
    .strict(),
  z.object({ type: z.literal('farmRate'), multiply: z.number().positive().max(10) }).strict(),
  z
    .object({
      type: z.literal('speed'),
      multiply: z.number().positive().max(10),
      units: EffectUnits,
    })
    .strict(),
  z
    .object({
      type: z.literal('attack'),
      multiply: z.number().positive().max(10),
      units: EffectUnits,
    })
    .strict(),
  z
    .object({
      type: z.literal('armor'),
      /** Fracción que se suma a lo que para de cada tipo de daño (0,05 es un 5 %). */
      add: z.number().min(-0.95).max(0.95),
      units: EffectUnits,
    })
    .strict(),
  z
    .object({
      type: z.literal('equipment'),
      /** Id de materials.json: el color del metal de esas unidades. */
      material: z.string().min(1),
      units: EffectUnits,
    })
    .strict(),
  z
    .object({
      type: z.literal('arrows'),
      /** Flechas de más en cada andanada de esos edificios (que disparan). */
      add: z.number().int().min(1).max(8),
      buildings: z.array(z.string().min(1)).min(1),
    })
    .strict(),
  z
    .object({
      type: z.literal('buildingAttack'),
      /** Lo que se multiplica el daño de cada flecha de esos edificios (que disparan). */
      multiply: z.number().positive().max(10),
      buildings: z.array(z.string().min(1)).min(1),
    })
    .strict(),
  z
    .object({
      type: z.literal('buildingHp'),
      /** Lo que se multiplica la vida de esos edificios (sin `buildings`, de todos). */
      multiply: z.number().positive().max(10),
      buildings: z.array(z.string().min(1)).min(1).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('trait'),
      /** La característica de su raza que mejora (el tipo de su efecto: `pack`, `souls`…). */
      trait: z.enum([
        'research',
        'pack',
        'souls',
        'shield',
        'buildingHp',
        'buildCost',
        'regen',
        'ability',
        'selfBuild',
      ]),
      /** Lo que se multiplica cada número de ese efecto, por su nombre. */
      multiply: z
        .record(z.string(), z.number().positive().max(10))
        .refine((m) => Object.keys(m).length > 0, 'nada que multiplicar')
        .optional(),
      /** Lo que se le suma a cada número de ese efecto (después de multiplicar), por su nombre. */
      add: z
        .record(z.string(), z.number().positive().max(100))
        .refine((m) => Object.keys(m).length > 0, 'nada que sumar')
        .optional(),
    })
    .strict()
    .refine((e) => e.multiply || e.add, 'no multiplica ni suma nada'),
]);

/** Lo que hace una característica de raza (ver TraitEffect en src/sim/rules.ts). */
const TraitEffectSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('research'),
      cost: z.number().positive().max(2),
      time: z.number().positive().max(2),
    })
    .strict(),
  z
    .object({
      type: z.literal('pack'),
      per: z.number().positive().max(1),
      max: z.number().positive().max(2),
      radius: z.number().positive().max(10),
    })
    .strict(),
  z
    .object({
      type: z.literal('souls'),
      resource: z.string().min(1),
      amount: z.number().int().positive().max(1000),
      radius: z.number().positive().max(20),
      /** Lo que cura cada alma a cada una de las suyas de alrededor (0, nada). */
      heal: z.number().min(0).max(100).default(0),
    })
    .strict(),
  z
    .object({
      type: z.literal('shield'),
      fraction: z.number().positive().max(1),
      delay: z.number().positive().max(60),
      recharge: z.number().positive().max(60),
    })
    .strict(),
  z.object({ type: z.literal('buildingHp'), multiply: z.number().positive().max(5) }).strict(),
  z
    .object({
      type: z.literal('buildCost'),
      buildings: z.array(z.string().min(1)).min(1),
      multiply: z.number().positive().max(5),
    })
    .strict(),
  z
    .object({
      type: z.literal('regen'),
      amount: z.number().positive().max(100),
      delay: z.number().min(0).max(60),
    })
    .strict(),
  z
    .object({
      type: z.literal('ability'),
      units: z.array(z.string().min(1)).min(1),
      ability: AbilitySchema,
    })
    .strict(),
  z.object({ type: z.literal('selfBuild'), rate: z.number().positive().max(10) }).strict(),
]);

/** Una característica de una raza, desde una edad (sin ella, desde el principio). */
const TraitSchema = z
  .object({
    name: z.string().min(1),
    /** Lo que hace, en una frase, para el menú y la ayuda. */
    help: z.string().min(1),
    age: z.string().min(1).optional(),
    effects: z.array(TraitEffectSchema).min(1),
  })
  .strict();

/** Una raza (src/data/races.json): cada jugador juega con una. */
export const RaceSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones'),
    name: z.string().min(1),
    /** Lo que es, en pocas palabras ("Humanos"). */
    description: z.string().min(1),
    /** Sus características especiales, en orden. */
    traits: z.array(TraitSchema).default([]),
    /** Unidad cuyo dibujo hace de retrato de la raza en los menús (su infantería). */
    portrait: z.string().min(1).optional(),
    /**
     * El dibujo propio de sus edificios: id de sprite por id de edificio. El que no
     * está se ve como en buildings.json (los de los Sergones y los especiales).
     */
    buildings: z.record(z.string(), z.string().min(1)).default({}),
  })
  .strict();

/**
 * Material del equipo (src/data/materials.json): el color con que se tiñe el
 * metal de las unidades que lo llevan (armas, escudos, cascos).
 */
export const MaterialSchema = z
  .object({ id: z.string().min(1), name: z.string().min(1), color: HEX_COLOR })
  .strict();

/** Tecnología que se investiga en un edificio (valores provisionales hasta el equilibrado). */
export const TechTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Edificio donde se investiga. */
  building: z.string().min(1),
  /** Lo que cuesta, por id de recurso. */
  cost: z.record(z.string(), z.number().int().min(0)).optional(),
  /** Segundos que tarda. */
  researchTime: z.number().positive().max(600),
  /** Tecnologías que hay que tener antes. */
  requires: z.array(z.string()).default([]),
  /** Edad desde la que se puede investigar (id de ages.json); sin ella, desde la primera. */
  age: z.string().min(1).optional(),
  /** Solo la investiga esa raza (id de races.json): las que mejoran su característica. */
  race: z.string().min(1).optional(),
  effects: z.array(TechEffectSchema).min(1),
});

/**
 * Edad. Se empieza en la primera; avanzar a las demás se investiga en un edificio
 * (el centro urbano), con su coste y su tiempo (valores provisionales).
 */
export const AgeTypeSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    building: z.string().min(1).optional(),
    cost: z.record(z.string(), z.number().int().min(0)).optional(),
    researchTime: z.number().positive().max(600).optional(),
  })
  .strict();

/** Hueco de la botonera del botón de avanzar de edad: la R (la fila de arriba es de unidades). */
export const AGE_SLOT = 3;

/**
 * Huecos de la botonera de un edificio para sus líneas de tecnologías: de la A a la C
 * (la V es Reunión).
 */
export const TECH_SLOTS = 7;

export type UnitType = z.infer<typeof UnitTypeSchema>;
export type TerrainType = z.infer<typeof TerrainTypeSchema>;
export type CommandType = z.infer<typeof CommandTypeSchema>;
export type ResourceType = z.infer<typeof ResourceTypeSchema>;
export type Economy = z.infer<typeof EconomySchema>;
export type BuildingType = z.infer<typeof BuildingTypeSchema>;
export type NodeType = z.infer<typeof NodeTypeSchema>;
export type TechType = z.infer<typeof TechTypeSchema>;

/**
 * Las tecnologías de un edificio por líneas: cada una empieza por una que no pide
 * otra del mismo edificio, y detrás van las que la piden (el equipo de bronce, el de
 * plata y el de oro). En la botonera, un hueco por línea, con la siguiente que falta.
 */
export function techLines(techs: readonly TechType[], building: string): TechType[][] {
  const own = techs.filter((t) => t.building === building);
  const ids = new Set(own.map((t) => t.id));
  const lines: TechType[][] = [];
  for (const tech of own) {
    const before = tech.requires.find((id) => ids.has(id));
    const line = before ? lines.find((l) => l.some((t) => t.id === before)) : undefined;
    if (line) line.push(tech);
    else lines.push([tech]);
  }
  return lines;
}
export type AgeType = z.infer<typeof AgeTypeSchema>;
export type TechEffectType = z.infer<typeof TechEffectSchema>;
export type Combat = z.infer<typeof CombatSchema>;
export type Material = z.infer<typeof MaterialSchema>;
export type Race = z.infer<typeof RaceSchema>;

function unique<T>(items: T[], key: (item: T) => string): boolean {
  return new Set(items.map(key)).size === items.length;
}

const UnitListSchema = z
  .array(UnitTypeSchema)
  .min(1)
  .refine((units) => unique(units, (u) => u.id), 'ids repetidos');

const TerrainListSchema = z
  .array(TerrainTypeSchema)
  .min(1)
  .refine((terrains) => unique(terrains, (t) => t.id), 'ids de terreno repetidos')
  .refine((terrains) => unique(terrains, (t) => t.char), 'caracteres de terreno repetidos');

const CommandListSchema = z
  .array(CommandTypeSchema)
  .refine((commands) => unique(commands, (c) => c.id), 'ids de orden repetidos');

const BuildingListSchema = z
  .array(BuildingTypeSchema)
  .refine((buildings) => unique(buildings, (b) => b.id), 'ids de edificio repetidos');

const NodeListSchema = z
  .array(NodeTypeSchema)
  .refine((nodes) => unique(nodes, (n) => n.id), 'ids de nodo repetidos');

const AgeListSchema = z
  .array(AgeTypeSchema)
  .min(1)
  .refine((ages) => unique(ages, (a) => a.id), 'ids de edad repetidos');

const TechListSchema = z
  .array(TechTypeSchema)
  .refine((techs) => unique(techs, (t) => t.id), 'ids de tecnología repetidos');

const RaceListSchema = z
  .array(RaceSchema)
  .min(1)
  .refine((races) => unique(races, (r) => r.id), 'ids de raza repetidos');

const MaterialListSchema = z
  .array(MaterialSchema)
  .refine((materials) => unique(materials, (m) => m.id), 'ids de material repetidos');

const ResourceListSchema = z
  .array(ResourceTypeSchema)
  .min(1)
  .refine((resources) => unique(resources, (r) => r.id), 'ids de recurso repetidos');

export interface Catalog {
  units: Readonly<Record<string, UnitType>>;
  /** Por carácter del mapa. */
  terrains: Readonly<Record<string, TerrainType>>;
  commands: Readonly<Record<string, CommandType>>;
  /** En el orden en que se muestran en la barra de recursos. */
  resources: readonly ResourceType[];
  economy: Economy;
  buildings: Readonly<Record<string, BuildingType>>;
  nodes: Readonly<Record<string, NodeType>>;
  /** En el orden de technologies.json, que es el de la botonera de cada edificio. */
  techs: Readonly<Record<string, TechType>>;
  /** En orden: se empieza en la primera. */
  ages: readonly AgeType[];
  /** Tipos de daño y clases, con sus nombres. */
  combat: Combat;
  /** Materiales del equipo, por id. */
  materials: Readonly<Record<string, Material>>;
  /** En orden: la primera es la de quien no dice otra (los mapas de antes). */
  races: readonly Race[];
}

/** Datos sin validar de cada archivo; lo que no se da es el del juego. */
export interface CatalogData {
  units?: unknown;
  terrains?: unknown;
  commands?: unknown;
  resources?: unknown;
  economy?: unknown;
  buildings?: unknown;
  nodes?: unknown;
  techs?: unknown;
  ages?: unknown;
  combat?: unknown;
  materials?: unknown;
  races?: unknown;
}

export function buildCatalog(data: CatalogData = {}): Catalog {
  const unitList = UnitListSchema.parse(data.units ?? rawUnits);
  const terrainList = TerrainListSchema.parse(data.terrains ?? rawTerrains);
  const commandList = CommandListSchema.parse(data.commands ?? rawCommands);
  const byId = Object.fromEntries(commandList.map((c) => [c.id, c]));
  for (const unit of unitList) {
    const unknown = unit.commands.filter((id) => !byId[id]);
    if (unknown.length > 0) {
      throw new Error(`La unidad ${unit.id} usa órdenes que no existen: ${unknown.join(', ')}`);
    }
    const keys = unit.commands.map((id) => byId[id]!.key);
    if (new Set(keys).size !== keys.length) {
      throw new Error(`La unidad ${unit.id} tiene dos órdenes en la misma tecla`);
    }
  }
  const raceList = RaceListSchema.parse(data.races ?? rawRaces);
  for (const unit of unitList) {
    if (unit.race && !raceList.some((r) => r.id === unit.race)) {
      throw new Error(`La unidad ${unit.id} es de una raza que no existe: ${unit.race}`);
    }
    for (const [what, id] of [
      ['sale con', unit.companion],
      ['sigue a', unit.follows],
    ] as const) {
      if (id && !unitList.some((u) => u.id === id)) {
        throw new Error(`La unidad ${unit.id} ${what} una unidad que no existe: ${id}`);
      }
    }
  }
  const resourceList = ResourceListSchema.parse(data.resources ?? rawResources);
  const isResource = (id: string): boolean => resourceList.some((r) => r.id === id);
  for (const unit of unitList) {
    const unknown = Object.keys(unit.gatherer?.rates ?? {}).filter((id) => !isResource(id));
    if (unknown.length > 0) {
      throw new Error(`La unidad ${unit.id} recoge recursos que no existen: ${unknown.join(', ')}`);
    }
    const unknownCost = Object.keys(unit.cost ?? {}).filter((id) => !isResource(id));
    if (unknownCost.length > 0) {
      throw new Error(
        `La unidad ${unit.id} cuesta recursos que no existen: ${unknownCost.join(', ')}`,
      );
    }
  }
  const economyData = EconomySchema.parse(data.economy ?? rawEconomy);
  const market = economyData.market;
  const unknownResources = [
    ...Object.keys(economyData.startingResources),
    ...(market ? [market.currency, ...market.goods] : []),
  ].filter((id) => !isResource(id));
  if (unknownResources.length > 0) {
    throw new Error(`economy.json usa recursos que no existen: ${unknownResources.join(', ')}`);
  }
  if (market?.goods.includes(market.currency)) {
    throw new Error(
      `El mercado no puede comprar ni vender ${market.currency}, que es con lo que paga`,
    );
  }
  const buildingList = BuildingListSchema.parse(data.buildings ?? rawBuildings);
  const marketBuilding = buildingList.find((b) => b.market);
  if (marketBuilding && !market) {
    throw new Error(
      `El edificio ${marketBuilding.id} es un mercado, pero economy.json no tiene precios`,
    );
  }
  for (const building of buildingList) {
    for (const id of building.trains) {
      const unit = unitList.find((u) => u.id === id);
      if (!unit)
        throw new Error(`El edificio ${building.id} entrena una unidad que no existe: ${id}`);
      if (!unit.trainTime) {
        throw new Error(
          `El edificio ${building.id} entrena ${id}, que no tiene tiempo de entrenamiento`,
        );
      }
    }
    const unknown = building.dropSite.filter((id) => !isResource(id));
    if (unknown.length > 0) {
      throw new Error(
        `El edificio ${building.id} recoge recursos que no existen: ${unknown.join(', ')}`,
      );
    }
    if (building.farm && !isResource(building.farm.resource)) {
      throw new Error(
        `La granja ${building.id} da un recurso que no existe: ${building.farm.resource}`,
      );
    }
    const unknownCost = Object.keys(building.cost ?? {}).filter((id) => !isResource(id));
    if (unknownCost.length > 0) {
      throw new Error(
        `El edificio ${building.id} cuesta recursos que no existen: ${unknownCost.join(', ')}`,
      );
    }
  }
  for (const building of buildingList) {
    for (const race of raceList) {
      if (trainedBy(building, unitList, race.id).length > COMMAND_KEYS.length) {
        throw new Error(
          `El edificio ${building.id} entrena más de ${COMMAND_KEYS.length} unidades para ${race.name}: no caben en su botonera`,
        );
      }
    }
  }
  for (const unit of unitList) {
    for (const id of unit.builds) {
      const building = buildingList.find((b) => b.id === id);
      if (!building)
        throw new Error(`La unidad ${unit.id} construye un edificio que no existe: ${id}`);
      if (!building.buildTime) {
        throw new Error(
          `La unidad ${unit.id} construye ${id}, que no tiene tiempo de construcción`,
        );
      }
    }
  }
  const nodeList = NodeListSchema.parse(data.nodes ?? rawNodes);
  for (const node of nodeList) {
    if (node.settlement && node.decor) {
      throw new Error(`El nodo ${node.id} no puede ser asentamiento y adorno a la vez`);
    }
    const nothing = node.settlement || node.decor;
    if (nothing ? node.resource !== undefined : !isResource(node.resource ?? '')) {
      throw new Error(
        node.settlement
          ? `El asentamiento ${node.id} no da recursos`
          : node.decor
            ? `El adorno ${node.id} no da recursos`
            : `El nodo ${node.id} da un recurso que no existe: ${node.resource}`,
      );
    }
  }
  if (
    buildingList.some((b) => b.settlement) &&
    !nodeList.some((n) => n.settlement && n.blocking === false)
  ) {
    throw new Error('Hay edificios que van sobre un asentamiento, pero ningún asentamiento');
  }
  for (const unit of unitList) {
    const carcass = unit.animal?.carcass;
    if (carcass && !nodeList.some((n) => n.id === carcass)) {
      throw new Error(`El animal ${unit.id} se convierte en un nodo que no existe: ${carcass}`);
    }
  }
  const combat = CombatSchema.parse(data.combat ?? rawCombat);
  checkCombat(combat, unitList, buildingList);
  const materialList = MaterialListSchema.parse(data.materials ?? rawMaterials);
  const techList = TechListSchema.parse(data.techs ?? rawTechs);
  checkTechs(
    techList,
    unitList,
    buildingList,
    isResource,
    (id) => materialList.some((m) => m.id === id),
    raceList,
  );
  const ageList = AgeListSchema.parse(data.ages ?? rawAges);
  checkAges(ageList, unitList, buildingList, techList, isResource, raceList);
  checkRaces(raceList, unitList, buildingList, ageList, isResource);
  checkCommandKeys(unitList, buildingList, byId, raceList);
  for (const race of raceList) {
    if (race.portrait && !unitList.some((u) => u.id === race.portrait)) {
      throw new Error(
        `El retrato de la raza ${race.id} es de una unidad que no existe: ${race.portrait}`,
      );
    }
  }
  // Un mismo id no puede ser a la vez unidad, edificio, nodo, tecnología o edad: la
  // selección, los retratos y las colas de los edificios los mezclan.
  const kinds = [...unitList, ...buildingList, ...nodeList, ...techList, ...ageList].map(
    (k) => k.id,
  );
  const repeated = kinds.filter((id, k) => kinds.indexOf(id) !== k);
  if (repeated.length > 0) {
    throw new Error(
      `Ids repetidos entre unidades, edificios, nodos, tecnologías y edades: ${repeated.join(', ')}`,
    );
  }
  return {
    units: Object.fromEntries(unitList.map((u) => [u.id, u])),
    terrains: Object.fromEntries(terrainList.map((t) => [t.char, t])),
    commands: byId,
    resources: resourceList,
    economy: economyData,
    buildings: Object.fromEntries(buildingList.map((b) => [b.id, b])),
    nodes: Object.fromEntries(nodeList.map((n) => [n.id, n])),
    techs: Object.fromEntries(techList.map((t) => [t.id, t])),
    ages: ageList,
    combat,
    materials: Object.fromEntries(materialList.map((m) => [m.id, m])),
    races: raceList,
  };
}

/** Comprueba que vida, armaduras, clases y ataques usan tipos de daño y clases que existen. */
/**
 * Cada botón tiene su sitio fijo en la botonera. Los edificios que se construyen llevan
 * su tecla, que no es la de ninguna orden (así no se mueven aunque se elijan a la vez
 * tropas con órdenes), y en una misma unidad, con cualquier raza, no chocan sus órdenes,
 * sus habilidades (las suyas y las que le da la raza), sus edificios y el botón de la
 * página «Militares» (MILITARY_KEY). En esa página solo están los edificios militares
 * (en cualquier tecla menos la de volver) y volver.
 */
function checkCommandKeys(
  units: UnitType[],
  buildings: BuildingType[],
  commands: Readonly<Record<string, CommandType>>,
  races: Race[],
): void {
  const orderKeys = new Set(Object.values(commands).map((c) => c.key));
  for (const building of buildings) {
    if (building.military && building.key === BACK_KEY) {
      throw new Error(
        `El edificio ${building.id} va en la tecla ${BACK_KEY}, que en la página Militares es la de volver`,
      );
    }
    if (!building.military && building.key && orderKeys.has(building.key)) {
      throw new Error(
        `El edificio ${building.id} va en la tecla ${building.key}, que es la de una orden`,
      );
    }
  }
  for (const unit of units) {
    for (const race of [undefined, ...races]) {
      const used = new Map<CommandKey, string>();
      const take = (key: CommandKey, what: string) => {
        const other = used.get(key);
        if (other) {
          throw new Error(
            `La unidad ${unit.id} tiene ${other} y ${what} en la misma tecla (${key})`,
          );
        }
        used.set(key, what);
      };
      for (const id of unit.commands) take(commands[id]!.key, `la orden ${id}`);
      const extra = (race?.traits ?? []).flatMap((t) =>
        t.effects.flatMap((e) =>
          e.type === 'ability' && e.units.includes(unit.id) ? [e.ability] : [],
        ),
      );
      [...unit.abilities, ...extra].forEach((ability, k) => {
        take(ability.key ?? COMMAND_KEYS[k]!, `la habilidad ${ability.id}`);
      });
      const military = new Map<CommandKey, string>();
      for (const id of unit.builds) {
        const building = buildings.find((b) => b.id === id)!;
        if (!building.key) {
          throw new Error(
            `El edificio ${id} se construye pero no tiene tecla en la botonera (key)`,
          );
        }
        if (!building.military) {
          take(building.key, `construir ${id}`);
          continue;
        }
        const other = military.get(building.key);
        if (other) {
          throw new Error(
            `La unidad ${unit.id} tiene construir ${other} y construir ${id} en la misma tecla de la página Militares (${building.key})`,
          );
        }
        military.set(building.key, id);
      }
      if (military.size > 0) take(MILITARY_KEY, 'la página Militares');
    }
  }
}

function checkCombat(combat: Combat, units: UnitType[], buildings: BuildingType[]): void {
  const isType = (id: string): boolean => combat.damageTypes.some((t) => t.id === id);
  const isClass = (id: string): boolean => combat.classes.some((c) => c.id === id);
  const things = [
    ...units.map((u) => ({ what: `La unidad ${u.id}`, ...u })),
    ...buildings.map((b) => ({ what: `El edificio ${b.id}`, ...b })),
  ];
  for (const thing of things) {
    const types = [...Object.keys(thing.armor), ...Object.keys(thing.attack?.damage ?? {})];
    const badTypes = types.filter((id) => !isType(id));
    if (badTypes.length > 0) {
      throw new Error(`${thing.what} usa tipos de daño que no existen: ${badTypes.join(', ')}`);
    }
    const classes = [...thing.classes, ...Object.keys(thing.attack?.bonus ?? {})];
    const badClasses = classes.filter((id) => !isClass(id));
    if (badClasses.length > 0) {
      throw new Error(`${thing.what} usa clases que no existen: ${badClasses.join(', ')}`);
    }
    if (thing.attack && !thing.hp) {
      throw new Error(`${thing.what} ataca pero no tiene vida (hp)`);
    }
    if (thing.attack?.minRange !== undefined && thing.attack.minRange >= thing.attack.range) {
      throw new Error(`${thing.what} tiene el alcance mínimo igual o mayor que el alcance`);
    }
  }
  for (const u of units) {
    if (u.attack?.arrows !== undefined) {
      throw new Error(`La unidad ${u.id} tira varias flechas: eso es solo de los edificios`);
    }
  }
  for (const b of buildings) {
    const attack = b.attack;
    const special =
      attack?.strike ??
      attack?.splash ??
      attack?.lifesteal ??
      attack?.desperation ??
      attack?.fire ??
      attack?.pierce;
    if (special) {
      throw new Error(`El edificio ${b.id} dispara, pero solo flechas: sin golpes especiales`);
    }
    if (attack && attack.range < 2) {
      throw new Error(`El edificio ${b.id} dispara: su alcance es de 2 casillas o más`);
    }
    if (attack?.buildingsOnly || attack?.minRange !== undefined) {
      throw new Error(
        `El edificio ${b.id} dispara a la tropa a su alcance: sin alcance mínimo ni solo a edificios`,
      );
    }
  }
}

/**
 * Comprueba las edades: la primera es donde se empieza (sin coste); las demás se
 * investigan en un edificio que existe; y lo que pide una edad pide una que existe.
 */
function checkAges(
  ages: AgeType[],
  units: UnitType[],
  buildings: BuildingType[],
  techs: TechType[],
  isResource: (id: string) => boolean,
  races: Race[],
): void {
  const [first, ...rest] = ages;
  if (first && (first.building || first.cost || first.researchTime)) {
    throw new Error(`La primera edad (${first.id}) es la de partida: no se investiga`);
  }
  for (const age of rest) {
    const where = `La edad ${age.id}`;
    if (!age.building || !age.researchTime) {
      throw new Error(`${where} necesita el edificio donde se avanza y su tiempo (researchTime)`);
    }
    const building = buildings.find((b) => b.id === age.building);
    if (!building) {
      throw new Error(`${where} se investiga en un edificio que no existe: ${age.building}`);
    }
    if (races.some((race) => topRow(building, units, race.id) > AGE_SLOT)) {
      throw new Error(
        `El edificio ${building.id} avanza de edad y entrena más de ${AGE_SLOT} unidades: el botón de la edad va en la R`,
      );
    }
    const unknownCost = Object.keys(age.cost ?? {}).filter((id) => !isResource(id));
    if (unknownCost.length > 0) {
      throw new Error(`${where} cuesta recursos que no existen: ${unknownCost.join(', ')}`);
    }
  }
  const things = [
    ...units.map((u) => ({ what: `La unidad ${u.id}`, age: u.age })),
    ...buildings.map((b) => ({ what: `El edificio ${b.id}`, age: b.age })),
    ...techs.map((t) => ({ what: `La tecnología ${t.id}`, age: t.age })),
  ];
  for (const { what, age } of things) {
    if (age && !ages.some((a) => a.id === age)) {
      throw new Error(`${what} pide una edad que no existe: ${age}`);
    }
  }
}

/** Comprueba que las características de las razas nombran edades, recursos y unidades que existen. */
function checkRaces(
  races: Race[],
  units: UnitType[],
  buildings: BuildingType[],
  ages: AgeType[],
  isResource: (id: string) => boolean,
): void {
  for (const race of races) {
    const strange = Object.keys(race.buildings).filter((id) => !buildings.some((b) => b.id === id));
    if (strange.length > 0) {
      throw new Error(
        `${race.name} tiene dibujos de edificios que no existen: ${strange.join(', ')}`,
      );
    }
    for (const trait of race.traits) {
      const where = `La característica ${trait.name} de ${race.name}`;
      if (trait.age && !ages.some((a) => a.id === trait.age)) {
        throw new Error(`${where} pide una edad que no existe: ${trait.age}`);
      }
      for (const effect of trait.effects) {
        if (effect.type === 'souls' && !isResource(effect.resource)) {
          throw new Error(`${where} da un recurso que no existe: ${effect.resource}`);
        }
        const unknown =
          effect.type === 'ability'
            ? effect.units.filter((id) => !units.some((u) => u.id === id))
            : [];
        if (unknown.length > 0) {
          throw new Error(`${where} es para unidades que no existen: ${unknown.join(', ')}`);
        }
        const missing =
          effect.type === 'buildCost'
            ? effect.buildings.filter((id) => !buildings.some((b) => b.id === id))
            : [];
        if (missing.length > 0) {
          throw new Error(`${where} es para edificios que no existen: ${missing.join(', ')}`);
        }
      }
    }
  }
}

/** Comprueba que cada tecnología apunta a cosas que existen y que no hay requisitos en círculo. */
/** Una tecnología que mejora la característica de su raza: que la raza la tenga, con esos números. */
function checkTraitBoost(
  where: string,
  race: string | undefined,
  effect: Extract<TechEffectType, { type: 'trait' }>,
  races: Race[],
): void {
  if (!race) {
    throw new Error(`${where} mejora una característica de raza: dile de qué raza es (race)`);
  }
  const target = races
    .find((r) => r.id === race)
    ?.traits.flatMap((t) => t.effects)
    .find((e) => e.type === effect.trait);
  if (!target) {
    throw new Error(`${where} mejora ${effect.trait}, que la raza ${race} no tiene`);
  }
  const fields = target as Record<string, unknown>;
  const missing = (numbers: object = {}) =>
    Object.keys(numbers)
      .filter((k) => typeof fields[k] !== 'number')
      .join(', ');
  const [notMultiplied, notAdded] = [missing(effect.multiply), missing(effect.add)];
  if (notMultiplied) {
    throw new Error(`${where} multiplica lo que ${effect.trait} no tiene: ${notMultiplied}`);
  }
  if (notAdded) {
    throw new Error(`${where} suma a lo que ${effect.trait} no tiene: ${notAdded}`);
  }
}

/** Las tecnologías que ve una raza: las de todas y las suyas. */
export function techsOfRace<T extends { race?: string }>(techs: readonly T[], race: string): T[] {
  return techs.filter((t) => !t.race || t.race === race);
}

function checkTechs(
  techs: TechType[],
  units: UnitType[],
  buildings: BuildingType[],
  isResource: (id: string) => boolean,
  isMaterial: (id: string) => boolean,
  races: Race[],
): void {
  const byId = new Map(techs.map((t) => [t.id, t]));
  for (const tech of techs) {
    const where = `La tecnología ${tech.id}`;
    if (!buildings.some((b) => b.id === tech.building)) {
      throw new Error(`${where} se investiga en un edificio que no existe: ${tech.building}`);
    }
    const unknownCost = Object.keys(tech.cost ?? {}).filter((id) => !isResource(id));
    if (unknownCost.length > 0) {
      throw new Error(`${where} cuesta recursos que no existen: ${unknownCost.join(', ')}`);
    }
    if (tech.race && !races.some((r) => r.id === tech.race)) {
      throw new Error(`${where} es de una raza que no existe: ${tech.race}`);
    }
    const unknownRequires = tech.requires.filter((id) => !byId.has(id));
    if (unknownRequires.length > 0) {
      throw new Error(
        `${where} necesita tecnologías que no existen: ${unknownRequires.join(', ')}`,
      );
    }
    for (const effect of tech.effects) {
      if (effect.type === 'gatherRate' && !isResource(effect.resource)) {
        throw new Error(`${where} cambia un recurso que no existe: ${effect.resource}`);
      }
      if (effect.type === 'equipment' && !isMaterial(effect.material)) {
        throw new Error(`${where} usa un material que no existe: ${effect.material}`);
      }
      const unknownUnits = ('units' in effect ? (effect.units ?? []) : []).filter(
        (id) => !units.some((u) => u.id === id),
      );
      if (unknownUnits.length > 0) {
        throw new Error(`${where} cambia unidades que no existen: ${unknownUnits.join(', ')}`);
      }
      const changed = 'buildings' in effect ? (effect.buildings ?? []) : [];
      const unknownBuildings = changed.filter((id) => !buildings.some((b) => b.id === id));
      if (unknownBuildings.length > 0) {
        throw new Error(`${where} cambia edificios que no existen: ${unknownBuildings.join(', ')}`);
      }
      const silent =
        effect.type === 'arrows' || effect.type === 'buildingAttack'
          ? changed.filter((id) => !buildings.find((b) => b.id === id)?.attack)
          : [];
      if (silent.length > 0) {
        throw new Error(
          `${where} mejora las flechas de edificios que no disparan: ${silent.join(', ')}`,
        );
      }
      if (effect.type === 'trait') checkTraitBoost(where, tech.race, effect, races);
    }
  }
  for (const building of buildings) {
    // Cada raza ve las suyas y las de todas.
    const count = Math.max(
      techLines(
        techs.filter((t) => !t.race),
        building.id,
      ).length,
      ...races.map((race) => techLines(techsOfRace(techs, race.id), building.id).length),
    );
    // Las unidades van en la fila de arriba y las tecnologías en las de abajo.
    if (count > 0 && races.some((race) => topRow(building, units, race.id) > 4)) {
      throw new Error(
        `El edificio ${building.id} investiga y entrena más de 4 unidades: no caben en la fila de arriba`,
      );
    }
    if (count > TECH_SLOTS) {
      throw new Error(
        `El edificio ${building.id} tiene ${count} líneas de tecnologías; caben ${TECH_SLOTS} en su botonera`,
      );
    }
  }
  // Requisitos en círculo: nadie podría investigar ninguna de ellas.
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string, path: string[]): void => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') {
      throw new Error(`Tecnologías que se necesitan en círculo: ${[...path, id].join(' → ')}`);
    }
    state.set(id, 'visiting');
    for (const next of byId.get(id)?.requires ?? []) visit(next, [...path, id]);
    state.set(id, 'done');
  };
  for (const tech of techs) visit(tech.id, []);
}

/** Botones de la fila de arriba de un edificio para esa raza: sus unidades y, si tiene héroes, el suyo. */
function topRow(building: BuildingType, units: readonly UnitType[], race: string): number {
  const trained = trainedBy(building, units, race);
  const heroes = trained.filter((id) => units.find((u) => u.id === id)?.hero).length;
  if (heroes > 4) {
    throw new Error(`El edificio ${building.id} entrena más de 4 héroes de una raza: no caben`);
  }
  return trained.length - heroes + (heroes > 0 ? 1 : 0);
}

/** Lo que entrena un edificio para un jugador de esa raza: lo suyo y lo que no es de ninguna. */
export function trainedBy(
  building: Pick<BuildingType, 'trains'>,
  units: readonly Pick<UnitType, 'id' | 'race'>[],
  race: string,
): string[] {
  return building.trains.filter((id) => {
    const unit = units.find((u) => u.id === id);
    return !unit?.race || unit.race === race;
  });
}

/** Catálogo del juego, validado al cargar. */
export const CATALOG: Catalog = buildCatalog();

/** Nombre visible de un tipo de unidad, edificio o nodo, o de una tecnología o edad. */
export function kindName(catalog: Catalog, kind: string): string {
  return (
    (
      catalog.units[kind] ??
      catalog.buildings[kind] ??
      catalog.nodes[kind] ??
      catalog.techs[kind] ??
      catalog.ages.find((a) => a.id === kind)
    )?.name ?? kind
  );
}

/** Id del atlas de un tipo de unidad, edificio o nodo. */
export function kindSprite(catalog: Catalog, kind: string): string {
  return (catalog.units[kind] ?? catalog.buildings[kind] ?? catalog.nodes[kind])?.sprite ?? kind;
}

/** Id del atlas de un edificio del estilo de una raza (`buildingLook`), o el de siempre. */
export function buildingSprite(catalog: Catalog, kind: string, race: string | undefined): string {
  const own = catalog.races.find((r) => r.id === race)?.buildings[kind];
  return own ?? kindSprite(catalog, kind);
}

/** Una habilidad tal como la usa la simulación (sin nombre ni ayuda). */
function abilityRules(a: z.infer<typeof AbilitySchema>): AbilityRules {
  return {
    id: a.id,
    cooldown: a.cooldown,
    target: a.target,
    effects: a.effects,
    ...(a.range ? { range: a.range } : {}),
    ...(a.radius ? { radius: a.radius } : {}),
    ...(a.affects ? { affects: a.affects } : {}),
  };
}

/** Las reglas que necesita la simulación salen del catálogo. */
export function rulesFrom(catalog: Catalog): Rules {
  return {
    units: Object.fromEntries(
      Object.values(catalog.units).map((u) => [
        u.id,
        {
          id: u.id,
          speed: u.speed,
          sight: u.sight,
          radius: u.radius,
          domain: u.domain,
          population: u.population,
          ...(u.gatherer ? { gatherer: u.gatherer } : {}),
          ...(u.animal ? { animal: u.animal } : {}),
          ...(u.cost ? { cost: u.cost } : {}),
          ...(u.trainTime ? { trainTime: u.trainTime } : {}),
          ...(u.builds.length > 0 ? { builds: u.builds } : {}),
          ...(u.age ? { age: u.age } : {}),
          ...(u.race ? { race: u.race } : {}),
          ...(u.hp ? { hp: u.hp } : {}),
          ...(Object.keys(u.armor).length > 0 ? { armor: u.armor } : {}),
          ...(u.classes.length > 0 ? { classes: u.classes } : {}),
          ...(u.attack ? { attack: u.attack } : {}),
          ...(u.regen ? { regen: u.regen } : {}),
          ...(u.heal ? { heal: u.heal } : {}),
          ...(u.aura ? { aura: u.aura } : {}),
          ...(u.lastBreath ? { lastBreath: u.lastBreath } : {}),
          ...(u.hero ? { hero: true } : {}),
          ...(u.spawnCount > 1 ? { spawnCount: u.spawnCount } : {}),
          ...(u.companion ? { companion: u.companion } : {}),
          ...(u.follows ? { follows: u.follows } : {}),
          ...(u.pet ? { pet: true } : {}),
          ...(u.abilities.length > 0 ? { abilities: u.abilities.map(abilityRules) } : {}),
        },
      ]),
    ),
    terrains: Object.fromEntries(
      Object.values(catalog.terrains).map((t) => [
        t.char,
        { id: t.id, land: t.land, water: t.water, buildable: t.buildable },
      ]),
    ),
    economy: catalog.economy,
    buildings: Object.fromEntries(
      Object.values(catalog.buildings).map((b) => [
        b.id,
        {
          id: b.id,
          size: b.size,
          sight: b.sight,
          population: b.population,
          dropSite: b.dropSite,
          trains: b.trains,
          ...(b.cost ? { cost: b.cost } : {}),
          ...(b.buildTime ? { buildTime: b.buildTime } : {}),
          ...(b.blocking ? {} : { blocking: false }),
          ...(b.farm ? { farm: b.farm } : {}),
          ...(b.age ? { age: b.age } : {}),
          ...(b.dock ? { dock: true } : {}),
          ...(b.market ? { market: true } : {}),
          ...(b.line ? { line: true } : {}),
          ...(b.gate ? { gate: true } : {}),
          ...(b.settlement ? { settlement: true } : {}),
          ...(b.hp ? { hp: b.hp } : {}),
          ...(Object.keys(b.armor).length > 0 ? { armor: b.armor } : {}),
          ...(b.classes.length > 0 ? { classes: b.classes } : {}),
          ...(b.attack ? { attack: b.attack } : {}),
        },
      ]),
    ),
    nodes: Object.fromEntries(
      Object.values(catalog.nodes).map((n) => [
        n.id,
        {
          id: n.id,
          resource: n.resource ?? '',
          amount: n.amount,
          size: n.size,
          blocking: n.blocking,
          ...(n.water ? { water: true } : {}),
          ...(n.settlement ? { settlement: true } : {}),
        },
      ]),
    ),
    techs: Object.fromEntries([
      ...Object.values(catalog.techs).map((t) => [
        t.id,
        {
          id: t.id,
          building: t.building,
          researchTime: t.researchTime,
          effects: t.effects,
          ...(t.cost ? { cost: t.cost } : {}),
          ...(t.requires.length > 0 ? { requires: t.requires } : {}),
          ...(t.age ? { age: t.age } : {}),
          ...(t.race ? { race: t.race } : {}),
        },
      ]),
      // Avanzar de edad es una tecnología sin efectos que necesita la edad anterior.
      ...catalog.ages.slice(1).map((a, k) => [
        a.id,
        {
          id: a.id,
          building: a.building ?? '',
          researchTime: a.researchTime ?? 0,
          effects: [],
          ...(a.cost ? { cost: a.cost } : {}),
          ...(k > 0 ? { requires: [catalog.ages[k]!.id] } : {}),
        },
      ]),
    ]),
    ages: catalog.ages.map((a) => ({ id: a.id })),
    races: catalog.races.map((r) => ({
      id: r.id,
      traits: r.traits.map((t) => ({
        ...(t.age ? { age: t.age } : {}),
        effects: t.effects.map((e) =>
          e.type === 'ability' ? { ...e, ability: abilityRules(e.ability) } : e,
        ),
      })),
    })),
    ...(catalog.combat.veterancy ? { veterancy: catalog.combat.veterancy } : {}),
  };
}
