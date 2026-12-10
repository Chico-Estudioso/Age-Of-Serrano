import { z } from 'zod';
import { MAX_MUSIC_FADE, type MusicChoice } from '../sim/music';
import rawSoundtrack from './soundtrack.json';

/** Nombre estable de una pista de música: `public/musica/<nombre>.m4a`. */
export const TrackIdSchema = z
  .string()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones');

/** El volumen de una pista, de 0 a 1 (multiplica al de la música del menú). */
export const TrackVolumeSchema = z.number().min(0).max(1);

/** Qué música suena: la del juego, ninguna o una pista con su volumen (src/sim/music.ts). */
export const MusicChoiceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('synth') }).strict(),
  z.object({ kind: z.literal('silence') }).strict(),
  z
    .object({
      kind: z.literal('track'),
      track: TrackIdSchema,
      volume: TrackVolumeSchema.default(0.8),
    })
    .strict(),
]);

/** Segundos que tarda en pasar de una música a otra. */
export const MusicFadeSchema = z.number().min(0).max(MAX_MUSIC_FADE);

/**
 * La música que va con el juego (`src/data/soundtrack.json`): las pistas de
 * `public/musica/` con su nombre, y la de la portada (null: sin música).
 */
const SoundtrackSchema = z
  .object({
    tracks: z
      .array(z.object({ id: TrackIdSchema, name: z.string().min(1).max(60) }).strict())
      .default([]),
    menu: z
      .object({ track: TrackIdSchema, volume: TrackVolumeSchema.default(0.8) })
      .strict()
      .nullable()
      .default(null),
  })
  .strict();

export type Soundtrack = z.infer<typeof SoundtrackSchema>;
export type MenuMusic = NonNullable<Soundtrack['menu']>;

export const SOUNDTRACK: Soundtrack = SoundtrackSchema.parse(rawSoundtrack);

/** Lee una lista de música (la del juego o la que trae un paquete); lanza si no vale. */
export function parseSoundtrack(raw: unknown): Soundtrack {
  return SoundtrackSchema.parse(raw);
}

/** Dirección de una pista de música (AAC en .m4a). */
export function musicUrl(track: string): string {
  return `musica/${track}.m4a`;
}

/** Las pistas (sin repetir) que eligen esas músicas. */
export function tracksIn(choices: readonly MusicChoice[]): string[] {
  return [...new Set(choices.flatMap((c) => (c.kind === 'track' ? [c.track] : [])))];
}

/** La pista que elige, o null si es la del juego o ninguna. */
export function chosenTrack(choice: MusicChoice): string | null {
  return choice.kind === 'track' ? choice.track : null;
}

/** El nombre de una pista: el que tiene en el juego o, si es subida al navegador, su nombre de archivo. */
export function trackName(id: string, soundtrack: Soundtrack = SOUNDTRACK): string {
  return soundtrack.tracks.find((t) => t.id === id)?.name ?? id;
}
