import { CHARACTERS } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { variableName } from './trigger-doc';
import { freeName } from './voice-names';

export type MapCharacter = MapFile['characters'][number];
export type MapDialog = MapFile['dialogs'][number];
export type MapLine = MapDialog['lines'][number];

/**
 * Añade un personaje con ese nombre (el id sale del nombre). Si el nombre no
 * vale o su id ya es de otro (del mapa o del juego), el mapa no cambia.
 */
export function addCharacter(doc: MapFile, name: string): MapFile {
  const id = variableName(name);
  const taken = [...doc.characters, ...CHARACTERS].some((c) => c.id === id);
  if (!id || taken) return doc;
  const character: MapCharacter = { id, name: name.trim().slice(0, 40), portrait: null };
  return { ...doc, characters: [...doc.characters, character] };
}

/** Cambia el nombre o el retrato de un personaje del mapa (su id no cambia: lo usan las líneas). */
export function updateCharacter(
  doc: MapFile,
  id: string,
  patch: Partial<Pick<MapCharacter, 'name' | 'portrait'>>,
): MapFile {
  return {
    ...doc,
    characters: doc.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  };
}

/** Quita un personaje (las líneas que lo usan salen después en el aviso de problemas). */
export function removeCharacter(doc: MapFile, id: string): MapFile {
  return { ...doc, characters: doc.characters.filter((c) => c.id !== id) };
}

/** Añade un diálogo con una línea del narrador para empezar. */
export function addDialog(doc: MapFile): MapFile {
  const ids = doc.dialogs.map((d) => d.id);
  let n = 1;
  while (ids.includes(`dialogo-${n}`)) n++;
  const dialog: MapDialog = {
    id: `dialogo-${n}`,
    name: `Diálogo ${n}`,
    lines: [{ character: 'narrador', text: 'Escribe aquí lo que dice', audio: null }],
  };
  return { ...doc, dialogs: [...doc.dialogs, dialog] };
}

export function updateDialog(doc: MapFile, index: number, dialog: MapDialog): MapFile {
  return { ...doc, dialogs: doc.dialogs.map((d, k) => (k === index ? dialog : d)) };
}

export function removeDialog(doc: MapFile, index: number): MapFile {
  return { ...doc, dialogs: doc.dialogs.filter((_, k) => k !== index) };
}

/** Añade una línea al final, dicha por el mismo que la última. */
export function addLine(doc: MapFile, index: number): MapFile {
  const dialog = doc.dialogs[index];
  if (!dialog) return doc;
  const last = dialog.lines[dialog.lines.length - 1];
  const line: MapLine = { character: last?.character ?? 'narrador', text: '…', audio: null };
  return updateDialog(doc, index, { ...dialog, lines: [...dialog.lines, line] });
}

export function updateLine(doc: MapFile, index: number, k: number, line: MapLine): MapFile {
  const dialog = doc.dialogs[index];
  if (!dialog) return doc;
  return updateDialog(doc, index, {
    ...dialog,
    lines: dialog.lines.map((l, j) => (j === k ? line : l)),
  });
}

/** Quita una línea; la última no (un diálogo tiene al menos una). */
export function removeLine(doc: MapFile, index: number, k: number): MapFile {
  const dialog = doc.dialogs[index];
  if (!dialog || dialog.lines.length <= 1) return doc;
  return updateDialog(doc, index, { ...dialog, lines: dialog.lines.filter((_, j) => j !== k) });
}

/** Los nombres de audio que ya usa alguna línea del mapa. */
function audioNames(doc: MapFile): Set<string> {
  const names = new Set<string>();
  for (const d of doc.dialogs) for (const l of d.lines) if (l.audio) names.add(l.audio);
  for (const c of doc.cinematics) {
    for (const e of c.events) if (e.type === 'line' && e.audio) names.add(e.audio);
  }
  return names;
}

/**
 * Nombre estable que se sugiere para el audio de una línea que no lo tiene:
 * `<mapa>-<diálogo>-<número>`, para que no se pisen entre misiones. Si ya es de
 * otra línea (se ha metido una en medio), otro: su voz no puede sonar aquí.
 */
export function suggestedAudio(
  doc: MapFile,
  dialogId: string,
  k: number,
  taken: ReadonlySet<string> = audioNames(doc),
): string {
  const map = variableName(doc.name) || 'mapa';
  return freeName(`${map}-${dialogId}-${String(k + 1).padStart(2, '0')}`, taken);
}

/**
 * El número (desde 0) del evento `k` de una cinemática entre sus líneas de
 * diálogo: su voz se sugiere como la de un diálogo, `<mapa>-<cinemática>-<número>`.
 */
export function lineNumberIn(c: { events: readonly { type: string }[] }, k: number): number {
  return c.events.slice(0, k).filter((e) => e.type === 'line').length;
}

/**
 * Pone el nombre sugerido a las líneas sin audio, de diálogos y de cinemáticas
 * (las que ya tienen, igual). `taken`: otros nombres que no se pueden usar.
 */
export function fillAudioNames(doc: MapFile, taken: Iterable<string> = []): MapFile {
  const used = new Set([...audioNames(doc), ...taken]);
  const suggest = (id: string, k: number): string => {
    const name = suggestedAudio(doc, id, k, used);
    used.add(name);
    return name;
  };
  return {
    ...doc,
    dialogs: doc.dialogs.map((dialog) => ({
      ...dialog,
      lines: dialog.lines.map((line, k) => ({
        ...line,
        audio: line.audio ?? suggest(dialog.id, k),
      })),
    })),
    cinematics: doc.cinematics.map((c) => ({
      ...c,
      events: c.events.map((e, k) =>
        e.type === 'line' ? { ...e, audio: e.audio ?? suggest(c.id, lineNumberIn(c, k)) } : e,
      ),
    })),
  };
}

/**
 * El guion para grabar las voces: por diálogo, cada línea con el archivo que
 * le toca, quién la dice y qué dice. Las que no tienen audio salen como
 * "solo subtítulo".
 */
export function recordingScript(
  doc: MapFile,
  global: readonly { id: string; name: string }[] = CHARACTERS,
): string {
  const who = (id: string) => [...doc.characters, ...global].find((c) => c.id === id)?.name ?? id;
  const out = [`Guion de voces: ${doc.name}`, ''];
  const say = (line: { audio: string | null; character: string; text: string }) => {
    const file = line.audio ? `${line.audio}.m4a` : '(solo subtítulo)';
    out.push(`${file}  ${who(line.character)}: ${line.text}`);
  };
  for (const dialog of doc.dialogs) {
    out.push(`== ${dialog.name || dialog.id} ==`);
    dialog.lines.forEach(say);
    out.push('');
  }
  // Las de las cinemáticas, en el orden en que suenan.
  for (const c of doc.cinematics) {
    const lines = c.events.filter((e) => e.type === 'line').sort((a, b) => a.at - b.at);
    if (lines.length === 0) continue;
    out.push(`== Cinemática: ${c.name || c.id} ==`);
    lines.forEach(say);
    out.push('');
  }
  return out.join('\n');
}
