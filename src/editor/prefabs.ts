import { type Catalog, CATALOG, rulesFrom } from '../data/catalog';
import type { MapFile } from '../data/map-format';
import type { Rules } from '../sim/rules';
import { addObject, blankMap, cornerFor, type NewObject, objectProblem } from './map-doc';
import { addObjective, updatePlayer } from './mission-doc';

/**
 * Zonas prefabricadas: grupos de recursos, animales, edificios y tropas que se
 * ponen de un clic, centrados en el punto. Lo que no cabe donde cae (agua, roca,
 * otro objeto, fuera del mapa) no se pone.
 */
export interface Prefab {
  id: string;
  name: string;
  /** Lo que pone, para la ayuda. */
  description: string;
  /** Lleva edificios o tropas de un jugador (el dueño elegido). */
  owned: boolean;
}

export const PREFABS: readonly Prefab[] = [
  {
    id: 'base',
    name: 'Base inicial',
    description: 'Centro urbano, tres aldeanos y, alrededor, oro, bayas, un bosque y ciervos',
    owned: true,
  },
  {
    id: 'campamento',
    name: 'Campamento',
    description: 'Cuartel, una casa y seis soldados',
    owned: true,
  },
  { id: 'bosque', name: 'Bosque', description: 'Unos veinte árboles', owned: false },
  { id: 'bosque-grande', name: 'Bosque grande', description: 'Unos sesenta árboles', owned: false },
  { id: 'mina', name: 'Mina de oro', description: 'Una mina de oro', owned: false },
  { id: 'bayas', name: 'Bayas', description: 'Cinco arbustos de bayas', owned: false },
  { id: 'ciervos', name: 'Ciervos', description: 'Cuatro ciervos salvajes', owned: false },
  { id: 'cabras', name: 'Cabras', description: 'Tres cabras sin dueño', owned: false },
  { id: 'peces', name: 'Peces', description: 'Tres bancos de peces (en el agua)', owned: false },
];

/** Un número de 0 a 1 que sale de la casilla: el mismo bosque en el mismo sitio. */
function noise(i: number, j: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const node = (kind: string, x: number, y: number): NewObject => ({ list: 'nodes', kind, x, y });
const unit = (kind: string, owner: number, x: number, y: number): NewObject => ({
  list: 'units',
  kind,
  owner,
  x,
  y,
});
const building = (kind: string, owner: number, x: number, y: number): NewObject => ({
  list: 'buildings',
  kind,
  owner,
  x,
  y,
});

/** Árboles en una mancha de radio `r` alrededor de (cx, cy). */
function forest(cx: number, cy: number, r: number, density: number): NewObject[] {
  const trees: NewObject[] = [];
  for (let j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++) {
    for (let i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++) {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy) / r;
      // El borde irregular: más lejos, menos árboles.
      if (d > 1 || noise(i, j) > density * (1.15 - d * 0.4)) continue;
      trees.push(node('arbol', i, j));
    }
  }
  return trees;
}

/** Arbustos o animales en un racimo pequeño alrededor de (x, y). */
const CLUSTER: readonly [number, number][] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1.6, 1],
  [0.8, 1.8],
];

/**
 * Lo que pone una zona centrada en (x, y), con `owner` de dueño en las que lo
 * llevan. Primero lo que ocupa casillas (edificios y recursos) y después las
 * unidades, que no pueden quedar encima.
 */
