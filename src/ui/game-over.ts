import type { Outcome } from '../sim/outcome';

export interface GameOverCallbacks {
  /** Seguir mirando la partida (se quita la pausa). */
  onContinue(): void;
  /** Volver a la portada (o al editor, si se está probando un mapa). */
  onExit(): void;
  /** Lo que pone el botón de salir; si no, "Volver al inicio". */
  exitLabel?: string;
  /**
   * Un botón más, el primero, según el final (en una campaña: la misión siguiente
   * al ganar, reintentar al perder), o null.
   */
  action?(outcome: Outcome): { label: string; run(): void } | null;
}

const TEXT: Record<Outcome, { title: string; detail: string }> = {
  victoria: { title: '¡Victoria!', detail: 'No le queda nada al rival.' },
  derrota: { title: 'Derrota', detail: 'Te han quitado todos los edificios y las unidades.' },
};

/** Final de la partida: victoria o derrota, con seguir mirando o volver a la portada. */
export class GameOver {
  private readonly dialog: HTMLDialogElement;
  private readonly title: HTMLElement;
  private readonly detail: HTMLElement;
  private readonly extra: HTMLButtonElement;

  constructor(
    root: HTMLElement,
    private readonly callbacks: GameOverCallbacks,
  ) {
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'menu-dialog game-over';
    this.dialog.setAttribute('aria-labelledby', 'game-over-title');
    this.title = document.createElement('h2');
    this.title.id = 'game-over-title';
    this.detail = document.createElement('p');
    this.detail.className = 'game-over-detail';
    this.extra = button('');
    this.extra.hidden = true;
    const keep = button('Seguir mirando');
    keep.addEventListener('click', () => this.dialog.close());
    const exit = button(callbacks.exitLabel ?? 'Volver al inicio');
    exit.addEventListener('click', () => callbacks.onExit());
    const actions = document.createElement('div');
    actions.className = 'menu-actions';
    actions.append(this.extra, keep, exit);
    this.dialog.append(this.title, this.detail, actions);
    // Esc o "Seguir mirando": la partida sigue.
    this.dialog.addEventListener('close', () => callbacks.onContinue());
    root.append(this.dialog);
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  /** `detail`: por qué (en una misión, lo que diga ella); si no, lo de la conquista. */
  show(outcome: Outcome, detail?: string): void {
    this.title.textContent = TEXT[outcome].title;
    this.detail.textContent = detail ?? TEXT[outcome].detail;
    this.dialog.dataset.outcome = outcome;
    const action = this.callbacks.action?.(outcome) ?? null;
    this.extra.hidden = action === null;
    this.extra.textContent = action?.label ?? '';
    this.extra.onclick = action ? () => action.run() : null;
    if (!this.dialog.open) this.dialog.showModal();
  }
}

function button(text: string): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = text;
  return el;
}
