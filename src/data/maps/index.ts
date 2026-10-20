import prueba from './prueba.json';
import valle from './valle.json';

/** Mapas del juego por id (el de `?mapa=` en la dirección). */
export const MAPS: Readonly<Record<string, unknown>> = { valle, prueba };

/** Mapa con el que empieza la partida si no se pide otro (`?mapa=`, src/game/skirmish.ts). */
export const DEFAULT_MAP = 'valle';
