import prueba from './prueba.json';
import valle from './valle.json';

/** Mapas del juego por id (el de `?mapa=` en la dirección). */
export const MAPS: Readonly<Record<string, unknown>> = { valle, prueba };

/** Mapa con el que empieza la partida si no se pide otro. */
export const DEFAULT_MAP = 'valle';

/** Id del mapa que pide la dirección (`?mapa=prueba`), o el de por defecto si no existe. */
export function mapIdFrom(search: string): string {
  const id = new URLSearchParams(search).get('mapa') ?? DEFAULT_MAP;
  return id in MAPS ? id : DEFAULT_MAP;
}
