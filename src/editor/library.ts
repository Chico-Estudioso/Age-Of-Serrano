import { CHARACTERS, type Character, findCharacter, voiceUrl } from '../data/characters';
import { type MapFile, MapError, parseMap, readMap } from '../data/map-format';
import { cinematicLength } from '../sim/cinematics';
import { launchersOf } from './cinematic-doc';
import { lineNumberIn, suggestedAudio } from './dialog-doc';
import type { MapInfo } from './map-store';
import { missionMediaPaths } from './mission-package';

/**
 * Lo que el panel de administrador sabe de los mapas guardados en el navegador
 * (docs/PANEL_ADMIN.md): si se leen, qué tienen, sus cinemáticas y sus líneas
 * con voz o sin ella. Todo sin tocar los mapas, salvo `setLineAudio`.
 */
export interface LibraryMap extends MapInfo {
  /** El mapa ya migrado a la versión de ahora, o null si no se puede leer. */
  map: MapFile | null;
  /** Lo que el juego no aceptaría (vacío si se puede jugar). */
  problems: string[];
}

/** Lee un mapa guardado: si no se puede abrir, o si se abre pero el juego no lo aceptaría, dice por qué. */
export function readLibraryMap(info: MapInfo, raw: unknown): LibraryMap {
  let map: MapFile;
  try {
    map = readMap(raw);
  } catch (error) {
    return { ...info, map: null, problems: problemsOf(error) };
  }
  try {
    parseMap(map);
    return { ...info, map, problems: [] };
  } catch (error) {
    return { ...info, map, problems: problemsOf(error) };
  }
}

function problemsOf(error: unknown): string[] {
  if (error instanceof MapError)
    return error.problems.length > 0 ? error.problems : [error.message];
  return [error instanceof Error ? error.message : String(error)];
}

/** Lo que tiene un mapa, para la lista de niveles. */
export interface MapStats {
  objectives: number;
  /** ¿Es una misión? (tiene objetivos) */
  mission: boolean;
  cinematics: number;
  dialogs: number;
  /** Líneas de diálogo y de cinemáticas. */
  lines: number;
  triggers: number;
  players: number;
}

export function mapStats(map: MapFile): MapStats {
  const cinematicLines = map.cinematics.reduce(
    (n, c) => n + c.events.filter((e) => e.type === 'line').length,
    0,
  );
  return {
    objectives: map.objectives.length,
    mission: map.objectives.length > 0,
    cinematics: map.cinematics.length,
    dialogs: map.dialogs.length,
    lines: map.dialogs.reduce((n, d) => n + d.lines.length, 0) + cinematicLines,
    triggers: map.triggers.length,
    players: map.players.length,
  };
}

/** "Misión · 3 cinemáticas · 12 líneas" (lo que tenga). */
export function statsText(stats: MapStats): string {
  const parts = [stats.mission ? 'Misión' : 'Mapa libre'];
  const count = (n: number, one: string, many: string) => {
    if (n > 0) parts.push(`${n} ${n === 1 ? one : many}`);
  };
  count(stats.cinematics, 'cinemática', 'cinemáticas');
  count(stats.dialogs, 'diálogo', 'diálogos');
  count(stats.lines, 'línea', 'líneas');
  count(stats.triggers, 'trigger', 'triggers');
  return parts.join(' · ');
}

/** Una copia del mapa con otro nombre (para "Duplicar"). */
export function copyName(name: string, taken: readonly string[]): string {
  const base = name.replace(/ \(copia(?: \d+)?\)$/, '');
  let candidate = `${base} (copia)`;
  for (let n = 2; taken.includes(candidate); n++) candidate = `${base} (copia ${n})`;
  return candidate.slice(0, 80);
}

/** Una cinemática de un mapa, para la lista de cinemáticas. */
export interface CinematicRow {
  mapId: string;
  mapName: string;
  id: string;
  name: string;
  seconds: number;
  actors: number;
  lines: number;
  /** Las voces de sus líneas (rutas `voces/<nombre>.m4a`). */
  voices: string[];
  /** Los triggers que la lanzan (sus nombres); vacío si no sale en la partida. */
  launchers: string[];
}

