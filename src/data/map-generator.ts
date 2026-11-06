/**
 * Generador de mapas de dos jugadores: colinas, lagos con orilla, un camino de
 * base a base, bosques, minas de oro, arbustos de bayas, ciervos y cabras. El
 * mapa es simétrico respecto al centro (lo que tiene uno lo tiene el otro).
 *
 * Lo usan el menú de escaramuza (mapas aleatorios con tamaño y semilla) y
 * `tools/maps/generate.ts`, que escribe los mapas fijos como Valle.
 * Usa funciones de Math que pueden dar decimales distintos en otro navegador:
 * la misma semilla puede salir algo distinta en otro equipo, pero la partida
 * guarda el mapa entero.
 */
import { nextFloat, type RngState, seedRng } from '../sim/rng.ts';

interface Spawn {
  kind: string;
  x: number;
  y: number;
}

export interface GeneratedMap {
  format: 'age-of-serrano/mapa';
  version: 5;
  name: string;
  description: string;
  width: number;
  height: number;
  terrain: string[];
  heights: string[];
  fog: boolean;
  players: { id: number; name: string; team: string }[];
  units: (Spawn & { owner: number })[];
  buildings: (Spawn & { owner: number })[];
  nodes: Spawn[];
}

export interface MapOptions {
  size: number;
  seed: number;
  name: string;
}

/** Rejilla de casillas con lo que hay en cada una. */
class Grid {
  readonly terrain: string[][];
  /** Casillas ocupadas por un edificio, un nodo o reservadas (camino, base). */
  readonly taken: Uint8Array;

  readonly size: number;

  constructor(size: number) {
    this.size = size;
    this.terrain = Array.from({ length: size }, () => Array<string>(size).fill('h'));
    this.taken = new Uint8Array(size * size);
  }

  inside(i: number, j: number): boolean {
    return i >= 0 && j >= 0 && i < this.size && j < this.size;
  }

  get(i: number, j: number): string {
    return this.terrain[j]![i]!;
  }

  /** Pone un terreno en (i, j) y en su simétrica. */
  paint(i: number, j: number, char: string): void {
    if (!this.inside(i, j)) return;
    this.terrain[j]![i] = char;
    this.terrain[this.size - 1 - j]![this.size - 1 - i] = char;
  }

  isFree(i: number, j: number, w: number, h: number, buildable: boolean): boolean {
    for (let y = j; y < j + h; y++) {
      for (let x = i; x < i + w; x++) {
        if (!this.inside(x, y) || this.taken[x + y * this.size]) return false;
        const t = this.get(x, y);
        if (buildable ? t !== 'h' && t !== 't' && t !== 'a' : t === 'p' || t === 'r' || t === 's')
          return false;
      }
    }
    return true;
  }

  /** Marca las casillas como ocupadas, también las simétricas. */
  take(i: number, j: number, w: number, h: number): void {
    for (let y = j; y < j + h; y++) {
      for (let x = i; x < i + w; x++) {
        this.taken[x + y * this.size] = 1;
        this.taken[this.size - 1 - x + (this.size - 1 - y) * this.size] = 1;
      }
    }
  }
}

/** Casillas que ocupa cada tipo de edificio y de nodo (de los datos del juego). */
export interface MapSizes {
  buildings: Readonly<Record<string, readonly [number, number]>>;
  nodes: Readonly<Record<string, readonly [number, number]>>;
}

