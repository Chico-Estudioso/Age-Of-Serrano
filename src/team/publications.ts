import type { Firestore } from '../cloud/firestore';
import {
  MAX_PUBLICATION_PARTS,
  mediaDoc,
  mediaPart,
  type Publication,
  PUBLICATION_PATH,
  publicationFields,
  publicationPart,
  sha256,
} from '../editor/publication';
import type { PlannedMedia, PublishPlan } from '../editor/publish';
import { PART_BYTES, splitParts } from './voices';

/** Archivos que se suben a la vez. */
const AT_ONCE = 4;

/**
 * Sube una publicación a Firestore (docs/PUBLICAR.md). Primero los archivos,
 * cada uno por su huella (los que ya estén no se repiten: si se corta, al
 * volver a publicar sigue donde iba), luego los mapas y, lo último, la ficha:
 * hasta que no está, el robot no ve nada. `partBytes`: más pequeño en los tests.
 */
export async function uploadPublication(
  db: Firestore,
  plan: PublishPlan,
  progress: (done: number, total: number) => void = () => {},
  partBytes = PART_BYTES,
): Promise<Publication> {
  const pieces = (data: Uint8Array, what: string): Uint8Array[] => {
    const parts = splitParts(data, partBytes);
    if (parts.length > MAX_PUBLICATION_PARTS) throw new Error(`${what} ocupa demasiado`);
    return parts;
  };
  // Antes de subir nada: que quepa todo.
  const files = plan.media.map((m) => ({ ...m, parts: pieces(m.data, m.path) }));
  const zip = pieces(plan.zip, 'la campaña');
  let done = 0;
  progress(done, files.length);
  const upload = async (file: PlannedMedia & { parts: Uint8Array[] }) => {
    if (!(await db.get(mediaDoc(file.hash)))) {
      for (const [n, datos] of file.parts.entries()) {
        await db.set(mediaPart(file.hash, n), { datos });
      }
      await db.set(mediaDoc(file.hash), { partes: file.parts.length, tamano: file.data.length });
    }
    progress(++done, files.length);
  };
  const queue = [...files];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let file = queue.shift(); file; file = queue.shift()) await upload(file);
    }),
  );
  for (const [n, datos] of zip.entries()) await db.set(publicationPart(n), { datos });
  const publication: Publication = {
    ...plan.publication,
    parts: zip.length,
    hash: await sha256(plan.zip),
    media: files.map((f) => ({ path: f.path, hash: f.hash, parts: f.parts.length })),
  };
  await db.set(PUBLICATION_PATH, publicationFields(publication));
  return publication;
}
