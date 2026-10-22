import { z } from 'zod';

/** Identificador de algo del mapa (región, objetivo, trigger, personaje…): minúsculas, números y guiones. */
export const IdSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones');