export function generateMap({ size, seed, name }: MapOptions, sizes: MapSizes): GeneratedMap {
  const rng = seedRng(seed);
  const rand = (): number => nextFloat(rng);
  const grid = new Grid(size);
  const buildingSizes = sizes.buildings;
  const nodeSizes = sizes.nodes;
  const n = size;

  // Base del jugador 1 cerca de la esquina de arriba; la del 2, en la simétrica.
  const tc: [number, number] = [Math.round(n * 0.12), Math.round(n * 0.12)];
  const tcSize = buildingSizes['centro-urbano']!;
  const base = { x: tc[0] + tcSize[0] / 2, y: tc[1] + tcSize[1] / 2 };
  const near = (i: number, j: number, r: number): boolean => {
    const other = { x: n - base.x, y: n - base.y };
    return (
      Math.hypot(i + 0.5 - base.x, j + 0.5 - base.y) < r ||
      Math.hypot(i + 0.5 - other.x, j + 0.5 - other.y) < r
    );
  };

  // Lagos, en la otra diagonal para no cortar el paso entre bases.
  const lakes: { x: number; y: number; r: number }[] = [];
  const lake = { x: n * 0.27, y: n * 0.72, r: n * 0.075 };
  lakes.push(lake, { x: n - lake.x, y: n - lake.y, r: lake.r });
  const blob = (cx: number, cy: number, r: number, i: number, j: number): number => {
    // Distancia relativa al borde de una mancha irregular (menos de 1: dentro).
    const angle = Math.atan2(j + 0.5 - cy, i + 0.5 - cx);
    const wobble = 1 + 0.18 * Math.sin(angle * 3 + cx) + 0.1 * Math.sin(angle * 5 + cy);
    return Math.hypot(i + 0.5 - cx, j + 0.5 - cy) / (r * wobble);
  };
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const d = blob(lake.x, lake.y, lake.r, i, j);
      if (d < 0.65) grid.paint(i, j, 'p');
      else if (d < 1) grid.paint(i, j, 's');
      else if (d < 1.3) grid.paint(i, j, 'a');
    }
  }

  // Camino de tierra de base a base, ondulado, de dos casillas de ancho.
  for (let k = 0; k <= 400; k++) {
    const t = k / 400;
    if (t > 0.5) break;
    // Dos curvas por mitad; en el centro (t = 0,5) llega justo al medio y empalma con su reflejo.
    const wave = Math.sin(t * Math.PI * 4) * n * 0.03;
    const x = base.x + (n / 2 - base.x) * t * 2 + wave;
    const y = base.y + (n / 2 - base.y) * t * 2 - wave;
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
    ] as const) {
      const i = Math.floor(x) + dx;
      const j = Math.floor(y) + dy;
      if (!grid.inside(i, j) || near(i, j, 4)) continue;
      grid.paint(i, j, 't');
    }
  }

  // Algunos peñascos (roca, no se pisa) lejos de bases, lagos y camino.
  for (let k = 0; k < 4; k++) {
    const cx = Math.floor(rand() * n);
    const cy = Math.floor(rand() * n);
    if (near(cx, cy, 16) || Math.abs(cx - cy) < 8) continue;
    for (let j = cy - 2; j <= cy + 2; j++) {
      for (let i = cx - 2; i <= cx + 2; i++) {
        if (grid.inside(i, j) && grid.get(i, j) === 'h' && blob(cx, cy, 1.8, i, j) < 1) {
          grid.paint(i, j, 'r');
        }
      }
    }
  }

  const players = [
    { id: 1, name: 'Jugador', team: 'azul' },
    { id: 2, name: 'Rival', team: 'rojo' },
  ];
  const buildings: GeneratedMap['buildings'] = [];
  const nodes: Spawn[] = [];
  const units: GeneratedMap['units'] = [];
  const mirrorNode = (kind: string, x: number, y: number, w: number, h: number): void => {
    nodes.push({ kind, x, y }, { kind, x: n - x - w, y: n - y - h });
    grid.take(x, y, w, h);
  };
  const placeNode = (kind: string, x: number, y: number): boolean => {
    const [w, h] = nodeSizes[kind]!;
    if (!grid.isFree(x, y, w, h, false) || !grid.isFree(n - x - w, n - y - h, w, h, false)) {
      return false;
    }
    mirrorNode(kind, x, y, w, h);
    return true;
  };
  const mirrorUnit = (owner: number, kind: string, x: number, y: number): void => {
    units.push({ owner, kind, x, y });
    units.push({ owner: owner === 0 ? 0 : 3 - owner, kind, x: n - x, y: n - y });
  };

  // Centros urbanos: el del jugador 1 y su simétrico para el 2.
  buildings.push(
    { owner: 1, kind: 'centro-urbano', x: tc[0], y: tc[1] },
    { owner: 2, kind: 'centro-urbano', x: n - tc[0] - tcSize[0], y: n - tc[1] - tcSize[1] },
  );
  grid.take(tc[0], tc[1], tcSize[0], tcSize[1]);
  // Delante del centro urbano (hacia el centro del mapa) queda libre para construir.
  for (let j = tc[1] - 1; j < tc[1] + tcSize[1] + 5; j++) {
    for (let i = tc[0] - 1; i < tc[0] + tcSize[0] + 5; i++) {
      if (grid.inside(i, j) && !grid.taken[i + j * n]) grid.take(i, j, 1, 1);
    }
  }
  // Las casillas reservadas delante de la base vuelven a estar libres al final.
  const release = (): void => {
    for (let j = tc[1] - 1; j < tc[1] + tcSize[1] + 5; j++) {
      for (let i = tc[0] - 1; i < tc[0] + tcSize[0] + 5; i++) {
        const inTc = i >= tc[0] && i < tc[0] + tcSize[0] && j >= tc[1] && j < tc[1] + tcSize[1];
        if (!grid.inside(i, j) || inTc) continue;
        grid.taken[i + j * n] = 0;
        grid.taken[n - 1 - i + (n - 1 - j) * n] = 0;
      }
    }
  };

  // Unidades de cada jugador: tres aldeanos delante del centro urbano y cinco soldados.
  const front = { x: tc[0] + tcSize[0] + 1, y: tc[1] + tcSize[1] + 1 };
  for (let k = 0; k < 3; k++) mirrorUnit(1, 'aldeano', front.x + 0.5 + k * 0.9, front.y - 1.2);
  for (let k = 0; k < 5; k++) {
    mirrorUnit(
      1,
      'soldado',
      front.x - 1.5 + (k % 3) * 0.9,
      front.y + 1.5 + Math.floor(k / 3) * 0.9,
    );
  }

  // Recursos cerca de cada base: una mina, bayas, un bosque, ciervos y cabras.
  const homeMine = { x: tc[0] + tcSize[0] + 6, y: tc[1] - 4 };
  placeNode('mina-oro', Math.max(1, homeMine.x), Math.max(1, homeMine.y));
  const berries = { x: tc[0] - 4, y: tc[1] + tcSize[1] + 5 };
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [2, 1],
    [1, 2],
  ] as const) {
    placeNode('arbusto-bayas', Math.max(0, berries.x + dx), berries.y + dy);
  }
  // Asentamientos abandonados (donde se construye un centro urbano nuevo): de 2 a 6
  // según el tamaño, por parejas simétricas. Uno a cada lado de cada base y, en los
  // grandes, otro hacia el centro. Con una casilla libre alrededor.
  const settlement = nodeSizes['asentamiento'];
  if (settlement) {
    const [w, h] = settlement;
    const pairs = n < 80 ? 1 : n < 160 ? 2 : 3;
    const spots: [number, number][] = [
      [0.14, 0.52],
      [0.52, 0.14],
      [0.36, 0.36],
    ];
    for (const [fx, fy] of spots.slice(0, pairs)) {
      const cx = Math.round(n * fx - w / 2);
      const cy = Math.round(n * fy - h / 2);
      search: for (let r = 0; r <= 8; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = cx + dx;
            const y = cy + dy;
            const mx = n - x - w;
            const my = n - y - h;
            if (!grid.isFree(x - 1, y - 1, w + 2, h + 2, true)) continue;
            if (!grid.isFree(mx - 1, my - 1, w + 2, h + 2, true)) continue;
            if (near(x + 1, y + 1, 10)) continue;
            mirrorNode('asentamiento', x, y, w, h);
            grid.take(x - 1, y - 1, w + 2, h + 2);
            break search;
          }
        }
      }
    }
  }

  const forest = (cx: number, cy: number, r: number, density: number): void => {
    for (let j = Math.floor(cy - r - 1); j <= cy + r + 1; j++) {
      for (let i = Math.floor(cx - r - 1); i <= cx + r + 1; i++) {
        if (!grid.inside(i, j) || blob(cx, cy, r, i, j) >= 1 || rand() > density) continue;
        if (grid.get(i, j) !== 'h' || near(i, j, 7)) continue;
        placeNode('arbol', i, j);
      }
    }
  };
  // Bosque de casa, detrás de la base, y otro al lado.
  forest(tc[0] - 3, tc[1] + tcSize[1] + 13, 4, 0.85);
  forest(tc[0] + tcSize[0] + 13, tc[1] - 3, 4, 0.85);
  // Bosques repartidos por el mapa (en la mitad de arriba; la otra es su reflejo).
  for (let k = 0; k < 18; k++) {
    const cx = rand() * n;
    const cy = rand() * n;
    if (cx + cy > n || near(Math.floor(cx), Math.floor(cy), 18)) continue;
    forest(cx, cy, 2.5 + rand() * 3, 0.75);
  }
  // Más oro en el centro del mapa, para pelearlo.
  for (const [x, y] of [
    [Math.round(n * 0.42), Math.round(n * 0.3)],
    [Math.round(n * 0.3), Math.round(n * 0.42)],
  ] as const) {
    placeNode('mina-oro', x, y);
  }

  // Bancos de peces en el agua profunda de cada lago (el del otro jugador es el reflejo).
  for (const [dx, dy] of [
    [-1.5, -1],
    [1.5, 0.5],
    [0, 2],
  ] as const) {
    const i = Math.floor(lake.x + dx);
    const j = Math.floor(lake.y + dy);
    const free = (x: number, y: number) => grid.get(x, y) === 'p' && !grid.taken[x + y * n];
    if (free(i, j) && free(n - 1 - i, n - 1 - j)) mirrorNode('pez', i, j, 1, 1);
  }

  // Animales: ciervos algo lejos y cabras cerca, de nadie (dueño 0).
  const herd = { x: base.x + 9, y: base.y + 11 };
  for (const [dx, dy] of [
    [0, 0],
    [0.8, 0.7],
    [-0.3, 1.3],
    [1.3, -0.5],
  ] as const) {
    const x = herd.x + dx;
    const y = herd.y + dy;
    if (grid.isFree(Math.floor(x), Math.floor(y), 1, 1, false)) mirrorUnit(0, 'ciervo', x, y);
  }
  for (const [dx, dy] of [
    [8, 2],
    [8.7, 2.7],
  ] as const) {
    const x = base.x + dx;
    const y = base.y + dy;
    if (grid.isFree(Math.floor(x), Math.floor(y), 1, 1, false)) mirrorUnit(0, 'cabra', x, y);
  }
  release();

  return {
    format: 'age-of-serrano/mapa',
    version: 5,
    name,
    description:
      'Mapa de dos jugadores hecho con tools/maps/generate.ts: colinas, dos lagos con orilla, un ' +
      'camino entre las bases, bosques, minas de oro, arbustos de bayas, asentamientos ' +
      'abandonados, ciervos y cabras.',
    width: n,
    height: n,
    terrain: grid.terrain.map((row) => row.join('')),
    heights: heightsFor(grid, rng, lakes, base),
    fog: true,
    players,
    units,
    buildings,
    nodes,
  };
}

