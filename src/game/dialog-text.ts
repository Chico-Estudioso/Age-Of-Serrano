import { CHARACTERS, type Character, findCharacter, type Portrait } from '../data/characters';
import type { ScriptState } from '../sim/triggers';

/** Una línea de diálogo lista para enseñar: quién habla, su retrato, qué dice y su audio. */
export interface DialogLine {
  name: string;
  portrait: Portrait;
  text: string;
  /** Nombre estable del audio (`public/voces/<nombre>.m4a`), o null: solo subtítulo. */
  audio: string | null;
}

/**
 * Las líneas de un diálogo de la partida, con el nombre y el retrato de quien
 * habla (los personajes del mapa primero; si no, los del juego).
 */
export function dialogLines(
  script: Pick<ScriptState, 'dialogs' | 'characters'>,
  id: string,
  global: readonly Character[] = CHARACTERS,
): DialogLine[] {
  const dialog = script.dialogs.find((d) => d.id === id);
  if (!dialog) return [];
  return dialog.lines.map((line) => {
    const who = findCharacter(line.character, script.characters, global);
    return {
      name: who?.name ?? line.character,
      portrait: who?.portrait ?? null,
      text: line.text,
      audio: line.audio,
    };
  });
}

/** Lo que se tarda en leer una línea (ms), si no hay audio que marque el paso. */
export function readingTime(text: string): number {
  return Math.min(9000, Math.max(2500, 1200 + 55 * text.length));
}
