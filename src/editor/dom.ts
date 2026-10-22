// Piezas pequeñas del DOM de los paneles del editor.

export function radio(
  name: string,
  value: string,
  text: string,
  checked: boolean,
  color?: string,
): { label: HTMLLabelElement; input: HTMLInputElement } {
  const label = element('label');
  const input = element('input');
  input.type = 'radio';
  input.name = name;
  input.value = value;
  input.checked = checked;
  label.append(input);
  if (color) {
    const swatch = element('span', 'editor-swatch');
    swatch.style.background = color;
    label.append(swatch);
  }
  label.append(document.createTextNode(text));
  return { label, input };
}

export function select(
  options: readonly (readonly [string, string])[],
  value: string,
): HTMLSelectElement {
  const el = element('select');
  for (const [v, text] of options) {
    const option = element('option');
    option.value = v;
    option.textContent = text;
    el.append(option);
  }
  el.value = value;
  return el;
}

export function field<T extends HTMLElement>(parent: HTMLElement, text: string, control: T): T {
  const label = element('label');
  const span = element('span');
  span.textContent = text;
  label.append(span, control);
  parent.append(label);
  return control;
}

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

export function button(text: string): HTMLButtonElement {
  const el = element('button');
  el.type = 'button';
  el.textContent = text;
  return el;
}

/** Descarga un archivo hecho en el navegador. */
export function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = element('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
