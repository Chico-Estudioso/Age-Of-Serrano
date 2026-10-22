/** Cuánto se ve un aviso (ms). */
const SHOWN_MS = 4000;

/**
 * Avisos cortos arriba en el centro ("Objetivo cumplido: …") que se van solos.
 * Si llegan varios a la vez, salen uno detrás de otro.
 */
export class Notice {
  private readonly box: HTMLElement;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly waiting: string[] = [];

  constructor(root: HTMLElement) {
    this.box = document.createElement('div');
    this.box.className = 'notice';
    this.box.setAttribute('role', 'status');
    this.box.hidden = true;
    root.append(this.box);
  }

  show(text: string): void {
    if (this.timer) {
      this.waiting.push(text);
      return;
    }
    this.box.textContent = text;
    this.box.hidden = false;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.box.hidden = true;
      const next = this.waiting.shift();
      if (next !== undefined) this.show(next);
    }, SHOWN_MS);
  }
}
