import type { NodeState } from '../game/campaign';

/** Una campaña tal como sale en el menú. */
export interface CampaignView {
  id: string;
  name: string;
  description: string;
  author: string;
  /** Sus pasos en orden (misiones y escenas), con el nombre de su mapa y cómo están. */
  missions: { name: string; state: NodeState; scene?: boolean }[];
}

const STATE_TEXT: Record<NodeState, string> = {
  ganada: '✓ Ganada',
  abierta: 'Por jugar',
  cerrada: 'Gana la anterior para jugarla',
};

/** Lo mismo de una escena (una cinemática entre misiones, que no se gana: se ve). */
const SCENE_TEXT: Record<NodeState, string> = {
  ganada: '✓ Vista',
  abierta: 'Escena por ver',
  cerrada: 'Termina la anterior para verla',
};

/**
 * Menú de campaña de la portada: cada campaña con sus misiones (y escenas) en
 * orden. Se juega la primera o cualquiera cuya anterior esté ganada (o vista);
 * las ganadas se pueden repetir.
 */
export class CampaignMenu {
  private readonly dialog: HTMLDialogElement;
  private readonly body: HTMLElement;

  constructor(
    root: HTMLElement,
    private readonly onPlay: (campaign: string, index: number) => void,
  ) {
    this.dialog = element('dialog', 'menu-dialog campaign-menu');
    this.dialog.setAttribute('aria-labelledby', 'campaign-title');
    const title = element('h2');
    title.id = 'campaign-title';
    title.textContent = 'Campaña';
    this.body = element('div');
    const close = button('Cerrar');
    close.addEventListener('click', () => this.dialog.close());
    const actions = element('div', 'menu-actions');
    actions.append(close);
    this.dialog.append(title, this.body, actions);
    root.append(this.dialog);
  }

  /** Lo abre con las campañas como están ahora (el progreso puede haber cambiado). */
  open(campaigns: readonly CampaignView[]): void {
    this.body.replaceChildren(...campaigns.map((c) => this.campaign(c)));
    if (!this.dialog.open) this.dialog.showModal();
  }

  private campaign(view: CampaignView): HTMLElement {
    const section = element('section', 'campaign');
    const heading = element('h3');
    heading.id = `campana-${view.id}`;
    heading.textContent = view.name;
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading);
    if (view.author) {
      const author = element('p', 'campaign-author');
      author.textContent = `Por ${view.author}`;
      section.append(author);
    }
    if (view.description) {
      const description = element('p', 'campaign-description');
      description.textContent = view.description;
      section.append(description);
    }
    const list = element('ol', 'campaign-missions');
    list.setAttribute('aria-label', `Misiones de ${view.name}`);
    view.missions.forEach((mission, index) => {
      const item = element('li', 'campaign-mission');
      item.dataset.state = mission.state;
      if (mission.scene) item.dataset.scene = '';
      const text = element('span', 'campaign-mission-text');
      const name = element('strong');
      name.textContent = `${index + 1}. ${mission.name}`;
      const state = element('span');
      state.textContent = (mission.scene ? SCENE_TEXT : STATE_TEXT)[mission.state];
      text.append(name, state);
      const play = button(
        mission.scene
          ? mission.state === 'ganada'
            ? 'Ver otra vez'
            : 'Ver'
          : mission.state === 'ganada'
            ? 'Repetir'
            : 'Jugar',
      );
      play.disabled = mission.state === 'cerrada';
      play.setAttribute('aria-label', `${play.textContent}: ${mission.name}`);
      play.addEventListener('click', () => {
        this.dialog.close();
        this.onPlay(view.id, index);
      });
      item.append(text, play);
      list.append(item);
    });
    section.append(list);
    return section;
  }
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

function button(text: string): HTMLButtonElement {
  const el = element('button');
  el.type = 'button';
  el.textContent = text;
  return el;
}
