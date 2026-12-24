import { button, el } from './team-dom';

/**
 * Una guía con flechas: señala un botón o una zona, dice qué hacer y pasa al
 * siguiente paso cuando se pulsa lo señalado (o con «Siguiente»). No tapa ni
 * bloquea nada: quien ya sepa puede ir por delante, y «Saltar» la quita.
 * Lo señalado lleva `data-guia="<nombre>"`, esté en la página o en un diálogo.
 */
export interface TourStep {
  /** El `data-guia` de lo que se señala. */
  target: string;
  text: () => string;
  /** `pulsar`: pasa al pulsarlo; `leer`: con «Siguiente»; `ambos`: de las dos formas. */
  on: 'pulsar' | 'leer' | 'ambos';
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Lo que ocupa la flecha entre lo señalado y el cartel (px). */
const ARROW = 44;
/** Lo mínimo entre el cartel y el borde de la pantalla (px). */
const EDGE = 8;

/**
 * Dónde va el cartel: debajo de lo señalado si cabe, si no encima y, si no cabe
 * en ningún lado, pegado al borde donde haya más sitio. `arrow` es dónde cae la
 * flecha dentro del cartel (px desde su izquierda).
 */
export function tipPlace(
  target: Box,
  tip: { width: number; height: number },
  view: { width: number; height: number },
): { left: number; top: number; arrow: number; side: 'abajo' | 'arriba' } {
  const below = view.height - (target.top + target.height);
  const above = target.top;
  const need = ARROW + tip.height + EDGE;
  const side = below >= need || (above < need && below >= above) ? 'abajo' : 'arriba';
  const wanted =
    side === 'abajo' ? target.top + target.height + ARROW : target.top - ARROW - tip.height;
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));
  const center = target.left + target.width / 2;
  const left = clamp(center - tip.width / 2, EDGE, Math.max(EDGE, view.width - tip.width - EDGE));
  return {
    left,
    top: clamp(wanted, EDGE, Math.max(EDGE, view.height - tip.height - EDGE)),
    arrow: clamp(center - left, 24, tip.width - 24),
    side,
  };
}

/**
 * A qué paso ir si lo del paso `current` ya no está a la vista: al anterior más
 * cercano que sí esté (se ha cerrado el estudio, se graba otra vez) y, si no hay
 * ninguno, al siguiente. Null si no se ve nada.
 */
export function stepInSight(current: number, visible: readonly boolean[]): number | null {
  if (visible[current]) return current;
  for (let k = current - 1; k >= 0; k--) if (visible[k]) return k;
  const later = visible.findIndex((v, k) => k > current && v);
  return later < 0 ? null : later;
}

/** Lo que se espera a que aparezca lo señalado antes de ir a otro paso (ms). */
const PATIENCE = 700;

const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ARROW_SVG =
  '<svg viewBox="0 0 28 36" aria-hidden="true"><path d="M14 1 27 16h-8v19H9V16H1z"/></svg>';

export class Tour {
  private readonly layer = el('div', 'tour');
  private readonly ring = el('div', 'tour-ring');
  private readonly arrow = el('div', 'tour-arrow');
  private readonly tip = el('div', 'tour-tip');
  private readonly text = el('p', 'tour-text');
  private readonly count = el('small', 'tour-count');
  private readonly next = button('Siguiente');
  private index = 0;
  private shown = -1;
  private lostAt: number | null = null;
  private frame = 0;
  private over = false;

  constructor(
    private readonly steps: readonly TourStep[],
    private readonly done: () => void,
  ) {
    this.layer.setAttribute('role', 'group');
    this.layer.setAttribute('aria-label', 'Guía');
    this.text.setAttribute('aria-live', 'polite');
    this.arrow.innerHTML = ARROW_SVG;
    this.next.classList.add('tour-next');
    this.next.addEventListener('click', () => this.go(this.index + 1));
    const skip = button('Saltar', 'Saltar la guía');
    skip.classList.add('tour-skip');
    skip.addEventListener('click', () => this.stop());
    const row = el('div', 'tour-row');
    row.append(this.count, skip, this.next);
    this.tip.append(this.text, row);
    this.layer.append(this.ring, this.arrow, this.tip);
    document.addEventListener('click', this.pressed, true);
    this.tick();
  }

