import type { RngState } from './rng';
import type { World } from './world';

export const SNAPSHOT_FORMAT = 'age-of-serrano/partida';
export const SNAPSHOT_VERSION = 1;

/** Estado completo de una partida en forma de JSON: guardar, cargar y comparar. */
export interface WorldSnapshot {
  format: typeof SNAPSHOT_FORMAT;
  version: number;
  world: World;
}

export function serializeWorld(world: World): WorldSnapshot {
  return {
    format: SNAPSHOT_FORMAT,
    version: SNAPSHOT_VERSION,
    world: structuredCloneWorld(world),
  };
}

export function restoreWorld(snapshot: WorldSnapshot): World {
  if (snapshot.format !== SNAPSHOT_FORMAT) throw new Error('El archivo no es una partida guardada');
  if (snapshot.version > SNAPSHOT_VERSION) {
    throw new Error('La partida es de una versión más nueva del juego');
  }
  return structuredCloneWorld(snapshot.world);
}

/** Huella del estado (FNV-1a de 32 bits): dos mundos iguales dan la misma huella. */
export function hashWorld(world: World): string {
  const text = JSON.stringify(world);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function structuredCloneWorld(world: World): World {
  return {
    tick: world.tick,
    rng: [...world.rng] as RngState,
    map: { ...world.map, terrain: [...world.map.terrain], heights: [...world.map.heights] },
    players: world.players.map((p) => ({ ...p })),
    units: world.units.map((u) => ({ ...u, target: u.target ? { ...u.target } : null })),
    nextId: world.nextId,
    fog: world.fog
      ? {
          revision: world.fog.revision,
          seen: Object.fromEntries(
            Object.entries(world.fog.seen).map(([id, seen]) => [id, [...seen]]),
          ),
        }
      : null,
  };
}