/**
 * Alturas de las esquinas: colinas suaves (de 0 a 3) que nunca suben más de un
 * nivel entre esquinas vecinas; el agua y su orilla, abajo, y las bases, llanas.
 */
function heightsFor(
  grid: Grid,
  rng: RngState,
  lakes: { x: number; y: number; r: number }[],
  base: { x: number; y: number },
): string[] {
  const n = grid.size;
  const step = 12;
  const coarse = Math.ceil(n / step) + 2;
  const knots = Array.from({ length: coarse * coarse }, () => nextFloat(rng));
  const noise = (x: number, y: number): number => {
    const gx = x / step;
    const gy = y / step;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const at = (i: number, j: number) => knots[i + j * coarse]!;
    const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
    const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
  const h: number[] = [];
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      // Simétrico: cada esquina toma el ruido de la mitad de arriba.
      const [x, y] = i + j <= n ? [i, j] : [n - i, n - j];
      let value = 1 + Math.round(noise(x, y) * 3.4 - 1.2);
      const water = lakes.some((l) => Math.hypot(i - l.x, j - l.y) < l.r * 1.45);
      const home = [base, { x: n - base.x, y: n - base.y }].some(
        (b) => Math.hypot(i - b.x, j - b.y) < 12,
      );
      if (water) value = 0;
      else if (home) value = 1;
      h.push(Math.max(0, Math.min(3, value)));
    }
  }
  // Sin escalones de más de un nivel: se baja lo que sobresale hasta que no quede nada.
  for (let changed = true; changed;) {
    changed = false;
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        let low = Infinity;
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const a = i + di;
          const b = j + dj;
          if (a >= 0 && b >= 0 && a <= n && b <= n) low = Math.min(low, h[a + b * (n + 1)]!);
        }
        const k = i + j * (n + 1);
        if (h[k]! > low + 1) {
          h[k] = low + 1;
          changed = true;
        }
      }
    }
  }
  // El suavizado depende del orden de recorrido: cada esquina se queda con la más baja de ella
  // y su simétrica. El mínimo de dos relieves sin escalones tampoco tiene escalones.
  const total = (n + 1) * (n + 1);
  const mirrored = h.map((value, k) => Math.min(value, h[total - 1 - k]!));
  const rows: string[] = [];
  for (let j = 0; j <= n; j++) {
    rows.push(mirrored.slice(j * (n + 1), (j + 1) * (n + 1)).join(''));
  }
  return rows;
}
