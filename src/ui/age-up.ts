import type { AgeGainView, AgeOptionView, AgeUpView } from '../game/age-up';

export interface AgeUpCallbacks {
  /** Se abre o se cierra (la partida espera mientras está abierta). */
  onToggle: (open: boolean) => void;
  /** Avanzar por esa opción: la orden que hay que dar. */
  onConfirm: (command: string) => void;
  /** El dibujo de un tipo (una URL de imagen), o null si aún no está. */
  picture: (kind: string) => string | null;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function image(url: string, className?: string): HTMLImageElement {
  const img = element('img', className);
  img.src = url;
  img.alt = '';
  img.draggable = false;
  return img;
}

/**
 * La pantalla del cambio de era: una tarjeta por cada manera de avanzar (hoy, una)
 * con todo lo que llega, lo que cuesta y lo que tarda. La abre el botón de la edad
 * del centro urbano; `Escape` y «Volver» la cierran sin avanzar.
 */
export class AgeUpDialog {
  private readonly dialog: HTMLDialogElement;
  /** Dibujos que aún no estaban cargados, con dónde van. */
  private missing: { slot: HTMLElement; kind: string }[] = [];

  constructor(
    root: HTMLElement,
    private readonly callbacks: AgeUpCallbacks,
  ) {
    this.dialog = element('dialog', 'menu-dialog age-up');
    this.dialog.setAttribute('aria-labelledby', 'age-up-title');
    this.dialog.addEventListener('close', () => {
      // El aviso llega un poco después: si ya se ha vuelto a abrir, sigue abierta.
      if (this.dialog.open) return;
      this.missing = [];
      this.callbacks.onToggle(false);
    });
    root.append(this.dialog);
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  open(view: AgeUpView): void {
    if (this.dialog.open) return;
    this.missing = [];
    const from = element('p', 'age-up-from', `Ahora: ${view.from.name}`);
    const title = element('h2', undefined, view.to.name);
    title.id = 'age-up-title';
    const options = element('div', 'age-up-options');
    options.append(
      ...view.options.map((option) => this.optionCard(option, view.options.length > 1)),
    );
    const back = element('button', 'menu-secondary age-up-back', 'Volver');
    back.type = 'button';
    back.addEventListener('click', () => this.dialog.close());
    this.dialog.replaceChildren(from, title, options);
    // Con una sola manera de avanzar, los dos botones van juntos.
    const foot = options.querySelector('.age-up-foot');
    if (foot && view.options.length === 1) foot.append(back);
    else this.dialog.append(back);
    this.callbacks.onToggle(true);
    this.dialog.showModal();
    (options.querySelector<HTMLElement>('.age-up-confirm:enabled') ?? back).focus();
  }

  close(): void {
    if (this.dialog.open) this.dialog.close();
  }

  /** Pone los dibujos que faltaban, si ya se han cargado (en cada fotograma). */
  update(): void {
    if (this.missing.length === 0) return;
    this.missing = this.missing.filter(({ slot, kind }) => {
      const url = this.callbacks.picture(kind);
      if (url) slot.replaceChildren(image(url));
      return !url;
    });
  }

  /** Una manera de avanzar; con varias, cada una con su nombre. */
  private optionCard(option: AgeOptionView, named: boolean): HTMLElement {
    const card = element('section', 'age-up-option');
    card.setAttribute('aria-label', option.name);
    const gains = element('div', 'age-up-gains');
    if (named) gains.append(element('h3', 'age-up-name', option.name));
    for (const group of option.groups) {
      const list = element('ul', 'age-up-list');
      list.setAttribute('aria-label', group.name);
      list.append(...group.items.map((item) => this.gain(item)));
      gains.append(element('h3', undefined, group.name), list);
    }

    const foot = element('div', 'age-up-foot');
    const price = element('p', 'age-up-price');
    for (const cost of option.costs) {
      const part = element('span', cost.short ? 'age-up-cost hud-cost-short' : 'age-up-cost');
      part.append(image(cost.icon), `${cost.amount} ${cost.name.toLowerCase()}`);
      price.append(part);
    }
    const time = element('span', 'age-up-cost', `Tarda ${Math.round(option.time)} s`);
    price.append(time);
    const confirm = element('button', 'age-up-confirm', 'Avanzar');
    confirm.type = 'button';
    confirm.disabled = option.problem !== null;
    if (named) confirm.setAttribute('aria-label', `Avanzar: ${option.name}`);
    confirm.addEventListener('click', () => {
      this.dialog.close();
      this.callbacks.onConfirm(option.command);
    });
    foot.append(price);
    if (option.problem) {
      const why = `Todavía no: ${option.problem}`;
      foot.append(element('p', 'age-up-problem', why));
    }
    foot.append(confirm);
    card.append(gains, foot);
    return card;
  }

  private gain(item: AgeGainView): HTMLElement {
    const row = element('li', 'age-up-gain');
    const slot = element('span', 'age-up-picture');
    if ('icon' in item.picture) slot.append(image(item.picture.icon));
    else {
      const url = this.callbacks.picture(item.picture.portrait);
      if (url) slot.append(image(url));
      else {
        slot.textContent = item.name.charAt(0);
        this.missing.push({ slot, kind: item.picture.portrait });
      }
    }
    const text = element('div');
    text.append(element('strong', undefined, item.name), element('p', undefined, item.help));
    row.append(slot, text);
    return row;
  }
}
