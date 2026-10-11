/** Grupos de control: el jugador guarda una selección en un número y la recupera. */
export class ControlGroups {
  private readonly groups = new Map<number, number[]>();

  /** Guarda (o vacía, si `ids` está vacío) el grupo `n`. */
  save(n: number, ids: readonly number[]): void {
    if (ids.length === 0) this.groups.delete(n);
    else
      this.groups.set(
        n,
        [...ids].sort((a, b) => a - b),
      );
  }

  /** Unidades del grupo `n` que siguen vivas (las muertas se olvidan). */
  get(n: number, alive: ReadonlySet<number>): number[] {
    const ids = (this.groups.get(n) ?? []).filter((id) => alive.has(id));
    this.save(n, ids);
    return ids;
  }
}

/** Tiempo máximo entre dos pulsaciones del mismo grupo para centrar la cámara en él. */
export const DOUBLE_RECALL_MS = 400;
