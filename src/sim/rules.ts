/**
 * Reglas que la simulación necesita de los datos del juego. src/data las
 * carga y valida desde JSON; la simulación solo conoce estos tipos.
 */
export type Domain = 'land' | 'water';

export interface UnitRules {
  id: string;
  /** Casillas por segundo. */
  speed: number;
  /** Radio de visión en casillas. */
  sight: number;
  /** Radio del cuerpo en casillas: dos unidades no se solapan más que la suma de sus radios. */
  radius: number;
  domain: Domain;
  /** Plazas de población que ocupa (1 si no se indica). */
  population?: number;
  /** Si recoge recursos: cuánto lleva encima como mucho y cuánto recoge por segundo de cada uno. */
  gatherer?: GathererRules;
  /** Si es un animal que se caza (ciervo) o ganado (cabra). */
  animal?: AnimalRules;
  /** Lo que cuesta entrenarla, por id de recurso. */
  cost?: Readonly<Record<string, number>>;
  /** Segundos que tarda en entrenarse. */
  trainTime?: number;
  /** Edificios que sabe construir (ids), en el orden de su botonera. */
  builds?: readonly string[];
  /** Edad desde la que se puede entrenar (id); sin ella, desde la primera. */
  age?: string;
  /** Raza que la entrena (id); sin ella, la entrenan todas (el aldeano). */
  race?: string;
  /** Vida; sin ella no se le puede atacar (los animales se cazan aparte). */
  hp?: number;
  /** Lo que para de cada tipo de daño (0 a 1), por id de tipo de daño. */
  armor?: Readonly<Record<string, number>>;
  /** Clases a las que pertenece (infantería, caballería…): los bonus del ataque van contra ellas. */
  classes?: readonly string[];
  /** Cómo ataca; sin él, no ataca. */
  attack?: AttackRules;
  /** Vida que recupera por segundo, sola. */
  regen?: number;
  /** Si cura a los suyos (los sanadores del templo). */
  heal?: HealRules;
  /** Lo que les da a los suyos que tiene cerca (el Aullador, el Dron de escudo). */
  aura?: AuraRules;
  /** Al morir, cura a los suyos de alrededor (el Flagelante). */
  lastBreath?: { radius: number; heal: number };
  /** Habilidades que se usan con un botón (los héroes), en el orden de su botonera. */
  abilities?: readonly AbilityRules[];
  /** Héroe: un jugador solo puede tener uno de cada a la vez. */
  hero?: boolean;
  /** Cuántas salen cada vez que se entrena (Cerbero: tres); sin él, una. */
  spawnCount?: number;
  /** Tipo de unidad que sale con ella (la mascota de un héroe). */
  companion?: string;
  /** Tipo de unidad a la que sigue; si su dueño no tiene ninguna, se va. */
  follows?: string;
  /** Mascota que pasea: sin dueño da vueltas por los alrededores. */
  pet?: boolean;
}

/**
 * Una habilidad activa. A quién llega, según `target`:
 * - `self`: a quien la usa;
 * - `around`: a las unidades (aliadas o enemigas, `affects`) a `radius` casillas de quien la usa;
 * - `ally` o `enemy`: a una unidad aliada o enemiga a `range` casillas o menos;
 * - `point`: a las unidades (`affects`) a `radius` casillas de un punto a `range` o menos;
 * - `enemyBuilding`: a quien la usa, con un edificio enemigo a `range` casillas o menos.
 */
export interface AbilityRules {
  id: string;
  /** Segundos hasta que se puede volver a usar. */
  cooldown: number;
  target: 'self' | 'around' | 'ally' | 'enemy' | 'point' | 'enemyBuilding';
  range?: number;
  radius?: number;
  affects?: 'allies' | 'enemies';
  effects: readonly AbilityEffect[];
}

