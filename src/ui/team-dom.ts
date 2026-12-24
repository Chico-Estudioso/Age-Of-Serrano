/** Lo que comparten las piezas del panel del equipo para montar su interfaz. */

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Un botón; con `label`, lo que dicen de él los lectores de pantalla. */
export function button(text: string, label?: string): HTMLButtonElement {
  const b = el('button', undefined, text);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  return b;
}

export function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** "1 línea", "12 líneas". */
export function linesText(n: number): string {
  return n === 1 ? '1 línea' : `${n} líneas`;
}
