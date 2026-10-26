import type { ObjectiveLine } from '../game/mission-text';
import { objectiveList } from './objectives';

/** Lo que cuenta la pantalla de la misión al empezar. */
export interface MissionBriefing {
  /** En una campaña: cuál y qué misión es ("Campaña de ejemplo · Misión 2 de 3"). */
  campaign?: string;
  name: string;
  description: string;
  author: string;
  objectives: readonly ObjectiveLine[];
  /** Cuándo se pierde, en palabras. */
  defeat: readonly string[];
}

/**
 * Pantalla de la misión al empezar: su nombre, de qué va, los objetivos y cuándo
 * se pierde. La partida espera en pausa hasta pulsar "Empezar".
 */
export class MissionBrief {
  private readonly dialog: HTMLDialogElement;

  constructor(root: HTMLElement, brief: MissionBriefing, onClose: () => void) {
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'menu-dialog mission-brief';
    this.dialog.setAttribute('aria-labelledby', 'mission-title');
    if (brief.campaign) {
      const campaign = document.createElement('p');
      campaign.className = 'mission-campaign';
      campaign.textContent = brief.campaign;
      this.dialog.append(campaign);
    }
    const title = document.createElement('h2');
    title.id = 'mission-title';
    title.textContent = brief.name;
    this.dialog.append(title);
    if (brief.author) {
      const author = document.createElement('p');
      author.className = 'mission-author';
      author.textContent = `Por ${brief.author}`;
      this.dialog.append(author);
    }
    if (brief.description) {
      const description = document.createElement('p');
      description.textContent = brief.description;
      this.dialog.append(description);
    }
    const heading = document.createElement('h3');
    heading.textContent = 'Objetivos';
    this.dialog.append(heading, objectiveList(brief.objectives, 'Objetivos de la misión'));
    if (brief.defeat.length > 0) {
      const lose = document.createElement('h3');
      lose.textContent = 'Pierdes si…';
      const list = document.createElement('ul');
      list.className = 'mission-defeat';
      for (const line of ['Te quedas sin edificios ni unidades.', ...brief.defeat]) {
        const item = document.createElement('li');
        item.textContent = line;
        list.append(item);
      }
      this.dialog.append(lose, list);
    }
    const start = document.createElement('button');
    start.type = 'button';
    start.textContent = 'Empezar';
    start.addEventListener('click', () => this.dialog.close());
    const actions = document.createElement('div');
    actions.className = 'menu-actions';
    actions.append(start);
    this.dialog.append(actions);
    // Con "Empezar" o con Esc, la partida arranca.
    this.dialog.addEventListener('close', onClose);
    root.append(this.dialog);
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  open(): void {
    if (!this.dialog.open) this.dialog.showModal();
  }
}