/** Lo que hace una habilidad a cada unidad a la que llega. */
export type AbilityEffect =
  /** Le cura esa vida. */
  | { type: 'heal'; amount: number }
  /** Le cura esa vida, y quien la usa la pierde (sin bajar de 1). */
  | { type: 'transfer'; amount: number }
  /** Le hace ese daño, sin contar la armadura; quien la usa se cura esa parte (`lifesteal`). */
  | { type: 'damage'; amount: number; lifesteal?: number }
  /** Quien la usa muere (después de lo demás). */
  | { type: 'sacrifice' }
  /** Le pone un estado esos segundos (en `flee`, huye de quien la usa). */
  | {
      type: 'status';
      status: 'stun' | 'slow' | 'haste' | 'rage' | 'armorDown' | 'flee' | 'hidden';
      seconds: number;
      amount?: number;
    };

/** Cómo cura: la vida que devuelve cada vez, cada cuánto (segundos) y hasta dónde (casillas). */
export interface HealRules {
  amount: number;
  reload: number;
  range: number;
}

/**
 * Un aura: lo que da a los suyos (y a sus aliados) a `radius` casillas. Las iguales no
 * se suman.
 */
export interface AuraRules {
  radius: number;
  /** Lo que se multiplica su golpe. */
  attack?: number;
  /** Lo que se multiplica su velocidad. */
  speed?: number;
  /** Escudo que les recarga por segundo, también en pleno combate (a los que tienen). */
  shield?: number;
}

/** Fuego que se queda en el suelo: radio, segundos que arde y daño por segundo. */
export interface FireRules {
  radius: number;
  seconds: number;
  damage: number;
}

/** Un ataque: daño de cada golpe, alcance, ritmo y bonus contra clases (los contadores). */
export interface AttackRules {
  /** Daño de cada golpe, por id de tipo de daño (corte, perforación…). */
  damage: Readonly<Record<string, number>>;
  /** Alcance en casillas, de borde a borde; cuerpo a cuerpo es casi 0. */
  range: number;
  /** No alcanza lo que tiene más cerca que esto (la catapulta), de borde a borde. */
  minRange?: number;
  /** Solo ataca edificios (el ariete): ni busca ni golpea tropas. */
  buildingsOnly?: boolean;
  /** Segundos entre golpe y golpe. */
  reload: number;
  /** Multiplicador del daño contra objetivos de esas clases (vale el mayor). */
  bonus?: Readonly<Record<string, number>>;
  /** Cada `every` golpes, uno especial (los héroes). */
  strike?: StrikeRules;
  /** Daño en área: los enemigos a `radius` casillas del golpeado reciben esa parte del golpe. */
  splash?: { radius: number; fraction: number };
  /** Parte del daño que hace que se cura (0,2: un 20 %). */
  lifesteal?: number;
  /**
   * Pega más cuanta menos vida le queda: lo que se suma a su golpe a punto de morir
   * (1: el doble), en proporción a la vida que ha perdido.
   */
  desperation?: number;
  /** Deja fuego en el suelo donde golpea. */
  fire?: FireRules;
  /**
   * Atraviesa: los enemigos que pille en línea recta hasta `length` casillas (a
   * `width` / 2 del rayo) reciben esa parte del golpe.
   */
  pierce?: { length: number; width: number; fraction: number };
  /**
   * Flechas de cada andanada (los edificios que disparan, como la fortaleza): la
   * primera, a su objetivo; las demás, a los otros enemigos a tiro más cercanos y,
   * si no hay bastantes, también a su objetivo. Sin él, una.
   */
  arrows?: number;
}

/** Un golpe especial cada tantos: más daño, empuja y aturde (lo que diga). */
export interface StrikeRules {
  every: number;
  /** Lo que se multiplica su daño. */
  multiply?: number;
  /** Casillas que empuja al golpeado, alejándolo. */
  push?: number;
  /** Segundos que lo deja aturdido. */
  stun?: number;
}

