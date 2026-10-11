import type { PointerInput, WheelInput } from './types';

/** Teclas modificadoras pulsadas junto con un atajo. */
export interface KeyModifiers {
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
}

export interface DomInput {
  /** Última posición del ratón sobre el lienzo (para mover la cámara en el borde). */
  readonly mouse: { x: number; y: number; inside: boolean };
  /** Teclas pulsadas ahora mismo (KeyboardEvent.key). */
  readonly keys: ReadonlySet<string>;
  detach(): void;
}

/**
 * Traduce los eventos del navegador a eventos de entrada normalizados.
 * Pointer Events cubre ratón, dedo y Apple Pencil con el mismo código.
 */
export function attachDomInput(
  element: HTMLElement,
  onEvent: (event: PointerInput | WheelInput) => void,
  /** Teclas pulsadas una vez (atajos), sin repetición automática. Devuelve true si la usa. */
  onKey?: (key: string, modifiers: KeyModifiers) => boolean,
): DomInput {
  const mouse = { x: 0, y: 0, inside: false };
  const keys = new Set<string>();

  const local = (e: { clientX: number; clientY: number }): { x: number; y: number } => {
    const rect = element.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const pointer =
    (kind: PointerInput['kind']) =>
    (e: PointerEvent): void => {
      const { x, y } = local(e);
      if (e.pointerType === 'mouse') Object.assign(mouse, { x, y, inside: true });
      if (kind === 'down') {
        try {
          element.setPointerCapture(e.pointerId);
        } catch {
          // Los eventos sintéticos de los tests no se pueden capturar; no pasa nada.
        }
      }
      e.preventDefault();
      onEvent({
        kind,
        id: e.pointerId,
        pointerType: e.pointerType === 'touch' || e.pointerType === 'pen' ? e.pointerType : 'mouse',
        button: e.button,
        x,
        y,
        t: e.timeStamp,
        shift: e.shiftKey,
      });
    };

  const handlers: [string, EventListener, AddEventListenerOptions?][] = [
    ['pointerdown', pointer('down') as EventListener],
    ['pointermove', pointer('move') as EventListener],
    ['pointerup', pointer('up') as EventListener],
    ['pointercancel', pointer('cancel') as EventListener],
    [
      'pointerleave',
      ((e: PointerEvent) => {
        if (e.pointerType === 'mouse') mouse.inside = false;
      }) as EventListener,
    ],
    [
      'wheel',
      ((e: WheelEvent) => {
        e.preventDefault();
        onEvent({ kind: 'wheel', ...local(e), deltaY: e.deltaY });
      }) as EventListener,
      { passive: false },
    ],
    ['contextmenu', ((e: Event) => e.preventDefault()) as EventListener],
  ];
  for (const [type, handler, options] of handlers) element.addEventListener(type, handler, options);

  const keydown = (e: KeyboardEvent): void => {
    keys.add(e.key);
    const modifiers = { ctrl: e.ctrlKey, shift: e.shiftKey, alt: e.altKey, meta: e.metaKey };
    // Si el juego usa la tecla, el navegador no hace lo suyo (Ctrl+1 cambia de pestaña…).
    if (e.repeat ? onKey && isShortcut(e.key) : onKey?.(e.key, modifiers)) e.preventDefault();
  };
  const keyup = (e: KeyboardEvent): void => {
    keys.delete(e.key);
  };
  const blur = (): void => keys.clear();
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', blur);

  return {
    mouse,
    keys,
    detach() {
      for (const [type, handler] of handlers) element.removeEventListener(type, handler);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
    },
  };
}

/** Grupos y Espacio: si se mantienen pulsados, tampoco se deja al navegador repetirlos. */
function isShortcut(key: string): boolean {
  return /^[1-9 ]$/.test(key);
}
