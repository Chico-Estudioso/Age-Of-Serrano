import { z } from 'zod';
import rawPublished from './campaigns/published.json';

/**
 * Lo que ha llegado al juego con «Publicar en el juego» (docs/PUBLICAR.md). Lo
 * escribe `tools/campaigns/publish.ts`; a mano solo se toca `review`.
 */
const PublishedSchema = z
  .object({
    /** La última publicación («» si aún no hay ninguna) y cuándo se envió (ms desde 1970). */
    id: z.string().max(40),
    date: z.number().int().min(0),
    /** La huella de la campaña publicada, al publicarla (`campaignVersion`). */
    version: z.string().max(20),
    /**
     * Cada voz, retrato, música o ilustración publicada (su ruta en `public/`) con
     * la huella SHA-256 de la grabación original: así el panel sabe qué falta por subir.
     */
    media: z.record(z.string(), z.string().regex(/^[0-9a-f]{64}$/)),
    /** Los mapas cambiados desde el panel (`<campaña>/<mapa>`): sus scripts ya no los pisan. */
    maps: z.array(z.string()),
    /**
     * Los que han cambiado lo que comprobaban sus pruebas de diseño
     * (`src/data/campaigns/durotan.test.ts`): no se pasan hasta ponerlas al día.
     */
    review: z.array(z.string()),
  })
  .strict();

export type Published = z.infer<typeof PublishedSchema>;

/** Lee lo publicado; lanza si no vale. */
export function parsePublished(raw: unknown): Published {
  return PublishedSchema.parse(raw);
}

export const PUBLISHED: Published = parsePublished(rawPublished);