export interface AnimalRules {
  /** Comida que da al cazarlo (con la que empieza, si engorda). */
  food: number;
  /** Tipo de nodo en que se convierte al cazarlo (su carne). */
  carcass: string;
  /** Ganado: es del jugador que se le acerque y engorda con el tiempo. */
  herdable?: boolean;
  /** Comida que gana por minuto mientras engorda, hasta `maxFood`. */
  fattenPerMinute?: number;
  maxFood?: number;
  /** Da vueltas por los alrededores cuando no es de nadie. */
  wanders?: boolean;
}

export interface GathererRules {
  capacity: number;
  /** Por id de recurso. */
  rates: Readonly<Record<string, number>>;
}

export interface EconomyRules {
  /** Recursos de cada jugador al empezar, por id de recurso. */
  startingResources: Readonly<Record<string, number>>;
  /** Población máxima sin edificios que den más. */
  basePopulationCap: number;
  /** Población máxima absoluta. */
  maxPopulation: number;
  /** El mercado; sin él, no se compra ni se vende. */
  market?: MarketRules;
}

/** Precios del mercado (src/sim/market.ts). */
export interface MarketRules {
  /** Con qué se paga y qué se cobra (id de recurso). */
  currency: string;
  /** Lo que se compra y se vende (ids de recurso). */
  goods: readonly string[];
  /** Cuánto se compra o se vende de una vez. */
  lot: number;
  /** Precio de un lote al empezar, en la moneda (sin la comisión). */
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  /** Cuánto sube el precio con cada compra y baja con cada venta. */
  step: number;
  /** Lo que se queda el mercado (0 a 1): comprar cuesta el precio más esto y vender da el precio menos esto. */
  commission: number;
  /** Cada cuántos segundos vuelve cada precio un punto hacia el de partida. */
  recoverSeconds: number;
}

export interface TerrainRules {
  id: string;
  /** Lo pisan las unidades de tierra. */
  land: boolean;
  /** Lo navegan los barcos. */
  water: boolean;
  /** Se puede construir encima (si no se dice, sí cuando es tierra). */
  buildable?: boolean;
}

export interface BuildingRules {
  id: string;
  /** Casillas que ocupa: ancho (eje x) y alto (eje y). */
  size: readonly [number, number];
  /** Radio de visión en casillas, desde el centro. */
  sight: number;
  /** Plazas de población que da a su dueño. */
  population: number;
  /** Recursos que se pueden dejar en él (ids de recurso). */
  dropSite: readonly string[];
  /** Unidades que entrena (ids de unidad), en el orden de la botonera. */
  trains?: readonly string[];
  /** Lo que cuesta construirlo, por id de recurso. */
  cost?: Readonly<Record<string, number>>;
  /** Segundos que tarda un aldeano en construirlo; sin él, no se puede construir. */
  buildTime?: number;
  /** false: se puede pisar (la granja); si no se dice, cierra el paso. */
  blocking?: boolean;
  /** Granja: un aldeano saca de ella sin fin ese recurso, a ese ritmo por segundo. */
  farm?: FarmRules;
  /** Edad desde la que se puede construir (id); sin ella, desde la primera. */
  age?: string;
  /**
   * Muelle: se pone en el agua junto a la orilla. Lo que admite (`dropSite`) solo
   * lo dejan en él los barcos, y los barcos solo dejan en muelles.
   */
  dock?: boolean;
  /** Mercado: en él se compra y se vende (con las reglas de `economy.market`). */
  market?: boolean;
  /** Vida (acabado); sin ella no se le puede atacar. Los cimientos tienen menos. */
  hp?: number;
  /** Lo que para de cada tipo de daño (0 a 1), por id de tipo de daño. */
  armor?: Readonly<Record<string, number>>;
  /** Clases a las que pertenece (edificio…): los bonus del ataque van contra ellas. */
  classes?: readonly string[];
  /** Se pone en fila, tramo a tramo (la muralla): quien acaba uno sigue con el de al lado. */
  line?: boolean;
  /** Puerta: las unidades de su dueño pasan por ella; las demás, no. */
  gate?: boolean;
  /** Solo encima de un asentamiento abandonado (el centro urbano); al caer, deja uno. */
  settlement?: boolean;
  /** Dispara (la torre) a las tropas enemigas a su alcance, acabado. */
  attack?: AttackRules;
}

