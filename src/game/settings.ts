/** Ajustes de quien juega (no de la partida), guardados en el navegador como los volúmenes. */
export interface Settings {
  /** Esquema táctil alternativo: un dedo mueve la cámara y la caja es mantener pulsado y arrastrar. */
  oneFingerPan: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = { oneFingerPan: false };

/** Dónde se guardan (localStorage). */
export const SETTINGS_KEY = 'age-of-serrano/ajustes';

/** Ajustes guardados; lo que falte o no se entienda, el de siempre. */
export function parseSettings(text: string | null): Settings {
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  return {
    oneFingerPan:
      typeof saved.oneFingerPan === 'boolean' ? saved.oneFingerPan : DEFAULT_SETTINGS.oneFingerPan,
  };
}

/** Los guardados en `storage`, o los de siempre si no se puede leer (modo privado, bloqueado). */
export function loadSettings(storage: Pick<Storage, 'getItem'> | null | undefined): Settings {
  try {
    return parseSettings(storage?.getItem(SETTINGS_KEY) ?? null);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Los guarda si se puede; si no, se usan igual hasta cerrar. */
export function saveSettings(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  settings: Settings,
): void {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Sin almacenamiento (modo privado de Safari, cuota llena): no pasa nada.
  }
}
