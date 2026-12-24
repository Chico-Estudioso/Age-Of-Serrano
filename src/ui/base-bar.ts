import type { BaseView } from '../game/bases';
import type { HelpCard } from './help-card';

/** Con menos bases no hay a dónde saltar: la barra no sale. */
export const MIN_BASES = 2;

/**
 * Un botón por base, encima de los grupos: tocarlo lleva allí la cámara sin soltar
 * lo elegido, y se pone en rojo cuando la atacan (docs/CONTROLS.md).
 */
export class BaseBar {
  private readonly bar = document.createElement('div');
  private shown = '';

  constructor(
    parent: HTMLElement,
    private readonly onVisit: (n: number) => void,
    /** El retrato de la base, o null si su dibujo aún no se ha cargado. */
    private readonly portrait: (kind: string) => string | null,
    private readonly help: HelpCard,
  ) {
    this.bar.className = 'hud-quick hud-bases';
    this.bar.hidden = true;
    this.bar.setAttribute('role', 'toolbar');
    this.bar.setAttribute('aria-label', 'Bases');
    parent.append(this.bar);
    help.watch(this.bar);
  }

  render(bases: readonly BaseView[]): void {
    const views = bases.length < MIN_BASES ? [] : bases;
    const pictures = views.map((b) => this.portrait(b.kind));
    const key = views.map((b, i) => `${b.n}:${b.attacked}:${pictures[i] !== null}`).join(',');
    if (key === this.shown) return;
    this.shown = key;
    this.bar.hidden = views.length === 0;
    const buttons = [...this.bar.children] as HTMLButtonElement[];
    // Los botones que ya están se quedan: si no, un aviso a medio toque se lo comería.
    for (const extra of buttons.slice(views.length)) extra.remove();
    for (const [i, base] of views.entries()) {
      const button = buttons[i] ?? this.addButton();
      const name = `Base ${base.n}`;
      button.dataset.base = String(base.n);
      button.classList.toggle('hud-base-attacked', base.attacked);
      button.setAttribute('aria-label', base.attacked ? `${name}, la están atacando` : name);
      button.lastElementChild!.textContent = String(base.n);
      const img = button.firstElementChild as HTMLImageElement;
      const picture = pictures[i];
      if (picture && img.src !== picture) img.src = picture;
      img.hidden = !picture;
      this.help.set(button, {
        title: name,
        key: '-',
        lines: [
          ...(base.attacked ? ['¡la están atacando!'] : []),
          'llevar allí la cámara, sin soltar lo elegido',
        ],
      });
    }
  }

  private addButton(): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hud-quick-button hud-quick-army';
    button.setAttribute('aria-keyshortcuts', '-');
    const img = document.createElement('img');
    img.className = 'hud-quick-icon hud-base-picture';
    img.alt = '';
    img.draggable = false;
    const number = document.createElement('span');
    number.className = 'hud-base-number';
    button.append(img, number);
    button.addEventListener('mousedown', (e) => e.preventDefault());
    button.addEventListener('click', () => this.onVisit(Number(button.dataset.base)));
    this.bar.append(button);
    return button;
  }
}
