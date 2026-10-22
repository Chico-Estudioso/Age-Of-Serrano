import { z } from 'zod';
import rawCharacters from './characters.json';
import { IdSchema } from './ids';

/**
 * Retrato de un personaje: el de un tipo de unidad con un color de equipo, o
 * una imagen de `public/retratos/` (pixel art, docs/ART_PIPELINE.md).
 */
export const PortraitSchema = z
  .union([
    z.object({ unit: z.string().min(1), team: z.string().min(1).default('azul') }).strict(),
    z.object({ image: IdSchema }).strict(),
  ])
  .nullable()
  .default(null);

/** Quien habla en los diálogos: su nombre y su retrato (o ninguno). */
export const CharacterSchema = z
  .object({
    id: IdSchema,
    name: z.string().min(1).max(40),
    portrait: PortraitSchema,
  })
  .strict();

export type Character = z.infer<typeof CharacterSchema>;
export type Portrait = Character['portrait'];

/**
 * Personajes del juego, comunes a todas las misiones (`src/data/characters.json`).
 * Cada mapa puede tener además los suyos. Aquí irán los de la familia
 * (docs/FAMILY_EASTER_EGGS.md) cuando el autor los diga.
 */
export const CHARACTERS: readonly Character[] = z
  .array(CharacterSchema)
  .refine(
    (list) => new Set(list.map((c) => c.id)).size === list.length,
    'ids de personaje repetidos',
  )
  .parse(rawCharacters);

/** El personaje de ese id: los del mapa primero y, si no, los del juego. */
export function findCharacter(
  id: string,
  local: readonly Character[],
  global: readonly Character[] = CHARACTERS,
): Character | null {
  return local.find((c) => c.id === id) ?? global.find((c) => c.id === id) ?? null;
}

/** Dirección del audio de una línea (nombre estable, AAC en .m4a), o null si no tiene. */
export function voiceUrl(audio: string | null): string | null {
  return audio ? `voces/${audio}.m4a` : null;
}

/** Dirección de una imagen de retrato. */
export function portraitImageUrl(image: string): string {
  return `retratos/${image}.png`;
}

/**
 * Los archivos que necesitan unos diálogos: la voz de cada línea y el retrato
 * dibujado de quien la dice (los personajes del mapa primero; si no, los del juego).
 */
export function mediaPaths(
  dialogs: readonly { lines: readonly { character: string; audio: string | null }[] }[],
  local: readonly Character[],
  global: readonly Character[] = CHARACTERS,
): string[] {
  const paths = new Set<string>();
  for (const line of dialogs.flatMap((d) => d.lines)) {
    const portrait = findCharacter(line.character, local, global)?.portrait;
    if (portrait && 'image' in portrait) paths.add(portraitImageUrl(portrait.image));
    const voice = voiceUrl(line.audio);
    if (voice) paths.add(voice);
  }
  return [...paths];
}
