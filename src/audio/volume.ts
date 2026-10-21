/** Volúmenes del menú, de 0 a 1: el general multiplica a los otros dos. */
export interface Volumes {
  general: number;
  effects: number;
  music: number;
}

export const DEFAULT_VOLUMES: Readonly<Volumes> = { general: 0.8, effects: 0.8, music: 0.6 };

/** Dónde se guardan en el navegador (localStorage): son de quien juega, no de la partida. */
export const VOLUMES_KEY = 'age-of-serrano/volumen';

/** El localStorage del navegador, o null si no deja usarlo (Safari en privado, bloqueado). */
export function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Volúmenes guardados; lo que falte o no se entienda, el de siempre. */
export function parseVolumes(text: string | null): Volumes {
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  const pick = (key: keyof Volumes): number => {
    const value = saved[key];
    return typeof value === 'number' && Number.isFinite(value)
      ? Math.min(Math.max(value, 0), 1)
      : DEFAULT_VOLUMES[key];
  };
  return { general: pick('general'), effects: pick('effects'), music: pick('music') };
}

/** Los guardados en `storage`, o los de siempre si no se puede leer (modo privado, bloqueado). */
export function loadVolumes(storage: Pick<Storage, 'getItem'> | null | undefined): Volumes {
  try {
    return parseVolumes(storage?.getItem(VOLUMES_KEY) ?? null);
  } catch {
    return { ...DEFAULT_VOLUMES };
  }
}

/** Los guarda si se puede; si no, se usan igual hasta cerrar. */
export function saveVolumes(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  v: Volumes,
): void {
  try {
    storage?.setItem(VOLUMES_KEY, JSON.stringify(v));
  } catch {
    // Sin almacenamiento (modo privado de Safari, cuota llena): no pasa nada.
  }
}

/** Del deslizador (0 a 1) a ganancia, con curva: el oído no oye lineal. */
export function sliderGain(value: number): number {
  const v = Math.min(Math.max(value, 0), 1);
  return v * v;
}
