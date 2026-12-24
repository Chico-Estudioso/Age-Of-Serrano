import type { MapFile } from '../data/map-format';

/**
 * Probar un mapa desde el editor: el editor deja aquí el mapa que se está
 * editando, la portada (`?probar`) empieza una partida con él, y al volver el
 * editor lo recupera tal como estaba, con sus cambios sin guardar.
 */
export interface EditorTest {
  /** El mapa (JSON del formato de mapa; se valida al usarlo). */
  map: unknown;
  /** Con qué id está guardado en el navegador, o null si no se ha guardado. */
  mapId: string | null;
  /** ¿Estaba guardado tal cual? Si no, el editor lo marca como "Sin guardar" al volver. */
  saved: boolean;
  /** Una cinemática que ver al empezar (la "vista previa" de la línea de tiempo), o null. */
  preview?: string | null;
  /** `admin` si se prueba desde el panel de administrador: al salir, se vuelve a él. */
  origin?: 'admin' | null;
}

/** Lo justo de `Storage` (sessionStorage en el navegador; un Map en los tests). */
export type TestStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const KEY = 'age-of-serrano:probar';

/** Id del mapa en la partida (y en las partidas guardadas que salgan de una prueba). */
export const TEST_MAP_ID = 'prueba-editor';

/** La sesión del navegador, o null si no deja usarla. */
export function sessionStore(): TestStorage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function saveEditorTest(storage: TestStorage, test: EditorTest): void {
  storage.setItem(KEY, JSON.stringify(test));
}

/** El mapa que se está probando, o null si no hay (o no se entiende). */
export function readEditorTest(storage: TestStorage | null): EditorTest | null {
  let data: unknown;
  try {
    data = JSON.parse(storage?.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || !('map' in data)) return null;
  const test = data as Partial<EditorTest>;
  return {
    map: test.map,
    mapId: typeof test.mapId === 'string' ? test.mapId : null,
    saved: test.saved === true,
    preview: typeof test.preview === 'string' ? test.preview : null,
    ...(test.origin === 'admin' ? { origin: 'admin' as const } : {}),
  };
}

/**
 * El mapa para ver una cinemática: el mismo con un trigger más, el primero, que
 * la pone al empezar. Solo para la partida: el editor recupera el mapa sin él.
 */
export function previewMap(map: MapFile, cinematic: string): MapFile {
  let id = 'vista-previa';
  while (map.triggers.some((t) => t.id === id)) id += '-1';
  const trigger: MapFile['triggers'][number] = {
    id,
    name: 'Vista previa',
    enabled: true,
    once: true,
    event: { type: 'start' },
    conditions: [],
    actions: [{ type: 'cinematic', cinematic }],
  };
  return { ...map, triggers: [trigger, ...map.triggers] };
}

export function clearEditorTest(storage: TestStorage): void {
  storage.removeItem(KEY);
}

/** La dirección de la portada para probar el mapa (sin editor ni partida que cargar). */
export function testUrl(href: string): string {
  const url = new URL(href);
  url.searchParams.delete('editor');
  url.searchParams.delete('cargar');
  url.searchParams.delete('admin');
  url.searchParams.set('probar', '');
  return url.href;
}

/** Qué editor era: el libre o el de campaña (`?editor=campana`). */
export type EditorKind = 'libre' | 'campana';

const MODE_KEY = 'age-of-serrano:modo-editor';

/** Lo apunta el editor al abrirse, para volver al mismo después de probar. */
export function saveEditorKind(storage: TestStorage | null, kind: EditorKind): void {
  try {
    storage?.setItem(MODE_KEY, kind);
  } catch {
    // Sin la sesión, se vuelve al libre.
  }
}

export function readEditorKind(storage: TestStorage | null): EditorKind {
  try {
    return storage?.getItem(MODE_KEY) === 'campana' ? 'campana' : 'libre';
  } catch {
    return 'libre';
  }
}

/** El editor que pide la dirección (`?editor` o `?editor=campana`), o null si no pide ninguno. */
export function editorKindFrom(search: string): EditorKind | null {
  const params = new URLSearchParams(search);
  if (!params.has('editor')) return null;
  return params.get('editor') === 'campana' ? 'campana' : 'libre';
}

/** La dirección del editor al volver de una prueba (de un mapa o de una campaña), al mismo editor. */
export function editorUrl(href: string, kind: EditorKind = readEditorKind(sessionStore())): string {
  const url = new URL(href);
  for (const key of ['probar', 'cargar', 'campana', 'mision']) url.searchParams.delete(key);
  url.searchParams.set('editor', kind === 'campana' ? 'campana' : '');
  return url.href;
}

/**
 * Probar una campaña desde el editor: su guion y sus mapas por id (JSON del
 * formato de campaña y de mapa; se validan al usarlos). La portada juega la
 * misión que pida la dirección (`?campana=<id>&mision=<n>`) con estos datos.
 */
export interface CampaignTest {
  campaign: unknown;
  /** Sin ninguno, los del juego (las demos del equipo: `src/team/demo.ts`). */
  maps: Record<string, unknown>;
  /**
   * De dónde viene: del editor (sin decirlo), del panel del equipo (la campaña
   * en desarrollo) o del panel de administrador. Al salir se vuelve ahí.
   */
  origin?: 'equipo' | 'admin';
}

const CAMPAIGN_KEY = 'age-of-serrano:probar-campana';

export function saveCampaignTest(storage: TestStorage, test: CampaignTest): void {
  storage.setItem(CAMPAIGN_KEY, JSON.stringify(test));
}

/** La campaña que se está probando, o null si no hay (o no se entiende). */
export function readCampaignTest(storage: TestStorage | null): CampaignTest | null {
  let data: unknown;
  try {
    data = JSON.parse(storage?.getItem(CAMPAIGN_KEY) ?? 'null');
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const test = data as Partial<CampaignTest>;
  if (typeof test.maps !== 'object' || test.maps === null || Array.isArray(test.maps)) return null;
  return {
    campaign: test.campaign,
    maps: test.maps,
    ...(test.origin === 'equipo' || test.origin === 'admin' ? { origin: test.origin } : {}),
  };
}

export function clearCampaignTest(storage: TestStorage): void {
  storage.removeItem(CAMPAIGN_KEY);
}

/** ¿Pide la dirección probar un mapa del editor? */
export function wantsTest(search: string): boolean {
  return new URLSearchParams(search).has('probar');
}
