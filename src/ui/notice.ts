/** Cuánto se ve un aviso (ms). */
const SHOWN_MS = 4000;

/** Avisos cortos arriba en el centro ("Objetivo cumplido: …") que se van solos. */
export class Notice {
  private readonly box: HTMLElement;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(root: HTMLElement) {
    this.box = document.createElement('div');
    this.box.className = 'notice';
    this.box.setAttribute('role', 'status');
    this.box.hidden = true;
    root.append(this.box);
  }

  show(text: string): void {
    this.box.textContent = text;
    this.box.hidden = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.box.hidden = true;
    }, SHOWN_MS);
  }
}
