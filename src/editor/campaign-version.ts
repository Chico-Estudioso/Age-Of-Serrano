// Sin nada que Node no sepa quitar de TypeScript: lo usa tools/campaigns/publish.ts.

const versions = new WeakMap<object, string>();

/**
 * La huella de una campaña del juego (la campaña y todos sus mapas): cambia
 * en cuanto cambia cualquier cosa de ella, y es la misma en cada carga del
 * juego. Se calcula una vez por campaña.
 */
export function campaignVersion(data: {
  campaign: unknown;
  maps: Readonly<Record<string, unknown>>;
}): string {
  const known = versions.get(data);
  if (known) return known;
  // FNV-1a de 32 bits, sobre el JSON de la campaña y de cada mapa por orden de id.
  let hash = 0x811c9dc5;
  const feed = (text: string) => {
    for (let k = 0; k < text.length; k++) {
      hash ^= text.charCodeAt(k);
      hash = Math.imul(hash, 0x01000193);
    }
  };
  feed(JSON.stringify(data.campaign));
  for (const id of Object.keys(data.maps).sort()) {
    feed(id);
    feed(JSON.stringify(data.maps[id]));
  }
  const version = (hash >>> 0).toString(16).padStart(8, '0');
  versions.set(data, version);
  return version;
}
