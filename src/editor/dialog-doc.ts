import { CHARACTERS } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { variableName } from './trigger-doc';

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

/**
 * Nombre estable que se sugiere para el audio de una línea:
 * `<mapa>-<diálogo>-<número>`, para que no se pisen entre misiones.
 */
export function suggestedAudio(doc: MapFile, dialogId: string, k: number): string {
  const map = variableName(doc.name) || 'mapa';
  return `${map}-${dialogId}-${String(k + 1).padStart(2, '0')}`.slice(0, 60);
}

/** Pone el nombre sugerido a las líneas sin audio (las que ya tienen, igual). */
export function fillAudioNames(doc: MapFile): MapFile {
  return {
    ...doc,
    dialogs: doc.dialogs.map((dialog) => ({
      ...dialog,
      lines: dialog.lines.map((line, k) => ({
        ...line,
        audio: line.audio ?? suggestedAudio(doc, dialog.id, k),
      })),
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
  for (const dialog of doc.dialogs) {
    out.push(`== ${dialog.name || dialog.id} ==`);
    for (const line of dialog.lines) {
      const file = line.audio ? `${line.audio}.m4a` : '(solo subtítulo)';
      out.push(`${file}  ${who(line.character)}: ${line.text}`);
    }
    out.push('');
  }
  return out.join('\n');
}
