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
}

export interface EconomyRules {
  /** Recursos de cada jugador al empezar, por id de recurso. */
  startingResources: Readonly<Record<string, number>>;
  /** Población máxima sin edificios que den más. */
  basePopulationCap: number;
  /** Población máxima absoluta. */
  maxPopulation: number;
}

export interface TerrainRules {
  id: string;
  /** Lo pisan las unidades de tierra. */
  land: boolean;
  /** Lo navegan los barcos. */
  water: boolean;
}

export interface Rules {
  units: Readonly<Record<string, UnitRules>>;
  /** Por carácter del mapa. */
  terrains: Readonly<Record<string, TerrainRules>>;
  /** Economía; sin ella (tests), los jugadores empiezan sin recursos. */
  economy?: EconomyRules;
}
