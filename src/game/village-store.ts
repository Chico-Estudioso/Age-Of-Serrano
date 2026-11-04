import { type VillageState, parseVillageState } from './village';

/**
 * Dónde se guarda la aldea: en el navegador (una por cuenta) y, con Firebase, en
 * la nube con esa copia (`cloud-village-store.ts`, docs/VILLAGE_DESIGN.md, apartado 9).
 */
export interface VillageStore {
  /** La aldea guardada, o null si aún no hay. Si está estropeada, falla. */
  load(): Promise<VillageState | null>;
  save(state: VillageState): Promise<void>;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Clave de la aldea de una cuenta (`local` sin cuenta: el servidor de desarrollo). */
export function villageKey(account: string | null): string {
  return `age-of-serrano/aldea/${account ?? 'local'}`;
}

/** La aldea de `account` en el almacenamiento del navegador. */
export function localVillageStore(storage: Store | null, account: string | null): VillageStore {
  const key = villageKey(account);
  return {
    load: () => {
      const text = storage?.getItem(key) ?? null;
      return Promise.resolve(text ? parseVillageState(JSON.parse(text)) : null);
    },
    save: (state) => {
      storage?.setItem(key, JSON.stringify(state));
      return Promise.resolve();
    },
  };
}

/** Misiones ganadas en todas las campañas (cada una, una jornada de la aldea). */
export function totalWins(progress: Readonly<Record<string, readonly string[]>>): number {
  return Object.values(progress).reduce((sum, won) => sum + won.length, 0);
}
