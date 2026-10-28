import type { Rules } from './rules';
import type { World } from './world';
import { SIM_TICKS_PER_SECOND as TICKS } from './constants';
import type { MissionState } from './mission';
import { hostile } from './sides';

/** Cómo va la partida para un jugador. */
export type Outcome = 'victoria' | 'derrota';

/**
 * ¿Ha perdido el jugador? Cuando no le queda ningún edificio ni ninguna unidad
 * que se pueda atacar (el ganado no cuenta), como la conquista de Age of Empires.
 */
export function isDefeated(world: World, rules: Rules, player: number): boolean {
  if (world.buildings.some((b) => b.owner === player)) return false;
  return !world.units.some((u) => u.owner === player && rules.units[u.kind]?.hp);
}

/** Por qué ha acabado una misión (`script`: lo ha decidido un trigger). */
export type MissionEnd = 'objectives' | 'defeated' | 'timeLimit' | 'lose' | 'script';

/**
 * Victoria si han perdido todos sus enemigos (los de otros bandos); derrota si
 * ha perdido él; null mientras se sigue jugando. En una misión, lo que digan
 * sus objetivos.
 */
export function outcomeFor(world: World, rules: Rules, player: number): Outcome | null {
  // Un trigger que acaba la partida manda sobre todo lo demás para quien juega.
  const scripted = world.script?.result ?? null;
  if (scripted && world.script?.player === player) return scripted;
  if (world.mission?.player === player) return missionResult(world, rules)?.outcome ?? null;
  if (isDefeated(world, rules, player)) return 'derrota';
  const enemies = world.players.filter((p) => hostile(world, player, p.id));
  if (enemies.length > 0 && enemies.every((p) => isDefeated(world, rules, p.id))) return 'victoria';
  return null;
}

/**
 * Cómo ha acabado la misión, o null si sigue (o no hay misión). Se gana al cumplir
 * todos los objetivos que no son secundarios; se pierde al quedarse sin nada o al
 * darse una condición de derrota.
 */
export function missionResult(
  world: World,
  rules: Rules,
): { outcome: Outcome; end: MissionEnd; kind?: string } | null {
  const mission: MissionState | null = world.mission;
  if (!mission) return null;
  const scripted = world.script?.result ?? null;
  if (scripted && world.script?.player === mission.player)
    return { outcome: scripted, end: 'script' };
  // Los escondidos no hacen falta mientras no se enseñen.
  const required = mission.objectives.filter((o) => !o.optional && !o.hidden);
  if (required.length > 0 && required.every((o) => mission.done.includes(o.id))) {
    return { outcome: 'victoria', end: 'objectives' };
  }
  if (isDefeated(world, rules, mission.player)) return { outcome: 'derrota', end: 'defeated' };
  for (const condition of mission.defeat) {
    if (condition.type === 'timeLimit' && world.tick >= condition.minutes * 60 * TICKS) {
      return { outcome: 'derrota', end: 'timeLimit' };
    }
    if (condition.type === 'lose' && !owns(world, mission.player, condition.kind)) {
      return { outcome: 'derrota', end: 'lose', kind: condition.kind };
    }
  }
  return null;
}

function owns(world: World, player: number, kind: string): boolean {
  return (
    world.buildings.some((b) => b.owner === player && b.kind === kind) ||
    world.units.some((u) => u.owner === player && u.kind === kind)
  );
}
