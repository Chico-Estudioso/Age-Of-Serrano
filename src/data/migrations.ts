/** Convierte un documento de la versión n a la n + 1. */
export type Migration = (doc: Record<string, unknown>) => Record<string, unknown>;

/**
 * Lleva un documento versionado (mapa, partida, campaña…) hasta la versión actual
 * aplicando las migraciones en orden. `migrations[n]` convierte de n a n + 1.
 */
export function migrate(
  raw: unknown,
  current: number,
  migrations: Readonly<Record<number, Migration>>,
  label: string,
): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error(`${label}: el archivo no tiene un formato válido`);
  }
  let doc = { ...(raw as Record<string, unknown>) };
  const version = doc.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new Error(`${label}: falta la versión o no es válida`);
  }
  if (version > current) {
    throw new Error(`${label}: es de una versión más nueva del juego (${version} > ${current})`);
  }
  for (let v = version; v < current; v++) {
    const step = migrations[v];
    if (!step) throw new Error(`${label}: no se sabe convertir de la versión ${v} a la ${v + 1}`);
    doc = { ...step(doc), version: v + 1 };
  }
  return doc;
}
