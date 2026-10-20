/**
 * Escribe un mapa del generador (src/data/map-generator.ts) en un archivo.
 *
 * Uso: node tools/maps/generate.ts [--size 96] [--seed 2026] [--name Valle] [--out src/data/maps/valle.json]
 * Después: npx prettier --write <archivo>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { generateMap, type MapSizes } from '../../src/data/map-generator.ts';

const ROOT = join(import.meta.dirname, '../..');

/** Casillas que ocupa cada edificio o nodo, de los datos del juego. */
function sizesFrom(file: string): MapSizes['buildings'] {
  const list = JSON.parse(readFileSync(join(ROOT, 'src/data', file), 'utf8')) as {
    id: string;
    size: [number, number];
  }[];
  return Object.fromEntries(list.map((item) => [item.id, item.size]));
}

/** Casillas de los edificios y nodos del juego. */
export function gameSizes(): MapSizes {
  return { buildings: sizesFrom('buildings.json'), nodes: sizesFrom('nodes.json') };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (flag: string, fallback: string): string => {
    const k = process.argv.indexOf(flag);
    return k >= 0 ? process.argv[k + 1]! : fallback;
  };
  const map = generateMap(
    {
      size: Number(arg('--size', '96')),
      seed: Number(arg('--seed', '2026')),
      name: arg('--name', 'Valle'),
    },
    gameSizes(),
  );
  const out = arg('--out', 'src/data/maps/valle.json');
  // Una línea por unidad, edificio y nodo: el archivo se lee y se compara mejor.
  const lines = JSON.stringify(map, null, 2).replace(
    /\{\s+("(?:owner|kind)"[^{}]*?)\s+\}/g,
    (_, body: string) => `{ ${body.replace(/\s*\n\s*/g, ' ')} }`,
  );
  writeFileSync(out, `${lines}\n`);
  console.log(
    `${out}: ${map.width}x${map.height}, ${map.nodes.length} nodos, ${map.units.length} unidades`,
  );
}
