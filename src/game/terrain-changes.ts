/** Casillas que han cambiado entre dos versiones del terreno: de (i0, j0) a (i1, j1), ambas incluidas. */
export interface TileArea {
  i0: number;
  j0: number;
  i1: number;
  j1: number;
}

/**
 * Lo que ha cambiado del terreno (filas de letras) desde `before`, o null si nada.
 * Las filas que no cambian son la misma cadena: compararlas es rápido.
 */
export function changedArea(before: readonly string[], after: readonly string[]): TileArea | null {
  let area: TileArea | null = null;
  const rows = Math.max(before.length, after.length);
  for (let j = 0; j < rows; j++) {
    const a = before[j] ?? '';
    const b = after[j] ?? '';
    if (a === b) continue;
    const width = Math.max(a.length, b.length);
    for (let i = 0; i < width; i++) {
      if (a[i] === b[i]) continue;
      if (!area) area = { i0: i, j0: j, i1: i, j1: j };
      else {
        area.i0 = Math.min(area.i0, i);
        area.i1 = Math.max(area.i1, i);
        area.j1 = j;
      }
    }
  }
  return area;
}
