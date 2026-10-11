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
}