  /** La quita (al acabar, al saltarla o al irse de la pantalla). */
  stop(): void {
    if (this.over) return;
    this.over = true;
    cancelAnimationFrame(this.frame);
    document.removeEventListener('click', this.pressed, true);
    this.layer.remove();
    this.done();
  }

  private go(index: number): void {
    this.index = index;
    this.lostAt = null;
    if (index >= this.steps.length) this.stop();
  }

  /** Lo que señala un paso, si se ve y se puede usar (con un diálogo abierto, solo lo de dentro). */
  private find(step: TourStep): HTMLElement | null {
    const dialogs = document.querySelectorAll<HTMLElement>('dialog:modal');
    const root: ParentNode = dialogs[dialogs.length - 1] ?? document;
    const node = root.querySelector<HTMLElement>(`[data-guia="${step.target}"]`);
    return node && node.getClientRects().length > 0 ? node : null;
  }

  /** Pulsar lo señalado (o lo de un paso de más adelante) hace avanzar la guía. */
  private readonly pressed = (event: Event): void => {
    const node = event.target;
    if (!(node instanceof Node) || this.layer.contains(node)) return;
    const hit = this.steps.findIndex(
      (s, k) => k >= this.index && s.on !== 'leer' && this.find(s)?.contains(node),
    );
    if (hit >= 0) this.go(hit + 1);
  };

  private readonly tick = (): void => {
    if (this.over) return;
    this.frame = requestAnimationFrame(this.tick);
    const target = this.find(this.steps[this.index]!);
    if (target) {
      this.lostAt = null;
      this.show(target);
      return;
    }
    this.layer.hidden = true;
    const now = performance.now();
    this.lostAt ??= now;
    if (now - this.lostAt < PATIENCE) return;
    const sight = stepInSight(
      this.index,
      this.steps.map((s) => this.find(s) !== null),
    );
    if (sight !== null) this.go(sight);
  };

  private show(target: HTMLElement): void {
    const step = this.steps[this.index]!;
    // Dentro del diálogo abierto, si no quedaría debajo de él y sin poder pulsarse.
    const host = target.closest('dialog') ?? document.body;
    if (this.layer.parentElement !== host) host.append(this.layer);
    this.layer.hidden = false;
    this.layer.classList.toggle('tour-inside', host !== document.body);
    const text = step.text();
    if (this.text.textContent !== text) this.text.textContent = text;
    if (this.shown !== this.index) {
      this.shown = this.index;
      this.count.textContent = `${this.index + 1} de ${this.steps.length}`;
      this.next.hidden = step.on === 'pulsar';
      this.next.textContent = this.index === this.steps.length - 1 ? 'Entendido' : 'Siguiente';
      const r = target.getBoundingClientRect();
      const room = this.tip.offsetHeight + ARROW + EDGE;
      if (r.top < EDGE || r.bottom + room > innerHeight) {
        target.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
      }
    }
    const r = target.getBoundingClientRect();
    const place = tipPlace(
      r,
      { width: this.tip.offsetWidth, height: this.tip.offsetHeight },
      { width: innerWidth, height: innerHeight },
    );
    const pad = 5;
    this.ring.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    this.tip.style.left = `${place.left}px`;
    this.tip.style.top = `${place.top}px`;
    this.arrow.dataset.side = place.side;
    this.arrow.style.left = `${place.left + place.arrow}px`;
    this.arrow.style.top = `${place.side === 'abajo' ? place.top - ARROW + 6 : place.top + this.tip.offsetHeight}px`;
  }
}
