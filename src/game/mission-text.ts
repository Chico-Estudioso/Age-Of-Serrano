import { type Catalog, kindName } from '../data/catalog';
import type { MissionState } from '../sim/mission';
import { missionResult, type Outcome } from '../sim/outcome';
import type { Rules } from '../sim/rules';
import type { World } from '../sim/world';

/** Un objetivo tal y como se enseña: su texto, si está cumplido y si es secundario. */
export interface ObjectiveLine {
  id: string;
  text: string;
  done: boolean;
  optional: boolean;
}

/** Los objetivos de la misión con su estado (vacío si no hay misión). */
export function objectiveLines(mission: MissionState | null): ObjectiveLine[] {
  // Los escondidos no se enseñan hasta que un trigger los saca.
  return (mission?.objectives ?? [])
    .filter((o) => !o.hidden)
    .map((o) => ({
      id: o.id,
      text: o.text,
      done: mission?.done.includes(o.id) ?? false,
      optional: o.optional,
    }));
}

/** Cuándo se pierde la misión, en palabras (además de quedarse sin nada). */
export function defeatLines(mission: MissionState | null, catalog: Catalog): string[] {
  return (mission?.defeat ?? []).map((d) =>
    d.type === 'timeLimit'
      ? `Se acaba el tiempo en el minuto ${formatMinutes(d.minutes)}.`
      : `Si pierdes todo lo que tengas de: ${kindName(catalog, d.kind)}.`,
  );
}

/** Lo que dice la pantalla del final: por qué se ha ganado o perdido. */
export function endDetail(world: World, rules: Rules, catalog: Catalog, outcome: Outcome): string {
  // Lo ha decidido un trigger (también en un mapa sin objetivos).
  if (world.script?.result) return scriptedEnd(world.script.result);
  const result = missionResult(world, rules);
  if (!result) {
    return outcome === 'victoria'
      ? 'No le queda nada al rival.'
      : 'Te han quitado todos los edificios y las unidades.';
  }
  switch (result.end) {
    case 'objectives':
      return 'Has cumplido los objetivos de la misión.';
    case 'defeated':
      return 'Te han quitado todos los edificios y las unidades.';
    case 'timeLimit':
      return 'Se ha acabado el tiempo.';
    case 'lose':
      return `Has perdido lo que no podías perder: ${kindName(catalog, result.kind ?? '')}.`;
    case 'script':
      return scriptedEnd(result.outcome);
  }
}

function scriptedEnd(outcome: Outcome): string {
  return outcome === 'victoria' ? 'Has cumplido la misión.' : 'Has perdido la misión.';
}

/**
 * Objetivos cumplidos desde la última vez (`seen` es cuántos había cumplidos):
 * para avisar en el momento.
 */
export function newlyDone(mission: MissionState | null, seen: number): ObjectiveLine[] {
  if (!mission || mission.done.length <= seen) return [];
  const lines = objectiveLines(mission);
  return mission.done
    .slice(seen)
    .flatMap((id) => lines.filter((l) => l.id === id))
    .map((l) => ({ ...l }));
}

function formatMinutes(minutes: number): string {
  return Number.isInteger(minutes) ? String(minutes) : minutes.toFixed(1).replace('.', ',');
}
