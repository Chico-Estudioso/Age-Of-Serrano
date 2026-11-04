import type { AmountView, VillageView } from '../game/village-model';

export interface VillagePanelActions {
  collect(): void;
  build(kind: string): void;
  select(id: number | null): void;
  upgrade(id: number): void;
  move(id: number): void;
  choose(replaces: string, unit: string | null): void;
  cancel(): void;
  exit(): void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function costList(list: readonly AmountView[]): HTMLElement {
  const box = el('span', 'village-cost');
  for (const a of list) {
    const item = el('span', 'village-cost-item');
    const icon = el('img', 'hud-resource-icon');
    icon.src = a.icon;
    icon.alt = a.name;
    item.append(icon, String(a.amount));
    box.append(item);
  }
  if (list.length === 0) box.textContent = 'gratis';
  return box;
}

/**
 * Lo que se ve encima de la aldea: la barra de recursos y respeto, lo que hay
 * por recoger, el panel de la derecha (construir, el edificio elegido, tus
 * edificios y los personajes) y el botón de seguir. Se pinta entero con cada
 * cambio (son pocos elementos).
 */
export class VillagePanel {
  private readonly bar = el('div', 'village-bar');
  private readonly notice = el('div', 'village-notice');
  private readonly side = el('aside', 'village-side');
  private readonly hint = el('div', 'village-hint');
  private readonly exitButton = el('button', 'village-exit');

  constructor(
    root: HTMLElement,
    private readonly actions: VillagePanelActions,
    exitLabel: string,
  ) {
    root.replaceChildren();
    root.classList.add('village');
    root.hidden = false;
    this.side.setAttribute('aria-label', 'Aldea');
    this.exitButton.type = 'button';
    this.exitButton.textContent = exitLabel;
    this.exitButton.addEventListener('click', () => actions.exit());
    this.notice.hidden = true;
    this.hint.hidden = true;
    root.append(this.bar, this.notice, this.hint, this.side, this.exitButton);
  }

  /** Lo que se recogió al entrar (o null): sale arriba hasta que se toca. */
  showHarvest(text: string | null): void {
    this.notice.hidden = text === null;
    this.notice.replaceChildren();
    if (!text) return;
    const ok = el('button', '', 'Vale');
    ok.type = 'button';
    ok.addEventListener('click', () => {
      this.notice.hidden = true;
    });
    this.notice.append(el('span', '', text), ok);
  }

  /** Instrucciones mientras se elige dónde poner o mover un edificio (o null). */
  showHint(text: string | null): void {
    this.hint.hidden = text === null;
    this.hint.replaceChildren();
    if (!text) return;
    const cancel = el('button', '', 'Cancelar');
    cancel.type = 'button';
    cancel.addEventListener('click', () => this.actions.cancel());
    this.hint.append(el('span', '', text), cancel);
  }

  render(view: VillageView): void {
    this.renderBar(view);
    this.side.replaceChildren();
    if (view.pending > 0) {
      const collect = el(
        'button',
        'village-collect',
        `Recoger ${view.pending === 1 ? '1 jornada' : `${view.pending} jornadas`}`,
      );
      collect.type = 'button';
      collect.addEventListener('click', () => this.actions.collect());
      this.side.append(collect);
    }
    if (view.selected) this.renderSelected(view);
    else this.renderBuild(view);
    this.renderBuildings(view);
    this.renderCharacters(view);
  }

  private renderBar(view: VillageView): void {
    this.bar.replaceChildren();
    for (const r of view.resources) {
      const item = el('span', 'hud-resource');
      item.title = `${r.name} (caben ${view.storage})`;
      const icon = el('img', 'hud-resource-icon');
      icon.src = r.icon;
      icon.alt = r.name;
      item.append(icon, el('b', '', String(r.amount)));
      this.bar.append(item);
    }
    const respect = el('span', 'village-respect');
    respect.append('Respeto ', el('b', '', String(view.respect)));
    this.bar.append(respect, el('span', 'hud-age', `Aldea de nivel ${view.level}`));
    this.bar.dataset.respect = String(view.respect);
  }

  private renderSelected(view: VillageView): void {
    const s = view.selected!;
    const box = el('section', 'village-selected');
    box.append(el('h2', 'hud-name', `${s.name} · nivel ${s.level} de ${s.maxLevel}`));
    if (s.help) box.append(el('p', 'village-help', s.help));
    if (s.yields.length > 0) {
      const list = el('ul', 'village-yields');
      for (const y of s.yields) list.append(el('li', '', y));
      box.append(list);
    }
    const row = el('div', 'village-row');
    if (s.upgradeCost) {
      const up = el('button', 'village-upgrade');
      up.type = 'button';
      up.append(`Mejorar a nivel ${s.level + 1} `, costList(s.upgradeCost));
      up.disabled = s.upgradeProblem !== null;
      if (s.upgradeProblem) up.title = s.upgradeProblem;
      up.addEventListener('click', () => this.actions.upgrade(s.id));
      row.append(up);
    }
    if (s.movable) {
      const move = el('button', '', 'Mover');
      move.type = 'button';
      move.addEventListener('click', () => this.actions.move(s.id));
      row.append(move);
    }
    const close = el('button', '', 'Cerrar');
    close.type = 'button';
    close.addEventListener('click', () => this.actions.select(null));
    row.append(close);
    box.append(row);
    if (s.upgradeProblem && s.upgradeCost) box.append(el('p', 'village-problem', s.upgradeProblem));
    this.side.append(box);
  }

  private renderBuild(view: VillageView): void {
    const box = el('section', 'village-build');
    box.append(el('h2', 'hud-name', 'Construir'));
    const list = el('div', 'village-options');
    for (const option of view.build) {
      const button = el('button', 'village-option');
      button.type = 'button';
      button.dataset.kind = option.kind;
      button.append(el('span', 'village-option-name', option.name), costList(option.cost));
      button.title = option.problem ?? option.help;
      button.disabled = option.problem !== null;
      if (option.problem) button.append(el('span', 'village-problem', option.problem));
      button.addEventListener('click', () => this.actions.build(option.kind));
      list.append(button);
    }
    box.append(list);
    this.side.append(box);
  }

  private renderBuildings(view: VillageView): void {
    const box = el('details', 'village-list');
    box.append(el('summary', '', `Tus edificios (${view.buildings.length})`));
    for (const b of view.buildings) {
      const button = el('button', b.selected ? 'village-chosen' : '', b.label);
      button.type = 'button';
      button.addEventListener('click', () => this.actions.select(b.id));
      box.append(button);
    }
    this.side.append(box);
  }

  private renderCharacters(view: VillageView): void {
    const box = el('details', 'village-characters');
    box.append(el('summary', '', 'Personajes del respeto'));
    if (view.nextUnlock) box.append(el('p', 'village-help', view.nextUnlock));
    for (const c of view.characters) {
      const row = el('label', c.unlocked ? 'village-character' : 'village-character locked');
      const check = el('input');
      check.type = 'checkbox';
      check.checked = c.chosen;
      check.disabled = !c.unlocked;
      check.addEventListener('change', () =>
        this.actions.choose(c.replaces, check.checked ? c.unit : null),
      );
      const text = c.unlocked
        ? `${c.name}: entrenarlo en lugar de ${c.replacesName.toLowerCase()}`
        : `${c.name} (con ${c.respect} de respeto), en lugar de ${c.replacesName.toLowerCase()}`;
      row.append(check, el('span', '', text));
      box.append(row);
    }
    this.side.append(box);
  }
}
