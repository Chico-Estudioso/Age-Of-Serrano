import { iconUrl } from '../game/hud-model';
import type { HelpCard } from './help-card';

export interface QuickBarCallbacks {
  /** Guardar la selección en el grupo `n` (mantener pulsado el botón). */
  onSaveGroup(n: number): void;
  /** Seleccionar el grupo `n` (tocar; dos veces seguidas centra la cámara). */
  onRecallGroup(n: number): void;
  /** Seleccionar todo el ejército. */
  onArmy(): void;
  /** Seleccionar el siguiente aldeano sin trabajo (y llevar la cámara a él). */
  onIdle(): void;
}

/** Grupos con botón en pantalla (con teclado hay del 1 al 9). */
export const QUICK_GROUPS = [1, 2, 3, 4] as const;
const LONG_PRESS_MS = 500;

/**
 * Botones rápidos encima del minimapa: grupos 1 a 4 y todo el ejército
 * (docs/CONTROLS.md). Mantener pulsado un grupo lo guarda; tocarlo lo selecciona.
 */
export class QuickBar {
  private readonly counts = new Map<number, HTMLElement>();
  private readonly buttons = new Map<number, HTMLButtonElement>();
  private readonly idle: HTMLButtonElement;
  private readonly idleCount: HTMLElement;
  private shown = '';

  constructor(parent: HTMLElement, callbacks: QuickBarCallbacks, help: HelpCard) {
    const bar = document.createElement('div');
    bar.className = 'hud-quick';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Grupos');
    for (const n of QUICK_GROUPS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hud-quick-button hud-quick-empty';
      help.set(button, {
        title: `Grupo ${n}`,
        lines: ['mantener pulsado: guardar la selección', 'tocar: elegirlo (dos veces: ir a él)'],
      });
      button.setAttribute('aria-label', `Grupo ${n}`);
      const label = document.createElement('span');
      label.textContent = String(n);
      const count = document.createElement('span');
      count.className = 'hud-quick-count';
      button.append(label, count);
      this.counts.set(n, count);
      this.buttons.set(n, button);
      onPress(
        button,
        () => callbacks.onRecallGroup(n),
        () => callbacks.onSaveGroup(n),
      );
      bar.append(button);
    }
    const army = document.createElement('button');
    army.type = 'button';
    army.className = 'hud-quick-button hud-quick-army';
    army.append(picture('militares'));
    army.setAttribute('aria-label', 'Ejército');
    help.set(army, { title: 'Ejército', key: ',', lines: ['seleccionar todo el ejército'] });
    army.setAttribute('aria-keyshortcuts', ',');
    army.addEventListener('mousedown', (e) => e.preventDefault());
    army.addEventListener('click', () => callbacks.onArmy());
    const idle = document.createElement('button');
    idle.type = 'button';
    idle.className = 'hud-quick-button hud-quick-army hud-quick-empty';
    help.set(idle, {
      title: 'Aldeanos sin trabajo',
      key: '.',
      lines: ['ir al siguiente que no hace nada'],
    });
    idle.setAttribute('aria-keyshortcuts', '.');
    this.idleCount = document.createElement('span');
    this.idleCount.className = 'hud-quick-count';
    idle.append(picture('ocioso'), this.idleCount);
    idle.addEventListener('mousedown', (e) => e.preventDefault());
    idle.addEventListener('click', () => callbacks.onIdle());
    this.idle = idle;
    bar.append(army, idle);
    parent.append(bar);
    // Con el dedo, mantener pulsado guarda el grupo: la tarjeta, solo con el ratón.
    help.watch(bar, { hold: false });
  }

  /** Número de unidades de cada grupo y de aldeanos sin trabajo (para mostrarlo en sus botones). */
  render(sizes: ReadonlyMap<number, number>, idle = 0): void {
    const key = `${QUICK_GROUPS.map((n) => sizes.get(n) ?? 0).join(',')}/${idle}`;
    if (key === this.shown) return;
    this.shown = key;
    this.idleCount.textContent = idle > 0 ? `×${idle}` : '';
    this.idle.classList.toggle('hud-quick-empty', idle === 0);
    this.idle.setAttribute('aria-label', `Aldeanos sin trabajo, ${idle}`);
    for (const n of QUICK_GROUPS) {
      const size = sizes.get(n) ?? 0;
      this.counts.get(n)!.textContent = size > 0 ? `×${size}` : '';
      this.buttons.get(n)!.classList.toggle('hud-quick-empty', size === 0);
      this.buttons.get(n)!.setAttribute('aria-label', `Grupo ${n}, ${size} unidades`);
    }
  }
}

/** Toque o clic corto → `tap`; mantener pulsado → `hold` (y ya no cuenta como toque). */
function onPress(button: HTMLButtonElement, tap: () => void, hold: () => void): void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let held = false;
  const cancel = (): void => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  button.addEventListener('mousedown', (e) => e.preventDefault());
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    held = false;
    cancel();
    timer = setTimeout(() => {
      timer = null;
      held = true;
      hold();
    }, LONG_PRESS_MS);
  });
  button.addEventListener('pointerup', cancel);
  button.addEventListener('pointercancel', cancel);
  button.addEventListener('pointerleave', cancel);
  button.addEventListener('click', () => {
    if (held) {
      held = false;
      return;
    }
    tap();
  });
}

function picture(id: string): HTMLImageElement {
  const img = document.createElement('img');
  img.className = 'hud-quick-icon';
  img.src = iconUrl(id);
  img.alt = '';
  img.draggable = false;
  return img;
}