export function prefabPieces(
  id: string,
  x: number,
  y: number,
  owner: number,
  catalog: Catalog = CATALOG,
): NewObject[] {
  const size = (kind: string): [number, number] =>
    (catalog.buildings[kind]?.size ?? catalog.nodes[kind]?.size ?? [1, 1]) as [number, number];
  const at = (kind: string, cx: number, cy: number) => {
    const [w, h] = size(kind);
    return cornerFor(w, h, cx, cy);
  };
  switch (id) {
    case 'bosque':
      return forest(x, y, 3, 0.85);
    case 'bosque-grande':
      return forest(x, y, 5.5, 0.8);
    case 'mina': {
      const c = at('mina-oro', x, y);
      return [node('mina-oro', c.x, c.y)];
    }
    case 'bayas':
      return CLUSTER.map(([dx, dy]) =>
        node('arbusto-bayas', Math.floor(x + dx), Math.floor(y + dy)),
      );
    case 'ciervos':
      return CLUSTER.slice(0, 4).map(([dx, dy]) => unit('ciervo', 0, x + dx * 0.8, y + dy * 0.8));
    case 'cabras':
      return CLUSTER.slice(0, 3).map(([dx, dy]) => unit('cabra', 0, x + dx * 0.8, y + dy * 0.8));
    case 'peces':
      return CLUSTER.slice(0, 3).map(([dx, dy]) =>
        node('pez', Math.floor(x + dx * 2), Math.floor(y + dy * 2)),
      );
    case 'base': {
      const tc = at('centro-urbano', x, y);
      return [
        building('centro-urbano', owner, tc.x, tc.y),
        node('mina-oro', tc.x + 8, tc.y - 3),
        ...CLUSTER.map(([dx, dy]) =>
          node('arbusto-bayas', Math.floor(tc.x - 4 + dx), Math.floor(tc.y + 6 + dy)),
        ),
        ...forest(tc.x - 4, tc.y - 4, 3, 0.85),
        ...[0, 1, 2].map((k) => unit('aldeano', owner, tc.x + 3.75 + k * 0.75, tc.y + 3.75)),
        ...CLUSTER.slice(0, 4).map(([dx, dy]) =>
          unit('ciervo', 0, tc.x + 9 + dx * 0.8, tc.y + 8 + dy * 0.8),
        ),
      ];
    }
    case 'campamento': {
      const barracks = at('cuartel', x, y);
      return [
        building('cuartel', owner, barracks.x, barracks.y),
        building('casa', owner, barracks.x - 3, barracks.y),
        ...Array.from({ length: 6 }, (_, k) =>
          unit(
            'soldado',
            owner,
            barracks.x + 0.5 + (k % 3) * 0.75,
            barracks.y + 3.75 + Math.floor(k / 3) * 0.75,
          ),
        ),
      ];
    }
    default:
      return [];
  }
}

/** Pone una zona en el mapa; lo que no cabe se queda fuera. Dice cuántas piezas puso y cuántas no. */
export function placePrefab(
  doc: MapFile,
  id: string,
  x: number,
  y: number,
  owner: number,
  catalog: Catalog = CATALOG,
  rules: Rules = rulesFrom(catalog),
): { doc: MapFile; placed: number; skipped: number } {
  let next = doc;
  let placed = 0;
  let skipped = 0;
  for (const piece of prefabPieces(id, x, y, owner, catalog)) {
    const added = addObject(next, piece);
    if (objectProblem(added.doc, added.ref, catalog, rules) === null) {
      next = added.doc;
      placed++;
    } else {
      skipped++;
    }
  }
  return { doc: next, placed, skipped };
}

/**
 * Una misión nueva lista para la campaña: tú y un enemigo de la IA (normal),
 * cada uno con su base inicial en una esquina, el enemigo con un campamento,
 * bosques y oro por el medio, y el objetivo de derrotarlo.
 */
export function campaignMission(
  name: string,
  width = 64,
  height = width,
  catalog: Catalog = CATALOG,
  rules: Rules = rulesFrom(catalog),
): MapFile {
  let doc = blankMap({ name, width, height, terrain: 'h', level: 1 });
  doc = updatePlayer(doc, 2, { name: 'Enemigo', ai: 'normal' });
  const put = (id: string, fx: number, fy: number, owner = 0) => {
    doc = placePrefab(doc, id, width * fx, height * fy, owner, catalog, rules).doc;
  };
  put('base', 0.2, 0.2, 1);
  put('base', 0.8, 0.8, 2);
  put('campamento', 0.8, 0.6, 2);
  put('bosque-grande', 0.25, 0.75);
  put('bosque-grande', 0.75, 0.25);
  put('bosque', 0.5, 0.5);
  put('mina', 0.42, 0.58);
  put('mina', 0.58, 0.42);
  return addObjective(doc, 'conquer', catalog);
}
