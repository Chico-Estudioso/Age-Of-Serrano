import type { CostView } from '../game/hud-model';

/** Cuánto hay que mantener el dedo para ver la tarjeta (ms). */
const HOLD_MS = 450;
/** Si el dedo se mueve más que esto (px de pantalla), no es mantener pulsado. */
const SLOP_PX = 12;
/** Cuánto sigue a la vista la tarjeta después de soltar (ms). */
const LINGER_MS = 2500;
/** Cuánto hay que parar el ratón encima para verla (ms); con otra ya a la vista, sale al momento. */
const HOVER_MS = 150;

/** Lo que dice la tarjeta de un botón o de un dato. */
export interface Card {
  title: string;
  /** Su tecla. */
  key?: string;
  costs?: readonly CostView[];
  /** Segundos que tarda. */
  time?: number;
  /** Lo que hace, un renglón cada cosa. */
  lines?: readonly string[];
  /** Por qué no se puede usar ahora. */
  needs?: readonly string[];
}

const seconds = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/**
 * La tarjeta que explica lo que en el panel es solo un icono: su nombre, lo que
 * cuesta, lo que hace y por qué no se puede usar. Con el ratón sale al pasar por
 * encima; con el dedo, al mantener pulsado, y entonces al soltar no se pulsa.
 * También en los botones que no se pueden usar (por eso la botonera los marca con
 * `aria-disabled` y no con `disabled`, que en Safari no recibe el dedo).
 */
export class HelpCard {
  private readonly box: HTMLElement;
  private readonly cards = new WeakMap<Element, Card>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private start: { x: number; y: number; id: number } | null = null;
  /** Se ha enseñado con el dedo: el clic que viene al soltar no cuenta. */
  private swallow = false;
  /** Lo que tiene el ratón encima, y dónde está el ratón. */
  private hover: { target: Element; root: HTMLElement } | null = null;
  private mouse = { x: 0, y: 0 };

