import { z } from 'zod';
import rawTeams from './teams.json';

export const TeamSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Color en formato #rrggbb'),
});

export type Team = z.infer<typeof TeamSchema>;

/** Colores de equipo disponibles, validados al cargar. */
export const TEAMS: readonly Team[] = z
  .array(TeamSchema)
  .min(2)
  .refine((teams) => new Set(teams.map((t) => t.id)).size === teams.length, 'ids repetidos')
  .parse(rawTeams);