export interface FarmRules {
  resource: string;
  rate: number;
}

/** Nodo de recurso fijo en el mapa: árbol, mina, arbusto de bayas… */
export interface NodeRules {
  id: string;
  /** Recurso que da (id de recurso). */
  resource: string;
  /** Cantidad con la que empieza. */
  amount: number;
  /** Casillas que ocupa: ancho (eje x) y alto (eje y). */
  size: readonly [number, number];
  /** false: se puede pisar (la carne de un animal cazado); si no se dice, cierra el paso. */
  blocking?: boolean;
  /** Está en el agua (los peces): solo lo alcanzan los barcos. */
  water?: boolean;
  /** Asentamiento abandonado: no da nada; encima se construye un centro urbano. */
  settlement?: boolean;
}

/** Tecnología que un jugador investiga en un edificio; al acabar, cambia sus números. */
export interface TechRules {
  id: string;
  /** Edificio donde se investiga (id). */
  building: string;
  /** Lo que cuesta, por id de recurso. */
  cost?: Readonly<Record<string, number>>;
  /** Segundos que tarda. */
  researchTime: number;
  /** Tecnologías que hay que tener antes (ids). */
  requires?: readonly string[];
  /** Edad desde la que se puede investigar (id); sin ella, desde la primera. */
  age?: string;
  /** Solo la investiga esa raza (id): las que mejoran su característica. */
  race?: string;
  effects: readonly TechEffect[];
}

/**
 * Una edad. Avanzar a ella es una tecnología más (`techs[id]`, sin efectos, que
 * necesita la edad anterior): se investiga en la cola de su edificio y queda en
 * la lista de lo investigado del jugador.
 */
export interface AgeRules {
  id: string;
}

/**
 * Lo que cambia una tecnología. `units` limita el efecto a esos tipos de unidad;
 * sin él, vale para todas.
 */
export type TechEffect =
  /** Recoger de los nodos (árboles, minas, bayas, caza) ese recurso: el ritmo se multiplica. */
  | { type: 'gatherRate'; resource: string; multiply: number; units?: readonly string[] }
  /** Lo que se lleva encima como mucho: se suma. */
  | { type: 'carryCapacity'; add: number; units?: readonly string[] }
  /** Lo que da por segundo cada granja del jugador: se multiplica. */
  | { type: 'farmRate'; multiply: number }
  /** Velocidad al andar: se multiplica. */
  | { type: 'speed'; multiply: number; units?: readonly string[] }
  /** Daño de cada golpe (de todos sus tipos): se multiplica. */
  | { type: 'attack'; multiply: number; units?: readonly string[] }
  /** Lo que para de cada tipo de daño: se suma (0,05 es un 5 % más), hasta MAX_ARMOR. */
  | { type: 'armor'; add: number; units?: readonly string[] }
  /**
   * Material del equipo (bronce, plata…): solo cambia cómo se ven las armas y los
   * escudos. Si hay varios, vale el de la última tecnología investigada.
   */
  | { type: 'equipment'; material: string; units?: readonly string[] }
  /** Flechas de más en cada andanada de esos edificios (los que disparan). */
  | { type: 'arrows'; add: number; buildings: readonly string[] }
  /** Daño de cada flecha de esos edificios (los que disparan): se multiplica. */
  | { type: 'buildingAttack'; multiply: number; buildings: readonly string[] }
  /** Vida de esos edificios (sin `buildings`, de todos): se multiplica. */
  | { type: 'buildingHp'; multiply: number; buildings?: readonly string[] }
  /**
   * La característica de su raza de ese tipo: cada número suyo que se nombra se
   * multiplica (la manada, `{ per: 1.5, max: 1.5 }`) o se le suma algo (las almas,
   * `{ heal: 5 }`). Las sumas van después de todas las multiplicaciones.
   */
  | {
      type: 'trait';
      trait: TraitEffect['type'];
      multiply?: Readonly<Record<string, number>>;
      add?: Readonly<Record<string, number>>;
    };