export function cinematicRows(maps: readonly LibraryMap[]): CinematicRow[] {
  const rows: CinematicRow[] = [];
  for (const entry of maps) {
    const map = entry.map;
    if (!map) continue;
    for (const c of map.cinematics) {
      const lines = c.events.filter((e) => e.type === 'line');
      rows.push({
        mapId: entry.id,
        mapName: map.name,
        id: c.id,
        name: c.name || c.id,
        seconds: cinematicLength(c),
        actors: c.actors.length,
        lines: lines.length,
        voices: lines.flatMap((e) => (e.audio ? [voiceUrl(e.audio)!] : [])),
        launchers: launchersOf(map, c.id),
      });
    }
  }
  return rows;
}

/** Dónde está una línea dentro de su mapa: en un diálogo o en una cinemática. */
export type LineRef =
  | { kind: 'dialog'; index: number; line: number }
  | { kind: 'cinematic'; index: number; event: number };

/** Una línea con voz (o que podría tenerla), para el apartado de audio. */
export interface VoiceLine {
  mapId: string;
  mapName: string;
  ref: LineRef;
  /** "Diálogo «Llegada», línea 2" o "Cinemática «Entrada», línea 1 (0:04)". */
  place: string;
  character: string;
  text: string;
  /** El nombre de su audio, o null si es solo subtítulo. */
  audio: string | null;
  /** El nombre que se le pone si se graba sin tenerlo. */
  suggested: string;
}

export function voiceLines(
  maps: readonly LibraryMap[],
  global: readonly Character[] = CHARACTERS,
): VoiceLine[] {
  const out: VoiceLine[] = [];
  for (const entry of maps) {
    const map = entry.map;
    if (!map) continue;
    const who = (id: string) => findCharacter(id, map.characters, global)?.name ?? id;
    map.dialogs.forEach((dialog, index) => {
      dialog.lines.forEach((line, k) => {
        out.push({
          mapId: entry.id,
          mapName: map.name,
          ref: { kind: 'dialog', index, line: k },
          place: `Diálogo «${dialog.name || dialog.id}», línea ${k + 1}`,
          character: who(line.character),
          text: line.text,
          audio: line.audio,
          suggested: suggestedAudio(map, dialog.id, k),
        });
      });
    });
    map.cinematics.forEach((c, index) => {
      c.events.forEach((e, k) => {
        if (e.type !== 'line') return;
        const n = lineNumberIn(c, k);
        out.push({
          mapId: entry.id,
          mapName: map.name,
          ref: { kind: 'cinematic', index, event: k },
          place: `Cinemática «${c.name || c.id}», línea ${n + 1} (${clock(e.at)})`,
          character: who(e.character),
          text: e.text,
          audio: e.audio,
          suggested: suggestedAudio(map, c.id, n),
        });
      });
    });
  }
  return out;
}

/** Cambia una línea (de diálogo o de cinemática) de su mapa. */
function changeLine(map: MapFile, ref: LineRef, patch: { audio?: string; text?: string }): MapFile {
  if (ref.kind === 'dialog') {
    return {
      ...map,
      dialogs: map.dialogs.map((d, i) =>
        i === ref.index
          ? { ...d, lines: d.lines.map((l, k) => (k === ref.line ? { ...l, ...patch } : l)) }
          : d,
      ),
    };
  }
  return {
    ...map,
    cinematics: map.cinematics.map((c, i) =>
      i === ref.index
        ? {
            ...c,
            events: c.events.map((e, k) =>
              k === ref.event && e.type === 'line' ? { ...e, ...patch } : e,
            ),
          }
        : c,
    ),
  };
}

/** Le pone nombre de audio a una línea (la que se graba o se sube sin tenerlo). */
export function setLineAudio(map: MapFile, ref: LineRef, audio: string): MapFile {
  return changeLine(map, ref, { audio });
}

/** Lo más largo que puede ser el texto de una línea (como en el formato de mapa). */
export const MAX_LINE_TEXT = 300;

/** Cambia lo que dice una línea (su subtítulo). */
export function setLineText(map: MapFile, ref: LineRef, text: string): MapFile {
  return changeLine(map, ref, { text });
}

