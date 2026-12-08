import aldeaTomada from './aldea-tomada.json';
import misionEjemplo from './mision-ejemplo.json';
import prueba from './prueba.json';
import valle from './valle.json';

/**
 * Mapas del juego por id (el de `?mapa=` en la dirección). Los que tienen
 * objetivos son misiones.
 */
export const MAPS: Readonly<Record<string, unknown>> = {
  valle,
  prueba,
  'mision-ejemplo': misionEjemplo,
  'aldea-tomada': aldeaTomada,
};

/** Mapa con el que empieza la partida si no se pide otro (`?mapa=`, src/game/skirmish.ts). */
export const DEFAULT_MAP = 'valle';