export interface Rules {
  units: Readonly<Record<string, UnitRules>>;
  /** Por carácter del mapa. */
  terrains: Readonly<Record<string, TerrainRules>>;
  /** Economía; sin ella (tests), los jugadores empiezan sin recursos. */
  economy?: EconomyRules;
  /** Tipos de edificio; sin ellos (tests), no hay edificios. */
  buildings?: Readonly<Record<string, BuildingRules>>;
  /** Tipos de nodo de recurso; sin ellos (tests), no hay nodos. */
  nodes?: Readonly<Record<string, NodeRules>>;
  /** Tecnologías (también los avances de edad); sin ellas (tests), no se investiga nada. */
  techs?: Readonly<Record<string, TechRules>>;
  /** Edades en orden; sin ellas (tests), no hay edades y nada las pide. */
  ages?: readonly AgeRules[];
  /** Las razas; la primera es la de quien no dice otra. Sin ellas (tests), no hay razas. */
  races?: readonly RaceRules[];
  /** Veteranía de las tropas que matan; sin ella (tests), nadie sube de rango. */
  veterancy?: VeterancyRules;
}

/**
 * Veteranía: con `kills[n]` bajas una unidad llega al rango n + 1, y cada rango
 * le da `hp` más de vida y `attack` más de ataque (fracciones: 0,1 es un 10 %).
 */
export interface VeterancyRules {
  kills: readonly number[];
  hp: number;
  attack: number;
}

/** Una raza: sus características, cada una desde su edad (sin ella, desde el principio). */
export interface RaceRules {
  id: string;
  traits: readonly TraitRules[];
}

export interface TraitRules {
  age?: string;
  effects: readonly TraitEffect[];
}

/** Lo que hace una característica de raza a todo lo de un jugador de esa raza. */
export type TraitEffect =
  /** Las tecnologías (no las edades): su coste y su tiempo se multiplican. */
  | { type: 'research'; cost: number; time: number }
  /** Cada unidad pega `per` más por cada otra suya a `radius` casillas, hasta `max`. */
  | { type: 'pack'; per: number; max: number; radius: number }
  /**
   * Cada enemigo que muere a `radius` casillas de una suya le da `amount` de ese recurso
   * y cura `heal` de vida a cada una de las suyas que esté a esa distancia.
   */
  | { type: 'souls'; resource: string; amount: number; radius: number; heal: number }
  /**
   * Escudo: `fraction` de la vida de cada unidad para los golpes antes que la vida, y se
   * recarga entero en `recharge` segundos si no le pegan en `delay`.
   */
  | { type: 'shield'; fraction: number; delay: number; recharge: number }
  /** La vida de sus edificios se multiplica. */
  | { type: 'buildingHp'; multiply: number }
  /** Esos edificios cuestan esa parte (Constructores: las murallas, la mitad). */
  | { type: 'buildCost'; buildings: readonly string[]; multiply: number }
  /** Sus unidades recuperan `amount` de vida por segundo si no les pegan en `delay` segundos. */
  | { type: 'regen'; amount: number; delay: number }
  /** Esas unidades tienen además esta habilidad. */
  | { type: 'ability'; units: readonly string[]; ability: AbilityRules }
  /** Sus cimientos se construyen solos, como si trabajaran `rate` aldeanos. */
  | { type: 'selfBuild'; rate: number };