/** Lo que dice cada línea con nombre de audio de un mapa, por ese nombre. */
export function lineTexts(map: MapFile): Map<string, string> {
  const texts = new Map<string, string>();
  for (const d of map.dialogs) for (const l of d.lines) if (l.audio) texts.set(l.audio, l.text);
  for (const c of map.cinematics) {
    for (const e of c.events) if (e.type === 'line' && e.audio) texts.set(e.audio, e.text);
  }
  return texts;
}

/** El mapa con el texto de `texts` en cada línea cuyo nombre de audio está ahí. */
export function applyTexts(map: MapFile, texts: Readonly<Record<string, string>>): MapFile {
  const pick = <T extends { audio: string | null; text: string }>(line: T): T =>
    line.audio && Object.hasOwn(texts, line.audio) ? { ...line, text: texts[line.audio]! } : line;
  return {
    ...map,
    dialogs: map.dialogs.map((d) => ({ ...d, lines: d.lines.map(pick) })),
    cinematics: map.cinematics.map((c) => ({
      ...c,
      events: c.events.map((e) => (e.type === 'line' ? pick(e) : e)),
    })),
  };
}

/**
 * Vuelve a unir con sus líneas las voces que ya están guardadas, en un mapa que
 * vuelve del juego (el de antes se borró y sus grabaciones siguen ahí). A cada
 * línea sin nombre de audio le pone el de la voz que se grabó con esa frase o, si
 * no hay, el sugerido, si hay una voz con él. `recorded`: las voces guardadas y
 * lo que decía la línea al grabarlas (null si no se sabe).
 */
export function rejoinVoices(map: MapFile, recorded: ReadonlyMap<string, string | null>): MapFile {
  const used = new Set(lineTexts(map).keys());
  const names = [...recorded.keys()].flatMap((path) => /^voces\/(.+)\.m4a$/.exec(path)?.[1] ?? []);
  const join = (id: string, k: number, line: { text: string; audio: string | null }) => {
    if (line.audio) return line.audio;
    const suggested = suggestedAudio(map, id, k, new Set());
    const prefix = suggested.replace(/\d+$/, '');
    const name = [suggested, ...names.filter((n) => n.startsWith(prefix))].find(
      (n) => !used.has(n) && recorded.get(voiceUrl(n)!) === line.text,
    );
    if (name) used.add(name);
    return name ?? null;
  };
  // Primero, por lo que dicen; a las que quedan, por su sitio.
  const place = (id: string, k: number, audio: string | null) => {
    const name = suggestedAudio(map, id, k, new Set());
    if (audio || used.has(name) || !recorded.has(voiceUrl(name)!)) return audio;
    used.add(name);
    return name;
  };
  const each = (
    from: MapFile,
    pick: (id: string, k: number, line: { text: string; audio: string | null }) => string | null,
  ): MapFile => ({
    ...from,
    dialogs: from.dialogs.map((d) => ({
      ...d,
      lines: d.lines.map((l, k) => ({ ...l, audio: pick(d.id, k, l) })),
    })),
    cinematics: from.cinematics.map((c) => ({
      ...c,
      events: c.events.map((e, k) =>
        e.type === 'line' ? { ...e, audio: pick(c.id, lineNumberIn(c, k), e) } : e,
      ),
    })),
  });
  return each(each(map, join), (id, k, line) => place(id, k, line.audio));
}

/**
 * ¿Se leen igual? Sin contar mayúsculas, espacios ni signos (corregir una coma no
 * obliga a grabar otra vez), salvo la interrogación, que cambia cómo se dice.
 */
export function sameWords(a: string, b: string): boolean {
  const words = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}?]+/gu, ' ')
      .replace(/ (?=\?)/g, '')
      .trim();
  return words(a) === words(b);
}

/** Para cada archivo (voz o retrato), los mapas que lo usan, por su nombre. */
export function mediaUsage(maps: readonly LibraryMap[]): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  for (const entry of maps) {
    if (!entry.map) continue;
    for (const path of missionMediaPaths(entry.map)) {
      const names = usage.get(path) ?? [];
      if (!names.includes(entry.map.name)) names.push(entry.map.name);
      usage.set(path, names);
    }
  }
  return usage;
}

/** "0:04", "1:30": minutos y segundos. */
export function clock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** "320 KB", "1,4 MB". */
export function sizeText(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}
