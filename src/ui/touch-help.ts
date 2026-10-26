/** Cuánto hay que mantener el dedo para ver la ayuda (ms). */
const HOLD_MS = 450;
/** Si el dedo se mueve más que esto (px de pantalla), no es mantener pulsado. */
const SLOP_PX = 12;
/** Cuánto sigue a la vista la ayuda después de soltar (ms). */
const LINGER_MS = 2500;

/**
 * Con el dedo no hay ratón que pase por encima para ver el `title` de un botón:
 * mantener pulsado algo que lo tenga enseña ese texto en un bocadillo encima,
 * y al soltar no se pulsa. También en los botones que no se pueden usar, que
 * dicen por qué (por eso la botonera los marca con `aria-disabled` y no con
 * `disabled`, que en Safari no recibe el dedo).
 */
export class TouchHelp {
  private readonly bubble: HTMLElement;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private start: { x: number; y: number; id: number } | null = null;
  /** Se ha enseñado la ayuda: el clic que viene al soltar no cuenta. */
  private swallow = false;

  constructor(host: HTMLElement = document.body) {
    this.bubble = document.createElement('div');
    this.bubble.className = 'touch-help';
    this.bubble.setAttribute('role', 'tooltip');
    this.bubble.hidden = true;
    host.append(this.bubble);
    // En la ventana: lo pulsado puede rehacerse (y dejar de recibir el dedo) mientras tanto.
    window.addEventListener('pointermove', (e) => {
      const s = this.start;
      if (!s || e.pointerId !== s.id) return;
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > SLOP_PX) this.clear();
    });
    window.addEventListener('pointerup', (e) => this.release(e));
    window.addEventListener('pointercancel', (e) => this.release(e));
  }

  /** Enseña la ayuda de lo que tenga `title` dentro de `root`. */
  watch(root: HTMLElement): void {
    root.addEventListener('pointerdown', (e) => {
      this.swallow = false;
      this.clear();
      if (e.pointerType !== 'touch') return;
      const target = (e.target as Element | null)?.closest<HTMLElement>('[title]');
      if (!target || !root.contains(target)) return;
      // Lo de dentro se rehace a menudo (la cola cambia su porcentaje): se lee ya.
      const text = target.title;
      const rect = target.getBoundingClientRect();
      this.start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      this.timer = setTimeout(() => {
        this.timer = null;
        this.swallow = true;
        this.show(text, rect);
      }, HOLD_MS);
    });
    // Mantener pulsado no saca el menú del sistema.
    root.addEventListener('contextmenu', (e) => {
      if (this.swallow || this.timer !== null) e.preventDefault();
    });
    root.addEventListener(
      'click',
      (e) => {
        if (!this.swallow) return;
        this.swallow = false;
        e.preventDefault();
        e.stopPropagation();
      },
      { capture: true },
    );
  }

  private release(e: PointerEvent): void {
    if (!this.start || e.pointerId !== this.start.id) return;
    this.start = null;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (!this.bubble.hidden) this.hideTimer = setTimeout(() => this.hide(), LINGER_MS);
  }

  private show(text: string, rect: DOMRect): void {
    this.bubble.textContent = text;
    this.bubble.hidden = false;
    // Encima de lo pulsado (el dedo tapa lo de debajo), sin salirse de la pantalla.
    const margin = 8;
    const width = this.bubble.offsetWidth;
    const height = this.bubble.offsetHeight;
    const left = Math.min(
      Math.max(margin, rect.left + rect.width / 2 - width / 2),
      window.innerWidth - width - margin,
    );
    const above = rect.top - height - margin;
    const top =
      above >= margin ? above : Math.min(rect.bottom + margin, window.innerHeight - height);
    this.bubble.style.left = `${Math.round(left)}px`;
    this.bubble.style.top = `${Math.round(top)}px`;
  }

  private hide(): void {
    this.bubble.hidden = true;
    this.hideTimer = null;
  }

  private clear(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    if (this.hideTimer !== null) clearTimeout(this.hideTimer);
    this.timer = null;
    this.hideTimer = null;
    this.start = null;
    this.hide();
  }
}
