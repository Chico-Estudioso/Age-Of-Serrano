import { copyMusicState } from './music';
import type { RngState } from './rng';
import { copyAction, copyCinematic, type ScriptState } from './triggers';
import { NEVER_HURT, type UnitTask, type World } from './world';

export const SNAPSHOT_FORMAT = 'age-of-serrano/partida';
export const SNAPSHOT_VERSION = 28;

type Doc = Record<string, unknown>;

/** `MIGRATIONS[n]` convierte el mundo guardado de la versión n a la n + 1. */
const MIGRATIONS: Readonly<Record<number, (world: Doc) => Doc>> = {
  // v28: fuego en el suelo. No ardía nada.
  27: (world) => ({ ...world, fires: [] }),
  // v27: el mercado. Nadie había comprado ni vendido: todos los precios, en el de partida.
  26: (world) => ({ ...world, market: {} }),
  // v26: edificios que disparan (la torre). Ninguno disparaba.
  25: (world) => ({
    ...world,
    buildings: (world.buildings as Doc[]).map((b) => ({ ...b, shot: null })),
  }),
  // v25: música de las misiones. En las partidas de antes sonaba siempre la del juego.
  24: (world) => ({ ...world, music: { choice: { kind: 'synth' }, fade: 0, tick: 0 } }),
  // v24: los grupos van a la velocidad del más lento. Las de antes iban cada una a la suya.
  23: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({ ...u, pace: 0 })),
  }),
  // v23: veteranía. Nadie había matado a nadie todavía (no se contaba).
  22: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({ ...u, kills: 0 })),
  }),
  // v22: actores que hacen de una tropa del mapa. Los de antes eran solo de la cinemática.
  21: (world) => {
    const script = world.script as Doc | null;
    if (!script) return world;
    return {
      ...world,
      script: {
        ...script,
        cinematics: (script.cinematics as Doc[]).map((c) => ({
          ...c,
          actors: (c.actors as Doc[]).map((a) => ({ ...a, fromMap: false })),
        })),
      },
    };
  },
  // v21: bandos. En las partidas de antes cada jugador iba solo.
  20: (world) => ({
    ...world,
    players: (world.players as Doc[]).map((p) => ({ ...p, side: p.id })),
  }),
  // v20: escudos y regeneración de las razas. Nadie tenía escudo gastado.
  19: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({ ...u, shieldLost: 0, hurtAt: NEVER_HURT })),
  }),
  // v19: habilidades activas. Nadie había usado ninguna.
  18: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({ ...u, cooldowns: {} })),
  }),
  // v18: golpes especiales y estados (aturdida, lenta). Nadie los tenía.
  17: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({ ...u, hits: 0, effects: [] })),
  }),
  // v17: razas. En las partidas de antes todos jugaban con las tropas de los Sergones.
  16: (world) => ({
    ...world,
    players: (world.players as Doc[]).map((p) => ({ ...p, race: 'sergones' })),
  }),
  // v16: cinemáticas. Los triggers de las partidas antiguas no tenían.
  15: (world) => {
    const script = world.script as Doc | null;
    return { ...world, script: script ? { ...script, cinematics: [], played: [] } : null };
  },
  // v15: diálogos. Los triggers de las partidas antiguas no tenían.
  14: (world) => {
    const script = world.script as Doc | null;
    return {
      ...world,
      script: script ? { ...script, characters: [], dialogs: [], said: [] } : null,
    };
  },
  // v14: triggers, y objetivos escondidos. Las partidas antiguas no tenían triggers.
  13: (world) => {
    const mission = world.mission as Doc | null;
    return {
      ...world,
      script: null,
      mission: mission
        ? {
            ...mission,
            objectives: (mission.objectives as Doc[]).map((o) => ({ ...o, hidden: false })),
          }
        : null,
    };
  },
  // v13: misiones. Las partidas antiguas eran libres (se gana conquistando).
  12: (world) => ({ ...world, mission: null }),
  // v12: la IA. En las partidas antiguas todos los jugadores eran personas.
  11: (world) => ({
    ...world,
    players: (world.players as Doc[]).map((p) => ({ ...p, ai: null })),
  }),
  // v11: combate. Nada había recibido daño todavía.
  10: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({ ...u, damage: 0 })),
    buildings: (world.buildings as Doc[]).map((b) => ({ ...b, damage: 0 })),
  }),
  // v10: tecnologías investigadas de cada jugador (las partidas antiguas no tenían).
  9: (world) => ({
    ...world,
    players: (world.players as Doc[]).map((p) => ({ ...p, techs: [] })),
  }),
  // v9: punto de reunión de cada edificio (las partidas antiguas no tenían).
  8: (world) => ({
    ...world,
    buildings: (world.buildings as Doc[]).map((b) => ({ ...b, rally: null })),
  }),
  // v8: construcción. Los edificios de antes ya estaban acabados; los trabajos eran de recoger.
  7: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({
      ...u,
      task: u.task ? { type: 'gather', ...(u.task as Doc) } : null,
    })),
    buildings: (world.buildings as Doc[]).map((b) => ({ ...b, built: true, work: 0 })),
  }),
  // v7: cola de entrenamiento de cada edificio.
  6: (world) => ({
    ...world,
    buildings: (world.buildings as Doc[]).map((b) => ({ ...b, queue: [], progress: 0 })),
  }),
  // v6: animales (comida de cada unidad) y caza (animal de cada trabajo).
  5: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({
      ...u,
      food: 0,
      task: u.task ? { ...(u.task as Doc), animal: 0 } : null,
    })),
  }),
  // v5: trabajo y carga de cada unidad (las partidas antiguas no recogían nada).
  4: (world) => ({
    ...world,
    units: (world.units as Doc[]).map((u) => ({ ...u, task: null, carry: null })),
  }),
  // v4: edificios y nodos de recursos (las partidas antiguas no tenían).
  3: (world) => ({ ...world, buildings: [], nodes: [], obstacleRevision: 0 }),
  // v3: recursos de cada jugador (las partidas antiguas no tenían: empiezan a cero).
  2: (world) => ({
    ...world,
    players: (world.players as Doc[]).map((p) => ({ ...p, resources: {} })),
  }),
  // v2: caminos. Las unidades que iban a algún sitio vuelven a pedir su camino.
  1: (world) => {
    const units = (world.units as Doc[]).map((u): Doc => ({
      ...u,
      path: [],
      stall: 0,
      retries: 0,
    }));
    const pathQueue = units
      .filter((u) => u.target)
      .map((u) => ({ units: [u.id], ...(u.target as { x: number; y: number }), formed: true }));
    return { ...world, units, pathQueue };
  },
};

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
  let world = snapshot.world as unknown as Doc;
  for (let v = snapshot.version; v < SNAPSHOT_VERSION; v++) {
    const migration = MIGRATIONS[v];
    if (!migration) throw new Error(`No se sabe convertir la partida de la versión ${v}`);
    world = migration(world);
  }
  return structuredCloneWorld(world as unknown as World);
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

