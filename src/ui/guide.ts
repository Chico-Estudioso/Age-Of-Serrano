import type { GuideSection } from '../game/guide';
import type { Legend } from '../game/legend';

export interface GuideOptions {
  sections: readonly GuideSection[];
  /** Nombre visible de un tipo. */
  name: (kind: string) => string;
  /** La ficha de un tipo. */
  legend: (kind: string) => Legend | null;
  /** El dibujo de un tipo (una URL de imagen), o null si aún no está. */
  picture: (kind: string) => string | null;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

/**
 * La guía de la partida, desde el menú de pausa: pestañas con los edificios, las
 * tropas, los héroes y los recursos, y la ficha de lo que se toque (qué recursos
 * acepta, qué entrena, qué hace, sus números y contra qué es fuerte y débil).
 */
export class GuideDialog {
  private readonly dialog: HTMLDialogElement;
  private readonly tabs = new Map<string, HTMLButtonElement>();
  private readonly grid: HTMLElement;
  private readonly sheet: HTMLElement;
  private section: GuideSection;
  private selected: string;

  constructor(
    root: HTMLElement,
    private readonly options: GuideOptions,
  ) {
    this.section = options.sections[0]!;
    this.selected = this.section.kinds[0] ?? '';
    this.dialog = element('dialog', 'menu-dialog guide-dialog');
    this.dialog.setAttribute('aria-labelledby', 'guide-title');
    const title = element('h2');
    title.id = 'guide-title';
    title.textContent = 'Guía';
    const tabs = element('div', 'object-catalog-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Qué ver');
    for (const section of options.sections) {
      const tab = element('button', 'object-catalog-tab');
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.textContent = section.name;
      tab.addEventListener('click', () => {
        this.section = section;
        this.selected = section.kinds[0] ?? '';
        this.render();
      });
      this.tabs.set(section.id, tab);
      tabs.append(tab);
    }
    this.grid = element('div', 'object-catalog-grid guide-grid');
    this.grid.setAttribute('role', 'group');
    this.grid.setAttribute('aria-label', 'Lo que hay');
    this.sheet = element('section', 'object-catalog-sheet guide-sheet');
    this.sheet.setAttribute('aria-label', 'Ficha');
    this.sheet.setAttribute('aria-live', 'polite');
    const body = element('div', 'guide-body');
    body.append(this.grid, this.sheet);
    const close = element('button', 'guide-close');
    close.type = 'button';
    close.textContent = 'Volver';
    close.addEventListener('click', () => this.dialog.close());
    this.dialog.append(title, tabs, body, close);
    root.append(this.dialog);
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  open(): void {
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }

  close(): void {
    if (this.dialog.open) this.dialog.close();
  }

  private render(): void {
    for (const [id, tab] of this.tabs) {
      tab.setAttribute('aria-selected', String(id === this.section.id));
    }
    this.grid.replaceChildren(
      ...this.section.kinds.map((kind) => {
        const name = this.options.name(kind);
        const card = element('button', 'object-catalog-card');
        card.type = 'button';
        card.title = name;
        card.setAttribute('aria-label', name);
        card.setAttribute('aria-pressed', String(kind === this.selected));
        const picture = element('span', 'object-catalog-picture');
        const url = this.options.picture(kind);
        if (url) {
          const img = element('img');
          img.src = url;
          img.alt = '';
          picture.append(img);
        } else {
          picture.textContent = name.charAt(0);
        }
        const label = element('span', 'object-catalog-name');
        label.textContent = name;
        card.append(picture, label);
        card.addEventListener('click', () => {
          this.selected = kind;
          this.render();
        });
        return card;
      }),
    );
    const legend = this.options.legend(this.selected);
    if (!legend) {
      this.sheet.replaceChildren();
      return;
    }
    const title = element('h3');
    title.textContent = legend.name;
    const role = element('p', 'object-catalog-role');
    role.textContent = legend.role;
    const summary = element('p', 'object-catalog-summary');
    summary.textContent = legend.summary;
    const facts = element('dl');
    for (const fact of legend.facts) {
      const term = element('dt');
      term.textContent = fact.label;
      const value = element('dd');
      value.textContent = fact.value;
      facts.append(term, value);
    }
    this.sheet.replaceChildren(title, role, summary, facts);
  }
}
