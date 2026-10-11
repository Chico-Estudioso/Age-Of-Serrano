export interface SlotPoint {
  x: number;
  y: number;
}

interface Placed extends SlotPoint {
  id: number;
}

/** Hueco libre entre dos unidades vecinas de la formación (casillas). */
export const FORMATION_GAP = 0.15;

/**
 * Formación en rejilla centrada en `center` y orientada según la marcha
 * (`forward`, vector unitario): filas perpendiculares a la marcha, la primera
 * delante. Las unidades se dan en orden de llegada: las primeras ocupan la
 * primera fila y, dentro de cada fila, se colocan de izquierda a derecha según
 * vienen, para no cruzarse ni atravesar a las que ya han llegado.
 */
export function formationSlots(
  units: readonly Placed[],
  center: SlotPoint,
  spacing: number,
  forward: SlotPoint,
): Map<number, SlotPoint> {
  const result = new Map<number, SlotPoint>();
  const count = units.length;
  if (count === 0) return result;
  const right = { x: 0 - forward.y, y: forward.x };
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const along = (p: SlotPoint, axis: SlotPoint): number => p.x * axis.x + p.y * axis.y;

  for (let r = 0; r < rows; r++) {
    const row = units.slice(r * cols, (r + 1) * cols);
    row.sort((a, b) => along(a, right) - along(b, right));
    const ahead = ((rows - 1) / 2 - r) * spacing;
    row.forEach((unit, c) => {
      // La última fila, si está incompleta, también se centra.
      const side = (c - (row.length - 1) / 2) * spacing;
      result.set(unit.id, {
        x: center.x + forward.x * ahead + right.x * side,
        y: center.y + forward.y * ahead + right.y * side,
      });
    });
  }
  return result;
}

/** Dirección de marcha (unitaria) de `from` a `to`; hacia abajo del mapa si coinciden. */
export function marchDirection(from: SlotPoint, to: SlotPoint): SlotPoint {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  return length > 1e-9 ? { x: dx / length, y: dy / length } : { x: 0, y: 1 };
}