function cloneTask(task: UnitTask): UnitTask {
  return task.type === 'attack'
    ? { ...task, resume: task.resume ? { ...task.resume } : null }
    : { ...task };
}

function structuredCloneWorld(world: World): World {
  return {
    tick: world.tick,
    rng: [...world.rng] as RngState,
    map: { ...world.map, terrain: [...world.map.terrain], heights: [...world.map.heights] },
    players: world.players.map((p) => ({
      ...p,
      resources: { ...p.resources },
      techs: [...p.techs],
      ...(p.bonuses ? { bonuses: p.bonuses.map((e) => ({ ...e })) } : {}),
      ...(p.bans ? { bans: [...p.bans] } : {}),
      ...(p.swaps ? { swaps: { ...p.swaps } } : {}),
    })),
    units: world.units.map((u) => ({
      ...u,
      target: u.target ? { ...u.target } : null,
      path: u.path.map((p) => ({ ...p })),
      task: u.task ? cloneTask(u.task) : null,
      carry: u.carry ? { ...u.carry } : null,
      effects: u.effects.map((e) => ({ ...e })),
      cooldowns: { ...u.cooldowns },
    })),
    buildings: world.buildings.map((b) => ({
      ...b,
      queue: [...b.queue],
      rally: b.rally ? { ...b.rally } : null,
    })),
    nodes: world.nodes.map((n) => ({ ...n })),
    obstacleRevision: world.obstacleRevision,
    nextId: world.nextId,
    fog: world.fog
      ? {
          revision: world.fog.revision,
          seen: Object.fromEntries(
            Object.entries(world.fog.seen).map(([id, seen]) => [id, [...seen]]),
          ),
        }
      : null,
    pathQueue: world.pathQueue.map((r) => ({ ...r, units: [...r.units] })),
    mission: world.mission
      ? {
          player: world.mission.player,
          objectives: world.mission.objectives.map((o) => ({ ...o })),
          defeat: world.mission.defeat.map((d) => ({ ...d })),
          regions: world.mission.regions.map((r) => ({ ...r })),
          done: [...world.mission.done],
        }
      : null,
    script: world.script ? cloneScript(world.script) : null,
    music: copyMusicState(world.music),
    fires: world.fires.map((f) => ({ ...f })),
    market: { ...world.market },
  };
}

function cloneScript(script: ScriptState): ScriptState {
  return {
    player: script.player,
    triggers: script.triggers.map((t) => ({
      ...t,
      event: { ...t.event },
      conditions: t.conditions.map((c) => ({ ...c })),
      actions: t.actions.map(copyAction),
    })),
    variables: { ...script.variables },
    regions: script.regions.map((r) => ({ ...r })),
    messages: script.messages.map((m) => ({ ...m })),
    characters: script.characters.map((c) => ({ ...c, portrait: c.portrait && { ...c.portrait } })),
    dialogs: script.dialogs.map((d) => ({ ...d, lines: d.lines.map((l) => ({ ...l })) })),
    said: script.said.map((s) => ({ ...s })),
    cinematics: script.cinematics.map(copyCinematic),
    played: script.played.map((p) => ({ ...p })),
    result: script.result,
    commands: script.commands.map((c) => ({
      ...c,
      ...('units' in c ? { units: [...c.units] } : {}),
    })),
    events: script.events.map((e) => ({ ...e })),
  };
}
