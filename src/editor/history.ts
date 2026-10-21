/** Cuántos pasos atrás se guardan como mucho. */
const LIMIT = 200;

/**
 * Deshacer y rehacer. Guarda los mapas enteros: como cada cambio devuelve un
 * mapa nuevo que comparte con el anterior lo que no cambia, apenas ocupan.
 */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];
  /** Clave del último cambio: los seguidos con la misma clave son un solo paso. */
  private lastKey: string | null = null;

  constructor(
    private present: T,
    private readonly limit = LIMIT,
  ) {}

  get current(): T {
    return this.present;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  /**
   * Apunta un cambio (al acabar un trazo, al poner algo…). Con la misma `key`
   * que el anterior, se junta con él: escribir un nombre letra a letra es un
   * solo paso.
   */
  commit(next: T, key?: string): void {
    if (next === this.present) return;
    this.future = [];
    if (key !== undefined && key === this.lastKey && this.past.length > 0) {
      this.present = next;
      return;
    }
    this.past.push(this.present);
    if (this.past.length > this.limit) this.past.shift();
    this.present = next;
    this.lastKey = key ?? null;
  }

  /** Vuelve al paso anterior; null si no hay. */
  undo(): T | null {
    const previous = this.past.pop();
    if (previous === undefined) return null;
    this.future.push(this.present);
    this.present = previous;
    this.lastKey = null;
    return previous;
  }

  /** Rehace lo deshecho; null si no hay. */
  redo(): T | null {
    const next = this.future.pop();
    if (next === undefined) return null;
    this.past.push(this.present);
    this.present = next;
    this.lastKey = null;
    return next;
  }

  /** Empieza de cero con otro mapa (uno nuevo o uno abierto). */
  reset(present: T): void {
    this.past = [];
    this.future = [];
    this.present = present;
    this.lastKey = null;
  }
}
