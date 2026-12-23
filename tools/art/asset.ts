import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

/**
 * Ficha de un asset de arte (`art/<id>/asset.json`). La leen el render
 * (Python, `tools/art/assets.py`) y el empaquetado de atlas.
 */
export const DIRECTIONS = ['S', 'SO', 'O', 'NO', 'N', 'NE', 'E', 'SE'] as const;

const Source = z.discriminatedUnion('kind', [
  z.object({
    /** Modelo hecho por código en tools/art/models.py. */
    kind: z.literal('procedural'),
    model: z.string().min(1),
  }),
  z.object({
    /** Sin modelo: todas las hojas están dibujadas a mano en art/<id>/sprites/. */
    kind: z.literal('sprites'),
  }),
  z
    .object({
      /** Modelo glTF (por ejemplo, exportado de Blockbench), relativo a la carpeta del asset. */
      kind: z.literal('gltf'),
      file: z.string().regex(/\.(gltf|glb)$/, 'Tiene que ser un archivo .gltf o .glb'),
      /** Escala del modelo (Blockbench: 16 píxeles = 1 unidad = 1 casilla). */
      scale: z.number().positive().optional(),
      /** Giro en grados si el modelo no mira hacia el frente. */
      rotation: z.number().optional(),
      /** Nombre de la animación en el glTF para cada animación del asset, si no coinciden. */
      animations: z.record(z.string(), z.string()).optional(),
      /** Modelo de tools/art/models.py del que salió (export_lowpoly.py --force lo rehace). */
      model: z.string().min(1).optional(),
    })
    .strict(),
]);

export const AssetSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones'),
    name: z.string().min(1),
    type: z.enum(['unit', 'building', 'prop']),
    source: Source,
    /** Tamaño de cada fotograma en píxeles (ancho, alto). */
    cell: z.tuple([z.number().int().positive(), z.number().int().positive()]),
    /** Punto de apoyo en el suelo, en fracción de la celda. */
    anchor: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]),
    /** Direcciones que se guardan; las demás se dibujan reflejadas. */
    directions: z.array(z.enum(DIRECTIONS)).min(1).optional(),
    /** Giro fijo en grados (edificios: no giran con la dirección). */
    fixedFacing: z.number().optional(),
    /** Contorno de su dibujo; sin él, el de todos (`sombra`). */
    outline: z.enum(['negro', 'sombra', 'ninguno']).optional(),
    /**
     * Colores del metal del equipo (armas, escudos, cascos) en las hojas. Con
     * ellos, el atlas lleva una capa más, "metal", que el juego tiñe con el
     * material de las mejoras (bronce, plata…). Sin ellos, el equipo no cambia.
     */
    metal: z
      .array(z.string().regex(/^#[0-9a-f]{6}$/i, 'Color en formato #rrggbb'))
      .min(1)
      .optional(),
    animations: z
      .record(
        z.string().regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones'),
        z.object({
          frames: z.number().int().positive().max(64),
          fps: z.number().positive().max(60),
          /** En qué parte de la animación (de 0 a 1) cae el golpe: el juego lo casa con el daño. */
          hit: z.number().positive().lt(1).optional(),
        }),
      )
      .refine((a) => Object.keys(a).length > 0, 'Hace falta al menos una animación'),
  })
  .strict();

export type Asset = z.infer<typeof AssetSchema>;

/** Carpeta de `art/` con los iconos del HUD (PNG sueltos, sin ficha). */
export const ICONS_FOLDER = 'iconos';

/** Lee y valida todas las fichas de `artDir`, ordenadas por id. Los errores dicen qué carpeta falla. */
export function loadAssets(artDir: string): Asset[] {
  const assets: Asset[] = [];
  for (const name of readdirSync(artDir).sort()) {
    const folder = join(artDir, name);
    if (!statSync(folder).isDirectory() || name === ICONS_FOLDER) continue;
    const file = join(folder, 'asset.json');
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
      throw new Error(`art/${name}: no se puede leer asset.json (${(error as Error).message})`, {
        cause: error,
      });
    }
    const parsed = AssetSchema.safeParse(raw);
    if (!parsed.success) {
      const issues = parsed.error.issues.map(
        (i) => `${i.path.join('.') || '(ficha)'}: ${i.message}`,
      );
      throw new Error(`art/${name}/asset.json no es válido:\n  ${issues.join('\n  ')}`);
    }
    if (parsed.data.id !== name) {
      throw new Error(
        `art/${name}/asset.json: el id "${parsed.data.id}" debe ser igual que la carpeta`,
      );
    }
    assets.push(parsed.data);
  }
  return assets;
}