  constructor(host: HTMLElement = document.body) {
    this.box = document.createElement('div');
    this.box.className = 'help-card';
    this.box.setAttribute('role', 'tooltip');
    this.box.hidden = true;
    host.append(this.box);
    // En la ventana: lo pulsado puede rehacerse (y dejar de recibir el dedo) mientras tanto.
    window.addEventListener('pointermove', (e) => {
      const s = this.start;
      if (!s || e.pointerId !== s.id) return;
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > SLOP_PX) this.clear();
    });
    window.addEventListener('pointerup', (e) => this.release(e));
    window.addEventListener('pointercancel', (e) => this.release(e));
  }

  /** Lo que dice `element` (null: nada). */
  set(element: Element, card: Card | null): void {
    if (card) this.cards.set(element, card);
    else this.cards.delete(element);
  }

  /**
   * Enseña la tarjeta de lo que la tenga dentro de `root`; sin `hold`, solo con el
   * ratón (mantener pulsado ya hace otra cosa ahí).
   */
  watch(root: HTMLElement, { hold = true } = {}): void {
    root.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse = { x: e.clientX, y: e.clientY };
      this.point(this.find(e.target as Element | null, root), root);
    });
    root.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') this.mouse = { x: e.clientX, y: e.clientY };
    });
    root.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') this.point(null, root);
    });
    if (!hold) return;
    root.addEventListener('pointerdown', (e) => {
      this.swallow = false;
      if (e.pointerType !== 'touch') return;
      this.clear();
      const target = this.find(e.target as Element | null, root);
      // Lo de dentro se rehace a menudo (la cola cambia su porcentaje): se lee ya.
      const card = target && this.cards.get(target);
      if (!target || !card) return;
      const rect = target.getBoundingClientRect();
      this.start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      this.timer = setTimeout(() => {
        this.timer = null;
        this.swallow = true;
        this.show(card, rect, root);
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

  /** Lo de debajo del ratón se ha rehecho: la tarjeta a la vista se pone al día (o se va). */
  refresh(): void {
    if (!this.hover) return;
    const { root } = this.hover;
    const under = document.elementFromPoint(this.mouse.x, this.mouse.y);
    const target = this.find(under, root);
    if (!target) {
      this.point(null, root);
      return;
    }
    this.hover = { target, root };
    if (!this.box.hidden) this.show(this.cards.get(target)!, target.getBoundingClientRect(), root);
  }

  /** Lo que tiene tarjeta desde `from` hacia fuera, sin salir de `root`. */
  private find(from: Element | null, root: HTMLElement): Element | null {
    for (let el = from; el && root.contains(el); el = el.parentElement) {
      if (this.cards.has(el)) return el;
    }
    return null;
  }

  /** El ratón está ahora encima de `target` (null: de nada con tarjeta). */
  private point(target: Element | null, root: HTMLElement): void {
    if (target === (this.hover?.target ?? null)) return;
    const visible = !this.box.hidden;
    this.clear();
    if (!target) return;
    this.hover = { target, root };
    const open = (): void => {
      this.timer = null;
      const card = this.hover && this.cards.get(this.hover.target);
      if (this.hover && card) this.show(card, this.hover.target.getBoundingClientRect(), root);
    };
    if (visible) open();
    else this.timer = setTimeout(open, HOVER_MS);
  }

  private release(e: PointerEvent): void {
    if (!this.start || e.pointerId !== this.start.id) return;
    this.start = null;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (!this.box.hidden) this.hideTimer = setTimeout(() => this.hide(), LINGER_MS);
  }

  private show(card: Card, rect: DOMRect, root: HTMLElement): void {
    this.box.replaceChildren(...cardContent(card));
    this.box.hidden = false;
    // Encima del panel (o debajo, si es el de arriba): no tapa los demás botones ni el dedo la tapa.
    const panel = root.getBoundingClientRect();
    const margin = 8;
    const width = this.box.offsetWidth;
    const height = this.box.offsetHeight;
    const left = Math.min(
      Math.max(margin, rect.left + rect.width / 2 - width / 2),
      window.innerWidth - width - margin,
    );
    const above = panel.top - height - margin;
    const top =
      above >= margin ? above : Math.min(panel.bottom + margin, window.innerHeight - height);
    this.box.style.left = `${Math.round(left)}px`;
    this.box.style.top = `${Math.round(top)}px`;
  }

  private hide(): void {
    this.box.hidden = true;
    this.hideTimer = null;
  }

  private clear(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    if (this.hideTimer !== null) clearTimeout(this.hideTimer);
    this.timer = null;
    this.hideTimer = null;
    this.start = null;
    this.hover = null;
    this.hide();
  }
}

/** Los renglones de la tarjeta: nombre y tecla, lo que cuesta y tarda, lo que hace y lo que falta. */
function cardContent(card: Card): HTMLElement[] {
  const parts: HTMLElement[] = [];
  const title = line('strong', 'help-card-title', card.title);
  if (card.key) title.append(line('kbd', '', card.key));
  parts.push(title);
  if (card.costs?.length || card.time) {
    const row = line('span', 'help-card-costs');
    for (const cost of card.costs ?? []) {
      const part = line('span', cost.short ? 'help-card-cost help-card-short' : 'help-card-cost');
      const image = document.createElement('img');
      image.src = cost.icon;
      image.alt = cost.name;
      part.append(image, String(cost.amount));
      row.append(part);
    }
    if (card.time) row.append(line('span', 'help-card-time', `${seconds.format(card.time)} s`));
    parts.push(row);
  }
  for (const text of card.lines ?? []) parts.push(line('span', 'help-card-line', capital(text)));
  for (const text of card.needs ?? []) parts.push(line('span', 'help-card-needs', capital(text)));
  return parts;
}

function line<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = '',
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
}

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
